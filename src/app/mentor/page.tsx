"use client";

import React, { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useSearchParams } from "next/navigation";
import { Logo } from "@/components/ui/Logo";
import { cn } from "@/lib/utils";
import {
  Send,
  Copy,
  Check,
  RotateCcw,
  Lightbulb,
  History,
  Plus,
  Trash2,
  X,
  MessageSquare,
  Paperclip,
  FileText,
  Image as ImageIcon,
  SlidersHorizontal,
  ArrowDown,
  BookOpen,
  RefreshCw,
  Loader2,
  Share2,
} from "lucide-react";
import { useToast } from "@/components/ui/ToastProvider";
import { EASE_FLUID, SPRING_SNAPPY } from "@/components/ui/MotionPrimitives";
import { submitMentorQuery } from "@/app/actions/ai";
import { ChatMessageContent } from "@/components/mentor/ChatMessageContent";
import { IslandButton } from "@/components/ui/IslandButton";
import { extractPdfText } from "@/lib/extractPdfText";

interface ChatMessage {
  id: string;
  role: "mentor" | "user";
  content: string;
  suggestions?: string[];
  timestamp: string;
  fileName?: string;
  fileType?: "image" | "pdf";
  filePreview?: string;
  isError?: boolean;
  retryPrompt?: string;
}

interface ChatConversation {
  id: string;
  title: string;
  domain: string;
  messages: ChatMessage[];
  updatedAt: number;
}

interface AttachedFileState {
  base64: string;
  type: "image" | "pdf";
  name: string;
  extractedText?: string;
}

const STORAGE_KEY = "edumentorya_chat_history";

const defaultPresets = [
  "Mon Domaine Profil",
  "Droit & Politiques",
  "Médecine & Santé",
  "Informatique",
  "Génie Civil",
  "Économie & Gestion",
  "Maths & Physiques",
  "Lettres & Philo",
] as const;

const initialMessages: ChatMessage[] = [
  {
    id: "m-1",
    role: "mentor",
    content:
      "Bonjour ! Je suis votre **Mentor IA académique**. Posez-moi une question de cours, envoyez la photo d'un exercice ou joignez un PDF — je vous guide étape par étape.",
    suggestions: [
      "Expliquer un théorème clé",
      "Corrigé d'exercice pas à pas",
      "Méthode pour réussir mon partiel",
    ],
    timestamp: "Maintenant",
  },
];

function formatTitle(messages: ChatMessage[]): string {
  const firstUser = messages.find((m) => m.role === "user");
  if (!firstUser) return "Nouvelle session";
  const clean = firstUser.content.trim().replace(/\s+/g, " ");
  return clean.length > 36 ? `${clean.slice(0, 36)}…` : clean;
}

function sanitizeForStorage(convs: ChatConversation[]): ChatConversation[] {
  return convs.slice(0, 30).map((c) => ({
    ...c,
    messages: c.messages.map(({ filePreview: _fp, ...rest }) => rest),
  }));
}

