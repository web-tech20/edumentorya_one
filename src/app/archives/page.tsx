"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useRouter, useSearchParams } from "next/navigation";
import { DoubleBezelContainer } from "@/components/ui/DoubleBezelContainer";
import { IslandButton } from "@/components/ui/IslandButton";
import { cn } from "@/lib/utils";
import {
  Search,
  BookOpen,
  Download,
  FileText,
  Calendar,
  GraduationCap,
  Zap,
  Bookmark,
  X,
  Clock,
  Brain,
  Lock,
  RotateCcw,
} from "lucide-react";
import { PageTransition } from "@/components/ui/PageTransition";
import { useToast } from "@/components/ui/ToastProvider";
import { EASE_FLUID, SPRING_SNAPPY } from "@/components/ui/MotionPrimitives";

interface ArchiveSubject {
  id: string;
  title: string;
  university: "UAC / FAST" | "EPAC" | "ENEAM" | "BAC";
  year: string;
  type: string;
  code: string;
  price: "Gratuit" | "500 FCFA" | "Premium";
  duration: string;
  summary: string;
  sampleQuestion: string;
}

const subjects: ArchiveSubject[] = [
  {
    id: "mat101-2024",
    title: "Algèbre Linéaire — Partiel S3",
    university: "UAC / FAST",
    year: "2024",
    type: "Examen",
    code: "MAT101",
    price: "Premium",
    duration: "2h00",
    summary: "Espaces vectoriels euclidiens, procédé de Gram-Schmidt, diagonalisation et endomorphismes symétriques.",
    sampleQuestion: "Soit f l'endomorphisme de R^3 associé à la matrice A dans la base canonique. Déterminer les valeurs propres de A.",
  },
  {
    id: "info202-2023",
    title: "Algorithmique & Graphes",
    university: "EPAC",
    year: "2023",
    type: "Concours",
    code: "INFO202",
    price: "500 FCFA",
    duration: "3h00",
    summary: "Parcours en largeur/profondeur, algorithme de Dijkstra, arbres couvrants minimaux et complexité asymptotique.",
    sampleQuestion: "Construire la table de routage par Dijkstra depuis le sommet S0 et prouver l'invariant de boucle.",
  },
  {
    id: "phy201-2024",
    title: "Physique Ondulatoire",
    university: "UAC / FAST",
    year: "2024",
    type: "TD Corrigé",
    code: "PHY201",
    price: "Gratuit",
    duration: "1h30",
    summary: "Propagation des ondes mécaniques, équation de d'Alembert, ondes stationnaires et interférences.",
    sampleQuestion: "Établir l'équation de propagation sur une corde tendue soumise à une tension T0 et masse linéique μ.",
  },
  {
    id: "mat201-2023",
    title: "Analyse Mathématique & Séries",
    university: "UAC / FAST",
    year: "2023",
    type: "Examen",
    code: "MAT201",
    price: "500 FCFA",
    duration: "2h30",
    summary: "Intégrales généralisées, séries numériques, séries entières et développements asymptotiques.",
    sampleQuestion: "Étudier la convergence absolue et simple de la série de terme général (-1)^n / (n + √n).",
  },
  {
    id: "stat104-2024",
    title: "Statistique Descriptive & Gestion",
    university: "ENEAM",
    year: "2024",
    type: "Partiel",
    code: "STAT104",
    price: "Premium",
    duration: "2h00",
    summary: "Indicateurs de dispersion, régression linéaire par moindres carrés, indices synthétiques.",
    sampleQuestion: "Déterminer la droite d'ajustement de Y en X et interpréter le coefficient de corrélation r.",
  },
  {
    id: "mat205-2024",
    title: "Probabilités & Variables Aléatoires",
    university: "UAC / FAST",
    year: "2024",
    type: "TD Corrigé",
    code: "MAT205",
    price: "Gratuit",
    duration: "2h00",
    summary: "Lois usuelles discrètes et continues, théorème central limite, inégalité de Bienaymé-Tchebychev.",
    sampleQuestion: "Une variable X suit une loi binomiale B(n, p). Calculer l'espérance et la variance de 2X - 3.",
  },
  {
    id: "bac-d-2024",
    title: "Mathématiques — Série D (Session Normale)",
    university: "BAC",
    year: "2024",
    type: "Examen National",
    code: "BAC-D",
    price: "Gratuit",
    duration: "4h00",
    summary: "Nombres complexes, géométrie dans l'espace, étude complète de fonction exponentielle et probabilités.",
    sampleQuestion: "Résoudre dans C l'équation z^2 - (4 + 2i)z + 3 + 4i = 0 et interpréter géométriquement les affixes.",
  },
];

const universities = ["Toutes", "UAC / FAST", "EPAC", "ENEAM", "BAC"] as const;
const accessFilters = ["Tous", "Gratuit", "500 FCFA", "Premium"] as const;

