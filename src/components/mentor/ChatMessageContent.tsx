import React from "react";
import katex from "katex";
import { cn } from "@/lib/utils";

interface ChatMessageContentProps {
  content: string;
}

export function ChatMessageContent({ content }: ChatMessageContentProps) {
  if (!content) return null;

  const htmlContent = parseAdvancedMarkdownAndLatex(content);

  return (
    <div
      className="prose prose-sm md:prose-base dark:prose-invert max-w-none text-xs md:text-sm leading-relaxed text-petrol space-y-3.5"
      dangerouslySetInnerHTML={{ __html: htmlContent }}
    />
  );
}

function parseAdvancedMarkdownAndLatex(rawText: string): string {
  if (!rawText) return "";

  // Normalize common LaTeX blackboard symbols globally
  let text = rawText
    .replace(/\\mathbb\{R\}/g, "ℝ")
    .replace(/\\mathbb\{K\}/g, "𝔽")
    .replace(/\\mathbb\{C\}/g, "ℂ")
    .replace(/\\mathbb\{N\}/g, "ℕ")
    .replace(/\\mathbb\{Z\}/g, "ℤ")
    .replace(/\\mathcal\{([A-Z])\}/g, "$1")
    .replace(/\\langle/g, "⟨")
    .replace(/\\rangle/g, "⟩");

  // 1. Render Display Math ($$...$$ or \[...\])
  text = text.replace(/\$\$([\s\S]*?)\$\$/g, (_, math) => {
    try {
      const rendered = katex.renderToString(math.trim(), { displayMode: true, throwOnError: false });
      return `<div class="my-3 overflow-x-auto py-2 text-center text-primary font-semibold">${rendered}</div>`;
    } catch {
      return `<div class="my-2 p-2 rounded bg-red-500/10 text-red-600 font-mono text-xs">${math}</div>`;
    }
  });

  text = text.replace(/\\\[([\s\S]*?)\\\]/g, (_, math) => {
    try {
      const rendered = katex.renderToString(math.trim(), { displayMode: true, throwOnError: false });
      return `<div class="my-3 overflow-x-auto py-2 text-center text-primary font-semibold">${rendered}</div>`;
    } catch {
      return `<div class="my-2 p-2 rounded bg-red-500/10 text-red-600 font-mono text-xs">${math}</div>`;
    }
  });

  // \boxed{...}
  text = text.replace(/\\boxed\{([\s\S]*?)\}/g, (_, math) => {
    try {
      const rendered = katex.renderToString(math.trim(), { displayMode: true, throwOnError: false });
      return `<div class="my-3 rounded-2xl border border-primary/25 bg-primary/[0.06] p-4 text-center text-primary shadow-level-1 overflow-x-auto">${rendered}</div>`;
    } catch {
      return `<div class="my-2 p-2 rounded bg-red-500/10 text-red-600 font-mono text-xs">\\boxed{${math}}</div>`;
    }
  });

  // 2. Render Inline Math ($...$ or \(...\))
  text = text.replace(/\$([^\$\n]+?)\$/g, (_, math) => {
    try {
      return katex.renderToString(math.trim(), { displayMode: false, throwOnError: false });
    } catch {
      return `<code>${math}</code>`;
    }
  });

  text = text.replace(/\\\(([^\)]+?)\\\)/g, (_, math) => {
    try {
      return katex.renderToString(math.trim(), { displayMode: false, throwOnError: false });
    } catch {
      return `<code>${math}</code>`;
    }
  });

  // 3. Process blocks (Tables, Headers, Lists, Paragraphs)
  const lines = text.split("\n");
  let inTable = false;
  let tableHtml = "";
  const processedLines: string[] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();

    // Tables
    if (trimmed.startsWith("|") && trimmed.endsWith("|")) {
      if (!inTable) {
        inTable = true;
        tableHtml = '<div class="my-4 overflow-x-auto"><table class="w-full border-collapse border border-border-subtle text-xs md:text-sm">';
      }
      const cells = trimmed.split("|").slice(1, -1).map(c => parseInlineFormatting(c.trim()));
      const isHeader = lines[i + 1]?.includes("---");
      if (isHeader) {
        tableHtml += `<tr class="bg-surface-canvas font-bold border-b border-border-subtle">${cells.map(c => `<th class="px-3 py-2 text-left border-r border-border-subtle">${c}</th>`).join("")}</tr>`;
        i++; // skip separator
        continue;
      } else {
        tableHtml += `<tr class="border-b border-border-subtle hover:bg-surface-canvas/50">${cells.map(c => `<td class="px-3 py-2 border-r border-border-subtle">${c}</td>`).join("")}</tr>`;
      }
      continue;
    } else if (inTable) {
      inTable = false;
      tableHtml += "</table></div>";
      processedLines.push(tableHtml);
      tableHtml = "";
    }

    if (!trimmed) {
      processedLines.push('<div class="h-2"></div>');
      continue;
    }

    // Headings
    if (trimmed.startsWith("### ")) {
      processedLines.push(`<h4 class="font-poppins text-xs md:text-sm font-bold text-primary mt-3 mb-1">${parseInlineFormatting(trimmed.replace("### ", ""))}</h4>`);
      continue;
    }
    if (trimmed.startsWith("## ")) {
      processedLines.push(`<h3 class="font-poppins text-sm md:text-base font-bold text-petrol mt-4 mb-1.5 border-b border-border-subtle pb-1">${parseInlineFormatting(trimmed.replace("## ", ""))}</h3>`);
      continue;
    }
    if (trimmed.startsWith("# ")) {
      processedLines.push(`<h2 class="font-poppins text-base md:text-lg font-bold text-petrol mt-4 mb-2">${parseInlineFormatting(trimmed.replace("# ", ""))}</h2>`);
      continue;
    }

    // Horizontal Rule (---)
    if (trimmed.match(/^---+$/)) {
      processedLines.push(`<hr class="my-4 border-t border-border-subtle" />`);
      continue;
    }

    // Bullet points (- or *)
    if (trimmed.startsWith("- ") || trimmed.startsWith("* ")) {
      const itemText = parseInlineFormatting(trimmed.replace(/^[-*]\s+/, ""));
      processedLines.push(`<div class="flex items-start gap-2 pl-2 my-1"><span class="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-secondary"></span><p class="flex-1 text-petrol/85">${itemText}</p></div>`);
      continue;
    }

    // Numbered lists (1., 2., etc.)
    if (/^\d+\./.test(trimmed)) {
      const num = trimmed.match(/^\d+/)?.[0] || "";
      const textPart = parseInlineFormatting(trimmed.replace(/^\d+\.\s*/, ""));
      processedLines.push(`<div class="flex items-start gap-2.5 pl-1 my-1.5"><span class="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/10 font-mono text-[10px] font-bold text-primary">${num}</span><p class="flex-1 text-petrol/85">${textPart}</p></div>`);
      continue;
    }

    // Blockquotes
    if (trimmed.startsWith(">")) {
      processedLines.push(`<div class="rounded-xl border border-secondary/25 bg-secondary/[0.05] p-3 my-2 text-xs md:text-sm italic text-petrol/90">${parseInlineFormatting(trimmed.replace(/^>\s*/, ""))}</div>`);
      continue;
    }

    // Standard paragraph
    processedLines.push(`<p class="text-petrol/85 leading-relaxed">${parseInlineFormatting(trimmed)}</p>`);
  }

  if (inTable) {
    tableHtml += "</table></div>";
    processedLines.push(tableHtml);
  }

  return processedLines.join("\n");
}

function parseInlineFormatting(text: string): string {
  if (!text) return "";
  // Bold **text**
  let parsed = text.replace(/\*\*(.*?)\*\*/g, '<strong class="font-bold text-petrol">$1</strong>');
  // Italic *text*
  parsed = parsed.replace(/\*(.*?)\*/g, '<em class="italic text-petrol/90">$1</em>');
  // Inline code `code`
  parsed = parsed.replace(/`([^`]+)`/g, '<code class="rounded bg-surface-canvas px-1.5 py-0.5 font-mono text-xs text-primary">$1</code>');
  return parsed;
}
