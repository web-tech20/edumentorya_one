"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { DoubleBezelContainer } from "@/components/ui/DoubleBezelContainer";
import { IslandButton } from "@/components/ui/IslandButton";
import { cn } from "@/lib/utils";
import {
  Check,
  Award,
  GraduationCap,
  Bookmark,
  Zap,
  ChevronRight,
  Library,
  Smartphone,
  ShieldCheck,
  ChevronDown,
  X,
  CheckCircle2,
  Loader2,
  AlertCircle,
  RefreshCw,
} from "lucide-react";
import { PageTransition } from "@/components/ui/PageTransition";
import { useToast } from "@/components/ui/ToastProvider";
import { EASE_FLUID, SPRING_SNAPPY, StaggerGroup, StaggerItem } from "@/components/ui/MotionPrimitives";
import { initiateTalyPayPayment, checkTalyPayStatus } from "@/app/actions/billing";

type BillingCycle = "monthly" | "quarterly";
type MobileOperator = "MTN MoMo" | "Moov Money" | "Celtiis Cash";
type PaymentStep = "input" | "pending_ussd" | "success" | "failed";

interface PlanItem {
  id: string;
  name: string;
  monthlyPrice: number;
  quarterlyPrice: number;
  unitLabel: string;
  desc: string;
  features: string[];
  icon: React.ComponentType<{ className?: string }>;
  featured: boolean;
}

const plans: PlanItem[] = [
  {
    id: "free",
    name: "Gratuit",
    monthlyPrice: 0,
    quarterlyPrice: 0,
    unitLabel: "Toujours",
    desc: "Explications de cours et accès aux annales libres.",
    features: [
      "Questions IA quotidiennes ciblées",
      "Annales gratuites (UAC, BAC)",
      "Suivi de progression sur 3 matières",
    ],
    icon: Bookmark,
    featured: false,
  },
  {
    id: "premium",
    name: "Premium",
    monthlyPrice: 1000,
    quarterlyPrice: 2400,
    unitLabel: "Mois",
    desc: "Correction OCR illimitée et mentorat complet 24/7.",
    features: [
      "Mentorat IA illimité & Mode Socratique",
      "Correction Photo / PDF avec barème",
      "Toutes les annales & corrigés types",
      "Exportation des fiches de révision",
    ],
    icon: Award,
    featured: true,
  },
  {
    id: "unite",
    name: "Pass Flash 48H",
    monthlyPrice: 500,
    quarterlyPrice: 500,
    unitLabel: "48 Heures",
    desc: "Idéal pour réviser avant un partiel : accès complet à toutes les annales et 5 téléchargements au choix.",
    features: [
      "Accès à l'ensemble des annales pendant 48h",
      "5 téléchargements d’épreuves au choix",
      "Corrigés détaillés pas à pas",
      "Idéal pour les révisions de dernière minute",
    ],
    icon: Library,
    featured: false,
  },
];

const faqs = [
  {
    q: "Comment fonctionne le paiement par Mobile Money (TalyPay) ?",
    a: "Lorsque vous soumettez votre numéro béninois (+229), une requête USSD sécurisée est envoyée sur votre téléphone. Saisissez votre code PIN secret Mobile Money sur votre mobile pour valider le paiement.",
  },
  {
    q: "Mon compte passe-t-il en Premium immédiatement ?",
    a: "Le compte est automatiquement activé au statut Premium dès que TalyPay reçoit la confirmation de la saisie de votre code PIN.",
  },
  {
    q: "Puis-je annuler l’abonnement Premium à tout moment ?",
    a: "Oui, la formule est sans engagement. Vous conservez l'accès Premium pendant toute la période réglée.",
  },
];

function formatFcfa(amount: number) {
  return new Intl.NumberFormat("fr-FR").format(amount);
}

