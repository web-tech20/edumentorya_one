"use client";

import React, { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  BookOpen,
  Brain,
  Check,
  CheckCheck,
  ClipboardCheck,
  GraduationCap,
  Library,
  Compass,
  Zap,
} from "lucide-react";
import { Logo } from "@/components/ui/Logo";
import { DoubleBezelContainer } from "@/components/ui/DoubleBezelContainer";
import {
  AmbientOrbs,
  AnimatedProgressBar,
  AnimatedScoreRing,
  EASE_FLUID,
  FloatingElement,
  RevealBlock,
  ScrollProgressBar,
  SPRING_SNAPPY,
  StaggerGroup,
  StaggerItem,
} from "@/components/ui/MotionPrimitives";
import { cn } from "@/lib/utils";

type PreviewTab = "mentor" | "correction" | "annales";

const previewTabs: { id: PreviewTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: "mentor", label: "Mentor IA", icon: Brain },
  { id: "correction", label: "Correction OCR", icon: ClipboardCheck },
  { id: "annales", label: "Annales", icon: Library },
];

const steps = [
  {
    num: "01",
    title: "Importez ou questionnez",
    desc: "Posez une notion difficile au mentor ou prenez en photo votre copie manuscrite.",
  },
  {
    num: "02",
    title: "Comprenez chaque étape",
    desc: "Obtenez une démonstration structurée, les erreurs pointées et les pistes méthodologiques.",
  },
  {
    num: "03",
    title: "Validez sur les annales",
    desc: "Entraînez-vous sur les sujets UAC, EPAC, ENEAM et BAC avec corrigés guidés.",
  },
];

