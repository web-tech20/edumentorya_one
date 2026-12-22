"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { GraduationCap, BookOpen, User, Layers, X, Check } from "lucide-react";
import { useRouter } from "next/navigation";
import { updateAcademicProfile, type AcademicProfileData } from "@/app/actions/profile";
import { IslandButton } from "./IslandButton";
import { useToast } from "./ToastProvider";
import { EASE_FLUID, SPRING_SNAPPY } from "./MotionPrimitives";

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

interface AcademicProfileModalProps {
  open: boolean;
  onClose: () => void;
  initialProfile?: Partial<AcademicProfileData> | null;
}

export function AcademicProfileModal({
  open,
  onClose,
  initialProfile,
}: AcademicProfileModalProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [displayName, setDisplayName] = useState(initialProfile?.display_name ?? "");
  const [university, setUniversity] = useState(initialProfile?.university ?? "");
  const [program, setProgram] = useState(initialProfile?.program ?? "");
  const [studyLevel, setStudyLevel] = useState(initialProfile?.study_level ?? "");
  const [error, setError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setDisplayName(initialProfile?.display_name ?? "");
      setUniversity(initialProfile?.university ?? "");
      setProgram(initialProfile?.program ?? "");
      setStudyLevel(initialProfile?.study_level ?? "");
      setError("");
    }
  }, [open, initialProfile]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open, onClose]);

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
        title: "Profil académique mis à jour",
        description: "Votre mentor adapte désormais ses explications à votre filière.",
        tone: "success",
      });
      router.refresh();
      onClose();
    } catch {
      setError("Une erreur est survenue lors de la sauvegarde.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-[110] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="academic-profile-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={onClose}
            className="fixed inset-0 bg-petrol/45 backdrop-blur-md"
          />

          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.97 }}
            transition={SPRING_SNAPPY}
            className="relative z-10 w-full max-w-lg rounded-[2rem] bg-surface-base/40 p-1.5 ring-1 ring-white/20 shadow-level-3"
          >
            <div className="max-h-[88dvh] overflow-y-auto rounded-[calc(2rem-0.375rem)] bg-surface-base p-5 sm:p-6 md:p-8 scrollbar-hide">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-primary">
                    <GraduationCap className="h-3 w-3" /> Personnalisation
                  </span>
                  <h2
                    id="academic-profile-title"
                    className="mt-2.5 font-poppins text-xl font-bold text-petrol md:text-2xl"
                  >
                    Profil académique
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-petrol/60">
                    Indiquez votre établissement et votre filière pour calibrer vos annales et le mentor IA.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Fermer"
                  className="rounded-full p-2 text-petrol/50 transition-colors hover:bg-surface-canvas hover:text-petrol"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                <label className="block text-xs font-semibold text-petrol">
                  Nom d’affichage
                  <span className="relative mt-1.5 block">
                    <User className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-petrol/40" />
                    <input
                      name="display_name"
                      type="text"
                      required
                      minLength={2}
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="Ex: Koffi Mensah"
                      className="h-11 w-full rounded-xl border border-border-subtle bg-surface-canvas/40 pl-10 pr-3 text-sm font-medium text-petrol outline-none transition focus:border-primary focus:bg-surface-base focus:ring-2 focus:ring-primary/15"
                    />
                  </span>
                </label>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-petrol">
                    Université / Établissement
                    <span className="relative mt-1.5 block">
                      <GraduationCap className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-petrol/40" />
                      <input
                        name="university"
                        type="text"
                        value={university}
                        onChange={(e) => setUniversity(e.target.value)}
                        placeholder="Ex: UAC / FAST, EPAC, ENEAM..."
                        className="h-11 w-full rounded-xl border border-border-subtle bg-surface-canvas/40 pl-10 pr-3 text-sm font-medium text-petrol outline-none transition focus:border-primary focus:bg-surface-base focus:ring-2 focus:ring-primary/15"
                      />
                    </span>
                  </label>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {UNIVERSITIES.slice(0, 5).map((item) => (
                      <button
                        key={item}
                        type="button"
                        onClick={() => setUniversity(item)}
                        className={`rounded-full px-2.5 py-1 text-[10px] font-semibold transition ${
                          university === item
                            ? "bg-primary text-white"
                            : "bg-surface-canvas text-petrol/65 hover:bg-primary/10 hover:text-primary"
                        }`}
                      >
                        {item}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block text-xs font-semibold text-petrol">
                    Filière / Série
                    <span className="relative mt-1.5 block">
                      <BookOpen className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-petrol/40" />
                      <input
                        name="program"
                        type="text"
                        value={program}
                        onChange={(e) => setProgram(e.target.value)}
                        placeholder="Ex: Maths-Info, Série D..."
                        className="h-11 w-full rounded-xl border border-border-subtle bg-surface-canvas/40 pl-10 pr-3 text-sm font-medium text-petrol outline-none transition focus:border-primary focus:bg-surface-base focus:ring-2 focus:ring-primary/15"
                      />
                    </span>
                  </label>

                  <label className="block text-xs font-semibold text-petrol">
                    Niveau d’étude
                    <span className="relative mt-1.5 block">
                      <Layers className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-petrol/40" />
                      <select
                        name="study_level"
                        value={studyLevel}
                        onChange={(e) => setStudyLevel(e.target.value)}
                        className="h-11 w-full rounded-xl border border-border-subtle bg-surface-canvas/40 pl-10 pr-3 text-sm font-medium text-petrol outline-none transition focus:border-primary focus:bg-surface-base focus:ring-2 focus:ring-primary/15"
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
                  <motion.p
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.25, ease: EASE_FLUID }}
                    role="status"
                    className="rounded-xl bg-secondary/10 px-3.5 py-2.5 text-xs font-medium text-secondary"
                  >
                    {error}
                  </motion.p>
                )}

                <div className="flex items-center justify-end gap-3 border-t border-border-subtle pt-4">
                  <IslandButton variant="ghost" size="sm" onClick={onClose}>
                    Annuler
                  </IslandButton>
                  <IslandButton type="submit" size="md" icon={Check} isLoading={isSaving}>
                    {isSaving ? "Enregistrement…" : "Enregistrer"}
                  </IslandButton>
                </div>
              </form>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
