"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowDownRight,
  ArrowRight,
  BookOpen,
  Brain,
  CheckCircle2,
  ClipboardCheck,
  Clock3,
  FileText,
  Library,
  Pause,
  Pencil,
  Play,
  RotateCcw,
  Award,
  Timer,
  TrendingUp,
} from "lucide-react";
import { PageTransition } from "@/components/ui/PageTransition";
import { DoubleBezelContainer } from "@/components/ui/DoubleBezelContainer";
import { AcademicProfileModal } from "@/components/ui/AcademicProfileModal";
import {
  AnimatedNumber,
  AnimatedProgressBar,
  EASE_FLUID,
  SPRING_SNAPPY,
  StaggerGroup,
  StaggerItem,
} from "@/components/ui/MotionPrimitives";
import type { AcademicProfileData } from "@/app/actions/profile";
import { cn } from "@/lib/utils";

interface ProgressRow {
  course_code: string;
  course_name: string;
  mastery_pct: number;
}

interface ActivityRow {
  id: string;
  activity_type: "mentor" | "correction" | "exam";
  title: string;
  detail: string;
  score: number | null;
  formattedDate: string;
}

interface DashboardClientProps {
  profile: AcademicProfileData | null;
  progress: ProgressRow[];
  activities: ActivityRow[];
  hasLoadError: boolean;
}

const activityIcons = {
  mentor: Brain,
  correction: CheckCircle2,
  exam: FileText,
};