function MentorWorkspace() {
  const searchParams = useSearchParams();
  const { toast } = useToast();

  const [selectedSubject, setSelectedSubject] = useState<string>("Mon Domaine Profil");
  const [customSubjectInput, setCustomSubjectInput] = useState<string>("");
  const [socraticMode, setSocraticMode] = useState(false);

  const [conversations, setConversations] = useState<ChatConversation[]>([]);
  const [activeConvId, setActiveConvId] = useState<string>("");
  const [messages, setMessages] = useState<ChatMessage[]>(initialMessages);
  const [hasLoadedStorage, setHasLoadedStorage] = useState(false);

  const [menuOpen, setMenuOpen] = useState(false);
  const [subjectSectionOpen, setSubjectSectionOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);

  const [input, setInput] = useState("");
  const [attachedFile, setAttachedFile] = useState<AttachedFileState | null>(null);
  const [isExtractingPdf, setIsExtractingPdf] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showScrollBottom, setShowScrollBottom] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const handledTopicRef = useRef<string | null>(null);

  // Load conversations once from localStorage
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed: ChatConversation[] = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setConversations(parsed);
          setActiveConvId(parsed[0].id);
          setMessages(parsed[0].messages?.length ? parsed[0].messages : initialMessages);
          setSelectedSubject(parsed[0].domain || "Mon Domaine Profil");
          setHasLoadedStorage(true);
          return;
        }
      }
    } catch {
      // ignore corrupted storage
    }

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
    setHasLoadedStorage(true);
  }, []);

  // Persist active conversation cleanly
  useEffect(() => {
    if (!hasLoadedStorage || !activeConvId) return;
    setConversations((prev) => {
      const index = prev.findIndex((c) => c.id === activeConvId);
      const updatedConv: ChatConversation = {
        id: activeConvId,
        title: formatTitle(messages),
        domain: selectedSubject,
        messages,
        updatedAt: Date.now(),
      };

      const next = index >= 0 ? [...prev] : [updatedConv, ...prev];
      if (index >= 0) {
        next[index] = updatedConv;
      }

      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(sanitizeForStorage(next)));
      } catch {
        // ignore quota exceeded
      }
      return next;
    });
  }, [messages, selectedSubject, activeConvId, hasLoadedStorage]);

  // Auto-resize textarea smoothly
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 132)}px`;
  }, [input]);

  // Scroll to bottom when new messages arrive if near bottom
  const scrollToBottom = useCallback((behavior: ScrollBehavior = "smooth") => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior });
  }, []);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    if (distanceFromBottom < 260 || isTyping) {
      scrollToBottom("smooth");
    }
  }, [messages, isTyping, scrollToBottom]);

  // Track scroll position for floating scroll-to-bottom button
  const handleScroll = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    setShowScrollBottom(distanceFromBottom > 180);
  }, []);

  // Close menu on outside click / Escape
  useEffect(() => {
    const onPointerDown = (e: PointerEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenuOpen(false);
        setHistoryOpen(false);
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      toast({
        title: "Fichier trop volumineux",
        description: "La taille maximale autorisée est de 10 Mo.",
        tone: "warning",
      });
      return;
    }

    const isImage = file.type.startsWith("image/");
    const isPdf = file.type === "application/pdf";

    if (!isImage && !isPdf) {
      toast({
        title: "Format non pris en charge",
        description: "Joignez une image (JPEG, PNG, WEBP) ou un fichier PDF.",
        tone: "warning",
      });
      return;
    }

    if (isImage) {
      const reader = new FileReader();
      reader.onload = () => {
        setAttachedFile({
          base64: reader.result as string,
          type: "image",
          name: file.name,
        });
        toast({ title: "Image prête", description: file.name, tone: "success" });
      };
      reader.readAsDataURL(file);
    } else {
      setIsExtractingPdf(true);
      const extractedText = await extractPdfText(file);
      setIsExtractingPdf(false);
      setAttachedFile({
        base64: "",
        type: "pdf",
        name: file.name,
        extractedText,
      });
      toast({
        title: extractedText ? "PDF analysé & prêt" : "PDF joint",
        description: extractedText
          ? `${file.name} — texte extrait automatiquement.`
          : `${file.name} (aucun texte sélectionnable détecté).`,
        tone: extractedText ? "success" : "info",
      });
    }
  }

  const sendPrompt = useCallback(
    async (rawText: string, options?: { isRetry?: boolean; overrideFile?: AttachedFileState | null }) => {
      const text = rawText.trim();
      const fileToSend = options?.overrideFile !== undefined ? options.overrideFile : attachedFile;
      if ((!text && !fileToSend) || isTyping) return;

      const nowLabel = new Intl.DateTimeFormat("fr-FR", {
        hour: "2-digit",
        minute: "2-digit",
      }).format(new Date());

      const historyPayload = messages
        .filter((m) => !m.isError && m.id !== "m-1")
        .slice(-6)
        .map((m) => ({
          role: m.role === "user" ? ("user" as const) : ("assistant" as const),
          content: m.content,
        }));

      if (!options?.isRetry) {
        const userMsg: ChatMessage = {
          id: `u-${Date.now()}`,
          role: "user",
          content: text || (fileToSend ? `Analyse ce fichier : ${fileToSend.name}` : ""),
          timestamp: nowLabel,
          fileName: fileToSend?.name,
          fileType: fileToSend?.type,
          filePreview: fileToSend?.type === "image" ? fileToSend.base64 : undefined,
        };
        setMessages((prev) => [...prev, userMsg]);
      } else {
        setMessages((prev) => prev.filter((m) => !m.isError));
      }

      setInput("");
      setAttachedFile(null);
      setIsTyping(true);
      setMenuOpen(false);
      requestAnimationFrame(() => scrollToBottom("smooth"));

      const result = await submitMentorQuery(
        text,
        selectedSubject,
        socraticMode,
        fileToSend || undefined,
        historyPayload
      );

      if (!result.ok) {
        toast({
          title: "Réponse indisponible",
          description: result.error,
          tone: "warning",
        });
      }

      const replyMsg: ChatMessage = result.ok
        ? {
            id: `m-${Date.now()}`,
            role: "mentor",
            content: result.response,
            timestamp: nowLabel,
            suggestions: ["Exemple concret", "Exercice d'application", "Résumer en 3 points"],
          }
        : {
            id: `err-${Date.now()}`,
            role: "mentor",
            content: result.error || "Une erreur est survenue lors de la réponse du mentor IA.",
            timestamp: nowLabel,
            isError: true,
            retryPrompt: text,
          };

      setMessages((prev) => [...prev, replyMsg]);
      setIsTyping(false);
    },
    [attachedFile, isTyping, messages, scrollToBottom, selectedSubject, socraticMode, toast]
  );

  useEffect(() => {
    const topic = searchParams.get("topic");
    if (topic && hasLoadedStorage && handledTopicRef.current !== topic) {
      handledTopicRef.current = topic;
      sendPrompt(`Explique-moi : ${topic}`);
    }
  }, [searchParams, hasLoadedStorage, sendPrompt]);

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
    setMenuOpen(false);
    toast({ title: "Nouvelle conversation créée", tone: "info" });
  }

  function handleSelectChat(conv: ChatConversation) {
    setActiveConvId(conv.id);
    setMessages(conv.messages?.length ? conv.messages : initialMessages);
    setSelectedSubject(conv.domain || "Mon Domaine Profil");
    setHistoryOpen(false);
    setMenuOpen(false);
  }

  function handleDeleteChat(e: React.MouseEvent, id: string) {
    e.stopPropagation();
    const next = conversations.filter((c) => c.id !== id);
    setConversations(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(sanitizeForStorage(next)));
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
    toast({ title: "Réponse copiée", tone: "success" });
    window.setTimeout(() => setCopiedId(null), 1800);
  }

  function handleCopyConversation() {
    const transcript = messages
      .map((m) => `[${m.role === "user" ? "Étudiant" : "Mentor IA"} · ${m.timestamp}]\n${m.content}`)
      .join("\n\n---\n\n");
    navigator.clipboard?.writeText(transcript);
    setMenuOpen(false);
    toast({ title: "Conversation entière copiée", tone: "success" });
  }

  function handleReset() {
    setMessages(initialMessages);
    setIsTyping(false);
    setMenuOpen(false);
    toast({ title: "Séance réinitialisée", tone: "info" });
  }

  function toggleSocratic() {
    const next = !socraticMode;
    setSocraticMode(next);
    toast({
      title: next ? "Mode Socratique activé" : "Mode Direct activé",
      description: next
        ? "Le mentor vous guidera par questions progressives."
        : "Le mentor fournira les explications complètes.",
      tone: "info",
    });
  }

  function applyCustomSubject() {
    const trimmed = customSubjectInput.trim();
    if (!trimmed) return;
    setSelectedSubject(trimmed);
    setCustomSubjectInput("");
    setSubjectSectionOpen(false);
    setMenuOpen(false);
    toast({ title: `Matière active : ${trimmed}`, tone: "success" });
  }

  const groupedConversations = Object.entries(
    conversations.reduce((acc, conv) => {
      const subj = conv.domain || "Mon Domaine Profil";
      if (!acc[subj]) acc[subj] = [];
      acc[subj].push(conv);
      return acc;
    }, {} as Record<string, ChatConversation[]>)
  );

  return (
    <div className="relative mx-auto flex h-full w-full max-w-5xl flex-col overflow-hidden bg-surface-base md:rounded-3xl md:border md:border-border-subtle md:shadow-level-2">
      {/* Ultra-slim Chat Toolbar */}
      <header className="relative z-20 flex h-12 shrink-0 items-center justify-between gap-2 border-b border-border-subtle/80 bg-surface-base/95 px-3 backdrop-blur-xl sm:px-4">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-surface-canvas ring-1 ring-primary/15">
            <Logo size="sm" showText={false} className="scale-[0.82]" />
            <span
              aria-hidden="true"
              className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-surface-base"
            />
          </div>
          <div className="min-w-0">
            <h1 className="truncate font-poppins text-[13px] font-bold leading-tight text-petrol sm:text-sm">
              Mentor IA
            </h1>
            <button
              type="button"
              onClick={() => {
                setMenuOpen(true);
                setSubjectSectionOpen(true);
              }}
              className="flex max-w-[180px] items-center gap-1 truncate text-[10px] font-bold uppercase tracking-wider text-secondary transition hover:text-primary sm:max-w-[300px]"
            >
              <span className="truncate">{selectedSubject}</span>
              <span className="opacity-45">·</span>
              <span className={cn("shrink-0", socraticMode ? "text-secondary" : "text-primary")}>
                {socraticMode ? "Socratique" : "Direct"}
              </span>
            </button>
          </div>
        </div>

        {/* Compact Controls: New + Unified Menu */}
        <div className="flex shrink-0 items-center gap-1.5" ref={menuRef}>
          <motion.button
            type="button"
            whileTap={{ scale: 0.92 }}
            onClick={handleNewChat}
            aria-label="Nouvelle conversation"
            title="Nouvelle conversation"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-border-subtle bg-surface-canvas/70 text-petrol transition hover:border-primary/40 hover:text-primary"
          >
            <Plus className="h-4 w-4" />
          </motion.button>

          <motion.button
            type="button"
            whileTap={{ scale: 0.94 }}
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-expanded={menuOpen}
            aria-label="Options du mentor"
            className={cn(
              "inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-[11px] font-bold transition",
              menuOpen
                ? "border-primary bg-primary text-white shadow-level-1"
                : "border-border-subtle bg-surface-canvas/70 text-petrol hover:border-primary/40 hover:text-primary"
            )}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>Menu</span>
          </motion.button>

          {/* Compact Options Popover / Mobile Centered Sheet */}
          <AnimatePresence>
            {menuOpen && (
              <>
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onClick={() => setMenuOpen(false)}
                  className="fixed inset-0 z-30 bg-petrol/25 backdrop-blur-[2px] sm:hidden"
                />
                <motion.div
                  initial={{ opacity: 0, y: 8, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.96 }}
                  transition={SPRING_SNAPPY}
                  className="fixed inset-x-3 top-[108px] z-40 mx-auto max-h-[75dvh] w-auto max-w-sm overflow-y-auto rounded-3xl bg-surface-base/75 p-1.5 ring-1 ring-border-subtle shadow-level-3 backdrop-blur-xl scrollbar-hide sm:absolute sm:inset-x-auto sm:right-0 sm:top-10 sm:mx-0 sm:w-80"
                >
                  <div className="space-y-2 rounded-[calc(1.5rem-0.375rem)] bg-surface-base p-3.5">
                    {/* Mode Socratique Toggle */}
                    <button
                      type="button"
                      onClick={toggleSocratic}
                      className="flex w-full items-center justify-between gap-3 rounded-2xl border border-border-subtle bg-surface-canvas/60 px-3.5 py-2.5 text-left transition hover:border-secondary/40"
                    >
                      <div className="flex items-center gap-2.5">
                        <span
                          className={cn(
                            "flex h-8 w-8 items-center justify-center rounded-xl transition-colors",
                            socraticMode
                              ? "bg-signature-gradient text-white shadow-ai-glow"
                              : "bg-secondary/10 text-secondary"
                          )}
                        >
                          <Lightbulb className="h-4 w-4" />
                        </span>
                        <div>
                          <p className="text-xs font-bold text-petrol">Mode Socratique</p>
                          <p className="text-[10px] text-petrol/55">
                            {socraticMode ? "Actif · Questions guidées" : "Inactif · Réponses directes"}
                          </p>
                        </div>
                      </div>
                      <span
                        className={cn(
                          "relative flex h-5 w-9 shrink-0 items-center rounded-full p-0.5 transition-colors",
                          socraticMode ? "bg-secondary" : "bg-petrol/20"
                        )}
                      >
                        <motion.span
                          layout
                          transition={SPRING_SNAPPY}
                          className={cn(
                            "h-4 w-4 rounded-full bg-white shadow-sm",
                            socraticMode ? "ml-auto" : "mr-auto"
                          )}
                        />
                      </span>
                    </button>

                    {/* Subject Selector Accordion */}
                    <div className="rounded-2xl border border-border-subtle bg-surface-canvas/40">
                      <button
                        type="button"
                        onClick={() => setSubjectSectionOpen((v) => !v)}
                        className="flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                            <BookOpen className="h-4 w-4" />
                          </span>
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-petrol">Matière active</p>
                            <p className="truncate text-[10px] font-semibold text-primary">
                              {selectedSubject}
                            </p>
                          </div>
                        </div>
                        <span className="text-[10px] font-bold text-petrol/45">
                          {subjectSectionOpen ? "Fermer" : "Changer"}
                        </span>
                      </button>

                      <AnimatePresence initial={false}>
                        {subjectSectionOpen && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: "auto" }}
                            exit={{ opacity: 0, height: 0 }}
                            className="overflow-hidden border-t border-border-subtle/70"
                          >
                            <div className="space-y-2.5 p-3">
                              <div className="flex flex-wrap gap-1.5">
                                {defaultPresets.map((preset) => {
                                  const active = selectedSubject === preset;
                                  return (
                                    <button
                                      key={preset}
                                      type="button"
                                      onClick={() => {
                                        setSelectedSubject(preset);
                                        setSubjectSectionOpen(false);
                                        setMenuOpen(false);
                                        toast({ title: `Matière : ${preset}`, tone: "info" });
                                      }}
                                      className={cn(
                                        "rounded-full px-2.5 py-1 text-[10.5px] font-bold transition",
                                        active
                                          ? "bg-primary text-white shadow-level-1"
                                          : "border border-border-subtle bg-surface-base text-petrol/75 hover:border-primary/40 hover:text-primary"
                                      )}
                                    >
                                      {preset}
                                    </button>
                                  );
                                })}
                              </div>
                              <div className="flex items-center gap-1.5">
                                <input
                                  type="text"
                                  value={customSubjectInput}
                                  onChange={(e) => setCustomSubjectInput(e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === "Enter") {
                                      e.preventDefault();
                                      applyCustomSubject();
                                    }
                                  }}
                                  placeholder="Autre matière…"
                                  className="h-9 min-w-0 flex-1 rounded-xl border border-border-subtle bg-surface-base px-3 text-xs text-petrol outline-none focus:border-primary"
                                />
                                <button
                                  type="button"
                                  onClick={applyCustomSubject}
                                  className="h-9 shrink-0 rounded-xl bg-primary px-3 text-[11px] font-bold text-white transition hover:bg-primary-dark"
                                >
                                  OK
                                </button>
                              </div>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>

                    {/* Action Items */}
                    <div className="space-y-1 border-t border-border-subtle pt-2">
                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpen(false);
                          setHistoryOpen(true);
                        }}
                        className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold text-petrol transition hover:bg-surface-canvas hover:text-primary"
                      >
                        <span className="flex items-center gap-2.5">
                          <History className="h-4 w-4 text-primary" />
                          Historique des sessions
                        </span>
                        <span className="rounded-full bg-primary/10 px-2 py-0.5 font-mono text-[10px] font-bold text-primary">
                          {conversations.length}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={handleCopyConversation}
                        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-petrol transition hover:bg-surface-canvas hover:text-primary"
                      >
                        <Share2 className="h-4 w-4 text-petrol/55" />
                        Copier la conversation
                      </button>

                      <button
                        type="button"
                        onClick={handleReset}
                        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-red-500 transition hover:bg-red-500/10"
                      >
                        <RotateCcw className="h-4 w-4" />
                        Réinitialiser la séance
                      </button>
                    </div>
                  </div>
                </motion.div>
              </>
            )}
          </AnimatePresence>
        </div>
      </header>

      {/* Main Full-Space Messages Area */}
      <div className="relative flex min-h-0 flex-1 flex-col bg-surface-canvas/35">
        <div
          ref={scrollRef}
          onScroll={handleScroll}
          className="flex-1 overflow-y-auto overscroll-contain px-3 py-4 sm:px-6 sm:py-6"
        >
          <div className="mx-auto flex max-w-3xl flex-col space-y-4 sm:space-y-5">
            <AnimatePresence initial={false}>
              {messages.map((msg) => (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, y: 12, scale: 0.985 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ duration: 0.3, ease: EASE_FLUID }}
                  className={cn(
                    "flex flex-col",
                    msg.role === "user"
                      ? "ml-auto max-w-[88%] items-end sm:max-w-[78%]"
                      : "w-full items-start"
                  )}
                >
                  <div
                    className={cn(
                      "relative min-w-0 max-w-full shadow-level-1",
                      msg.role === "user"
                        ? "rounded-2xl rounded-tr-sm bg-primary px-4 py-3 text-[14px] leading-relaxed text-white whitespace-pre-wrap break-words"
                        : msg.isError
                          ? "w-full rounded-2xl rounded-tl-sm border border-amber-500/30 bg-amber-500/[0.08] px-4 py-3.5 text-petrol"
                          : "w-full rounded-2xl rounded-tl-sm border border-border-subtle/80 bg-surface-base px-4 py-3.5 text-petrol sm:px-5 sm:py-4"
                    )}
                  >
                    {msg.filePreview && (
                      <div className="mb-2.5 overflow-hidden rounded-xl border border-white/15">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={msg.filePreview}
                          alt={msg.fileName || "Image jointe"}
                          className="max-h-56 w-full object-cover"
                        />
                      </div>
                    )}

                    {msg.fileName && !msg.filePreview && (
                      <div
                        className={cn(
                          "mb-2.5 inline-flex max-w-full items-center gap-2 rounded-xl px-3 py-1.5 text-xs font-semibold",
                          msg.role === "user" ? "bg-white/15 text-white" : "bg-surface-canvas text-primary"
                        )}
                      >
                        {msg.fileType === "image" ? (
                          <ImageIcon className="h-3.5 w-3.5 shrink-0" />
                        ) : (
                          <FileText className="h-3.5 w-3.5 shrink-0" />
                        )}
                        <span className="truncate">{msg.fileName}</span>
                      </div>
                    )}

                    {msg.role === "user" ? (
                      <p className="leading-relaxed">{msg.content}</p>
                    ) : (
                      <ChatMessageContent content={msg.content} />
                    )}

                    {msg.isError && msg.retryPrompt !== undefined && (
                      <button
                        type="button"
                        onClick={() => sendPrompt(msg.retryPrompt || "", { isRetry: true })}
                        className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-amber-500/20 px-3 py-1.5 text-[11px] font-bold text-amber-700 transition hover:bg-amber-500/30 dark:text-amber-300"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        Réessayer
                      </button>
                    )}

                    {msg.role === "mentor" && !msg.isError && (
                      <div className="mt-3 flex items-center justify-between border-t border-border-subtle/60 pt-2 text-[10px] text-petrol/45">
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
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {msg.suggestions.map((s) => (
                        <motion.button
                          key={s}
                          type="button"
                          whileHover={{ scale: 1.03 }}
                          whileTap={{ scale: 0.96 }}
                          transition={SPRING_SNAPPY}
                          onClick={() => sendPrompt(s)}
                          className="rounded-full border border-secondary/25 bg-secondary/[0.07] px-3 py-1.5 text-[10.5px] font-bold text-secondary transition hover:bg-secondary hover:text-white"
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
                  initial={{ opacity: 0, y: 10, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="inline-flex w-fit items-center gap-2.5 rounded-2xl rounded-tl-sm border border-border-subtle bg-surface-base px-4 py-3 shadow-level-1"
                >
                  <span className="text-xs font-semibold text-petrol/65">Le mentor réfléchit</span>
                  <span className="flex gap-1">
                    {[0, 1, 2].map((dot) => (
                      <motion.span
                        key={dot}
                        animate={{ y: [0, -4, 0], opacity: [0.45, 1, 0.45] }}
                        transition={{
                          repeat: Infinity,
                          duration: 0.8,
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
        </div>

        {/* Scroll-to-bottom Floating Button */}
        <AnimatePresence>
          {showScrollBottom && (
            <motion.button
              type="button"
              initial={{ opacity: 0, y: 10, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.9 }}
              transition={SPRING_SNAPPY}
              onClick={() => scrollToBottom("smooth")}
              aria-label="Descendre aux derniers messages"
              className="absolute bottom-3 left-1/2 z-10 flex h-8 w-8 -translate-x-1/2 items-center justify-center rounded-full border border-border-subtle bg-surface-base/95 text-petrol shadow-level-2 backdrop-blur-md transition hover:border-primary hover:text-primary"
            >
              <ArrowDown className="h-4 w-4" />
            </motion.button>
          )}
        </AnimatePresence>
      </div>

      {/* Bottom Composer Dock (Always Fully Visible!) */}
      <div className="shrink-0 border-t border-border-subtle bg-surface-base/95 px-2.5 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur-xl sm:px-4 sm:py-3">
        <div className="mx-auto w-full max-w-3xl space-y-2">
          {/* Attached File / PDF Extracting Chip */}
          <AnimatePresence>
            {(attachedFile || isExtractingPdf) && (
              <motion.div
                initial={{ opacity: 0, y: 6, height: 0 }}
                animate={{ opacity: 1, y: 0, height: "auto" }}
                exit={{ opacity: 0, y: 4, height: 0 }}
                className="overflow-hidden"
              >
                <div className="flex items-center justify-between gap-2 rounded-2xl border border-primary/25 bg-primary/[0.08] px-3 py-2 text-xs font-semibold text-primary">
                  <div className="flex min-w-0 items-center gap-2.5">
                    {isExtractingPdf ? (
                      <>
                        <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
                        <span className="truncate">Extraction du texte PDF…</span>
                      </>
                    ) : attachedFile?.type === "image" ? (
                      <>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={attachedFile.base64}
                          alt="Aperçu"
                          className="h-8 w-8 shrink-0 rounded-lg object-cover ring-1 ring-primary/20"
                        />
                        <span className="truncate">{attachedFile.name}</span>
                      </>
                    ) : (
                      <>
                        <FileText className="h-4 w-4 shrink-0" />
                        <span className="truncate">{attachedFile?.name}</span>
                      </>
                    )}
                  </div>
                  {attachedFile && (
                    <button
                      type="button"
                      onClick={() => setAttachedFile(null)}
                      aria-label="Retirer la pièce jointe"
                      className="rounded-full p-1 transition hover:bg-primary/15"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,application/pdf"
            className="hidden"
            onChange={handleFileSelect}
          />

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendPrompt(input);
            }}
            className="flex w-full items-end gap-1.5 rounded-[24px] border border-border-subtle bg-surface-canvas/70 p-1.5 transition focus-within:border-primary/60 focus-within:bg-surface-base focus-within:ring-2 focus-within:ring-primary/15 sm:gap-2 sm:p-2"
          >
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isExtractingPdf}
              aria-label="Joindre une image ou un PDF"
              title="Joindre une image ou un PDF"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-petrol/65 transition hover:bg-surface-base hover:text-primary active:scale-95 disabled:opacity-50"
            >
              <Paperclip className="h-[18px] w-[18px]" />
            </button>

            <button
              type="button"
              onClick={toggleSocratic}
              aria-label={socraticMode ? "Désactiver le mode Socratique" : "Activer le mode Socratique"}
              title={socraticMode ? "Mode Socratique actif" : "Activer le mode Socratique"}
              className={cn(
                "hidden h-9 w-9 shrink-0 items-center justify-center rounded-full transition active:scale-95 sm:flex",
                socraticMode
                  ? "bg-signature-gradient text-white shadow-ai-glow"
                  : "text-secondary/80 hover:bg-secondary/10 hover:text-secondary"
              )}
            >
              <Lightbulb className="h-[18px] w-[18px]" />
            </button>

            <textarea
              ref={textareaRef}
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey && typeof window !== "undefined" && window.innerWidth >= 768) {
                  e.preventDefault();
                  sendPrompt(input);
                }
              }}
              placeholder="Posez votre question…"
              className="max-h-32 min-h-[36px] min-w-0 flex-1 resize-none bg-transparent py-2 text-[16px] leading-[1.35] text-petrol outline-none placeholder:text-petrol/40 md:text-sm"
            />

            <motion.button
              type="submit"
              whileTap={{ scale: 0.92 }}
              disabled={(!input.trim() && !attachedFile) || isTyping || isExtractingPdf}
              aria-label="Envoyer le message"
              className={cn(
                "flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-all sm:h-10 sm:w-10",
                (!input.trim() && !attachedFile) || isTyping || isExtractingPdf
                  ? "bg-petrol/10 text-petrol/35"
                  : "bg-primary text-white shadow-level-1 hover:bg-primary-dark hover:shadow-level-2"
              )}
            >
              {isTyping ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4 translate-x-[0.5px]" />
              )}
            </motion.button>
          </form>
        </div>
      </div>

      {/* History Drawer Modal */}
      <AnimatePresence>
        {historyOpen && (
          <div
            className="fixed inset-0 z-[130] flex items-center justify-center p-3 sm:justify-end sm:p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Historique des conversations"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setHistoryOpen(false)}
              className="fixed inset-0 bg-petrol/45 backdrop-blur-md"
            />

            <motion.div
              initial={{ opacity: 0, x: 40, scale: 0.98 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: 40, scale: 0.98 }}
              transition={SPRING_SNAPPY}
              className="relative z-10 flex h-[82dvh] w-full max-w-md flex-col rounded-[2rem] bg-surface-base p-5 shadow-level-3 sm:h-[88dvh] sm:p-6"
            >
              <div className="flex items-center justify-between border-b border-border-subtle pb-4">
                <div className="flex items-center gap-2">
                  <History className="h-5 w-5 text-primary" />
                  <h2 className="font-poppins text-base font-bold text-petrol sm:text-lg">
                    Historique
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setHistoryOpen(false)}
                  aria-label="Fermer"
                  className="rounded-full p-2 text-petrol/50 transition hover:bg-surface-canvas hover:text-petrol"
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

              <div className="flex-1 space-y-4 overflow-y-auto pr-1 scrollbar-hide">
                {groupedConversations.length > 0 ? (
                  groupedConversations.map(([subject, convs]) => (
                    <div key={subject} className="space-y-2">
                      <div className="sticky top-0 z-10 bg-surface-base py-1">
                        <span className="inline-flex items-center rounded-full bg-primary/10 px-3 py-1 font-poppins text-[10px] font-bold uppercase tracking-wider text-primary">
                          {subject} ({convs.length})
                        </span>
                      </div>
                      <div className="space-y-2">
                        {convs.map((conv) => {
                          const active = conv.id === activeConvId;
                          return (
                            <div
                              key={conv.id}
                              onClick={() => handleSelectChat(conv)}
                              className={cn(
                                "group relative flex cursor-pointer items-center justify-between gap-2 rounded-2xl border p-3.5 text-left transition",
                                active
                                  ? "border-primary bg-primary/[0.08] shadow-level-1"
                                  : "border-border-subtle bg-surface-canvas/50 hover:border-primary/40 hover:bg-surface-canvas"
                              )}
                            >
                              <div className="flex min-w-0 flex-1 items-start gap-3">
                                <MessageSquare
                                  className={cn(
                                    "mt-0.5 h-4 w-4 shrink-0",
                                    active ? "text-primary" : "text-petrol/40"
                                  )}
                                />
                                <div className="min-w-0 flex-1">
                                  <p className="truncate text-xs font-bold text-petrol">
                                    {conv.title}
                                  </p>
                                  <p className="mt-0.5 text-[10px] font-semibold text-petrol/50">
                                    {new Date(conv.updatedAt).toLocaleDateString("fr-FR", {
                                      day: "numeric",
                                      month: "short",
                                      hour: "2-digit",
                                      minute: "2-digit",
                                    })}
                                  </p>
                                </div>
                              </div>

                              <button
                                type="button"
                                onClick={(e) => handleDeleteChat(e, conv.id)}
                                aria-label="Supprimer la conversation"
                                title="Supprimer la conversation"
                                className="rounded-lg p-1.5 text-petrol/45 opacity-100 transition hover:bg-red-500/10 hover:text-red-600 sm:opacity-0 sm:group-hover:opacity-100"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))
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
    </div>
  );
}

export default function MentorPage() {
  return (
    <Suspense
      fallback={
        <div className="flex h-full w-full flex-col items-center justify-center">
          <div className="skeleton-shimmer h-14 w-14 rounded-full" />
          <p className="mt-3 text-xs font-semibold text-petrol/60">Chargement du Mentor IA…</p>
        </div>
      }
    >
      <MentorWorkspace />
    </Suspense>
  );
}
