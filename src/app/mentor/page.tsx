"use client";

import React, { Suspense, useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useSearchParams } from "next/navigation";
import { DoubleBezelContainer } from "@/components/ui/DoubleBezelContainer";
import { Logo } from "@/components/ui/Logo";
import { cn } from "@/lib/utils";
import {
  Send,
  Brain,
  Copy,
  Check,
  RotateCcw,
  Lightbulb,
} from "lucide-react";
import { PageTransition } from "@/components/ui/PageTransition";
import { useToast } from "@/components/ui/ToastProvider";
import { EASE_FLUID, SPRING_SNAPPY } from "@/components/ui/MotionPrimitives";
import { submitMentorQuery } from "@/app/actions/ai";
import { ChatMessageContent } from "@/components/mentor/ChatMessageContent";

interface MentorStep {
  t: string;
  c: string;
}

interface ChatMessage {
  id: string;
  role: "mentor" | "user";
  content: string;
  formula?: string;
  steps?: MentorStep[];
  suggestions?: string[];
  timestamp: string;
}

const domains = [
  "Mon Domaine Profil",
  "Droit & Politiques",
  "Médecine & Santé",
  "Informatique",
  "Génie Civil",
  "Économie & Gestion",
  "Maths & Physiques",
  "Lettres & Philo",
] as const;

type Subject = (typeof domains)[number];

const initialMessages: ChatMessage[] = [
  {
    id: "m-1",
    role: "mentor",
    content:
      "Bonjour ! Je suis prêt à vous accompagner. Sur quelle notion souhaitez-vous travailler aujourd’hui ?",
    suggestions: [
      "Procédé de Gram-Schmidt",
      "Convergence d’une suite",
      "Complexité d’un graphe",
    ],
    timestamp: "Maintenant",
  },
];

function buildMentorReply(
  prompt: string,
  subject: Subject,
  socraticMode: boolean
): Omit<ChatMessage, "id" | "timestamp"> {
  const lower = prompt.toLowerCase();

  if (lower.includes("exemple") || lower.includes("chiffr")) {
    return {
      role: "mentor",
      content: socraticMode
        ? "Prenons v₁ = (1, 1, 0) et v₂ = (1, 0, 1) dans ℝ³. Avant de poser w₂, quelle est la norme euclidienne ‖v₁‖ ?"
        : "Voici un exemple chiffré avec v₁ = (1, 1, 0) et v₂ = (1, 0, 1) muni du produit scalaire usuel :",
      formula: "u₁ = (1/√2, 1/√2, 0)  ·  ⟨v₂, u₁⟩ = 1/√2  ·  w₂ = (1/2, -1/2, 1)",
      steps: [
        { t: "Étape 1 · Normalisation", c: "‖v₁‖ = √(1² + 1² + 0²) = √2, donc u₁ = v₁ / √2." },
        { t: "Étape 2 · Projection", c: "w₂ = v₂ − ⟨v₂, u₁⟩u₁ = (1,0,1) − (1/2, 1/2, 0) = (1/2, -1/2, 1)." },
        { t: "Étape 3 · Conclusion", c: "Vérifiez que ⟨w₂, u₁⟩ = 0, puis divisez w₂ par ‖w₂‖ = √(3/2)." },
      ],
      suggestions: ["Passer à l'exercice", "Vérifier l'orthogonalité", "Autre méthode"],
    };
  }

  if (lower.includes("exercice") || lower.includes("sujet")) {
    return {
      role: "mentor",
      content: `Voici un exercice d’application en ${subject} pour tester votre maîtrise :`,
      formula: "Domaine : " + subject,
      steps: [
        { t: "Consigne A", c: "Identifiez les concepts et postulats clés du cours." },
        { t: "Consigne B", c: "Rédigez la première étape de votre réponse." },
      ],
      suggestions: ["Donner un indice", "Voir le corrigé complet", "Changer de domaine"],
    };
  }

  if (socraticMode) {
    return {
      role: "mentor",
      content: `Bonne question sur « ${prompt} » (${subject}). Pour ancrer le raisonnement, procédons par questionnement guidé :`,
      steps: [
        {
          t: "Question 1 · Hypothèses",
          c: "Quelles sont les conditions initiales ou théorèmes du cours applicables ici ?",
        },
        {
          t: "Question 2 · Première étape",
          c: "Essayez d’écrire la première ligne de votre réponse, je vous valide immédiatement.",
        },
      ],
      suggestions: ["Exemple pratique", "Donner un indice", "Passer en explication directe"],
    };
  }

  return {
    role: "mentor",
    content: `Voici une méthode claire et structurée en ${subject} pour aborder « ${prompt} » :`,
    formula: "Cadre d'analyse : " + subject,
    steps: [
      {
        t: "Étape 1 · Poser le cadre",
        c: "Identifiez le contexte théorique et les définitions de base.",
      },
      {
        t: "Étape 2 · Démonstration",
        c: "Déroulez l'argumentation ou la méthode usuelle.",
      },
      {
        t: "Étape 3 · Synthèse",
        c: "Vérifiez la cohérence globale et la rigueur de votre conclusion.",
      },
    ],
    suggestions: ["Exemple pratique", "Passer à l'exercice", "Résumer en 3 points"],
  };
}

