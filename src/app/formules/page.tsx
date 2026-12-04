"use client";

import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { DoubleBezelContainer } from "@/components/ui/DoubleBezelContainer";
import { IslandButton } from "@/components/ui/IslandButton";
import { cn } from "@/lib/utils";
import {
  Check,
  Sparkles,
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
} from "lucide-react";
import { PageTransition } from "@/components/ui/PageTransition";
import { useToast } from "@/components/ui/ToastProvider";
import { EASE_FLUID, SPRING_SNAPPY, StaggerGroup, StaggerItem } from "@/components/ui/MotionPrimitives";
import { upgradeToPremium } from "@/app/actions/billing";

type BillingCycle = "monthly" | "quarterly";
type MobileOperator = "MTN MoMo" | "Moov Money" | "Celtiis Cash";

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
    icon: Sparkles,
    featured: true,
  },
  {
    id: "unite",
    name: "Annales à l’unité",
    monthlyPrice: 500,
    quarterlyPrice: 500,
    unitLabel: "Épreuve",
    desc: "Débloquez ponctuellement une épreuve spécifique.",
    features: [
      "Accès permanent à l’épreuve choisie",
      "Corrigé détaillé étape par étape",
      "Séance de questions sur le sujet",
    ],
    icon: Library,
    featured: false,
  },
];

const faqs = [
  {
    q: "Comment fonctionne le paiement par Mobile Money ?",
    a: "Une fois l'agrégateur local (FedaPay ou Kkiapay) configuré, vous saisissez votre numéro béninois (+229), validez le code USSD sur votre téléphone, et votre formule s'active automatiquement.",
  },
  {
    q: "Puis-je annuler l’abonnement Premium à tout moment ?",
    a: "Oui, la formule est sans engagement. Vous conservez l'accès Premium jusqu'à la fin de la période payée.",
  },
  {
    q: "Les corrections OCR fonctionnent-elles sur des photos de cahier ?",
    a: "Oui, l'analyse reconnaît les équations mathématiques, schémas et paragraphes rédigés à la main sur feuille blanche ou quadrillée.",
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
  const [isProcessing, setIsProcessing] = useState(false);
  const [paymentSubmitted, setPaymentSubmitted] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  function handleSelectPlan(plan: PlanItem) {
    if (plan.monthlyPrice === 0) {
      toast({
        title: "Formule Gratuite déjà active",
        description: "Vous bénéficiez déjà des fonctionnalités de base sur votre compte.",
        tone: "info",
      });
      return;
    }
    setPaymentSubmitted(false);
    setPhone("");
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
    const result = await upgradeToPremium(cleaned, operator);
    setIsProcessing(false);

    if (!result.ok) {
      toast({
        title: "Échec du paiement",
        description: result.error,
        tone: "warning",
      });
      return;
    }

    setPaymentSubmitted(true);
    toast({
      title: "Paiement validé avec succès !",
      description: `Votre formule Premium est désormais active via ${operator}.`,
      tone: "success",
    });
  }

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
                    <IslandButton
                      variant={plan.featured ? "secondary" : "primary"}
                      size="lg"
                      className="w-full"
                      icon={ChevronRight}
                      onClick={() => handleSelectPlan(plan)}
                    >
                      {plan.monthlyPrice === 0 ? "Formule active" : "Activer"}
                    </IslandButton>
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
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.25, ease: EASE_FLUID }}
                        className="overflow-hidden"
                      >
                        <p className="border-t border-border-subtle/70 px-5 py-4 text-xs leading-relaxed text-petrol/70 md:text-sm">
                          {item.a}
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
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
            Paiement sécurisé Mobile Money · Activation instantanée
            <br />
            EDUMENTORYA ONE
          </p>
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
                      <Smartphone className="h-3 w-3" /> Mobile Money Bénin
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

                {!paymentSubmitted ? (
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

                    <div className="flex items-start gap-2 rounded-xl bg-secondary/[0.07] p-3 text-[11px] leading-relaxed text-petrol/75">
                      <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-secondary" />
                      <span>
                        Aperçu d’interface : la validation réelle nécessite la connexion à
                        l’agrégateur Mobile Money (FedaPay / Kkiapay).
                      </span>
                    </div>

                    <IslandButton
                      type="submit"
                      variant="secondary"
                      className="w-full"
                      icon={ChevronRight}
                      isLoading={isProcessing}
                    >
                      {isProcessing ? "Initialisation…" : "Confirmer la demande"}
                    </IslandButton>
                  </form>
                ) : (
                  <div className="mt-6 space-y-5 text-center">
                    <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
                      <CheckCircle2 className="h-7 w-7" />
                    </span>
                    <div>
                      <h3 className="font-poppins text-lg font-bold text-petrol">
                        Demande prête sur {operator}
                      </h3>
                      <p className="mt-1.5 text-xs leading-relaxed text-petrol/65">
                        Le flux client est validé pour le numéro{" "}
                        <span className="font-mono font-bold text-petrol">{phone}</span>. Dès que
                        le webhook FedaPay/Kkiapay sera connecté, votre compte passera en Premium
                        automatiquement.
                      </p>
                    </div>
                    <IslandButton className="w-full" onClick={() => setCheckoutPlan(null)}>
                      Fermer
                    </IslandButton>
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
