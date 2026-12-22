"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BadgeCheck,
  BookOpen,
  CalendarDays,
  Check,
  Copy,
  GraduationCap,
  KeyRound,
  Layers,
  LogOut,
  Mail,
  Palette,
  ShieldCheck,
  Award,
  User,
} from "lucide-react";
import { PageTransition } from "@/components/ui/PageTransition";
import { DoubleBezelContainer } from "@/components/ui/DoubleBezelContainer";
import { IslandButton } from "@/components/ui/IslandButton";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { useToast } from "@/components/ui/ToastProvider";
import { updateAcademicProfile, type AccountProfileData } from "@/app/actions/profile";
import { signOut } from "@/app/actions/auth";
import { cn } from "@/lib/utils";

const UNIVERSITIES = [
  "UAC / FAST",
  "EPAC",
  "ENEAM",
  "FASEG / UAC",
  "FADESP / UAC",
  "Université de Parakou",
  "UNSTIM Abomey",
  "Lycée / Candidat BAC",
];

const STUDY_LEVELS = ["Terminale", "Licence 1", "Licence 2", "Licence 3", "Master 1", "Master 2"];

interface ProfileClientProps {
  account: AccountProfileData;
  formattedCreatedAt: string;
}

export function ProfileClient({ account, formattedCreatedAt }: ProfileClientProps) {
  const router = useRouter();
  const { toast } = useToast();

  const [displayName, setDisplayName] = useState(account.display_name);
  const [university, setUniversity] = useState(account.university ?? "");
  const [program, setProgram] = useState(account.program ?? "");
  const [studyLevel, setStudyLevel] = useState(account.study_level ?? "");
  const [error, setError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [copiedId, setCopiedId] = useState(false);

  const initials = (displayName.trim() || account.email || "E")
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");

  const isPremium = account.subscription_tier === "premium";
  const providerLabel = account.provider === "google" ? "Google OAuth" : "Email & mot de passe";

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setIsSaving(true);

    try {
      const formData = new FormData(e.currentTarget);
      const result = await updateAcademicProfile(formData);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      toast({
        title: "Profil enregistré",
        description: "Votre nom et vos informations académiques sont à jour.",
        tone: "success",
      });
      router.refresh();
    } catch {
      setError("Erreur lors de la sauvegarde du profil.");
    } finally {
      setIsSaving(false);
    }
  }

  function handleCopyId() {
    navigator.clipboard?.writeText(account.id);
    setCopiedId(true);
    toast({ title: "Identifiant copié", tone: "info" });
    window.setTimeout(() => setCopiedId(false), 1800);
  }

  async function handleSignOut() {
    setIsSigningOut(true);
    try {
      await signOut();
    } finally {
      router.replace("/auth/login");
      router.refresh();
      setIsSigningOut(false);
    }
  }

  return (
    <PageTransition>
      <div className="mx-auto max-w-6xl space-y-8 pb-16">
        <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.18em] text-secondary">
              Compte & Préférences
            </p>
            <h1 className="font-poppins text-3xl font-bold tracking-tight text-petrol md:text-4xl">
              Profil & Paramètres
            </h1>
            <p className="mt-2 text-sm text-petrol/65">
              Consultez les informations de votre compte, modifiez votre nom et personnalisez l’apparence.
            </p>
          </div>
        </header>

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left Column: Account Overview & Parameters */}
          <div className="space-y-6 lg:col-span-5">
            {/* Account Card */}
            <DoubleBezelContainer className="p-6 md:p-7">
              <div className="flex items-center gap-4">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-signature-gradient font-poppins text-xl font-bold text-white shadow-level-1">
                  {initials || "E"}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-poppins text-lg font-bold text-petrol">
                    {displayName.trim() || "Étudiant"}
                  </p>
                  <p className="truncate text-xs font-medium text-petrol/60">{account.email}</p>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <span
                      className={cn(
                        "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-widest",
                        isPremium
                          ? "bg-secondary/15 text-secondary"
                          : "bg-primary/10 text-primary"
                      )}
                    >
                      <Award className="h-3 w-3" />
                      {isPremium ? "Premium" : "Formule Gratuite"}
                    </span>
                    {account.emailConfirmed && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-600">
                        <BadgeCheck className="h-3 w-3" /> Vérifié
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="mt-6 space-y-3 border-t border-border-subtle pt-5 text-xs">
                <div className="flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-2 font-medium text-petrol/60">
                    <Mail className="h-3.5 w-3.5 text-primary" /> Adresse email
                  </span>
                  <span className="truncate font-semibold text-petrol">{account.email || "—"}</span>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-2 font-medium text-petrol/60">
                    <KeyRound className="h-3.5 w-3.5 text-primary" /> Connexion
                  </span>
                  <span className="font-semibold text-petrol">{providerLabel}</span>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-2 font-medium text-petrol/60">
                    <CalendarDays className="h-3.5 w-3.5 text-primary" /> Membre depuis
                  </span>
                  <span className="font-semibold text-petrol">{formattedCreatedAt}</span>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-2 font-medium text-petrol/60">
                    <ShieldCheck className="h-3.5 w-3.5 text-primary" /> ID du compte
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyId}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-surface-canvas px-2.5 py-1 font-mono text-[11px] font-semibold text-petrol/75 transition hover:text-primary"
                  >
                    {account.id.slice(0, 8)}…
                    {copiedId ? (
                      <Check className="h-3 w-3 text-primary" />
                    ) : (
                      <Copy className="h-3 w-3" />
                    )}
                  </button>
                </div>
              </div>

              {!isPremium && (
                <div className="mt-6 border-t border-border-subtle pt-5">
                  <Link
                    href="/formules"
                    className="flex min-h-10 w-full items-center justify-center gap-2 rounded-full border border-secondary/25 bg-secondary/[0.08] px-4 text-xs font-bold uppercase tracking-widest text-secondary transition hover:bg-secondary hover:text-white"
                  >
                    <Award className="h-3.5 w-3.5" /> Passer à Premium (1 000 FCFA)
                  </Link>
                </div>
              )}
            </DoubleBezelContainer>

            {/* Appearance & Session Settings */}
            <DoubleBezelContainer className="p-6 md:p-7">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Palette className="h-4 w-4" />
                </span>
                <div>
                  <h2 className="font-poppins text-base font-bold text-petrol">
                    Paramètres d’affichage
                  </h2>
                  <p className="text-xs text-petrol/55">
                    Choisissez l’ambiance visuelle la plus reposante pour vos révisions.
                  </p>
                </div>
              </div>

              <div className="mt-5 space-y-4">
                <div className="flex flex-col gap-3 rounded-2xl border border-border-subtle bg-surface-canvas/50 p-4">
                  <span className="text-xs font-bold text-petrol">Thème de l’interface</span>
                  <ThemeToggle />
                </div>

                <div className="flex items-center justify-between rounded-2xl border border-border-subtle bg-surface-canvas/50 px-4 py-3 text-xs">
                  <span className="font-medium text-petrol/70">Recherche rapide</span>
                  <kbd className="rounded-md border border-border-subtle bg-surface-base px-2 py-0.5 font-mono text-[11px] font-semibold text-petrol/65">
                    ⌘K / Ctrl+K
                  </kbd>
                </div>

                <button
                  type="button"
                  disabled={isSigningOut}
                  onClick={handleSignOut}
                  className="flex min-h-11 w-full items-center justify-center gap-2 rounded-full border border-red-500/25 bg-red-500/[0.06] px-4 text-xs font-bold uppercase tracking-widest text-red-500 transition hover:bg-red-500/15 disabled:opacity-60"
                >
                  <LogOut className="h-4 w-4" />
                  {isSigningOut ? "Déconnexion…" : "Se déconnecter"}
                </button>
              </div>
            </DoubleBezelContainer>
          </div>

          {/* Right Column: Editable Name & Academic Profile */}
          <div className="lg:col-span-7">
            <DoubleBezelContainer className="p-6 md:p-8">
              <div className="border-b border-border-subtle pb-5">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-primary">
                  <User className="h-3 w-3" /> Informations personnelles
                </span>
                <h2 className="mt-3 font-poppins text-xl font-bold text-petrol md:text-2xl">
                  Identité & Parcours académique
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-petrol/60">
                  Mettez à jour votre nom complet et votre filière. Ces données apparaissent sur
                  votre tableau de bord et personnalisent les conseils du Mentor IA.
                </p>
              </div>

              <form onSubmit={handleSubmit} className="mt-6 space-y-5">
                <label className="block text-xs font-semibold text-petrol">
                  Votre nom complet / nom d’affichage
                  <span className="relative mt-2 block">
                    <User className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-petrol/40" />
                    <input
                      name="display_name"
                      type="text"
                      required
                      minLength={2}
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="Ex: Koffi Mensah"
                      className="h-12 w-full rounded-xl border border-border-subtle bg-surface-canvas/45 pl-10 pr-4 text-sm font-semibold text-petrol outline-none transition focus:border-primary focus:bg-surface-base focus:ring-2 focus:ring-primary/15"
                    />
                  </span>
                </label>

                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-petrol">
                    Université / Établissement
                    <span className="relative mt-2 block">
                      <GraduationCap className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-petrol/40" />
                      <input
                        name="university"
                        type="text"
                        value={university}
                        onChange={(e) => setUniversity(e.target.value)}
                        placeholder="Ex: UAC / FAST, EPAC, ENEAM..."
                        className="h-12 w-full rounded-xl border border-border-subtle bg-surface-canvas/45 pl-10 pr-4 text-sm font-medium text-petrol outline-none transition focus:border-primary focus:bg-surface-base focus:ring-2 focus:ring-primary/15"
                      />
                    </span>
                  </label>

                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {UNIVERSITIES.map((item) => (
                      <button
                        key={item}
                        type="button"
                        onClick={() => setUniversity(item)}
                        className={cn(
                          "rounded-full px-3 py-1 text-[11px] font-semibold transition",
                          university === item
                            ? "bg-primary text-white"
                            : "bg-surface-canvas text-petrol/65 hover:bg-primary/10 hover:text-primary"
                        )}
                      >
                        {item}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block text-xs font-semibold text-petrol">
                    Filière / Série
                    <span className="relative mt-2 block">
                      <BookOpen className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-petrol/40" />
                      <input
                        name="program"
                        type="text"
                        value={program}
                        onChange={(e) => setProgram(e.target.value)}
                        placeholder="Ex: Maths-Info, Série D..."
                        className="h-12 w-full rounded-xl border border-border-subtle bg-surface-canvas/45 pl-10 pr-4 text-sm font-medium text-petrol outline-none transition focus:border-primary focus:bg-surface-base focus:ring-2 focus:ring-primary/15"
                      />
                    </span>
                  </label>

                  <label className="block text-xs font-semibold text-petrol">
                    Niveau d’étude
                    <span className="relative mt-2 block">
                      <Layers className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-petrol/40" />
                      <select
                        name="study_level"
                        value={studyLevel}
                        onChange={(e) => setStudyLevel(e.target.value)}
                        className="h-12 w-full rounded-xl border border-border-subtle bg-surface-canvas/45 pl-10 pr-4 text-sm font-medium text-petrol outline-none transition focus:border-primary focus:bg-surface-base focus:ring-2 focus:ring-primary/15"
                      >
                        <option value="">Sélectionner</option>
                        {STUDY_LEVELS.map((lvl) => (
                          <option key={lvl} value={lvl}>
                            {lvl}
                          </option>
                        ))}
                      </select>
                    </span>
                  </label>
                </div>

                {error && (
                  <p
                    role="status"
                    className="rounded-xl border border-secondary/20 bg-secondary/10 px-4 py-2.5 text-xs font-medium text-secondary"
                  >
                    {error}
                  </p>
                )}

                <div className="flex flex-col items-center justify-between gap-3 border-t border-border-subtle pt-5 sm:flex-row">
                  <p className="text-center text-[11px] text-petrol/50 sm:text-left">
                    Synchronisé avec votre compte Supabase.
                  </p>
                  <IslandButton
                    type="submit"
                    size="lg"
                    icon={Check}
                    isLoading={isSaving}
                    className="w-full sm:w-auto"
                  >
                    {isSaving ? "Enregistrement…" : "Enregistrer mon profil"}
                  </IslandButton>
                </div>
              </form>
            </DoubleBezelContainer>
          </div>
        </div>
      </div>
    </PageTransition>
  );
}