export function DashboardClient({
  profile,
  progress,
  activities,
  hasLoadError,
}: DashboardClientProps) {
  const [profileModalOpen, setProfileModalOpen] = useState(false);

  // Study Focus Timer (Pomodoro)
  const [focusMinutes, setFocusMinutes] = useState<15 | 25 | 45>(25);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [timerRunning, setTimerRunning] = useState(false);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  function selectFocusPreset(mins: 15 | 25 | 45) {
    setTimerRunning(false);
    setFocusMinutes(mins);
    setSecondsLeft(mins * 60);
  }

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const ss = String(secondsLeft % 60).padStart(2, "0");
  const timerProgress = Math.round(((focusMinutes * 60 - secondsLeft) / (focusMinutes * 60)) * 100);

  const displayName = profile?.display_name?.trim() || "Étudiant";
  const academicDetails = [profile?.study_level, profile?.program, profile?.university]
    .filter((value): value is string => Boolean(value?.trim()))
    .join(" · ");
  const isPremium = profile?.subscription_tier === "premium";

  const avgMastery =
    progress.length > 0
      ? Math.round(progress.reduce((acc, item) => acc + item.mastery_pct, 0) / progress.length)
      : 0;

  return (
    <PageTransition>
      <div className="mx-auto max-w-7xl space-y-8 pb-8">
        {/* Header */}
        <header className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.18em] text-secondary">
              Votre espace d’étude
            </p>
            <h1 className="font-poppins text-3xl font-bold leading-tight tracking-tight text-petrol md:text-4xl">
              Bonjour, {displayName}
            </h1>
            <div className="mt-2.5 flex flex-wrap items-center gap-2.5">
              <p className="text-sm text-petrol/65">
                {academicDetails || "Profil académique non encore renseigné."}
              </p>
              <button
                type="button"
                onClick={() => setProfileModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-full border border-border-subtle bg-surface-base px-3 py-1 text-[11px] font-bold text-primary transition hover:border-primary/40 hover:bg-primary/[0.06]"
              >
                <Pencil className="h-3 w-3" />
                {academicDetails ? "Modifier" : "Compléter mon profil"}
              </button>
              <Link
                href="/profil"
                className="inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold text-petrol/55 transition hover:bg-surface-base hover:text-primary"
              >
                Paramètres du compte
              </Link>
            </div>
          </div>

          <Link href="/formules" className="w-full sm:w-auto sm:self-auto">
            <DoubleBezelContainer
              interactive
              outerClassName="rounded-2xl p-1"
              className="flex items-center gap-3 rounded-[14px] px-4 py-2.5"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-secondary/10 text-secondary">
                <Award className="h-4 w-4" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-petrol">
                  Formule {isPremium ? "Premium" : "Gratuite"}
                </p>
                <p className="mt-0.5 truncate text-[11px] text-petrol/55">
                  {isPremium ? "Votre abonnement est actif" : "Passer à Premium · 1 000 FCFA"}
                </p>
              </div>
              {isPremium ? (
                <span aria-label="Abonnement actif" className="ml-2 h-2 w-2 shrink-0 rounded-full bg-primary" />
              ) : (
                <ArrowRight className="ml-1 h-3.5 w-3.5 shrink-0 text-petrol/40" />
              )}
            </DoubleBezelContainer>
          </Link>
        </header>

        {hasLoadError && (
          <p
            role="status"
            className="rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-petrol"
          >
            Certaines données n’ont pas pu être chargées. Réessayez dans quelques instants.
          </p>
        )}

        {/* Hero Banner */}
        <motion.section
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, ease: EASE_FLUID }}
          className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#195E65] via-[#216970] to-[#3B5B6B] p-6 text-white shadow-level-2 md:p-10"
        >
          <div className="relative z-10 grid gap-8 md:grid-cols-[1fr_auto] md:items-center">
            <div className="max-w-2xl">
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-[#B8E5D8]">
                <span className="h-2 w-2 animate-pulse rounded-full bg-[#A5D8C2]" /> Votre prochaine étape
              </div>
              <h2 className="max-w-xl font-poppins text-2xl font-bold leading-tight md:text-3xl">
                Transformez vos révisions en progrès mesurables.
              </h2>
              <p className="mt-3 max-w-lg text-sm leading-6 text-white/75">
                Posez une question au mentor, reprenez un exercice ou faites corriger votre devoir.
              </p>
              <div className="mt-7 flex flex-col gap-3 sm:flex-row">
                <Link
                  href="/mentor"
                  className="group inline-flex min-h-12 items-center justify-center gap-3 rounded-full bg-white px-6 text-xs font-bold uppercase tracking-widest text-[#00464C] transition hover:scale-[1.015] hover:bg-[#E9F3F1] active:scale-[0.98]"
                >
                  <Brain className="h-4 w-4" /> Ouvrir le mentor
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </Link>
                <Link
                  href="/corrections"
                  className="inline-flex min-h-12 items-center justify-center gap-2.5 rounded-full border border-white/30 px-6 text-xs font-bold uppercase tracking-widest text-white transition hover:bg-white/10"
                >
                  <ClipboardCheck className="h-4 w-4" /> Corriger un devoir
                </Link>
              </div>
            </div>

            <div className="hidden min-w-52 border-l border-white/15 pl-8 md:block">
              <p className="text-[11px] font-bold uppercase tracking-widest text-white/65">
                Votre suivi
              </p>
              <p className="mt-2 font-poppins text-4xl font-bold tabular-nums">
                <AnimatedNumber value={progress.length} />
                <span className="ml-2 text-base font-medium text-white/65">
                  {progress.length > 1 ? "matières" : "matière"}
                </span>
              </p>
              <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-[#B8E5D8] tabular-nums">
                <TrendingUp className="h-3.5 w-3.5" />
                {progress.length > 0 ? `Moyenne : ${avgMastery}%` : "Suivi prêt à démarrer"}
              </p>
            </div>
          </div>

          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-16 -top-28 h-72 w-72 rounded-full border border-white/10"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-2 -top-14 h-52 w-52 rounded-full border border-white/10"
          />
        </motion.section>

        {/* Quick Actions */}
        <section aria-label="Actions rapides">
          <StaggerGroup className="grid gap-4 sm:grid-cols-3">
            {[
              {
                title: "Poser une question",
                subtitle: "Explication pas à pas",
                href: "/mentor",
                icon: Brain,
                tone: "text-secondary bg-secondary/10",
              },
              {
                title: "Corriger un devoir",
                subtitle: "Photo ou document PDF",
                href: "/corrections",
                icon: ClipboardCheck,
                tone: "text-primary bg-primary/10",
              },
              {
                title: "Consulter les annales",
                subtitle: "UAC, EPAC, ENEAM…",
                href: "/archives",
                icon: Library,
                tone: "text-tertiary bg-tertiary/10",
              },
            ].map(({ title, subtitle, href, icon: Icon, tone }) => (
              <StaggerItem key={title}>
                <Link href={href} className="block rounded-[2rem] focus-visible:ring-offset-0">
                  <DoubleBezelContainer interactive className="flex items-center gap-4 p-4 md:p-5">
                    <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${tone}`}>
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-bold text-petrol">{title}</span>
                      <span className="mt-0.5 block text-xs text-petrol/55">{subtitle}</span>
                    </span>
                    <ArrowRight className="h-4 w-4 shrink-0 text-petrol/35 transition-transform duration-300 ease-apple group-hover/bezel:translate-x-1 group-hover/bezel:text-primary" />
                  </DoubleBezelContainer>
                </Link>
              </StaggerItem>
            ))}
          </StaggerGroup>
        </section>

        {/* Main Bento Grid: Progress, Activity & Focus Timer */}
        <div className="grid gap-6 lg:grid-cols-12">
          <section className="lg:col-span-5">
            <DoubleBezelContainer className="h-full p-5 md:p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="font-poppins text-lg font-bold text-petrol">
                    Progression par matière
                  </h2>
                  <p className="mt-1 text-xs text-petrol/55">
                    Votre maîtrise sur les unités d’enseignement
                  </p>
                </div>
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <TrendingUp className="h-4 w-4" />
                </span>
              </div>

              {progress.length > 0 ? (
                <div className="mt-6 space-y-5">
                  {progress.map((course, index) => (
                    <div key={course.course_code}>
                      <div className="mb-2 flex items-baseline justify-between gap-3">
                        <div className="min-w-0 truncate">
                          <span className="text-sm font-semibold text-petrol">
                            {course.course_name}
                          </span>
                          <span className="ml-2 font-mono text-[11px] text-petrol/45">
                            {course.course_code}
                          </span>
                        </div>
                        <span className="text-sm font-bold text-petrol tabular-nums">
                          {course.mastery_pct}%
                        </span>
                      </div>
                      <AnimatedProgressBar
                        value={course.mastery_pct}
                        delay={0.08 * index}
                        barClassName={["bg-primary", "bg-secondary", "bg-tertiary"][index % 3]}
                      />
                    </div>
                  ))}
                </div>
              ) : (
                <div className="mt-6 rounded-2xl border border-dashed border-border-subtle bg-surface-canvas/60 p-5 text-center">
                  <p className="text-sm font-semibold text-petrol">Aucune matière suivie</p>
                  <p className="mt-1.5 text-xs leading-relaxed text-petrol/60">
                    Démarrez une séance avec le Mentor IA pour voir votre courbe de maîtrise évoluer.
                  </p>
                  <Link
                    href="/mentor"
                    className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-[11px] font-bold uppercase tracking-widest text-white transition hover:bg-primary-dark"
                  >
                    Démarrer <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              )}
            </DoubleBezelContainer>
          </section>

          <section className="lg:col-span-4">
            <DoubleBezelContainer className="h-full p-5 md:p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="font-poppins text-lg font-bold text-petrol">Activité récente</h2>
                  <p className="mt-1 text-xs text-petrol/55">Vos séances et corrections</p>
                </div>
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-surface-canvas text-petrol/60">
                  <Clock3 className="h-4 w-4" />
                </span>
              </div>

              {activities.length > 0 ? (
                <div className="mt-5 divide-y divide-border-subtle">
                  {activities.map((activity) => {
                    const Icon = activityIcons[activity.activity_type];
                    return (
                      <div
                        key={activity.id}
                        className="flex items-center gap-3 py-3.5 first:pt-0 last:pb-0"
                      >
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-surface-canvas text-primary">
                          <Icon className="h-4 w-4" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-petrol">
                            {activity.title}
                          </p>
                          <p className="mt-0.5 truncate text-xs text-petrol/55">
                            {activity.detail || activity.formattedDate}
                          </p>
                        </div>
                        {activity.score !== null ? (
                          <span className="whitespace-nowrap rounded-lg bg-primary/10 px-2.5 py-1 font-mono text-xs font-bold text-primary tabular-nums">
                            {activity.score}/20
                          </span>
                        ) : (
                          <ArrowDownRight className="h-4 w-4 shrink-0 text-petrol/45" />
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="mt-6 rounded-2xl border border-dashed border-border-subtle bg-surface-canvas/60 p-5 text-center">
                  <p className="text-sm font-semibold text-petrol">Aucune activité récente</p>
                  <p className="mt-1.5 text-xs leading-relaxed text-petrol/60">
                    Importez une copie ou travaillez une annale pour enregistrer vos résultats ici.
                  </p>
                  <Link
                    href="/corrections"
                    className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-border-subtle bg-surface-base px-4 py-2 text-[11px] font-bold uppercase tracking-widest text-petrol transition hover:border-primary/40 hover:text-primary"
                  >
                    Corriger un devoir <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              )}
            </DoubleBezelContainer>
          </section>

          {/* Study Focus Timer Widget */}
          <section className="lg:col-span-3">
            <DoubleBezelContainer className="flex h-full flex-col justify-between p-5 md:p-6">
              <div>
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-secondary">
                    <Timer className="h-3.5 w-3.5" /> Mode Focus
                  </span>
                  <div className="flex gap-1">
                    {([15, 25, 45] as const).map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => selectFocusPreset(preset)}
                        className={cn(
                          "rounded-full px-2 py-0.5 font-mono text-[10px] font-bold transition",
                          focusMinutes === preset
                            ? "bg-primary text-white"
                            : "bg-surface-canvas text-petrol/55 hover:text-petrol"
                        )}
                      >
                        {preset}m
                      </button>
                    ))}
                  </div>
                </div>

                <div className="my-6 text-center">
                  <p className="font-mono text-4xl font-bold tracking-tight text-petrol tabular-nums">
                    {mm}:{ss}
                  </p>
                  <p className="mt-1.5 text-[11px] font-medium text-petrol/55">
                    {timerRunning
                      ? "Session en cours — restez concentré"
                      : secondsLeft === 0
                        ? "Session terminée ! Prenez 5 min de pause."
                        : "Minuteur de révision sans distraction"}
                  </p>
                  <div className="mt-4">
                    <AnimatedProgressBar value={timerProgress} barClassName="bg-secondary" />
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.96 }}
                  transition={SPRING_SNAPPY}
                  onClick={() => setTimerRunning((r) => !r)}
                  className="flex min-h-10 flex-1 items-center justify-center gap-2 rounded-full bg-primary px-4 text-xs font-bold uppercase tracking-widest text-white transition hover:bg-primary-dark"
                >
                  {timerRunning ? (
                    <>
                      <Pause className="h-3.5 w-3.5" /> Pause
                    </>
                  ) : (
                    <>
                      <Play className="h-3.5 w-3.5" /> Lancer
                    </>
                  )}
                </motion.button>
                <button
                  type="button"
                  onClick={() => selectFocusPreset(focusMinutes)}
                  aria-label="Réinitialiser le minuteur"
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-border-subtle bg-surface-canvas text-petrol/70 transition hover:text-primary"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
              </div>
            </DoubleBezelContainer>
          </section>
        </div>

        {/* Bottom Annales Callout */}
        <DoubleBezelContainer interactive className="border-secondary/15 bg-secondary/[0.04] p-5 md:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3.5">
              <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-secondary/10 text-secondary">
                <BookOpen className="h-5 w-5" />
              </span>
              <div>
                <p className="text-sm font-bold text-petrol">Un nouveau sujet à travailler ?</p>
                <p className="mt-1 text-xs leading-5 text-petrol/65">
                  Retrouvez les épreuves de votre université et entraînez-vous avec un corrigé guidé.
                </p>
              </div>
            </div>
            <Link
              href="/archives"
              className="inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-full border border-secondary/30 bg-surface-base px-5 text-xs font-bold uppercase tracking-widest text-secondary transition hover:bg-secondary hover:text-white"
            >
              Explorer les annales <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </DoubleBezelContainer>
      </div>

      <AcademicProfileModal
        open={profileModalOpen}
        onClose={() => setProfileModalOpen(false)}
        initialProfile={profile}
      />
    </PageTransition>
  );
}
