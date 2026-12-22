"use client";

import React, { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Brain,
  ClipboardCheck,
  Library,
  LayoutDashboard,
  Sigma,
  Search,
  SunMoon,
  ArrowRight,
  UserCog,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { cn } from "@/lib/utils";
import { SPRING_SNAPPY } from "./MotionPrimitives";

interface CommandItem {
  id: string;
  title: string;
  subtitle: string;
  group: "Navigation" | "Actions rapides" | "Annales populaires";
  icon: React.ComponentType<{ className?: string }>;
  action: () => void;
  keywords?: string;
}

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  onOpenProfile?: () => void;
}

export function CommandPalette({ open, onClose, onOpenProfile }: CommandPaletteProps) {
  const router = useRouter();
  const { resolvedTheme, setTheme } = useTheme();
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);

  const items: CommandItem[] = useMemo(
    () => [
      {
        id: "nav-dashboard",
        title: "Tableau de bord",
        subtitle: "Vue d’ensemble, progression et activité",
        group: "Navigation",
        icon: LayoutDashboard,
        keywords: "accueil home stats",
        action: () => router.push("/dashboard"),
      },
      {
        id: "nav-mentor",
        title: "Mentorat IA",
        subtitle: "Poser une question ou travailler un chapitre",
        group: "Navigation",
        icon: Brain,
        keywords: "ia tuteur chat cours exercices",
        action: () => router.push("/mentor"),
      },
      {
        id: "nav-corrections",
        title: "Correction OCR de devoir",
        subtitle: "Analyser une photo ou un PDF de votre copie",
        group: "Navigation",
        icon: ClipboardCheck,
        keywords: "devoir photo pdf note barème",
        action: () => router.push("/corrections"),
      },
      {
        id: "nav-archives",
        title: "Bibliothèque d’annales",
        subtitle: "Sujets UAC, EPAC, ENEAM, BAC et corrigés",
        group: "Navigation",
        icon: Library,
        keywords: "épreuves examens sujets anciens",
        action: () => router.push("/archives"),
      },
      {
        id: "nav-formules",
        title: "Formules & Abonnement",
        subtitle: "Gratuit, Premium 1 000 FCFA/mois, Mobile Money",
        group: "Navigation",
        icon: Sigma,
        keywords: "tarifs prix mtn moov",
        action: () => router.push("/formules"),
      },
      {
        id: "nav-profil",
        title: "Profil & Paramètres",
        subtitle: "Compte, nom complet, université et thème clair/sombre",
        group: "Navigation",
        icon: UserCog,
        keywords: "compte email nom theme dark light parametres",
        action: () => router.push("/profil"),
      },
      {
        id: "act-gram",
        title: "Réviser Gram-Schmidt avec le Mentor",
        subtitle: "Lancer une séance guidée d’algèbre linéaire",
        group: "Actions rapides",
        icon: Sigma,
        keywords: "mathematiques algebre",
        action: () => router.push("/mentor?topic=Orthonormalisation%20de%20Gram-Schmidt"),
      },
      {
        id: "act-profile",
        title: "Modifier mon profil académique",
        subtitle: "Université, filière et niveau d’étude",
        group: "Actions rapides",
        icon: UserCog,
        keywords: "parametres compte uac epac",
        action: () => onOpenProfile?.(),
      },
      {
        id: "act-theme",
        title: resolvedTheme === "dark" ? "Passer en mode clair" : "Passer en mode sombre",
        subtitle: "Adapter le contraste de l’interface",
        group: "Actions rapides",
        icon: SunMoon,
        keywords: "theme dark light apparence",
        action: () => setTheme(resolvedTheme === "dark" ? "light" : "dark"),
      },
      {
        id: "ann-mat101",
        title: "Algèbre Linéaire — Partiel S3 (UAC / FAST)",
        subtitle: "MAT101 · 2024 · Épreuve & corrigé",
        group: "Annales populaires",
        icon: Library,
        keywords: "mat101 fast uac algebre",
        action: () => router.push("/archives?q=Algèbre"),
      },
      {
        id: "ann-info202",
        title: "Algorithmique & Graphes (EPAC)",
        subtitle: "INFO202 · 2023 · Concours",
        group: "Annales populaires",
        icon: Library,
        keywords: "epac graphes algo",
        action: () => router.push("/archives?q=Algorithmique"),
      },
    ],
    [router, onOpenProfile, resolvedTheme, setTheme]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q) ||
        (item.keywords && item.keywords.toLowerCase().includes(q))
    );
  }, [items, query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query, open]);

  useEffect(() => {
    if (!open) {
      setQuery("");
      return;
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setActiveIndex((i) => (filtered.length ? (i + 1) % filtered.length : 0));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setActiveIndex((i) => (filtered.length ? (i - 1 + filtered.length) % filtered.length : 0));
      } else if (e.key === "Enter" && filtered[activeIndex]) {
        e.preventDefault();
        filtered[activeIndex].action();
        onClose();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, filtered, activeIndex, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-[115] flex items-start justify-center px-4 pt-16 sm:pt-24"
          role="dialog"
          aria-modal="true"
          aria-label="Recherche rapide"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="fixed inset-0 bg-petrol/40 backdrop-blur-md"
          />

          <motion.div
            initial={{ opacity: 0, y: -16, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.97 }}
            transition={SPRING_SNAPPY}
            className="relative z-10 w-full max-w-xl rounded-[1.75rem] bg-surface-base/40 p-1.5 ring-1 ring-white/20 shadow-level-3"
          >
            <div className="overflow-hidden rounded-[calc(1.75rem-0.375rem)] bg-surface-base">
              <div className="flex items-center gap-3 border-b border-border-subtle px-4 py-3.5">
                <Search className="h-4 w-4 shrink-0 text-primary" />
                <input
                  autoFocus
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Rechercher un cours, une annale, une action…"
                  className="flex-1 bg-transparent text-sm font-medium text-petrol placeholder:text-petrol/40 focus:outline-none"
                />
                <kbd className="hidden rounded-md border border-border-subtle bg-surface-canvas px-2 py-0.5 font-mono text-[10px] font-semibold text-petrol/50 sm:inline-block">
                  ESC
                </kbd>
              </div>

              <div className="max-h-[55dvh] overflow-y-auto p-2 scrollbar-hide sm:max-h-[340px]">
                {filtered.length === 0 ? (
                  <div className="px-4 py-10 text-center">
                    <p className="text-sm font-semibold text-petrol">Aucun résultat pour « {query} »</p>
                    <p className="mt-1 text-xs text-petrol/55">
                      Essayez « Mentor », « UAC », « Algèbre » ou « Premium ».
                    </p>
                  </div>
                ) : (
                  <div className="space-y-1">
                    {filtered.map((item, idx) => {
                      const Icon = item.icon;
                      const isSelected = idx === activeIndex;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onMouseEnter={() => setActiveIndex(idx)}
                          onClick={() => {
                            item.action();
                            onClose();
                          }}
                          className={cn(
                            "flex w-full items-center gap-3.5 rounded-xl px-3.5 py-2.5 text-left transition-colors",
                            isSelected ? "bg-primary/10 text-primary" : "text-petrol hover:bg-surface-canvas"
                          )}
                        >
                          <span
                            className={cn(
                              "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-colors",
                              isSelected ? "bg-primary text-white" : "bg-surface-canvas text-petrol/70"
                            )}
                          >
                            <Icon className="h-4 w-4" />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-xs font-bold text-petrol">
                              {item.title}
                            </span>
                            <span className="block truncate text-[11px] text-petrol/55">
                              {item.subtitle}
                            </span>
                          </span>
                          <span className="hidden text-[10px] font-semibold uppercase tracking-wider text-petrol/35 sm:inline-block">
                            {item.group}
                          </span>
                          <ArrowRight
                            className={cn(
                              "h-3.5 w-3.5 shrink-0 transition-transform",
                              isSelected ? "translate-x-0.5 text-primary" : "opacity-0"
                            )}
                          />
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between border-t border-border-subtle bg-surface-canvas/50 px-4 py-2.5 text-[10px] font-medium text-petrol/50">
                <span>Naviguer avec ↑ ↓ · Valider avec Entrée</span>
                <span className="font-mono">⌘K / Ctrl+K</span>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
