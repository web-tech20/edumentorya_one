"use client";

import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { DoubleBezelContainer } from "@/components/ui/DoubleBezelContainer";
import { IslandButton } from "@/components/ui/IslandButton";
import {
  UploadCloud,
  FileText,
  Camera,
  CheckCircle2,
  Brain,
  Download,
  X,
  FileCheck2,
  RotateCcw,
} from "lucide-react";
import { PageTransition } from "@/components/ui/PageTransition";
import {
  AnimatedProgressBar,
  AnimatedScoreRing,
  EASE_FLUID,
} from "@/components/ui/MotionPrimitives";
import { useToast } from "@/components/ui/ToastProvider";
import { cn } from "@/lib/utils";
import { submitOcrCorrection, type AttachedFilePayload } from "@/app/actions/ai";
import { ChatMessageContent } from "@/components/mentor/ChatMessageContent";
import { extractPdfText } from "@/lib/extractPdfText";

type CorrectionStep = "upload" | "analyzing" | "result";

const pipelineStages = [
  "Extraction OCR haute précision des formules et schémas",
  "Vérification logique étape par étape",
  "Calcul du barème formatif et rédaction du corrigé",
];

const subjectPresets = [
  "Droit & Politiques",
  "Médecine & Santé",
  "Informatique & Réseaux",
  "Génie Civil & Ingénierie",
  "Économie & Gestion",
  "Mathématiques & Sciences",
  "Lettres & Philosophie",
] as const;

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error("Lecture du fichier impossible"));
    reader.readAsDataURL(file);
  });
}

function getMention(score: number): string {
  if (score >= 16) return "Mention Très Bien";
  if (score >= 14) return "Mention Bien";
  if (score >= 12) return "Mention Assez Bien";
  if (score >= 10) return "Passable";
  return "À consolider";
}

