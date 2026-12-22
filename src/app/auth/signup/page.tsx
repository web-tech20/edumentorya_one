"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  GraduationCap,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  CheckCircle2,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { signUp, signInWithGoogle } from "@/app/actions/auth";
import { Logo } from "@/components/ui/Logo";
import { DoubleBezelContainer } from "@/components/ui/DoubleBezelContainer";
import {
  AmbientOrbs,
  EASE_FLUID,
  SPRING_SNAPPY,
} from "@/components/ui/MotionPrimitives";
import { saveRecentAccount } from "@/lib/recentAccounts";
import { cn } from "@/lib/utils";

function getPasswordStrength(password: string) {
  let score = 0;
  if (password.length >= 8) score += 1;
  if (/[A-Z]/.test(password)) score += 1;
  if (/[0-9]/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;

  const labels = ["Trop court", "Faible", "Moyen", "Solide", "Excellent"];
  const colors = [
    "bg-petrol/20",
    "bg-red-500",
    "bg-amber-500",
    "bg-primary",
    "bg-emerald-500",
  ];
  return { score, label: labels[score], color: colors[score] };
}

export default function SignupPage() {
  const router = useRouter();
  const [notice, setNotice] = useState("");
  const [isSuccessNotice, setIsSuccessNotice] = useState(false);
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const strength = useMemo(() => getPasswordStrength(password), [password]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNotice("");
    setIsSuccessNotice(false);
    setIsSubmitting(true);

    try {
      const formData = new FormData(event.currentTarget);
      formData.set("remember_me", rememberMe ? "1" : "0");
      const submittedEmail = String(formData.get("email") || "").trim().toLowerCase();

      const result = await signUp(formData);
      if (!result.ok) {
        setNotice(result.error);
        return;
      }

      if (rememberMe && submittedEmail) {
        saveRecentAccount({ email: submittedEmail, provider: "email" });
      }

      if (result.needsEmailConfirmation) {
        setIsSuccessNotice(true);
        setNotice(
          "Compte créé. Consultez votre boîte mail pour confirmer votre adresse avant de vous connecter."
        );
        return;
      }
      router.replace("/dashboard");
      router.refresh();
    } catch {
      setNotice("Création du compte impossible pour le moment. Vérifiez votre réseau et réessayez.");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleGoogleSignIn() {
    setNotice("");
    setIsSuccessNotice(false);
    setIsSubmitting(true);

    try {
      const result = await signInWithGoogle(rememberMe);
      if (!result.ok) {
        setNotice(result.error);
        return;
      }
      window.location.assign(result.url);
    } catch {
      setNotice("Connexion Google impossible pour le moment. Réessayez.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="relative flex min-h-[100dvh] items-center justify-center overflow-hidden bg-surface-canvas px-4 py-8 md:px-8 md:py-10">
      <AmbientOrbs />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-mesh-radial opacity-70"
      />

      <div className="relative z-10 grid w-full min-w-0 max-w-5xl grid-cols-1 items-center gap-8 lg:grid-cols-[1.05fr_0.95fr]">
        {/* Left Editorial Context Panel */}
        <motion.aside
          initial={{ opacity: 0, x: -24 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.7, ease: EASE_FLUID }}
          className="relative hidden flex-col justify-between overflow-hidden rounded-[2rem] bg-signature-gradient p-10 text-white shadow-level-3 lg:flex lg:min-h-[580px]"
        >
          <motion.div
            aria-hidden="true"
            animate={{ scale: [1, 1.14, 1], opacity: [0.16, 0.28, 0.16] }}
            transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
            className="pointer-events-none absolute -bottom-16 -right-16 h-72 w-72 rounded-full bg-white blur-3xl"
          />

          <div className="relative z-10">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em]">
              <GraduationCap className="h-3.5 w-3.5" /> Inscription gratuite
            </div>
            <h2 className="mt-6 font-poppins text-3xl font-bold leading-tight">
              Votre mentor académique personnel, prêt en 30 secondes.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-white/80">
              Commencez gratuitement dès aujourd’hui, sans carte bancaire. Configurez ensuite votre
              filière et vos objectifs d’examen.
            </p>
          </div>

          <ul className="relative z-10 space-y-3.5 text-xs font-semibold text-white/90">
            {[
              "Explications pas à pas en Maths, Physique, Info et Philo",
              "Correction formative de vos copies manuscrites ou PDF",
              "Catalogue d’épreuves UAC, EPAC, ENEAM et BAC",
              "Session persistante : restez connecté sur vos appareils",
            ].map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#B8E5D8]" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </motion.aside>

        {/* Right Form Card */}
        <motion.div
          initial={{ opacity: 0, y: 20, scale: 0.985 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.65, delay: 0.06, ease: EASE_FLUID }}
          className="min-w-0"
        >
          <DoubleBezelContainer className="p-6 sm:p-9">
            <div className="mb-6 flex items-center justify-between">
              <Logo size="sm" />
              <Link
                href="/landing"
                className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold text-petrol/55 transition hover:bg-surface-canvas hover:text-primary"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Accueil
              </Link>
            </div>

            <div className="mb-6">
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-secondary">
                Votre espace d’étude
              </p>
              <h1 className="mt-1.5 font-poppins text-2xl font-bold text-petrol">Créer mon compte</h1>
              <p className="mt-1.5 text-sm text-petrol/60">
                Un email et un mot de passe suffisent pour démarrer.
              </p>
            </div>

            <motion.button
              type="button"
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.985 }}
              transition={SPRING_SNAPPY}
              disabled={isSubmitting}
              onClick={handleGoogleSignIn}
              className="flex min-h-12 w-full items-center justify-center gap-3 rounded-xl border border-border-subtle bg-surface-canvas/50 px-4 text-sm font-semibold text-petrol transition hover:border-primary/35 hover:bg-surface-canvas disabled:cursor-wait disabled:opacity-60"
            >
              <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.17z"/>
                <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.19v3.15C3.17 21.32 7.23 24 12 24z"/>
                <path fill="#FBBC05" d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.19C.43 8.1 0 9.8 0 12s.43 3.9 1.19 5.42l4.09-3.15z"/>
                <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.23 0 3.17 2.68 1.19 6.58l4.09 3.15c.95-2.83 3.6-4.98 6.72-4.98z"/>
              </svg>
              Continuer avec Google
            </motion.button>

            <div className="my-5 flex items-center gap-3 text-xs text-petrol/45">
              <span className="h-px flex-1 bg-border-subtle" />
              ou par email
              <span className="h-px flex-1 bg-border-subtle" />
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <label className="block text-xs font-semibold text-petrol">
                Adresse email
                <span className="relative mt-2 block">
                  <Mail className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-petrol/40" />
                  <input
                    required
                    name="email"
                    type="email"
                    autoComplete="email"
                    placeholder="nom@exemple.com"
                    className="h-12 w-full rounded-xl border border-border-subtle bg-surface-canvas/40 pl-10 pr-3 text-sm font-normal text-petrol outline-none transition placeholder:text-petrol/35 focus:border-primary focus:bg-surface-base focus:ring-2 focus:ring-primary/15"
                  />
                </span>
              </label>

              <div className="space-y-2">
                <label className="block text-xs font-semibold text-petrol">
                  Mot de passe
                  <span className="relative mt-2 block">
                    <LockKeyhole className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-petrol/40" />
                    <input
                      required
                      name="password"
                      type={showPassword ? "text" : "password"}
                      minLength={8}
                      autoComplete="new-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="8 caractères minimum"
                      className="h-12 w-full rounded-xl border border-border-subtle bg-surface-canvas/40 pl-10 pr-11 text-sm font-normal text-petrol outline-none transition placeholder:text-petrol/35 focus:border-primary focus:bg-surface-base focus:ring-2 focus:ring-primary/15"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"}
                      className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-petrol/45 transition hover:text-petrol"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </span>
                </label>

                {password.length > 0 && (
                  <div className="space-y-1.5 pt-0.5">
                    <div className="grid grid-cols-4 gap-1.5">
                      {[1, 2, 3, 4].map((step) => (
                        <div
                          key={step}
                          className={cn(
                            "h-1.5 rounded-full transition-colors duration-300",
                            strength.score >= step ? strength.color : "bg-surface-canvas"
                          )}
                        />
                      ))}
                    </div>
                    <p className="text-[11px] font-medium text-petrol/60">
                      Robustesse : <span className="font-bold text-petrol">{strength.label}</span>
                    </p>
                  </div>
                )}
              </div>

              <button
                type="button"
                role="checkbox"
                aria-checked={rememberMe}
                onClick={() => setRememberMe((prev) => !prev)}
                className="flex w-full items-center gap-2.5 rounded-xl px-1 py-1 text-left transition hover:bg-surface-canvas/60"
              >
                <span
                  className={cn(
                    "flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors",
                    rememberMe
                      ? "border-primary bg-primary text-white"
                      : "border-border-subtle bg-surface-base text-transparent"
                  )}
                >
                  <motion.span
                    initial={false}
                    animate={{ scale: rememberMe ? 1 : 0.4, opacity: rememberMe ? 1 : 0 }}
                    transition={SPRING_SNAPPY}
                  >
                    <Check className="h-3.5 w-3.5 stroke-[3]" />
                  </motion.span>
                </span>
                <span className="text-xs font-semibold text-petrol/80">
                  Rester connecté sur cet appareil
                </span>
              </button>

              <motion.button
                type="submit"
                whileHover={{ scale: 1.012 }}
                whileTap={{ scale: 0.98 }}
                transition={SPRING_SNAPPY}
                disabled={isSubmitting}
                className="flex min-h-12 w-full items-center justify-center gap-3 rounded-full bg-primary px-5 text-xs font-bold uppercase tracking-widest text-white shadow-level-1 transition hover:bg-primary-dark hover:shadow-level-2 disabled:cursor-wait disabled:opacity-60"
              >
                {isSubmitting ? "Création…" : "Créer mon compte"} <ArrowRight className="h-4 w-4" />
              </motion.button>
            </form>

            <AnimatePresence>
              {notice && (
                <motion.p
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  role="status"
                  className={cn(
                    "mt-4 rounded-xl border px-3.5 py-2.5 text-xs font-medium leading-5",
                    isSuccessNotice
                      ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                      : "border-secondary/20 bg-secondary/10 text-secondary"
                  )}
                >
                  {notice}
                </motion.p>
              )}
            </AnimatePresence>

            <p className="mt-6 text-center text-xs text-petrol/60">
              Déjà inscrit ?{" "}
              <Link href="/auth/login" className="font-bold text-primary hover:underline">
                Se connecter
              </Link>
            </p>
          </DoubleBezelContainer>
        </motion.div>
      </div>
    </main>
  );
}