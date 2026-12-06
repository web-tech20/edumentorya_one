import React from "react";
import { cn } from "@/lib/utils";

interface ChatMessageContentProps {
  content: string;
}

export function ChatMessageContent({ content }: ChatMessageContentProps) {
  if (!content) return null;

  // Split content by lines or sections for structured rendering
  const lines = content.split("\n");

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

        // LaTeX / Formula blocks or blockquotes (> )
        if (trimmed.startsWith(">")) {
          return (
            <div key={idx} className="rounded-xl border border-secondary/25 bg-secondary/[0.05] p-3 my-2 font-mono text-xs text-secondary">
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

function parseInlineFormatting(text: string) {
  // Simple helper to clean up raw LaTeX brackets like \( ... \) or **bold**
  const cleaned = text
    .replace(/\\\[/g, "")
    .replace(/\\\]/g, "")
    .replace(/\\\(/g, "")
    .replace(/\\\)/g, "");

  // Split by bold markers **text**
  const parts = cleaned.split(/\*\*(.*?)\*\*/g);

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
