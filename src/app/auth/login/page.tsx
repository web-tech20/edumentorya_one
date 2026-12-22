"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  GraduationCap,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  CheckCircle2,
  Check,
  Clock3,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { signIn, signInWithGoogle } from "@/app/actions/auth";
import { Logo } from "@/components/ui/Logo";
import { DoubleBezelContainer } from "@/components/ui/DoubleBezelContainer";
import {
  AmbientOrbs,
  EASE_FLUID,
  SPRING_SNAPPY,
} from "@/components/ui/MotionPrimitives";
import {
  getRecentAccounts,
  removeRecentAccount,
  saveRecentAccount,
  type RecentAccount,
} from "@/lib/recentAccounts";
import { cn } from "@/lib/utils";

export default function LoginPage() {
  const router = useRouter();
  const passwordInputRef = useRef<HTMLInputElement>(null);

  const [email, setEmail] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [recentAccounts, setRecentAccounts] = useState<RecentAccount[]>([]);
  const [notice, setNotice] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const accounts = getRecentAccounts();
    setRecentAccounts(accounts);
    if (accounts.length > 0 && accounts[0].provider !== "google") {
      setEmail(accounts[0].email);
    }

    const errorCode = new URLSearchParams(window.location.search).get("error");
    if (errorCode === "configuration") {
      setNotice("Le service Supabase doit être configuré avant de vous connecter.");
    } else if (errorCode === "oauth") {
      setNotice("La connexion Google a échoué. Réessayez ou connectez-vous par email.");
    }
  }, []);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNotice("");
    setIsSubmitting(true);

    try {
      const formData = new FormData(event.currentTarget);
      formData.set("remember_me", rememberMe ? "1" : "0");
      const submittedEmail = String(formData.get("email") || "").trim().toLowerCase();

      const result = await signIn(formData);
      if (!result.ok) {
        setNotice(result.error);
        return;
      }

      if (rememberMe && submittedEmail) {
        saveRecentAccount({ email: submittedEmail, provider: "email" });
      }

      router.replace("/dashboard");
      router.refresh();
    } catch {
      setNotice("Connexion impossible pour le moment. Vérifiez votre réseau et réessayez.");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleGoogleSignIn(hintEmail?: string) {
    setNotice("");
    setIsSubmitting(true);

    try {
      if (rememberMe && hintEmail) {
        saveRecentAccount({ email: hintEmail, provider: "google" });
      }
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

  function handleSelectRecent(account: RecentAccount) {
    if (account.provider === "google") {
      handleGoogleSignIn(account.email);
      return;
    }
    setEmail(account.email);
    setNotice("");
    requestAnimationFrame(() => passwordInputRef.current?.focus());
  }

  function handleForgetAccount(e: React.MouseEvent, targetEmail: string) {
    e.stopPropagation();
    removeRecentAccount(targetEmail);
    setRecentAccounts(getRecentAccounts());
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
          className="relative hidden flex-col justify-between overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#195E65] via-[#216970] to-[#3B5B6B] p-10 text-white shadow-level-3 lg:flex lg:min-h-[580px]"
        >
          <motion.div
            aria-hidden="true"
            animate={{ scale: [1, 1.12, 1], opacity: [0.18, 0.28, 0.18] }}
            transition={{ duration: 9, repeat: Infinity, ease: "easeInOut" }}
            className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-[#B8E5D8] blur-3xl"
          />

          <div className="relative z-10">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-[#B8E5D8]">
              <GraduationCap className="h-3.5 w-3.5" /> Sanctuaire académique
            </div>
            <h2 className="mt-6 font-poppins text-3xl font-bold leading-tight">
              Reprenez vos révisions là où vous les avez laissées.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-white/75">
              Restez connecté sur votre appareil et retrouvez instantanément vos séances de
              mentorat, vos copies corrigées et vos annales favorites.
            </p>
          </div>

          <div className="relative z-10 space-y-4">
            <motion.div
              whileHover={{ y: -2 }}
              transition={SPRING_SNAPPY}
              className="rounded-2xl border border-white/15 bg-white/[0.08] p-5 backdrop-blur-md"
            >
              <p className="text-xs italic leading-relaxed text-white/90">
                « Les explications pas à pas en algèbre et les corrigés de la FAST m’ont permis
                de gagner 4 points sur mes partiels du S3. »
              </p>
              <p className="mt-3 text-[11px] font-bold text-[#B8E5D8]">
                Merveille K. · Licence 2 Maths-Info, UAC
              </p>
            </motion.div>
            <div className="flex flex-wrap gap-4 text-[11px] font-semibold text-white/75">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-[#B8E5D8]" /> Session persistante sécurisée
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-[#B8E5D8]" /> Accès web & mobile
              </span>
            </div>
          </div>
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

            <div className="mb-5">
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-secondary">
                Content de vous revoir
              </p>
              <h1 className="mt-1.5 font-poppins text-2xl font-bold text-petrol">Se connecter</h1>
              <p className="mt-1.5 text-sm text-petrol/60">
                Retrouvez vos séances, vos corrections et votre progression.
              </p>
            </div>

            {/* Recent Accounts Quick Switcher */}
            <AnimatePresence initial={false}>
              {recentAccounts.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="mb-5 overflow-hidden"
                >
                  <div className="mb-2 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-petrol/45">
                    <Clock3 className="h-3 w-3 text-primary" /> Connexions récentes
                  </div>
                  <div className="space-y-1.5">
                    {recentAccounts.map((acc) => {
                      const initial = (acc.displayName || acc.email)[0]?.toUpperCase() || "E";
                      const isSelected = email.toLowerCase() === acc.email.toLowerCase();
                      return (
                        <motion.div
                          key={acc.email}
                          layout
                          whileHover={{ scale: 1.01 }}
                          whileTap={{ scale: 0.99 }}
                          transition={SPRING_SNAPPY}
                          onClick={() => handleSelectRecent(acc)}
                          className={cn(
                            "group flex cursor-pointer items-center justify-between gap-2.5 rounded-2xl border px-3 py-2.5 transition",
                            isSelected
                              ? "border-primary/45 bg-primary/[0.06]"
                              : "border-border-subtle bg-surface-canvas/55 hover:border-primary/30 hover:bg-surface-canvas"
                          )}
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-signature-gradient font-poppins text-xs font-bold text-white shadow-sm">
                              {initial}
                            </span>
                            <div className="min-w-0">
                              <p className="truncate text-xs font-bold text-petrol">
                                {acc.displayName || acc.email.split("@")[0]}
                              </p>
                              <p className="truncate text-[10.5px] text-petrol/55">
                                {acc.email}
                              </p>
                            </div>
                          </div>

                          <div className="flex shrink-0 items-center gap-1.5">
                            <span className="rounded-full bg-surface-base px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-wider text-petrol/55 ring-1 ring-border-subtle">
                              {acc.provider === "google" ? "Google" : "Email"}
                            </span>
                            <button
                              type="button"
                              onClick={(e) => handleForgetAccount(e, acc.email)}
                              aria-label={`Oublier ${acc.email}`}
                              title="Retirer de la liste"
                              className="rounded-full p-1 text-petrol/35 transition hover:bg-red-500/10 hover:text-red-500"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <motion.button
              type="button"
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.985 }}
              transition={SPRING_SNAPPY}
              disabled={isSubmitting}
              onClick={() => handleGoogleSignIn()}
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
              ou avec votre email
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
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nom@exemple.com"
                    className="h-12 w-full rounded-xl border border-border-subtle bg-surface-canvas/40 pl-10 pr-3 text-sm font-normal text-petrol outline-none transition placeholder:text-petrol/35 focus:border-primary focus:bg-surface-base focus:ring-2 focus:ring-primary/15"
                  />
                </span>
              </label>

              <label className="block text-xs font-semibold text-petrol">
                <span className="flex items-center justify-between">
                  Mot de passe
                  <Link href="/auth/signup" className="font-semibold text-primary hover:underline">
                    Créer un compte
                  </Link>
                </span>
                <span className="relative mt-2 block">
                  <LockKeyhole className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-petrol/40" />
                  <input
                    ref={passwordInputRef}
                    required
                    name="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    placeholder="Votre mot de passe"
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

              {/* Remember me toggle */}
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
                {isSubmitting ? "Connexion…" : "Se connecter"} <ArrowRight className="h-4 w-4" />
              </motion.button>
            </form>

            <AnimatePresence>
              {notice && (
                <motion.p
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  role="status"
                  className="mt-4 rounded-xl border border-secondary/20 bg-secondary/10 px-3.5 py-2.5 text-xs font-medium leading-5 text-secondary"
                >
                  {notice}
                </motion.p>
              )}
            </AnimatePresence>

            <p className="mt-6 text-center text-xs text-petrol/60">
              Pas encore de compte ?{" "}
              <Link href="/auth/signup" className="font-bold text-primary hover:underline">
                S’inscrire gratuitement
              </Link>
            </p>
          </DoubleBezelContainer>
        </motion.div>
      </div>
    </main>
  );
}