export default function LandingPage() {
  const [activeTab, setActiveTab] = useState<PreviewTab>("mentor");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="min-h-[100dvh] bg-surface-canvas text-petrol">
      <ScrollProgressBar />
      <a
        href="#contenu"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[120] focus:rounded-full focus:bg-primary focus:px-4 focus:py-2 focus:text-xs focus:font-bold focus:text-white"
      >
        Aller au contenu
      </a>

      {/* Floating Island Header */}
      <div className="sticky top-4 z-50 mx-auto max-w-6xl px-4">
        <header className="flex items-center justify-between rounded-full border border-border-subtle/80 bg-surface-base/80 px-4 py-2.5 shadow-level-2 backdrop-blur-xl md:px-6">
          <Link href="/landing" className="rounded-full focus-visible:ring-offset-0">
            <div className="sm:hidden">
              <Logo size="sm" />
            </div>
            <div className="hidden sm:block">
              <Logo size="sm" />
            </div>
          </Link>

          <nav aria-label="Sections de la page" className="hidden items-center gap-7 text-xs font-semibold text-petrol/75 md:flex">
            <a href="#moteurs" className="transition-colors hover:text-primary">
              Fonctionnalités
            </a>
            <a href="#methode" className="transition-colors hover:text-primary">
              Méthode
            </a>
            <a href="#tarifs" className="transition-colors hover:text-primary">
              Formules
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <Link
              href="/auth/login"
              className="hidden min-h-10 items-center gap-2 rounded-full border border-border-subtle bg-surface-canvas/70 px-4 text-xs font-bold text-petrol transition hover:border-primary/40 hover:text-primary sm:inline-flex"
            >
              Connexion
            </Link>
            <Link
              href="/auth/signup"
              className="hidden min-h-10 items-center gap-2 rounded-full bg-primary px-4 text-xs font-bold text-white shadow-level-1 transition hover:bg-primary-dark sm:inline-flex"
            >
              Commencer <ArrowRight className="h-3.5 w-3.5" />
            </Link>

            {/* Mobile Hamburger Morph */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? "Fermer le menu" : "Ouvrir le menu"}
              className="flex h-9 w-9 flex-col items-center justify-center gap-1.5 rounded-full border border-border-subtle bg-surface-canvas/80 md:hidden"
            >
              <span
                className={cn(
                  "block h-0.5 w-4 rounded-full bg-petrol transition-transform duration-300 ease-apple",
                  mobileMenuOpen && "translate-y-[4px] rotate-45"
                )}
              />
              <span
                className={cn(
                  "block h-0.5 w-4 rounded-full bg-petrol transition-transform duration-300 ease-apple",
                  mobileMenuOpen && "-translate-y-[4px] -rotate-45"
                )}
              />
            </button>
          </div>
        </header>

        {/* Full-bleed Glass Mobile Menu */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, y: -12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.98 }}
              transition={SPRING_SNAPPY}
              className="mt-3 rounded-3xl border border-border-subtle bg-surface-base/95 p-6 shadow-level-3 backdrop-blur-2xl md:hidden"
            >
              <nav className="flex flex-col gap-4 text-base font-bold text-petrol">
                {[
                  { label: "Fonctionnalités", href: "#moteurs" },
                  { label: "Méthode en 3 étapes", href: "#methode" },
                  { label: "Formules & Mobile Money", href: "#tarifs" },
                ].map((link, idx) => (
                  <motion.a
                    key={link.href}
                    href={link.href}
                    onClick={() => setMobileMenuOpen(false)}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.05 * idx, duration: 0.35, ease: EASE_FLUID }}
                    className="rounded-xl px-2 py-1.5 hover:bg-surface-canvas"
                  >
                    {link.label}
                  </motion.a>
                ))}
              </nav>
              <div className="mt-6 grid grid-cols-2 gap-3 border-t border-border-subtle pt-5">
                <Link
                  href="/auth/login"
                  className="inline-flex min-h-11 items-center justify-center rounded-full border border-border-subtle text-xs font-bold text-petrol"
                >
                  Connexion
                </Link>
                <Link
                  href="/auth/signup"
                  className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full bg-primary text-xs font-bold text-white"
                >
                  S’inscrire <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <main id="contenu">
        {/* Hero Editorial Split */}
        <section className="relative isolate overflow-hidden pt-10 pb-20 md:pt-16 md:pb-28">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 -z-10 bg-mesh-radial opacity-90"
          />
          <AmbientOrbs className="-z-10" />
          <div className="mx-auto grid w-full min-w-0 max-w-7xl grid-cols-1 items-center gap-12 px-5 md:px-10 lg:grid-cols-[1.08fr_0.92fr]">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, ease: EASE_FLUID }}
              className="min-w-0"
            >
              <div className="inline-flex max-w-full items-start gap-2 rounded-full border border-primary/20 bg-primary/[0.06] px-3.5 py-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-primary sm:text-[11px]">
                <GraduationCap className="mt-0.5 h-3.5 w-3.5 shrink-0 text-secondary" />
                <span className="min-w-0 whitespace-normal">Conçu pour les étudiants du Bénin</span>
              </div>

              <h1 className="mt-6 font-poppins text-4xl font-bold leading-[1.06] tracking-tight text-petrol sm:text-5xl lg:text-6xl">
                De la question à la{" "}
                <span className="bg-signature-gradient bg-clip-text text-transparent">
                  maîtrise académique.
                </span>
              </h1>

              <p className="mt-6 max-w-xl text-base leading-relaxed text-petrol/70 md:text-lg">
                Un mentor IA disponible 24/7 pour décrypter vos cours, corriger vos devoirs par photo
                et vous entraîner sur les vraies annales de l’UAC, l’EPAC, l’ENEAM et du BAC.
              </p>

              <div className="mt-8 flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center">
                <Link
                  href="/auth/signup"
                  className="group inline-flex min-h-12 w-full items-center justify-center gap-3 rounded-full bg-primary px-4 py-3 text-xs font-bold uppercase tracking-widest text-white shadow-level-2 transition-all duration-300 ease-apple hover:scale-[1.02] hover:bg-primary-dark active:scale-[0.98] sm:w-auto sm:px-6"
                >
                  Créer mon compte gratuit
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/15 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-[1px]">
                    <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </Link>

                <Link
                  href="/auth/login"
                  className="inline-flex min-h-12 w-full items-center justify-center rounded-full border border-border-subtle bg-surface-base px-4 py-3 text-xs font-bold uppercase tracking-widest text-petrol transition-colors hover:border-primary/40 hover:text-primary sm:w-auto sm:px-6"
                >
                  J’ai déjà un compte
                </Link>
              </div>

              <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-2.5 border-t border-border-subtle/80 pt-6 text-xs font-semibold text-petrol/60">
                <span className="inline-flex items-center gap-2">
                  <CheckCheck className="h-4 w-4 text-primary" /> UAC · EPAC · ENEAM · BAC
                </span>
                <span className="tabular-nums">À partir de 0 FCFA</span>
                <span>Paiement MTN & Moov Money</span>
              </div>
            </motion.div>

            {/* Interactive Live Product Preview */}
            <motion.div
              initial={{ opacity: 0, y: 24, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.8, delay: 0.12, ease: EASE_FLUID }}
              className="min-w-0"
            >
              <FloatingElement className="w-full min-w-0" distance={8} duration={5.2}>
              <DoubleBezelContainer
                interactive
                outerClassName="w-full min-w-0"
                className="min-w-0 p-4 sm:p-5 md:p-6"
              >
                <div className="flex flex-wrap items-center justify-center gap-2 border-b border-border-subtle pb-4 sm:justify-between">
                  <div className="flex w-full min-w-0 max-w-full items-center gap-1 overflow-x-auto rounded-full bg-surface-canvas p-1 scrollbar-hide sm:w-auto">
                    {previewTabs.map((tab) => {
                      const active = activeTab === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setActiveTab(tab.id)}
                          className={cn(
                            "relative flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-[11px] font-bold transition-colors",
                            active ? "text-white" : "text-petrol/60 hover:text-petrol"
                          )}
                        >
                          {active && (
                            <motion.span
                              layoutId="landingPreviewTab"
                              transition={SPRING_SNAPPY}
                              className="absolute inset-0 rounded-full bg-primary"
                            />
                          )}
                          <tab.icon className="relative z-10 h-3.5 w-3.5" />
                          <span className="relative z-10">{tab.label}</span>
                        </button>
                      );
                    })}
                  </div>
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-widest text-secondary">
                    <Compass className="h-3.5 w-3.5" /> Aperçu direct
                  </span>
                </div>

                <div className="mt-5 min-h-[270px]">
                  <AnimatePresence mode="wait">
                    {activeTab === "mentor" && (
                      <motion.div
                        key="mentor"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }}
                        transition={{ duration: 0.3, ease: EASE_FLUID }}
                        className="space-y-4"
                      >
                        <div className="ml-auto max-w-[85%] rounded-2xl rounded-tr-sm bg-primary px-4 py-3 text-xs leading-relaxed text-white">
                          Je bloque sur l’orthonormalisation de Gram-Schmidt pour une base (v1, v2).
                        </div>
                        <div className="rounded-2xl rounded-tl-sm border border-border-subtle bg-surface-canvas/70 p-4 text-xs leading-relaxed text-petrol">
                          <p className="font-bold text-primary">Méthode étape par étape :</p>
                          <div className="mt-2.5 space-y-2 font-mono text-[11px] text-petrol/80">
                            <p className="rounded-lg bg-surface-base px-3 py-2">
                              1. u₁ = v₁ / ‖v₁‖
                            </p>
                            <p className="rounded-lg bg-surface-base px-3 py-2">
                              2. w₂ = v₂ − ⟨v₂, u₁⟩u₁ puis u₂ = w₂ / ‖w₂‖
                            </p>
                          </div>
                          <div className="mt-3 flex flex-wrap gap-1.5">
                            {["Exemple chiffré", "Exercice type FAST", "Vérifier mon calcul"].map(
                              (chip) => (
                                <span
                                  key={chip}
                                  className="rounded-full border border-secondary/20 bg-secondary/10 px-2.5 py-1 text-[10px] font-bold text-secondary"
                                >
                                  {chip}
                                </span>
                              )
                            )}
                          </div>
                        </div>
                      </motion.div>
                    )}

                    {activeTab === "correction" && (
                      <motion.div
                        key="correction"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }}
                        transition={{ duration: 0.3, ease: EASE_FLUID }}
                        className="flex flex-col items-center gap-5 sm:flex-row"
                      >
                        <div className="shrink-0">
                          <AnimatedScoreRing score={16.5} size={132} />
                        </div>
                        <div className="w-full space-y-3">
                          <div className="rounded-xl border border-emerald-500/20 bg-emerald-50 p-3 text-xs text-emerald-900">
                            <p className="font-bold">Points forts identifiés</p>
                            <p className="mt-1 opacity-85">
                              Démonstration rigoureuse sur la convergence de la suite.
                            </p>
                          </div>
                          <div className="space-y-2">
                            <div className="flex justify-between text-[11px] font-bold">
                              <span>Rigueur méthodologique</span>
                              <span className="tabular-nums text-primary">90%</span>
                            </div>
                            <AnimatedProgressBar value={90} barClassName="bg-primary" />
                          </div>
                        </div>
                      </motion.div>
                    )}

                    {activeTab === "annales" && (
                      <motion.div
                        key="annales"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }}
                        transition={{ duration: 0.3, ease: EASE_FLUID }}
                        className="space-y-3"
                      >
                        {[
                          {
                            title: "Algèbre Linéaire — Partiel S3",
                            meta: "UAC / FAST · 2024 · MAT101",
                            badge: "Premium",
                          },
                          {
                            title: "Algorithmique & Graphes",
                            meta: "EPAC · 2023 · INFO202",
                            badge: "500 FCFA",
                          },
                          {
                            title: "Physique Ondulatoire — TD Corrigé",
                            meta: "UAC / FAST · 2024 · PHY201",
                            badge: "Gratuit",
                          },
                        ].map((exam) => (
                          <div
                            key={exam.title}
                            className="flex items-center justify-between gap-3 rounded-2xl border border-border-subtle bg-surface-canvas/70 px-4 py-3"
                          >
                            <div className="min-w-0">
                              <p className="truncate text-xs font-bold text-petrol">{exam.title}</p>
                              <p className="mt-0.5 font-mono text-[10px] text-petrol/55">{exam.meta}</p>
                            </div>
                            <span className="shrink-0 rounded-full bg-primary/10 px-2.5 py-1 text-[10px] font-bold text-primary">
                              {exam.badge}
                            </span>
                          </div>
                        ))}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </DoubleBezelContainer>
              </FloatingElement>
            </motion.div>
          </div>
        </section>

        {/* Asymmetrical Bento Features */}
        <section id="moteurs" className="mx-auto max-w-7xl px-5 py-20 md:px-10 md:py-28">
          <RevealBlock className="mb-12 flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-secondary">
                Votre espace tout-en-un
              </p>
              <h2 className="mt-2 font-poppins text-3xl font-bold tracking-tight text-petrol md:text-4xl">
                Trois moteurs pour vos examens.
              </h2>
            </div>
            <p className="max-w-md text-sm leading-relaxed text-petrol/65">
              Pensé pour réduire la charge mentale avant les partiels et structurer vos révisions au quotidien.
            </p>
          </RevealBlock>

          <StaggerGroup className="grid gap-6 lg:grid-cols-12">
            <StaggerItem className="lg:col-span-7">
              <DoubleBezelContainer interactive className="flex h-full flex-col justify-between p-7 md:p-9">
                <div>
                  <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-secondary/10 text-secondary">
                    <Brain className="h-6 w-6" />
                  </span>
                  <h3 className="mt-6 font-poppins text-2xl font-bold text-petrol">
                    Mentorat IA Socratique
                  </h3>
                  <p className="mt-3 max-w-lg text-sm leading-relaxed text-petrol/65">
                    Ne vous contentez plus de recopier une réponse. Demandez des indices progressifs,
                    des exemples chiffrés et des démonstrations adaptées à votre niveau universitaire.
                  </p>
                </div>
                <div className="mt-8 flex flex-wrap gap-2">
                  {["Démonstrations pas à pas", "Exercices générés sur mesure", "Disponible 24h/24"].map(
                    (tag) => (
                      <span
                        key={tag}
                        className="rounded-full border border-border-subtle bg-surface-canvas px-3 py-1.5 text-[11px] font-semibold text-petrol/75"
                      >
                        {tag}
                      </span>
                    )
                  )}
                </div>
              </DoubleBezelContainer>
            </StaggerItem>

            <StaggerItem className="lg:col-span-5">
              <DoubleBezelContainer interactive className="flex h-full flex-col justify-between p-7 md:p-9">
                <div>
                  <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                    <ClipboardCheck className="h-6 w-6" />
                  </span>
                  <h3 className="mt-6 font-poppins text-2xl font-bold text-petrol">
                    Correction OCR de copies
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-petrol/65">
                    Importez une photo ou un PDF de votre devoir. Repérez vos erreurs de signe,
                    améliorez votre rédaction et obtenez une note formative estimée.
                  </p>
                </div>
                <div className="mt-8 rounded-2xl bg-surface-canvas p-4">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span>Précision méthodologique</span>
                    <span className="tabular-nums text-primary">16,5 / 20</span>
                  </div>
                  <div className="mt-2.5">
                    <AnimatedProgressBar value={82.5} barClassName="bg-signature-gradient" />
                  </div>
                </div>
              </DoubleBezelContainer>
            </StaggerItem>

            <StaggerItem className="lg:col-span-12">
              <DoubleBezelContainer interactive className="p-7 md:p-9">
                <div className="grid items-center gap-6 md:grid-cols-[1fr_auto]">
                  <div className="flex items-start gap-4">
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-tertiary/10 text-tertiary">
                      <BookOpen className="h-6 w-6" />
                    </span>
                    <div>
                      <h3 className="font-poppins text-xl font-bold text-petrol md:text-2xl">
                        Bibliothèque d’Annales Universitaires
                      </h3>
                      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-petrol/65">
                        Épreuves passées et TD corrigés de l’UAC (FAST, FASEG, FADESP), de l’EPAC,
                        de l’ENEAM et du BAC béninois, classés par code matière et année.
                      </p>
                    </div>
                  </div>
                  <Link
                    href="/auth/signup"
                    className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-full border border-primary/25 bg-primary/[0.06] px-5 text-xs font-bold uppercase tracking-widest text-primary transition hover:bg-primary hover:text-white"
                  >
                    Explorer le catalogue <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </DoubleBezelContainer>
            </StaggerItem>
          </StaggerGroup>
        </section>

        {/* 3-Step Workflow */}
        <section id="methode" className="border-y border-border-subtle bg-surface-base/60 py-20 md:py-24">
          <div className="mx-auto max-w-7xl px-5 md:px-10">
            <RevealBlock className="max-w-2xl">
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-secondary">
                Méthodologie
              </p>
              <h2 className="mt-2 font-poppins text-3xl font-bold tracking-tight text-petrol md:text-4xl">
                Un rythme pensé pour réussir sans s’éparpiller.
              </h2>
            </RevealBlock>

            <StaggerGroup className="mt-12 grid gap-6 md:grid-cols-3">
              {steps.map((s) => (
                <StaggerItem key={s.num}>
                  <div className="relative h-full rounded-3xl border border-border-subtle bg-surface-base p-7 shadow-level-1">
                    <span className="font-mono text-xs font-bold tracking-widest text-secondary">
                      ÉTAPE {s.num}
                    </span>
                    <h3 className="mt-3 font-poppins text-xl font-bold text-petrol">{s.title}</h3>
                    <p className="mt-2.5 text-sm leading-relaxed text-petrol/65">{s.desc}</p>
                  </div>
                </StaggerItem>
              ))}
            </StaggerGroup>
          </div>
        </section>

        {/* Pricing Preview */}
        <section id="tarifs" className="mx-auto max-w-7xl px-5 py-20 md:px-10 md:py-28">
          <RevealBlock className="mx-auto max-w-2xl text-center">
            <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3.5 py-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-primary">
              <Zap className="h-3.5 w-3.5" /> Tarifs accessibles au Bénin
            </div>
            <h2 className="mt-4 font-poppins text-3xl font-bold tracking-tight text-petrol md:text-4xl">
              Commencez gratuitement, évoluez selon vos examens.
            </h2>
          </RevealBlock>

          <StaggerGroup className="mt-12 grid gap-6 md:grid-cols-3">
            {[
              {
                name: "Gratuit",
                price: "0 FCFA",
                period: "Pour démarrer",
                items: ["Explications de cours ciblées", "Accès aux annales gratuites", "Suivi de progression"],
                featured: false,
              },
              {
                name: "Premium",
                price: "1 000 FCFA",
                period: "Par mois",
                items: [
                  "Mentorat IA illimité 24/7",
                  "Correction OCR de copies Photo & PDF",
                  "Toutes les annales & corrigés UAC/EPAC",
                ],
                featured: true,
              },
              {
                name: "Pass Flash 48H",
                price: "500 FCFA",
                period: "48 Heures",
                items: ["Accès total aux annales pendant 48h", "5 téléchargements d'épreuves au choix", "Corrigés détaillés pas à pas"],
                featured: false,
              },
            ].map((tier) => (
              <StaggerItem key={tier.name}>
                <DoubleBezelContainer
                  interactive
                  outerClassName={cn("h-full", tier.featured && "ring-2 ring-primary/30")}
                  className="flex h-full flex-col justify-between p-7"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <h3 className="font-poppins text-xl font-bold text-petrol">{tier.name}</h3>
                      {tier.featured && (
                        <span className="rounded-full bg-signature-gradient px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-white">
                          Recommandé
                        </span>
                      )}
                    </div>
                    <p className="mt-4 font-poppins text-3xl font-bold text-primary tabular-nums">
                      {tier.price}
                    </p>
                    <p className="mt-1 text-xs font-medium text-petrol/55">{tier.period}</p>

                    <ul className="mt-6 space-y-3 border-t border-border-subtle pt-5">
                      {tier.items.map((feat) => (
                        <li key={feat} className="flex items-start gap-2.5 text-xs font-semibold text-petrol/75">
                          <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <Link
                    href="/auth/signup"
                    className={cn(
                      "mt-8 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full text-xs font-bold uppercase tracking-widest transition",
                      tier.featured
                        ? "bg-signature-gradient text-white shadow-ai-glow hover:brightness-105"
                        : "border border-border-subtle bg-surface-canvas text-petrol hover:border-primary/40 hover:text-primary"
                    )}
                  >
                    Choisir {tier.name} <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </DoubleBezelContainer>
              </StaggerItem>
            ))}
          </StaggerGroup>
        </section>
      </main>

      <footer className="border-t border-border-subtle bg-surface-base">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-5 py-8 text-xs text-petrol/60 sm:flex-row sm:items-center sm:justify-between md:px-10">
          <div className="flex items-center gap-3">
            <Logo size="sm" />
          </div>
          <p>Un étudiant · Un mentor IA · Un chemin vers la réussite.</p>
          <div className="flex items-center gap-4 font-semibold">
            <Link href="/privacy" className="hover:text-primary transition">Confidentialité</Link>
            <span>·</span>
            <Link href="/terms" className="hover:text-primary transition">Conditions d'utilisation</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}