export default function CorrectionsPage() {
  const router = useRouter();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const [step, setStep] = useState<CorrectionStep>("upload");
  const [subject, setSubject] = useState<(typeof subjectPresets)[number]>("Informatique & Réseaux");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [demoFileName, setDemoFileName] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [stageIndex, setStageIndex] = useState(0);
  const [resultFeedback, setResultFeedback] = useState("");
  const [resultScore, setResultScore] = useState<number>(15);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  useEffect(() => {
    if (step !== "analyzing") return;
    setStageIndex(0);

    let active = true;

    async function runAnalysis() {
      const t1 = window.setTimeout(() => {
        if (active) setStageIndex(1);
      }, 900);
      const t2 = window.setTimeout(() => {
        if (active) setStageIndex(2);
      }, 1900);

      const fileName = selectedFile?.name || demoFileName || "Copie_Devoir.pdf";
      let payload: AttachedFilePayload | undefined;

      if (selectedFile) {
        if (selectedFile.type.startsWith("image/")) {
          const base64 = await fileToBase64(selectedFile).catch(() => "");
          if (base64) {
            payload = { base64, type: "image", name: selectedFile.name };
          }
        } else if (selectedFile.type === "application/pdf") {
          const extractedText = await extractPdfText(selectedFile);
          payload = { base64: "", type: "pdf", name: selectedFile.name, extractedText };
        }
      }

      const res = await submitOcrCorrection(subject, fileName, payload);

      if (!active) return;

      window.clearTimeout(t1);
      window.clearTimeout(t2);

      if (res.ok) {
        setResultFeedback(res.response);
        setResultScore(res.score ?? 15);
        setStep("result");
        toast({
          title: "Correction OCR terminée !",
          description: `Note estimée : ${res.score ?? 15}/20. Enregistré dans vos activités.`,
          tone: "success",
        });
      } else {
        setStep("upload");
        toast({
          title: "Échec de l'analyse",
          description: res.error,
          tone: "warning",
        });
      }
    }

    runAnalysis();

    return () => {
      active = false;
    };
  }, [step, subject, selectedFile, demoFileName, toast]);

  function handleIncomingFile(file: File | undefined) {
    if (!file) return;
    setUploadError("");

    const allowed = ["image/jpeg", "image/png", "image/webp", "application/pdf"];
    if (!allowed.includes(file.type)) {
      setUploadError("Format non pris en charge. Utilisez un fichier JPEG, PNG, WEBP ou PDF.");
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setUploadError("Le fichier dépasse la taille maximale autorisée de 10 Mo.");
      return;
    }

    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setDemoFileName(null);
    setSelectedFile(file);
    if (file.type.startsWith("image/")) {
      setPreviewUrl(URL.createObjectURL(file));
    } else {
      setPreviewUrl(null);
    }
  }

  function clearFile() {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(null);
    setPreviewUrl(null);
    setDemoFileName(null);
    setUploadError("");
  }

  function startDemoAnalysis() {
    clearFile();
    setDemoFileName(`Devoir_${subject.replace(/\s+/g, "_")}.pdf`);
    setStep("analyzing");
  }

  function handleDownloadReport() {
    const content = [
      `EDUMENTORYA ONE — RELEVÉ DE CORRECTION (${subject.toUpperCase()})`,
      `Document : ${selectedFile?.name || demoFileName || "Copie étudiant"}`,
      `Note formative estimée : ${resultScore.toFixed(1).replace(".", ",")} / 20 (${getMention(resultScore)})`,
      ``,
      resultFeedback,
    ].join("\n");

    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `corrige-edumentorya-${subject.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.txt`;
    a.click();
    URL.revokeObjectURL(url);

    toast({
      title: "Corrigé téléchargé",
      description: "Le relevé détaillé a été enregistré sur votre appareil.",
      tone: "success",
    });
  }

  const rigueurPct = Math.min(98, Math.max(45, Math.round((resultScore / 20) * 100 + 4)));
  const calculPct = Math.min(96, Math.max(40, Math.round((resultScore / 20) * 100 - 3)));
  const methodePct = Math.min(98, Math.max(45, Math.round((resultScore / 20) * 100 + 1)));

  return (
    <PageTransition>
      <div className="mx-auto max-w-5xl space-y-8 pb-16">
        <header className="flex flex-col items-center gap-3 text-center sm:flex-row sm:items-end sm:justify-between sm:text-left">
          <div>
            <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.18em] text-secondary">
              Analyse OCR & Barème
            </p>
            <h1 className="font-poppins text-3xl font-bold tracking-tight text-petrol md:text-4xl">
              Correction par IA
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-petrol/65 md:text-base">
              Importez votre copie (photo ou PDF) pour obtenir une analyse méthodologique détaillée.
            </p>
          </div>
          <span className="rounded-full border border-border-subtle bg-surface-base px-3 py-1.5 text-[10px] font-bold uppercase tracking-widest text-primary">
            OCR & Vision IA
          </span>
        </header>

        <AnimatePresence mode="wait">
          {step === "upload" && (
            <motion.div
              key="upload-step"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.4, ease: EASE_FLUID }}
              className="grid grid-cols-1 gap-6 md:grid-cols-12"
            >
              <div className="space-y-4 md:col-span-8">
                {/* Subject selector */}
                <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                  <span className="w-full text-center text-xs font-bold text-petrol/60 sm:w-auto sm:text-left">
                    Matière :
                  </span>
                  {subjectPresets.map((item) => (
                    <button
                      key={item}
                      type="button"
                      onClick={() => setSubject(item)}
                      className={cn(
                        "rounded-full px-3 py-1.5 text-[11px] font-bold transition sm:px-3.5 sm:text-xs",
                        subject === item
                          ? "bg-primary text-white shadow-level-1"
                          : "border border-border-subtle bg-surface-base text-petrol/65 hover:text-petrol"
                      )}
                    >
                      {item}
                    </button>
                  ))}
                </div>

                {/* Dropzone */}
                <DoubleBezelContainer>
                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      setIsDragging(true);
                    }}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setIsDragging(false);
                      handleIncomingFile(e.dataTransfer.files?.[0]);
                    }}
                    className={cn(
                      "flex flex-col items-center justify-center rounded-[calc(2rem-0.375rem)] border-2 border-dashed p-6 text-center transition-colors sm:p-8 md:p-12",
                      isDragging
                        ? "border-primary bg-primary/[0.06]"
                        : "border-primary/20 bg-surface-canvas/30"
                    )}
                  >
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp,application/pdf"
                      className="hidden"
                      onChange={(e) => handleIncomingFile(e.target.files?.[0])}
                    />
                    <input
                      ref={cameraInputRef}
                      type="file"
                      accept="image/*"
                      capture="environment"
                      className="hidden"
                      onChange={(e) => handleIncomingFile(e.target.files?.[0])}
                    />

                    {!selectedFile ? (
                      <>
                        <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                          <UploadCloud className="h-8 w-8" />
                        </div>
                        <h3 className="font-poppins text-lg font-bold text-petrol sm:text-xl">
                          Déposez votre copie ici
                        </h3>
                        <p className="mt-1.5 text-xs font-medium text-petrol/55 md:text-sm">
                          Formats acceptés : JPEG, PNG, WEBP, PDF (Max 10 Mo)
                        </p>

                        <div className="mt-6 flex w-full flex-col justify-center gap-3 sm:w-auto sm:flex-row">
                          <IslandButton
                            icon={Camera}
                            className="w-full sm:w-auto"
                            onClick={() => cameraInputRef.current?.click()}
                          >
                            Prendre une photo
                          </IslandButton>
                          <IslandButton
                            variant="outline"
                            icon={FileText}
                            className="w-full sm:w-auto"
                            onClick={() => fileInputRef.current?.click()}
                          >
                            Choisir un fichier
                          </IslandButton>
                        </div>

                        <button
                          type="button"
                          onClick={startDemoAnalysis}
                          className="mt-5 text-xs font-bold text-secondary underline-offset-4 hover:underline"
                        >
                          Tester avec une copie d’exemple ({subject})
                        </button>
                      </>
                    ) : (
                      <div className="w-full space-y-5">
                        <div className="mx-auto flex max-w-md items-center gap-4 rounded-2xl border border-border-subtle bg-surface-base p-4 text-left shadow-level-1">
                          {previewUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={previewUrl}
                              alt="Aperçu de votre copie"
                              className="h-16 w-16 shrink-0 rounded-xl object-cover"
                            />
                          ) : (
                            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                              <FileCheck2 className="h-7 w-7" />
                            </span>
                          )}
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-bold text-petrol">
                              {selectedFile.name}
                            </p>
                            <p className="mt-0.5 font-mono text-xs text-petrol/55 tabular-nums">
                              {(selectedFile.size / (1024 * 1024)).toFixed(2)} Mo · {subject}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={clearFile}
                            aria-label="Retirer le fichier"
                            className="rounded-full p-2 text-petrol/45 transition hover:bg-surface-canvas hover:text-petrol"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>

                        <div className="flex flex-col justify-center gap-3 sm:flex-row">
                          <IslandButton
                            variant="secondary"
                            icon={FileCheck2}
                            onClick={() => setStep("analyzing")}
                          >
                            Lancer la correction
                          </IslandButton>
                          <IslandButton variant="ghost" onClick={clearFile}>
                            Changer de document
                          </IslandButton>
                        </div>
                      </div>
                    )}

                    {uploadError && (
                      <p
                        role="status"
                        className="mt-4 rounded-xl bg-red-500/10 px-4 py-2 text-xs font-semibold text-red-500"
                      >
                        {uploadError}
                      </p>
                    )}
                  </div>
                </DoubleBezelContainer>
              </div>

              <div className="space-y-5 md:col-span-4">
                <DoubleBezelContainer className="space-y-4 p-6">
                  <div className="flex items-center gap-2.5 text-secondary">
                    <FileText className="h-4 w-4" />
                    <h4 className="text-xs font-bold uppercase tracking-widest">Fonctionnement</h4>
                  </div>
                  <ul className="space-y-3.5">
                    {[
                      "Reconnaissance OCR des formules manuscrites",
                      "Repérage précis des erreurs de calcul ou signe",
                      "Propositions de rédaction rigoureuse",
                      "Note formative estimée sur 20",
                    ].map((text) => (
                      <li
                        key={text}
                        className="flex items-start gap-2.5 text-xs font-semibold text-petrol/70"
                      >
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-secondary" />
                        <span>{text}</span>
                      </li>
                    ))}
                  </ul>
                </DoubleBezelContainer>

                <DoubleBezelContainer className="bg-primary/[0.06] p-5">
                  <p className="mb-1.5 text-[10px] font-bold uppercase tracking-[0.2em] text-primary">
                    Conseil prise de vue
                  </p>
                  <p className="text-xs leading-relaxed text-petrol/70">
                    Posez votre feuille bien à plat sous une lumière homogène pour maximiser la
                    précision de lecture.
                  </p>
                </DoubleBezelContainer>
              </div>
            </motion.div>
          )}

          {step === "analyzing" && (
            <motion.div
              key="analyzing-step"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.35, ease: EASE_FLUID }}
            >
              <DoubleBezelContainer className="flex flex-col items-center justify-center space-y-8 p-8 sm:p-12 md:p-16">
                <div className="relative flex h-20 w-20 items-center justify-center">
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ repeat: Infinity, duration: 1.6, ease: "linear" }}
                    className="absolute inset-0 rounded-full border-4 border-primary/15 border-t-primary"
                  />
                  <FileCheck2 className="h-7 w-7 text-secondary" />
                </div>

                <div className="text-center">
                  <h2 className="font-poppins text-xl font-bold text-petrol sm:text-2xl">
                    Analyse de votre copie en cours…
                  </h2>
                  <p className="mt-1.5 text-xs font-medium text-petrol/55">
                    {selectedFile?.name || demoFileName} · {subject}
                  </p>
                </div>

                <div className="w-full max-w-md space-y-3">
                  {pipelineStages.map((label, idx) => {
                    const done = stageIndex > idx;
                    const active = stageIndex === idx;
                    return (
                      <motion.div
                        key={label}
                        initial={{ opacity: 0.4 }}
                        animate={{ opacity: done || active ? 1 : 0.45 }}
                        className={cn(
                          "flex items-center gap-3 rounded-2xl border px-4 py-3 text-xs font-semibold transition-colors",
                          done
                            ? "border-primary/25 bg-primary/[0.06] text-primary"
                            : active
                              ? "border-secondary/30 bg-secondary/[0.06] text-petrol"
                              : "border-border-subtle bg-surface-canvas/60 text-petrol/50"
                        )}
                      >
                        <CheckCircle2
                          className={cn(
                            "h-4 w-4 shrink-0",
                            done ? "text-primary" : active ? "animate-pulse text-secondary" : "opacity-30"
                          )}
                        />
                        <span>{label}</span>
                      </motion.div>
                    );
                  })}
                </div>
              </DoubleBezelContainer>
            </motion.div>
          )}

          {step === "result" && (
            <motion.div
              key="result-step"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.45, ease: EASE_FLUID }}
            >
              <DoubleBezelContainer className="p-5 sm:p-7 md:p-10">
                <div className="flex flex-col gap-8 lg:flex-row lg:gap-10">
                  {/* Left Score & Metrics */}
                  <div className="space-y-5 lg:w-1/3">
                    <div className="flex flex-col items-center rounded-3xl border border-primary/15 bg-primary/[0.04] p-6 text-center">
                      <span className="mb-3 text-[10px] font-bold uppercase tracking-[0.2em] text-petrol/50">
                        Note Formative · {subject}
                      </span>
                      <AnimatedScoreRing score={resultScore} size={146} />
                      <span className="mt-4 rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-emerald-600">
                        {getMention(resultScore)}
                      </span>
                    </div>

                    <div className="space-y-4 rounded-2xl border border-border-subtle bg-surface-canvas/50 p-5">
                      <h4 className="text-[10px] font-bold uppercase tracking-widest text-petrol/50">
                        Indicateurs estimés
                      </h4>
                      {[
                        { l: "Rigueur", v: rigueurPct, tone: "bg-primary" },
                        { l: "Calcul", v: calculPct, tone: "bg-secondary" },
                        { l: "Méthode", v: methodePct, tone: "bg-tertiary" },
                      ].map((s, i) => (
                        <div key={s.l} className="space-y-1.5">
                          <div className="flex justify-between text-xs font-bold">
                            <span>{s.l}</span>
                            <span className="tabular-nums">{s.v}%</span>
                          </div>
                          <AnimatedProgressBar value={s.v} delay={0.1 * i} barClassName={s.tone} />
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Right AI Detailed Feedback */}
                  <div className="min-w-0 flex-1 space-y-6">
                    <div className="flex items-center gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-secondary/10 text-secondary">
                        <Brain className="h-5 w-5" />
                      </span>
                      <div className="min-w-0">
                        <h2 className="font-poppins text-xl font-bold text-petrol">
                          Feedback du Mentor
                        </h2>
                        <p className="truncate text-xs text-petrol/55">
                          Document : {selectedFile?.name || demoFileName}
                        </p>
                      </div>
                    </div>

                    <div className="rounded-2xl border border-border-subtle bg-surface-canvas/40 p-4 sm:p-5">
                      <ChatMessageContent content={resultFeedback} />
                    </div>

                    <div className="flex flex-col gap-3 border-t border-border-subtle pt-5 sm:flex-row sm:flex-wrap">
                      <IslandButton
                        variant="secondary"
                        icon={Brain}
                        className="w-full sm:w-auto"
                        onClick={() =>
                          router.push(
                            `/mentor?topic=${encodeURIComponent(
                              `Approfondir la correction de mon devoir ${selectedFile?.name || demoFileName} en ${subject}`
                            )}`
                          )
                        }
                      >
                        Approfondir avec le Mentor
                      </IslandButton>
                      <IslandButton
                        variant="outline"
                        icon={Download}
                        className="w-full sm:w-auto"
                        onClick={handleDownloadReport}
                      >
                        Télécharger le corrigé
                      </IslandButton>
                      <IslandButton
                        variant="ghost"
                        icon={RotateCcw}
                        className="w-full sm:w-auto"
                        onClick={() => {
                          clearFile();
                          setStep("upload");
                        }}
                      >
                        Nouvelle correction
                      </IslandButton>
                    </div>
                  </div>
                </div>
              </DoubleBezelContainer>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </PageTransition>
  );
}