export default function FormulesPage() {
  const { toast } = useToast();
  const [cycle, setCycle] = useState<BillingCycle>("monthly");
  const [checkoutPlan, setCheckoutPlan] = useState<PlanItem | null>(null);
  const [operator, setOperator] = useState<MobileOperator>("MTN MoMo");
  const [phone, setPhone] = useState("");
  const [paymentStep, setPaymentStep] = useState<PaymentStep>("input");
  const [paymentRef, setPaymentRef] = useState<string>("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [pollAttempt, setPollAttempt] = useState(0);

  const pollTimerRef = useRef<NodeJS.Timeout | null>(null);

  function handleSelectPlan(plan: PlanItem) {
    if (plan.monthlyPrice === 0) {
      toast({
        title: "Formule Gratuite déjà active",
        description: "Vous bénéficiez déjà des fonctionnalités de base sur votre compte.",
        tone: "info",
      });
      return;
    }
    if (pollTimerRef.current) clearTimeout(pollTimerRef.current);
    setPaymentStep("input");
    setPhone("");
    setErrorMessage("");
    setPaymentRef("");
    setCheckoutPlan(plan);
  }

  async function handleCheckoutSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = phone.replace(/\s+/g, "");
    if (!/^[0-9]{8,10}$/.test(cleaned)) {
      toast({
        title: "Numéro invalide",
        description: "Saisissez un numéro béninois valide (8 à 10 chiffres sans indicatif).",
        tone: "warning",
      });
      return;
    }

    setIsProcessing(true);
    setErrorMessage("");

    const planAmount =
      checkoutPlan?.id === "premium" && cycle === "quarterly"
        ? checkoutPlan.quarterlyPrice
        : checkoutPlan?.monthlyPrice || 1000;

    const planDesc =
      checkoutPlan?.id === "premium" && cycle === "quarterly"
        ? "Abonnement Premium Trimestriel (3 Mois) - EDUMENTORYA ONE"
        : checkoutPlan?.id === "premium"
        ? "Abonnement Premium Mensuel (1 Mois) - EDUMENTORYA ONE"
        : "Pass Flash Annales 48H (500 FCFA) - EDUMENTORYA ONE";

    const initResult = await initiateTalyPayPayment(cleaned, operator, planAmount, planDesc);
    setIsProcessing(false);

    if (!initResult.ok) {
      toast({
        title: "Échec de l’initiation",
        description: initResult.error,
        tone: "warning",
      });
      setErrorMessage(initResult.error);
      return;
    }

    setPaymentRef(initResult.paymentRef);
    setPaymentStep("pending_ussd");
    setPollAttempt(0);

    toast({
      title: "Demande USSD envoyée !",
      description: `Validez la demande sur votre téléphone (${operator}).`,
      tone: "info",
    });
  }

  // Polling loop to check TalyPay payment completion
  useEffect(() => {
    if (paymentStep !== "pending_ussd" || !paymentRef) return;

    let active = true;

    async function checkStatusLoop() {
      const res = await checkTalyPayStatus(paymentRef, operator, phone);

      if (!active) return;

      if (res.ok && res.status === "successful") {
        setPaymentStep("success");
        toast({
          title: "Paiement réussi !",
          description: `Votre compte est désormais actif en formule Premium (${operator}).`,
          tone: "success",
        });
        return;
      }

      if (!res.ok && res.status === "failed") {
        setPaymentStep("failed");
        setErrorMessage(res.error || "Paiement non confirmé ou annulé sur votre téléphone.");
        toast({
          title: "Paiement non validé",
          description: res.error,
          tone: "warning",
        });
        return;
      }

      // If still pending, poll again in 3 seconds (up to 100 attempts / 5 minutes)
      setPollAttempt((prev) => {
        if (prev >= 100) {
          setPaymentStep("failed");
          setErrorMessage("Délai d'attente dépassé. Veuillez réessayer.");
          return prev;
        }
        pollTimerRef.current = setTimeout(checkStatusLoop, 3000);
        return prev + 1;
      });
    }

    pollTimerRef.current = setTimeout(checkStatusLoop, 2500);

    return () => {
      active = false;
      if (pollTimerRef.current) clearTimeout(pollTimerRef.current);
    };
  }, [paymentStep, paymentRef, operator, phone, toast]);

  return (
    <PageTransition>
      <div className="mx-auto max-w-7xl space-y-14 pb-20 text-center">
        {/* Header */}
        <header className="mx-auto max-w-2xl space-y-5">
          <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3.5 py-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-primary">
            <Zap className="h-3.5 w-3.5" /> Accès Académique
          </div>
          <h1 className="font-poppins text-4xl font-bold tracking-tight text-petrol md:text-5xl">
            Nos Formules
          </h1>
          <p className="px-4 text-sm font-medium leading-relaxed text-petrol/65 md:text-base">
            Un mentor IA personnel pensé pour le pouvoir d’achat des étudiants au Bénin.
          </p>

          {/* Billing Toggle */}
          <div className="pt-2">
            <div className="inline-flex items-center rounded-full border border-border-subtle bg-surface-base p-1 shadow-level-1">
              {[
                { id: "monthly" as const, label: "Mensuel" },
                { id: "quarterly" as const, label: "Trimestre Examens · -20%" },
              ].map((item) => {
                const active = cycle === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setCycle(item.id)}
                    className={cn(
                      "relative rounded-full px-4 py-2 text-xs font-bold transition-colors",
                      active ? "text-white" : "text-petrol/65 hover:text-petrol"
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId="billingCyclePill"
                        transition={SPRING_SNAPPY}
                        className="absolute inset-0 rounded-full bg-primary"
                      />
                    )}
                    <span className="relative z-10">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </header>

        {/* Pricing Grid */}
        <StaggerGroup className="grid grid-cols-1 items-stretch gap-6 px-2 md:grid-cols-3 md:gap-7 md:px-0">
          {plans.map((plan) => {
            const displayedPrice =
              plan.id === "premium" && cycle === "quarterly"
                ? plan.quarterlyPrice
                : plan.monthlyPrice;
            const displayedPeriod =
              plan.id === "premium" && cycle === "quarterly" ? "3 Mois" : plan.unitLabel;

            return (
              <StaggerItem key={plan.id} className="h-full">
                <DoubleBezelContainer
                  interactive
                  outerClassName={cn(
                    "h-full",
                    plan.featured && "ring-2 ring-primary/35 md:-translate-y-2 shadow-level-2"
                  )}
                  className="flex h-full flex-col justify-between p-7 text-left md:p-8"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <div
                        className={cn(
                          "flex h-12 w-12 items-center justify-center rounded-2xl",
                          plan.featured
                            ? "bg-signature-gradient text-white shadow-ai-glow"
                            : "bg-surface-canvas text-petrol"
                        )}
                      >
                        <plan.icon className="h-5 w-5" />
                      </div>
                      {plan.featured && (
                        <span className="rounded-full border border-primary/25 bg-primary/10 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-primary">
                          Populaire
                        </span>
                      )}
                    </div>

                    <div className="mt-6">
                      <h2 className="font-poppins text-xl font-bold text-petrol md:text-2xl">
                        {plan.name}
                      </h2>
                      <div className="mt-3 flex items-baseline gap-1.5">
                        <span className="font-poppins text-3xl font-bold text-primary tabular-nums md:text-4xl">
                          {formatFcfa(displayedPrice)}
                        </span>
                        <span className="text-xs font-semibold text-petrol/50 md:text-sm">
                          FCFA / {displayedPeriod}
                        </span>
                      </div>
                      <p className="mt-3 min-h-[40px] text-xs font-medium leading-relaxed text-petrol/65 md:text-sm">
                        {plan.desc}
                      </p>
                    </div>

                    <ul className="mt-6 space-y-3 border-t border-border-subtle pt-5">
                      {plan.features.map((feature) => (
                        <li
                          key={feature}
                          className="flex items-start gap-2.5 text-xs font-semibold text-petrol/75"
                        >
                          <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                          <span>{feature}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-8 space-y-3 pt-4">
                    <button
                      type="button"
                      onClick={() => handleSelectPlan(plan)}
                      className={cn(
                        "flex w-full items-center justify-between gap-3 rounded-full px-6 py-3.5 text-xs font-bold uppercase tracking-[0.11em] text-white transition-all shadow-level-1 hover:shadow-level-2",
                        plan.featured ? "bg-signature-gradient" : "bg-primary hover:bg-primary-dark"
                      )}
                    >
                      <span>{plan.monthlyPrice === 0 ? "Formule active" : "Activer"}</span>
                      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/15">
                        <ChevronRight className="h-3.5 w-3.5" />
                      </span>
                    </button>
                    <p className="text-center text-[10px] font-bold uppercase tracking-[0.16em] text-petrol/40">
                      {plan.monthlyPrice === 0
                        ? "Sans carte bancaire"
                        : "Paiement MTN / MOOV / Celtiis"}
                    </p>
                  </div>
                </DoubleBezelContainer>
              </StaggerItem>
            );
          })}
        </StaggerGroup>

        {/* FAQ */}
        <section className="mx-auto max-w-3xl space-y-4 text-left">
          <h2 className="text-center font-poppins text-2xl font-bold text-petrol">
            Questions fréquentes
          </h2>
          <div className="space-y-3 pt-2">
            {faqs.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={item.q}
                  className="overflow-hidden rounded-2xl border border-border-subtle bg-surface-base shadow-level-1"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-bold text-petrol"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={cn(
                        "h-4 w-4 shrink-0 text-petrol/50 transition-transform duration-300",
                        isOpen && "rotate-180 text-primary"
                      )}
                    />
                  </button>
                  {isOpen && (
                    <div className="border-t border-border-subtle px-5 py-4 text-xs font-medium leading-relaxed text-petrol/70">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        <footer className="flex flex-col items-center gap-4 border-t border-border-subtle px-4 pt-10">
          <div className="flex items-center gap-4">
            <div className="h-px w-10 bg-border-subtle" />
            <GraduationCap className="h-5 w-5 text-petrol/30" />
            <div className="h-px w-10 bg-border-subtle" />
          </div>
          <p className="text-center text-[10px] font-bold uppercase leading-loose tracking-widest text-petrol/45">
            Paiement sécurisé Mobile Money via SasPay · Activation automatique
            <br />
            EDUMENTORYA ONE
          </p>
          <div className="flex items-center gap-4 text-xs font-semibold text-petrol/60 pb-4">
            <Link href="/privacy" className="hover:text-primary transition">Politique de confidentialité</Link>
            <span>·</span>
            <Link href="/terms" className="hover:text-primary transition">Conditions d'utilisation</Link>
          </div>
        </footer>
      </div>

      {/* Mobile Money Checkout Modal */}
      <AnimatePresence>
        {checkoutPlan && (
          <div
            className="fixed inset-0 z-[115] flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="checkout-title"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setCheckoutPlan(null)}
              className="fixed inset-0 bg-petrol/45 backdrop-blur-md"
            />

            <motion.div
              initial={{ opacity: 0, y: 18, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.97 }}
              transition={SPRING_SNAPPY}
              className="relative z-10 w-full max-w-md rounded-[2rem] bg-surface-base/45 p-1.5 ring-1 ring-white/20 shadow-level-3"
            >
              <div className="rounded-[calc(2rem-0.375rem)] bg-surface-base p-6 text-left md:p-8">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest text-primary">
                      <Smartphone className="h-3.5 w-3.5" /> Mobile Money SasPay
                    </span>
                    <h2 id="checkout-title" className="mt-2 font-poppins text-xl font-bold text-petrol">
                      Activer {checkoutPlan.name}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setCheckoutPlan(null)}
                    aria-label="Fermer"
                    className="rounded-full p-2 text-petrol/45 transition hover:bg-surface-canvas hover:text-petrol"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                {paymentStep === "input" && (
                  <form onSubmit={handleCheckoutSubmit} className="mt-5 space-y-4">
                    <div className="flex items-center justify-between rounded-2xl bg-surface-canvas p-4">
                      <span className="text-xs font-semibold text-petrol/70">Montant à régler</span>
                      <span className="font-poppins text-lg font-bold text-primary tabular-nums">
                        {formatFcfa(
                          checkoutPlan.id === "premium" && cycle === "quarterly"
                            ? checkoutPlan.quarterlyPrice
                            : checkoutPlan.monthlyPrice
                        )}{" "}
                        FCFA
                      </span>
                    </div>

                    <div className="space-y-2">
                      <span className="block text-xs font-semibold text-petrol">Opérateur</span>
                      <div className="grid grid-cols-3 gap-2">
                        {(["MTN MoMo", "Moov Money", "Celtiis Cash"] as const).map((op) => (
                          <button
                            key={op}
                            type="button"
                            onClick={() => setOperator(op)}
                            className={cn(
                              "rounded-xl border px-2 py-2.5 text-[11px] font-bold transition",
                              operator === op
                                ? "border-primary bg-primary/10 text-primary"
                                : "border-border-subtle bg-surface-canvas/50 text-petrol/65 hover:text-petrol"
                            )}
                          >
                            {op}
                          </button>
                        ))}
                      </div>
                    </div>

                    <label className="block text-xs font-semibold text-petrol">
                      Numéro {operator} (+229)
                      <input
                        required
                        type="tel"
                        inputMode="numeric"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="Ex: 0197000000"
                        className="mt-2 h-11 w-full rounded-xl border border-border-subtle bg-surface-canvas/50 px-3.5 font-mono text-sm text-petrol outline-none transition focus:border-primary focus:bg-surface-base focus:ring-2 focus:ring-primary/15"
                      />
                    </label>

                    {errorMessage && (
                      <div className="rounded-xl bg-red-500/10 p-3 text-xs font-semibold text-red-600">
                        {errorMessage}
                      </div>
                    )}

                    <div className="flex items-start gap-2 rounded-xl bg-secondary/[0.07] p-3 text-[11px] leading-relaxed text-petrol/75">
                      <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-secondary" />
                      <span>
                        Une demande USSD sera envoyée sur votre téléphone {operator}. Vous saisirez votre code secret pour autoriser le prélèvement.
                      </span>
                    </div>

                    <IslandButton
                      type="submit"
                      variant="secondary"
                      className="w-full"
                      icon={ChevronRight}
                      isLoading={isProcessing}
                    >
                      {isProcessing ? "Initialisation…" : "Confirmer et Payer"}
                    </IslandButton>
                  </form>
                )}

                {paymentStep === "pending_ussd" && (
                  <div className="mt-6 space-y-6 text-center">
                    <div className="relative mx-auto flex h-16 w-16 items-center justify-center">
                      <motion.div
                        animate={{ rotate: 360 }}
                        transition={{ repeat: Infinity, duration: 1.5, ease: "linear" }}
                        className="absolute inset-0 rounded-full border-4 border-primary/20 border-t-primary"
                      />
                      <Smartphone className="h-6 w-6 text-primary" />
                    </div>

                    <div>
                      <h3 className="font-poppins text-lg font-bold text-petrol">
                        Validez le paiement sur votre mobile
                      </h3>
                      <p className="mt-2 text-xs leading-relaxed text-petrol/70">
                        Une invite USSD a été envoyée sur le{" "}
                        <span className="font-mono font-bold text-petrol">{phone}</span> ({operator}).
                        Veuillez saisir votre code PIN secret sur votre téléphone.
                      </p>
                    </div>

                    <div className="rounded-2xl border border-primary/20 bg-primary/5 p-4 text-xs font-medium text-petrol/80 shadow-level-1">
                      <p className="font-semibold text-primary">En attente de confirmation SasPay…</p>
                      <p className="mt-1 text-[11px] text-petrol/55">
                        Tentative {pollAttempt}/40 · Le statut se mettra à jour automatiquement dès la saisie de votre PIN.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => setPaymentStep("input")}
                      className="text-xs font-semibold text-petrol/55 underline hover:text-petrol"
                    >
                      Annuler et changer de numéro
                    </button>
                  </div>
                )}

                {paymentStep === "success" && (
                  <div className="mt-6 space-y-5 text-center">
                    <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
                      <CheckCircle2 className="h-7 w-7" />
                    </span>
                    <div>
                      <h3 className="font-poppins text-lg font-bold text-petrol">
                        Paiement confirmé avec succès !
                      </h3>
                      <p className="mt-1.5 text-xs leading-relaxed text-petrol/65">
                        Votre formule Premium est désormais active via {operator}. Profitez de l'accès illimité au Mentor IA et aux annales.
                      </p>
                    </div>
                    <IslandButton className="w-full" onClick={() => setCheckoutPlan(null)}>
                      Découvrir mes accès Premium
                    </IslandButton>
                  </div>
                )}

                {paymentStep === "failed" && (
                  <div className="mt-6 space-y-5 text-center">
                    <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-red-600">
                      <AlertCircle className="h-7 w-7" />
                    </span>
                    <div>
                      <h3 className="font-poppins text-lg font-bold text-petrol">
                        Paiement non effectué
                      </h3>
                      <p className="mt-1.5 text-xs leading-relaxed text-petrol/65">
                        {errorMessage || "Le paiement n'a pas pu être confirmé sur votre téléphone."}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <IslandButton variant="outline" className="flex-1" onClick={() => setCheckoutPlan(null)}>
                        Fermer
                      </IslandButton>
                      <IslandButton variant="primary" className="flex-1" icon={RefreshCw} onClick={() => setPaymentStep("input")}>
                        Réessayer
                      </IslandButton>
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </PageTransition>
  );
}
