import React from "react";
import { cn } from "@/lib/utils";

interface ChatMessageContentProps {
  content: string;
}

export function ChatMessageContent({ content }: ChatMessageContentProps) {
  if (!content) return null;

  // Clean and parse raw LaTeX math symbols into clean Unicode
  const cleanText = formatLatexToReadable(content);
  const lines = cleanText.split("\n");

  return (
    <div className="space-y-2.5 text-xs md:text-sm leading-relaxed text-petrol">
      {lines.map((line, idx) => {
        const trimmed = line.trim();

        if (!trimmed) {
          return <div key={idx} className="h-1.5" />;
        }

        // Headings (## or ###)
        if (trimmed.startsWith("### ")) {
          return (
            <h4 key={idx} className="font-poppins text-xs md:text-sm font-bold text-primary mt-3 mb-1">
              {trimmed.replace("### ", "")}
            </h4>
          );
        }
        if (trimmed.startsWith("## ")) {
          return (
            <h3 key={idx} className="font-poppins text-sm md:text-base font-bold text-petrol mt-4 mb-1.5 border-b border-border-subtle pb-1">
              {trimmed.replace("## ", "")}
            </h3>
          );
        }
        if (trimmed.startsWith("# ")) {
          return (
            <h2 key={idx} className="font-poppins text-base md:text-lg font-bold text-petrol mt-4 mb-2">
              {trimmed.replace("# ", "")}
            </h2>
          );
        }

        // Bullet points (- or *)
        if (trimmed.startsWith("- ") || trimmed.startsWith("* ")) {
          const itemText = trimmed.replace(/^[-*]\s+/, "");
          return (
            <div key={idx} className="flex items-start gap-2 pl-2">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-secondary" />
              <p className="flex-1 text-petrol/85">{parseInlineFormatting(itemText)}</p>
            </div>
          );
        }

        // Numbered list items (1., 2., etc.)
        if (/^\d+\./.test(trimmed)) {
          const parts = trimmed.split(/^\d+\./);
          const num = trimmed.match(/^\d+/)?.[0] || "";
          const text = parts[1]?.trim() || trimmed;
          return (
            <div key={idx} className="flex items-start gap-2.5 pl-1 my-1">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/10 font-mono text-[10px] font-bold text-primary">
                {num}
              </span>
              <p className="flex-1 text-petrol/85">{parseInlineFormatting(text)}</p>
            </div>
          );
        }

        // Boxed equations (\boxed or formula blocks)
        if (trimmed.includes("=") && (trimmed.includes("u_") || trimmed.includes("e_") || trimmed.includes("proj") || trimmed.includes("sum"))) {
          return (
            <div key={idx} className="my-2.5 rounded-2xl border border-primary/25 bg-primary/[0.05] p-4 font-mono text-xs md:text-sm font-semibold text-primary shadow-level-1 overflow-x-auto text-center">
              {trimmed.replace(/\\boxed\{?/, "").replace(/\}?$/, "")}
            </div>
          );
        }

        // Blockquotes (> )
        if (trimmed.startsWith(">")) {
          return (
            <div key={idx} className="rounded-xl border border-secondary/25 bg-secondary/[0.06] p-3 my-2 text-xs md:text-sm italic text-petrol/90">
              {trimmed.replace(/^>\s*/, "")}
            </div>
          );
        }

        // Standard paragraph
        return (
          <p key={idx} className="text-petrol/85 leading-relaxed">
            {parseInlineFormatting(trimmed)}
          </p>
        );
      })}
    </div>
  );
}

function formatLatexToReadable(text: string): string {
  return text
    // Remove boxed wrappers and align environments cleanly
    .replace(/\\boxed\s*\{?/g, "")
    .replace(/\\begin\s*\{aligned\}/g, "")
    .replace(/\\end\s*\{aligned\}/g, "")
    .replace(/\\begin\s*\{matrix\}/g, "")
    .replace(/\\end\s*\{matrix\}/g, "")
    // LaTeX math symbols to Unicode
    .replace(/\\langle/g, "⟨")
    .replace(/\\rangle/g, "⟩")
    .replace(/\\cdot/g, "·")
    .replace(/\\le/g, "≤")
    .replace(/\\ge/g, "≥")
    .replace(/\\neq/g, "≠")
    .replace(/\\forall/g, "∀")
    .replace(/\\sum/g, "∑")
    .replace(/\\dots/g, "…")
    .replace(/\\quad/g, " ")
    .replace(/\\qquad/g, "  ")
    .replace(/\\,/g, " ")
    .replace(/\\;/g, " ")
    .replace(/\\!/g, "")
    // Fractions \frac{a}{b} -> a/b
    .replace(/\\(?:d)?frac\{([^}]+)\}\{([^}]+)\}/g, "$1 / $2")
    // Norms \|x\| -> ‖x‖
    .replace(/\\\|/g, "‖")
    // Projections \operatorname{proj} -> proj
    .replace(/\\operatorname\s*\{([^}]+)\}/g, "$1")
    // Line breaks and spacing tags in equations
    .replace(/\\\\/g, "\n")
    .replace(/\\[24]mm\]/g, "")
    .replace(/\\\[/g, "")
    .replace(/\\\]/g, "")
    .replace(/\\\(/g, "")
    .replace(/\\\)/g, "");
}

function parseInlineFormatting(text: string) {
  // Split by bold markers **text**
  const parts = text.split(/\*\*(.*?)\*\*/g);

  return parts.map((part, i) => {
    if (i % 2 === 1) {
      return (
        <strong key={i} className="font-bold text-petrol">
          {part}
        </strong>
      );
    }
    return part;
  });
}
