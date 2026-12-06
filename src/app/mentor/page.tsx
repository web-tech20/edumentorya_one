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
  History,
  Plus,
  Trash2,
  X,
  MessageSquare,
} from "lucide-react";
import { PageTransition } from "@/components/ui/PageTransition";
import { useToast } from "@/components/ui/ToastProvider";
import { EASE_FLUID, SPRING_SNAPPY } from "@/components/ui/MotionPrimitives";
import { submitMentorQuery } from "@/app/actions/ai";
import { ChatMessageContent } from "@/components/mentor/ChatMessageContent";
import { IslandButton } from "@/components/ui/IslandButton";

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

interface ChatConversation {
  id: string;
  title: string;
  domain: string;
  messages: ChatMessage[];
  updatedAt: number;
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
      "Bonjour ! Je suis votre mentor académique IA. Posez-moi vos questions de cours, de méthodologie ou d'exercices dans n'importe quelle discipline.",
    suggestions: [
      "Expliquer un théorème clé",
      "Corrigé d'exercice pas à pas",
      "Méthode de dissertation",
    ],
    timestamp: "Maintenant",
  },
];

function MentorWorkspace() {
  const searchParams = useSearchParams();
  const { toast } = useToast();
  const [selectedSubject, setSelectedSubject] = useState<Subject>("Mon Domaine Profil");
  const [socraticMode, setSocraticMode] = useState(false);

  const [conversations, setConversations] = useState<ChatConversation[]>([]);
  const [activeConvId, setActiveConvId] = useState<string>("");
  const [messages, setMessages] = useState<ChatMessage[]>(initialMessages);
  const [historyOpen, setHistoryOpen] = useState(false);

  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const handledTopicRef = useRef<string | null>(null);

  // Load conversations from localStorage on mount
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("edumentorya_chat_history");
      if (saved) {
        const parsed: ChatConversation[] = JSON.parse(saved);
        if (parsed.length > 0) {
          setConversations(parsed);
          setActiveConvId(parsed[0].id);
          setMessages(parsed[0].messages);
          setSelectedSubject((parsed[0].domain as Subject) || "Mon Domaine Profil");
          return;
        }
      }
    } catch {
      // fallback
    }

    // Default initial conversation
    const defaultId = `conv-${Date.now()}`;
    const initialConv: ChatConversation = {
      id: defaultId,
      title: "Nouvelle session",
      domain: "Mon Domaine Profil",
      messages: initialMessages,
      updatedAt: Date.now(),
    };
    setConversations([initialConv]);
    setActiveConvId(defaultId);
  }, []);

  // Save conversations to localStorage whenever messages change
  useEffect(() => {
    if (!activeConvId) return;
    setConversations((prev) => {
      const index = prev.findIndex((c) => c.id === activeConvId);
      const title = messages.length > 1 ? messages[1].content.slice(0, 32) + "..." : "Nouvelle session";
      const updatedConv: ChatConversation = {
        id: activeConvId,
        title,
        domain: selectedSubject,
        messages,
        updatedAt: Date.now(),
      };

      let next: ChatConversation[];
      if (index >= 0) {
        next = [...prev];
        next[index] = updatedConv;
      } else {
        next = [updatedConv, ...prev];
      }

      try {
        window.localStorage.setItem("edumentorya_chat_history", JSON.stringify(next));
      } catch {
        // ignore storage error
      }
      return next;
    });
  }, [messages, selectedSubject, activeConvId]);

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

  function handleNewChat() {
    const newId = `conv-${Date.now()}`;
    const newConv: ChatConversation = {
      id: newId,
      title: "Nouvelle session",
      domain: selectedSubject,
      messages: initialMessages,
      updatedAt: Date.now(),
    };
    setConversations((prev) => [newConv, ...prev]);
    setActiveConvId(newId);
    setMessages(initialMessages);
    setHistoryOpen(false);
    toast({ title: "Nouvelle conversation créée", tone: "info" });
  }

  function handleSelectChat(conv: ChatConversation) {
    setActiveConvId(conv.id);
    setMessages(conv.messages);
    setSelectedSubject((conv.domain as Subject) || "Mon Domaine Profil");
    setHistoryOpen(false);
  }

  function handleDeleteChat(e: React.MouseEvent, id: string) {
    e.stopPropagation();
    const next = conversations.filter((c) => c.id !== id);
    setConversations(next);
    try {
      window.localStorage.setItem("edumentorya_chat_history", JSON.stringify(next));
    } catch {
      // ignore
    }

    if (activeConvId === id) {
      if (next.length > 0) {
        setActiveConvId(next[0].id);
        setMessages(next[0].messages);
      } else {
        handleNewChat();
      }
    }
    toast({ title: "Conversation supprimée", tone: "info" });
  }

  function handleCopy(msg: ChatMessage) {
    navigator.clipboard?.writeText(msg.content);
    setCopiedId(msg.id);
    toast({ title: "Réponse copiée dans le presse-papiers", tone: "success" });
    window.setTimeout(() => setCopiedId(null), 1800);
  }

  function handleReset() {
    setMessages(initialMessages);
    setIsTyping(false);
    toast({ title: "Séance réinitialisée", tone: "info" });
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
            <button
              type="button"
              onClick={() => setHistoryOpen(true)}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border-subtle bg-surface-base px-3 text-[11px] font-bold text-petrol transition hover:border-primary/40 hover:text-primary"
            >
              <History className="h-3.5 w-3.5 text-primary" />
              <span className="hidden sm:inline">Historique ({conversations.length})</span>
            </button>
            <button
              type="button"
              onClick={handleNewChat}
              title="Nouvelle conversation"
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-primary px-3 text-[11px] font-bold text-white transition hover:bg-primary-dark"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Nouveau</span>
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
                    "flex flex-col max-w-[92%] md:max-w-[88%]",
                    msg.role === "user" ? "ml-auto items-end" : "items-start"
                  )}
                >
                  <div
                    className={cn(
                      "group relative p-4 text-sm leading-relaxed shadow-level-1 md:p-5",
                      msg.role === "user"
                        ? "rounded-2xl rounded-tr-sm bg-primary text-white whitespace-pre-wrap"
                        : "rounded-2xl rounded-tl-sm border border-border-subtle bg-surface-base text-petrol w-full"
                    )}
                  >
                    {msg.role === "user" ? (
                      <p>{msg.content}</p>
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
                  <span className="text-xs font-semibold text-petrol/60">Le mentor réfléchit</span>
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
          <div className="border-t border-border-subtle bg-surface-base p-4 md:p-5">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendPrompt(input);
              }}
              className="flex items-center gap-3"
            >
              <button
                type="button"
                onClick={toggleSocratic}
                title={socraticMode ? "Mode Socratique actif (guidage par questions)" : "Mode Explication directe actif"}
                className={cn(
                  "flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl transition-all",
                  socraticMode
                    ? "bg-signature-gradient text-white shadow-ai-glow"
                    : "border border-border-subtle bg-surface-canvas text-secondary hover:border-secondary/40"
                )}
              >
                <Lightbulb className="h-5 w-5" />
              </button>

              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={`Posez votre question en ${selectedSubject}…`}
                className="h-12 flex-1 rounded-2xl border border-border-subtle bg-surface-canvas/50 px-4 text-xs md:text-sm font-medium text-petrol outline-none transition placeholder:text-petrol/40 focus:border-primary focus:bg-surface-base focus:ring-2 focus:ring-primary/15"
              />

              <IslandButton
                type="submit"
                variant="primary"
                size="md"
                disabled={!input.trim() || isTyping}
                icon={Send}
              >
                Envoyer
              </IslandButton>
            </form>
          </div>
        </DoubleBezelContainer>
      </div>

      {/* History Drawer Modal */}
      <AnimatePresence>
        {historyOpen && (
          <div
            className="fixed inset-0 z-[120] flex items-center justify-end p-0 md:p-4"
            role="dialog"
            aria-modal="true"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setHistoryOpen(false)}
              className="fixed inset-0 bg-petrol/45 backdrop-blur-md"
            />

            <motion.div
              initial={{ opacity: 0, x: 50 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 50 }}
              transition={SPRING_SNAPPY}
              className="relative z-10 h-full w-full max-w-md bg-surface-base p-6 shadow-level-3 md:h-[85vh] md:rounded-[2rem] flex flex-col"
            >
              <div className="flex items-center justify-between border-b border-border-subtle pb-4">
                <div className="flex items-center gap-2">
                  <History className="h-5 w-5 text-primary" />
                  <h2 className="font-poppins text-lg font-bold text-petrol">
                    Historique des conversations
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setHistoryOpen(false)}
                  aria-label="Fermer"
                  className="rounded-full p-2 text-petrol/50 hover:bg-surface-canvas hover:text-petrol"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="my-4">
                <IslandButton
                  variant="primary"
                  className="w-full"
                  icon={Plus}
                  onClick={handleNewChat}
                >
                  Nouvelle conversation
                </IslandButton>
              </div>

              <div className="flex-1 overflow-y-auto space-y-2.5 pr-1 scrollbar-hide">
                {conversations.length > 0 ? (
                  conversations.map((conv) => {
                    const active = conv.id === activeConvId;
                    return (
                      <div
                        key={conv.id}
                        onClick={() => handleSelectChat(conv)}
                        className={cn(
                          "group relative flex items-center justify-between rounded-2xl border p-4 text-left transition cursor-pointer",
                          active
                            ? "border-primary bg-primary/[0.08] shadow-level-1"
                            : "border-border-subtle bg-surface-canvas/50 hover:border-primary/40 hover:bg-surface-canvas"
                        )}
                      >
                        <div className="flex items-start gap-3 min-w-0 flex-1">
                          <MessageSquare className={cn("mt-0.5 h-4 w-4 shrink-0", active ? "text-primary" : "text-petrol/40")} />
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-bold text-petrol truncate">{conv.title}</p>
                            <p className="mt-0.5 text-[10px] font-semibold text-petrol/50">
                              {conv.domain} · {new Date(conv.updatedAt).toLocaleDateString("fr-FR", { day: "numeric", month: "short" })}
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={(e) => handleDeleteChat(e, conv.id)}
                          title="Supprimer la conversation"
                          className="opacity-0 group-hover:opacity-100 rounded-lg p-1.5 text-petrol/40 hover:bg-red-500/10 hover:text-red-600 transition"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    );
                  })
                ) : (
                  <p className="py-12 text-center text-xs text-petrol/50">
                    Aucune conversation enregistrée.
                  </p>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </PageTransition>
  );
}

export default function MentorPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto flex h-[calc(100dvh-118px)] max-w-4xl flex-col items-center justify-center">
          <div className="skeleton-shimmer h-16 w-16 rounded-full" />
          <p className="mt-4 text-xs font-semibold text-petrol/60">Chargement du Mentor IA…</p>
        </div>
      }
    >
      <MentorWorkspace />
    </Suspense>
  );
}