function ArchivesCatalog() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();

  const [query, setQuery] = useState("");
  const [selectedUni, setSelectedUni] = useState<(typeof universities)[number]>("Toutes");
  const [selectedAccess, setSelectedAccess] = useState<(typeof accessFilters)[number]>("Tous");
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [previewSubject, setPreviewSubject] = useState<ArchiveSubject | null>(null);

  useEffect(() => {
    const qParam = searchParams.get("q");
    if (qParam) setQuery(qParam);
  }, [searchParams]);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("edumentorya_fav_archives");
      if (saved) setFavorites(JSON.parse(saved));
    } catch {
      // ignore storage failure
    }
  }, []);

  function toggleFavorite(id: string) {
    setFavorites((prev) => {
      const next = prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id];
      try {
        window.localStorage.setItem("edumentorya_fav_archives", JSON.stringify(next));
      } catch {
        // ignore storage failure
      }
      return next;
    });
  }

  const filteredSubjects = useMemo(() => {
    const q = query.trim().toLowerCase();
    return subjects.filter((item) => {
      if (selectedUni !== "Toutes" && item.university !== selectedUni) return false;
      if (selectedAccess !== "Tous" && item.price !== selectedAccess) return false;
      if (onlyFavorites && !favorites.includes(item.id)) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.code.toLowerCase().includes(q) ||
        item.university.toLowerCase().includes(q) ||
        item.type.toLowerCase().includes(q)
      );
    });
  }, [query, selectedUni, selectedAccess, onlyFavorites, favorites]);

  function handleAction(subject: ArchiveSubject) {
    if (subject.price === "Gratuit") {
      const content = [
        `EDUMENTORYA ONE — ANNALE GRATUITE`,
        `${subject.title} (${subject.code})`,
        `Établissement : ${subject.university} · Année ${subject.year} · Durée ${subject.duration}`,
        ``,
        `PROGRAMME COUVERT :`,
        subject.summary,
        ``,
        `EXTRAIT DU SUJET :`,
        subject.sampleQuestion,
        ``,
        `Note : Sujet PDF complet à connecter au bucket Supabase Storage.`,
      ].join("\n");
      const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${subject.code}-${subject.year}.txt`;
      a.click();
      URL.revokeObjectURL(url);
      toast({
        title: `Fiche ${subject.code} téléchargée`,
        description: "Ouvrez le Mentor IA pour travailler les questions pas à pas.",
        tone: "success",
      });
      return;
    }

    router.push(`/formules?plan=${subject.price === "Premium" ? "premium" : "unite"}`);
  }

  function resetFilters() {
    setQuery("");
    setSelectedUni("Toutes");
    setSelectedAccess("Tous");
    setOnlyFavorites(false);
  }

  return (
    <PageTransition>
      <div className="mx-auto max-w-7xl space-y-8 pb-16">
        {/* Header & Search */}
        <header className="space-y-6">
          <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.18em] text-secondary">
                Bibliothèque Universitaire
              </p>
              <h1 className="font-poppins text-3xl font-bold tracking-tight text-petrol md:text-4xl">
                Archives & Épreuves
              </h1>
              <p className="mt-2 max-w-xl text-sm text-petrol/65 md:text-base">
                Réunir les épreuves du Bénin (UAC, EPAC, ENEAM, BAC) pour une réussite sans frontières.
              </p>
            </div>
            <p className="font-mono text-xs font-semibold text-petrol/55 tabular-nums">
              {filteredSubjects.length} {filteredSubjects.length > 1 ? "sujets trouvés" : "sujet trouvé"}
            </p>
          </div>

          <div className="flex flex-col gap-3 md:flex-row">
            <div className="relative flex-1">
              <Search className="absolute left-5 top-1/2 h-4 w-4 -translate-y-1/2 text-petrol/35" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Rechercher par matière, code (MAT101) ou université…"
                className="h-13 w-full rounded-2xl border border-border-subtle bg-surface-base pl-12 pr-10 text-sm font-medium text-petrol shadow-level-1 outline-none transition placeholder:text-petrol/40 focus:border-primary focus:ring-2 focus:ring-primary/15 md:h-14"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label="Effacer la recherche"
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1.5 text-petrol/40 hover:bg-surface-canvas hover:text-petrol"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => setOnlyFavorites((v) => !v)}
              className={cn(
                "inline-flex h-13 items-center justify-center gap-2 rounded-2xl border px-5 text-xs font-bold uppercase tracking-widest transition md:h-14",
                onlyFavorites
                  ? "border-secondary bg-secondary text-white shadow-ai-glow"
                  : "border-border-subtle bg-surface-base text-petrol/75 hover:border-primary/40 hover:text-primary"
              )}
            >
              <Bookmark className={cn("h-4 w-4", onlyFavorites && "fill-current")} />
              Favoris ({favorites.length})
            </button>
          </div>

          {/* Filter Pills */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {universities.map((uni) => {
                const active = selectedUni === uni;
                return (
                  <button
                    key={uni}
                    type="button"
                    onClick={() => setSelectedUni(uni)}
                    className={cn(
                      "rounded-full px-3.5 py-1.5 text-xs font-bold transition",
                      active
                        ? "bg-primary text-white shadow-level-1"
                        : "border border-border-subtle bg-surface-base text-petrol/65 hover:text-petrol"
                    )}
                  >
                    {uni}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {accessFilters.map((acc) => {
                const active = selectedAccess === acc;
                return (
                  <button
                    key={acc}
                    type="button"
                    onClick={() => setSelectedAccess(acc)}
                    className={cn(
                      "rounded-full px-3 py-1 text-[11px] font-bold transition",
                      active
                        ? "bg-secondary text-white"
                        : "bg-surface-base/80 text-petrol/60 hover:bg-surface-base hover:text-petrol"
                    )}
                  >
                    {acc}
                  </button>
                );
              })}
            </div>
          </div>
        </header>

        {/* Grid */}
        {filteredSubjects.length > 0 ? (
          <motion.section layout className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <AnimatePresence mode="popLayout">
              {filteredSubjects.map((subject) => {
                const isFav = favorites.includes(subject.id);
                return (
                  <motion.div
                    key={subject.id}
                    layout
                    initial={{ opacity: 0, scale: 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ duration: 0.3, ease: EASE_FLUID }}
                  >
                    <DoubleBezelContainer
                      interactive
                      outerClassName="h-full"
                      className="flex h-full flex-col justify-between p-6 md:p-7"
                    >
                      <div>
                        <div className="mb-5 flex items-start justify-between gap-2">
                          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-surface-canvas text-primary">
                            <FileText className="h-5 w-5" />
                          </div>

                          <div className="flex items-center gap-2">
                            <span
                              className={cn(
                                "rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest",
                                subject.price === "Gratuit"
                                  ? "border-emerald-200 bg-emerald-50 text-emerald-600"
                                  : subject.price === "Premium"
                                    ? "border-secondary/25 bg-secondary/10 text-secondary"
                                    : "border-primary/25 bg-primary/10 text-primary"
                              )}
                            >
                              {subject.price}
                            </span>

                            <button
                              type="button"
                              onClick={() => toggleFavorite(subject.id)}
                              aria-label={isFav ? "Retirer des favoris" : "Ajouter aux favoris"}
                              className={cn(
                                "flex h-8 w-8 items-center justify-center rounded-full border transition",
                                isFav
                                  ? "border-secondary/30 bg-secondary/10 text-secondary"
                                  : "border-border-subtle text-petrol/40 hover:text-petrol"
                              )}
                            >
                              <Bookmark className={cn("h-3.5 w-3.5", isFav && "fill-current")} />
                            </button>
                          </div>
                        </div>

                        <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-secondary">
                          {subject.code} · {subject.type}
                        </p>
                        <h3 className="mt-1.5 font-poppins text-lg font-bold leading-snug text-petrol">
                          {subject.title}
                        </h3>

                        <div className="mt-4 space-y-2 text-xs font-semibold text-petrol/60">
                          <div className="flex items-center gap-2">
                            <GraduationCap className="h-4 w-4 shrink-0 text-primary/70" />
                            <span>{subject.university}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <Calendar className="h-4 w-4 shrink-0 text-primary/70" />
                            <span>
                              Session {subject.year} · Durée {subject.duration}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="mt-6 flex items-center gap-2.5 border-t border-border-subtle pt-5">
                        <IslandButton
                          className="flex-1"
                          size="sm"
                          variant={subject.price === "Gratuit" ? "primary" : "outline"}
                          icon={subject.price === "Gratuit" ? Download : Lock}
                          onClick={() => handleAction(subject)}
                        >
                          {subject.price === "Gratuit" ? "Télécharger" : "Débloquer"}
                        </IslandButton>
                        <button
                          type="button"
                          onClick={() => setPreviewSubject(subject)}
                          aria-label="Aperçu du sujet"
                          title="Aperçu du sujet"
                          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-border-subtle bg-surface-canvas text-petrol transition hover:border-primary/40 hover:bg-primary hover:text-white"
                        >
                          <BookOpen className="h-4 w-4" />
                        </button>
                      </div>
                    </DoubleBezelContainer>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </motion.section>
        ) : (
          <DoubleBezelContainer className="p-10 text-center">
            <p className="font-poppins text-lg font-bold text-petrol">
              Aucune annale ne correspond à vos critères
            </p>
            <p className="mt-1.5 text-sm text-petrol/60">
              Modifiez votre recherche ou réinitialisez les filtres actifs.
            </p>
            <div className="mt-5 flex justify-center">
              <IslandButton variant="outline" icon={RotateCcw} onClick={resetFilters}>
                Réinitialiser les filtres
              </IslandButton>
            </div>
          </DoubleBezelContainer>
        )}

        {/* Premium Banner */}
        <DoubleBezelContainer
          outerClassName="rounded-[2rem]"
          className="bg-signature-gradient p-8 text-center text-white md:p-12"
        >
          <div className="mx-auto max-w-xl space-y-4">
            <h2 className="font-poppins text-xl font-bold italic md:text-2xl">
              « Un étudiant. Un mentor IA. »
            </h2>
            <p className="text-sm leading-relaxed text-white/85 md:text-base">
              Débloquez toutes les annales UAC, EPAC, ENEAM et leurs corrigés détaillés pour
              seulement <span className="font-bold tabular-nums">1 000 FCFA / mois</span>.
            </p>
            <div className="pt-2">
              <IslandButton
                variant="outline"
                className="mx-auto border-none bg-white text-[#00464C] hover:bg-[#E9F3F1]"
                icon={Zap}
                onClick={() => router.push("/formules?plan=premium")}
              >
                Passer Premium
              </IslandButton>
            </div>
          </div>
        </DoubleBezelContainer>
      </div>

      {/* Preview Modal */}
      <AnimatePresence>
        {previewSubject && (
          <div
            className="fixed inset-0 z-[110] flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="preview-subject-title"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setPreviewSubject(null)}
              className="fixed inset-0 bg-petrol/45 backdrop-blur-md"
            />

            <motion.div
              initial={{ opacity: 0, y: 18, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.97 }}
              transition={SPRING_SNAPPY}
              className="relative z-10 w-full max-w-lg rounded-[2rem] bg-surface-base/45 p-1.5 ring-1 ring-white/20 shadow-level-3"
            >
              <div className="rounded-[calc(2rem-0.375rem)] bg-surface-base p-6 md:p-8">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-secondary">
                      {previewSubject.code} · {previewSubject.university} · {previewSubject.year}
                    </span>
                    <h2
                      id="preview-subject-title"
                      className="mt-1.5 font-poppins text-xl font-bold text-petrol"
                    >
                      {previewSubject.title}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPreviewSubject(null)}
                    aria-label="Fermer l’aperçu"
                    className="rounded-full p-2 text-petrol/45 transition hover:bg-surface-canvas hover:text-petrol"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="mt-4 flex flex-wrap gap-2 text-[11px] font-semibold text-petrol/65">
                  <span className="inline-flex items-center gap-1 rounded-full bg-surface-canvas px-3 py-1">
                    <Clock className="h-3.5 w-3.5 text-primary" /> Durée : {previewSubject.duration}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-surface-canvas px-3 py-1">
                    Accès : {previewSubject.price}
                  </span>
                </div>

                <div className="mt-5 space-y-4">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-widest text-petrol/45">
                      Notions évaluées
                    </p>
                    <p className="mt-1.5 text-xs leading-relaxed text-petrol/75 md:text-sm">
                      {previewSubject.summary}
                    </p>
                  </div>

                  <div className="rounded-2xl border border-primary/15 bg-primary/[0.05] p-4">
                    <p className="text-[10px] font-bold uppercase tracking-widest text-primary">
                      Extrait d’énoncé
                    </p>
                    <p className="mt-1.5 text-xs italic leading-relaxed text-petrol/85">
                      « {previewSubject.sampleQuestion} »
                    </p>
                  </div>
                </div>

                <div className="mt-6 flex flex-wrap gap-3 border-t border-border-subtle pt-5">
                  <IslandButton
                    variant="secondary"
                    size="md"
                    icon={Brain}
                    onClick={() => {
                      const topic = `${previewSubject.title} (${previewSubject.code})`;
                      setPreviewSubject(null);
                      router.push(`/mentor?topic=${encodeURIComponent(topic)}`);
                    }}
                  >
                    Travailler avec le Mentor
                  </IslandButton>
                  <IslandButton
                    variant="outline"
                    size="md"
                    icon={previewSubject.price === "Gratuit" ? Download : Lock}
                    onClick={() => {
                      const current = previewSubject;
                      setPreviewSubject(null);
                      handleAction(current);
                    }}
                  >
                    {previewSubject.price === "Gratuit" ? "Télécharger" : "Débloquer"}
                  </IslandButton>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </PageTransition>
  );
}

export default function ArchivesPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl space-y-6">
          <div className="skeleton-shimmer h-28 rounded-2xl" />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="skeleton-shimmer h-64 rounded-[2rem]" />
            ))}
          </div>
        </div>
      }
    >
      <ArchivesCatalog />
    </Suspense>
  );
}