function MentorWorkspace() {
  const searchParams = useSearchParams();
  const { toast } = useToast();
  const [selectedSubject, setSelectedSubject] = useState<Subject>("Mon Domaine Profil");
  const [socraticMode, setSocraticMode] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>(initialMessages);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const handledTopicRef = useRef<string | null>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [messages, isTyping]);

  const sendPrompt = async (rawText: string) => {
    const text = rawText.trim();
    if (!text || isTyping) return;

    const nowLabel = new Intl.DateTimeFormat("fr-FR", {
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date());

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      content: text,
      timestamp: nowLabel,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setIsTyping(true);

    const result = await submitMentorQuery(text, selectedSubject, socraticMode);

    if (!result.ok && result.error) {
      toast({
        title: "Erreur Groq API",
        description: result.error,
        tone: "warning",
      });
    }

    const replyContent = result.ok
      ? result.response
      : (result.error || "Désolé, une erreur est survenue lors de la communication avec le mentor IA.");
    const replyMsg: ChatMessage = {
      id: `m-${Date.now()}`,
      role: "mentor",
      content: replyContent,
      timestamp: nowLabel,
      suggestions: ["Exemple pratique", "Passer à l'exercice", "Résumer en 3 points"],
    };

    setMessages((prev) => [...prev, replyMsg]);
    setIsTyping(false);
  };

  useEffect(() => {
    const topic = searchParams.get("topic");
    if (topic && handledTopicRef.current !== topic) {
      handledTopicRef.current = topic;
      sendPrompt(`Explique-moi : ${topic}`);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  function handleCopy(msg: ChatMessage) {
    const fullText = [
      msg.content,
      msg.formula ? `Formule: ${msg.formula}` : "",
      ...(msg.steps?.map((s) => `${s.t}: ${s.c}`) ?? []),
    ]
      .filter(Boolean)
      .join("\n");

    navigator.clipboard?.writeText(fullText);
    setCopiedId(msg.id);
    toast({ title: "Réponse copiée dans le presse-papiers", tone: "success" });
    window.setTimeout(() => setCopiedId(null), 1800);
  }

  function handleReset() {
    setMessages(initialMessages);
    setIsTyping(false);
    toast({ title: "Nouvelle séance démarrée", tone: "info" });
  }

  function toggleSocratic() {
    const next = !socraticMode;
    setSocraticMode(next);
    toast({
      title: next ? "Mode Socratique activé" : "Mode Explication directe activé",
      description: next
        ? "Le mentor vous guidera par questions pour stimuler votre réflexion."
        : "Le mentor fournira les démonstrations complètes étape par étape.",
      tone: "info",
    });
  }

  return (
    <PageTransition>
      <div className="mx-auto flex h-[calc(100dvh-118px)] max-w-4xl flex-col md:h-[calc(100dvh-132px)]">
        {/* Header */}
        <header className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-surface-base shadow-ai-glow ring-1 ring-secondary/20">
              <Logo size="sm" showText={false} />
            </div>
            <div>
              <h1 className="font-poppins text-lg font-bold leading-tight text-petrol md:text-xl">
                Mentor IA
              </h1>
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-secondary">
                {socraticMode ? "Mode Socratique · Guidé" : "Expert Académique · Direct"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="hidden rounded-full border border-border-subtle bg-surface-base px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-primary/80 sm:inline-flex">
              Toutes Disciplines & Filières
            </span>
            <button
              type="button"
              onClick={handleReset}
              title="Nouvelle session"
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border-subtle bg-surface-base px-3 text-[11px] font-bold text-petrol/75 transition hover:border-primary/40 hover:text-primary"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Réinitialiser</span>
            </button>
          </div>
        </header>

        {/* Domain Pills */}
        <div className="mb-3 flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-hide">
          {domains.map((domain) => {
            const active = selectedSubject === domain;
            return (
              <button
                key={domain}
                type="button"
                onClick={() => setSelectedSubject(domain)}
                className={cn(
                  "relative shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors",
                  active ? "text-white" : "bg-surface-base text-petrol/65 hover:text-petrol"
                )}
              >
                {active && (
                  <motion.span
                    layoutId="mentorSubjectPill"
                    transition={SPRING_SNAPPY}
                    className="absolute inset-0 rounded-full bg-primary shadow-level-1"
                  />
                )}
                <span className="relative z-10">{domain}</span>
              </button>
            );
          })}
        </div>

        {/* Chat Area */}
        <DoubleBezelContainer
          outerClassName="flex-1 min-h-0 flex flex-col"
          className="flex h-full flex-col bg-surface-canvas/35"
        >
          <div
            ref={scrollRef}
            className="flex-1 space-y-5 overflow-y-auto p-4 md:p-7 scrollbar-hide"
          >
            <AnimatePresence initial={false}>
              {messages.map((msg) => (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, y: 12, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ duration: 0.35, ease: EASE_FLUID }}
                  className={cn(
                    "flex flex-col max-w-[92%] md:max-w-[82%]",
                    msg.role === "user" ? "ml-auto items-end" : "items-start"
                  )}
                >
                  <div
                    className={cn(
                      "group relative p-4 text-sm leading-relaxed shadow-level-1 md:p-5",
                      msg.role === "user"
                        ? "rounded-2xl rounded-tr-sm bg-primary text-white"
                        : "rounded-2xl rounded-tl-sm border border-border-subtle bg-surface-base text-petrol"
                    )}
                  >
                    {msg.role === "user" ? (
                      <p className="whitespace-pre-wrap">{msg.content}</p>
                    ) : (
                      <ChatMessageContent content={msg.content} />
                    )}

                    {msg.formula && (
                      <div className="mt-3 rounded-xl border border-primary/15 bg-primary/[0.06] px-3.5 py-2.5 font-mono text-xs font-medium text-primary">
                        {msg.formula}
                      </div>
                    )}

                    {msg.steps && (
                      <div className="mt-4 space-y-3 border-t border-border-subtle pt-3.5">
                        {msg.steps.map((s, idx) => (
                          <div key={idx} className="space-y-0.5">
                            <p className="text-[10px] font-bold uppercase tracking-widest text-secondary">
                              {s.t}
                            </p>
                            <p className="text-xs leading-relaxed text-petrol/75">{s.c}</p>
                          </div>
                        ))}
                      </div>
                    )}

                    {msg.role === "mentor" && (
                      <div className="mt-3 flex items-center justify-between border-t border-border-subtle/60 pt-2.5 text-[10px] text-petrol/45">
                        <span>{msg.timestamp}</span>
                        <button
                          type="button"
                          onClick={() => handleCopy(msg)}
                          className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-semibold text-petrol/55 transition hover:bg-surface-canvas hover:text-primary"
                        >
                          {copiedId === msg.id ? (
                            <>
                              <Check className="h-3 w-3 text-primary" /> Copié
                            </>
                          ) : (
                            <>
                              <Copy className="h-3 w-3" /> Copier
                            </>
                          )}
                        </button>
                      </div>
                    )}
                  </div>

                  {msg.suggestions && (
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      {msg.suggestions.map((s) => (
                        <motion.button
                          key={s}
                          type="button"
                          whileHover={{ scale: 1.03 }}
                          whileTap={{ scale: 0.96 }}
                          transition={SPRING_SNAPPY}
                          onClick={() => sendPrompt(s)}
                          className="rounded-full border border-secondary/25 bg-secondary/[0.07] px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-secondary transition hover:bg-secondary hover:text-white"
                        >
                          {s}
                        </motion.button>
                      ))}
                    </div>
                  )}
                </motion.div>
              ))}

              {isTyping && (
                <motion.div
                  key="typing-indicator"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="flex max-w-[200px] items-center gap-2 rounded-2xl rounded-tl-sm border border-border-subtle bg-surface-base px-4 py-3 shadow-level-1"
                >
                  <span className="text-xs font-semibold text-petrol/60">Le mentor rédige</span>
                  <span className="flex gap-1">
                    {[0, 1, 2].map((dot) => (
                      <motion.span
                        key={dot}
                        animate={{ y: [0, -4, 0] }}
                        transition={{
                          repeat: Infinity,
                          duration: 0.75,
                          delay: dot * 0.14,
                        }}
                        className="h-1.5 w-1.5 rounded-full bg-secondary"
                      />
                    ))}
                  </span>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendPrompt(input);
            }}
            className="border-t border-border-subtle bg-surface-base p-3.5 md:p-5"
          >
            <div className="flex items-center gap-2.5 md:gap-3">
              <div className="relative flex-1">
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder={`Posez une question en ${selectedSubject}…`}
                  className="h-12 w-full rounded-2xl border border-border-subtle bg-surface-canvas/70 pl-4 pr-12 text-sm font-medium text-petrol outline-none transition placeholder:text-petrol/40 focus:border-primary focus:bg-surface-base focus:ring-2 focus:ring-primary/15 md:h-13 md:pl-5"
                />
                <motion.button
                  type="submit"
                  disabled={!input.trim() || isTyping}
                  whileTap={{ scale: 0.92 }}
                  aria-label="Envoyer"
                  className="absolute right-1.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-xl bg-primary text-white transition hover:bg-primary-dark disabled:opacity-40"
                >
                  <Send className="h-4 w-4" />
                </motion.button>
              </div>

              <motion.button
                type="button"
                whileHover={{ scale: 1.04 }}
                whileTap={{ scale: 0.94 }}
                transition={SPRING_SNAPPY}
                onClick={toggleSocratic}
                title={socraticMode ? "Désactiver le mode Socratique" : "Activer le mode Socratique"}
                aria-pressed={socraticMode}
                className={cn(
                  "flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl transition-all",
                  socraticMode
                    ? "bg-signature-gradient text-white shadow-ai-glow"
                    : "border border-border-subtle bg-surface-canvas text-secondary hover:border-secondary/40"
                )}
              >
                {socraticMode ? <Lightbulb className="h-5 w-5" /> : <Brain className="h-5 w-5" />}
              </motion.button>
            </div>
          </form>
        </DoubleBezelContainer>
      </div>
    </PageTransition>
  );
}

export default function MentorPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-4xl space-y-4">
          <div className="skeleton-shimmer h-14 rounded-2xl" />
          <div className="skeleton-shimmer h-[500px] rounded-[2rem]" />
        </div>
      }
    >
      <MentorWorkspace />
    </Suspense>
  );
}
