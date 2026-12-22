import React from "react";
import katex from "katex";

interface ChatMessageContentProps {
  content: string;
}

export function ChatMessageContent({ content }: ChatMessageContentProps) {
  if (!content) return null;

  const htmlContent = parseAdvancedMarkdownAndLatex(content);

  return (
    <div
      className="prose prose-sm md:prose-base dark:prose-invert max-w-none break-words text-[13.5px] leading-[1.7] text-petrol sm:text-[14.5px] space-y-3 [&_.katex-display]:overflow-x-auto [&_.katex-display]:overflow-y-hidden [&_.katex-display]:py-1 [&_.katex-display]:max-w-full"
      dangerouslySetInnerHTML={{ __html: htmlContent }}
    />
  );
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function parseAdvancedMarkdownAndLatex(rawText: string): string {
  if (!rawText) return "";

  let text = rawText;

  // 0. Filter out accidental raw SVG path data strings
  const linesRaw = text.split("\n");
  const filteredLines = linesRaw.filter((line) => {
    const t = line.trim();
    if (/^[cmzshvotaq\d\s,.\-]+$/i.test(t) && t.length > 25) {
      return false;
    }
    return true;
  });
  text = filteredLines.join("\n");

  // Extract fenced code blocks first so LaTeX/markdown won't corrupt them
  const codeBlocks: string[] = [];
  text = text.replace(/```(\w+)?\n([\s\S]*?)```/g, (_, lang = "", code) => {
    const placeholder = `@@CODE_BLOCK_${codeBlocks.length}@@`;
    const langLabel = lang
      ? `<div class="mb-2 flex items-center justify-between text-[10px] font-bold uppercase tracking-widest text-petrol/45"><span>${escapeHtml(lang)}</span></div>`
      : "";
    codeBlocks.push(
      `<pre class="my-3 overflow-x-auto rounded-2xl border border-border-subtle bg-surface-canvas p-3.5 font-mono text-xs leading-relaxed text-petrol">${langLabel}<code>${escapeHtml(String(code).trimEnd())}</code></pre>`
    );
    return placeholder;
  });

  // Normalize LaTeX delimiters: \( ... \) -> $ ... $ and \[ ... \] -> $$ ... $$
  text = text
    .replace(/\\\(([\s\S]*?)\\\)/g, (_, math) => `$${math}$`)
    .replace(/\\\[([\s\S]*?)\\\]/g, (_, math) => `$$${math}$$`);

  // Normalize blackboard bold macros
  text = text
    .replace(/\\mathbb\{R\}/g, "ℝ")
    .replace(/\\mathbb\{K\}/g, "𝔽")
    .replace(/\\mathbb\{C\}/g, "ℂ")
    .replace(/\\mathbb\{N\}/g, "ℕ")
    .replace(/\\mathbb\{Z\}/g, "ℤ")
    .replace(/\\mathcal\{([A-Z])\}/g, "$1")
    .replace(/\\langle/g, "⟨")
    .replace(/\\rangle/g, "⟩");

  // 1. Render Display Math ($$...$$ and \boxed{...})
  text = text.replace(/\$\$([\s\S]*?)\$\$/g, (_, math) => {
    try {
      const rendered = katex.renderToString(math.trim(), {
        displayMode: true,
        throwOnError: false,
      });
      return `<div class="my-3 max-w-full overflow-x-auto rounded-2xl bg-primary/[0.045] px-3 py-2.5 text-center text-primary font-semibold scrollbar-hide">${rendered}</div>`;
    } catch {
      return `<div class="my-2 rounded-xl bg-red-500/10 p-2 font-mono text-xs text-red-600">${escapeHtml(math)}</div>`;
    }
  });

  text = text.replace(/\\boxed\{([\s\S]*?)\}/g, (_, math) => {
    try {
      const rendered = katex.renderToString(math.trim(), {
        displayMode: true,
        throwOnError: false,
      });
      return `<div class="my-3 max-w-full overflow-x-auto rounded-2xl border border-primary/25 bg-primary/[0.07] p-3.5 text-center text-primary shadow-level-1 scrollbar-hide">${rendered}</div>`;
    } catch {
      return `<div class="my-2 rounded-xl bg-red-500/10 p-2 font-mono text-xs text-red-600">\\boxed{${escapeHtml(math)}}</div>`;
    }
  });

  // 2. Render Inline Math ($...$)
  text = text.replace(/\$([^\$\n]+?)\$/g, (_, math) => {
    try {
      return katex.renderToString(math.trim(), {
        displayMode: false,
        throwOnError: false,
      });
    } catch {
      return `<code class="rounded bg-surface-canvas px-1.5 py-0.5 font-mono text-xs text-primary">${escapeHtml(math)}</code>`;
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

    if (/^@@CODE_BLOCK_\d+@@$/.test(trimmed)) {
      if (inTable) {
        inTable = false;
        tableHtml += "</tbody></table></div>";
        processedLines.push(tableHtml);
        tableHtml = "";
      }
      processedLines.push(trimmed);
      continue;
    }

    // Tables
    if (trimmed.startsWith("|") && trimmed.endsWith("|")) {
      if (!inTable) {
        inTable = true;
        tableHtml =
          '<div class="my-4 max-w-full overflow-x-auto rounded-2xl border border-border-subtle"><table class="w-full border-collapse text-xs sm:text-sm"><tbody>';
      }
      const cells = trimmed
        .split("|")
        .slice(1, -1)
        .map((c) => parseInlineFormatting(c.trim()));
      const isSeparator = cells.every((c) => /^:?-+:?$/.test(c.replace(/<[^>]*>/g, "").trim()));
      if (isSeparator) {
        continue;
      }
      const nextLineIsSeparator = /^\|[\s:|\-]+\|$/.test((lines[i + 1] || "").trim());
      if (nextLineIsSeparator) {
        tableHtml += `<tr class="bg-surface-canvas font-bold border-b border-border-subtle">${cells
          .map((c) => `<th class="px-3 py-2.5 text-left border-r last:border-r-0 border-border-subtle whitespace-nowrap">${c}</th>`)
          .join("")}</tr>`;
        i++; // skip separator
        continue;
      } else {
        tableHtml += `<tr class="border-b last:border-b-0 border-border-subtle hover:bg-surface-canvas/50">${cells
          .map((c) => `<td class="px-3 py-2 border-r last:border-r-0 border-border-subtle">${c}</td>`)
          .join("")}</tr>`;
      }
      continue;
    } else if (inTable) {
      inTable = false;
      tableHtml += "</tbody></table></div>";
      processedLines.push(tableHtml);
      tableHtml = "";
    }

    if (!trimmed) {
      processedLines.push('<div class="h-1.5"></div>');
      continue;
    }

    // Headings
    if (trimmed.startsWith("### ")) {
      processedLines.push(
        `<h4 class="font-poppins text-xs sm:text-sm font-bold text-primary mt-3 mb-1">${parseInlineFormatting(trimmed.slice(4))}</h4>`
      );
      continue;
    }
    if (trimmed.startsWith("## ")) {
      processedLines.push(
        `<h3 class="font-poppins text-sm sm:text-base font-bold text-petrol mt-4 mb-1.5 border-b border-border-subtle pb-1">${parseInlineFormatting(trimmed.slice(3))}</h3>`
      );
      continue;
    }
    if (trimmed.startsWith("# ")) {
      processedLines.push(
        `<h2 class="font-poppins text-base sm:text-lg font-bold text-petrol mt-4 mb-2">${parseInlineFormatting(trimmed.slice(2))}</h2>`
      );
      continue;
    }

    // Horizontal Rule (---)
    if (/^---+$/.test(trimmed)) {
      processedLines.push(`<hr class="my-4 border-t border-border-subtle" />`);
      continue;
    }

    // Bullet points (- or *)
    if (trimmed.startsWith("- ") || trimmed.startsWith("* ")) {
      const itemText = parseInlineFormatting(trimmed.replace(/^[-*]\s+/, ""));
      processedLines.push(
        `<div class="flex items-start gap-2.5 pl-1 my-1"><span class="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-secondary"></span><p class="flex-1 min-w-0 text-petrol/90">${itemText}</p></div>`
      );
      continue;
    }

    // Numbered lists (1., 2., etc.)
    if (/^\d+\.\s+/.test(trimmed)) {
      const num = trimmed.match(/^\d+/)?.[0] || "";
      const textPart = parseInlineFormatting(trimmed.replace(/^\d+\.\s*/, ""));
      processedLines.push(
        `<div class="flex items-start gap-2.5 pl-0.5 my-1.5"><span class="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/10 font-mono text-[10px] font-bold text-primary">${num}</span><p class="flex-1 min-w-0 text-petrol/90">${textPart}</p></div>`
      );
      continue;
    }

    // Blockquotes
    if (trimmed.startsWith(">")) {
      processedLines.push(
        `<div class="rounded-2xl border border-secondary/25 bg-secondary/[0.06] px-3.5 py-2.5 my-2 text-xs sm:text-sm italic text-petrol/90">${parseInlineFormatting(trimmed.replace(/^>\s*/, ""))}</div>`
      );
      continue;
    }

    // Standard paragraph
    processedLines.push(
      `<p class="text-petrol/90 leading-[1.7]">${parseInlineFormatting(trimmed)}</p>`
    );
  }

  if (inTable) {
    tableHtml += "</tbody></table></div>";
    processedLines.push(tableHtml);
  }

  let result = processedLines.join("\n");

  // Restore fenced code blocks
  codeBlocks.forEach((block, index) => {
    result = result.replace(`@@CODE_BLOCK_${index}@@`, block);
  });

  return result;
}

function parseInlineFormatting(text: string): string {
  if (!text) return "";
  // Bold **text**
  let parsed = text.replace(/\*\*(.*?)\*\*/g, '<strong class="font-bold text-petrol">$1</strong>');
  // Italic *text*
  parsed = parsed.replace(/(?<!\*)\*([^\*\n]+)\*(?!\*)/g, '<em class="italic text-petrol/90">$1</em>');
  // Inline code `code` (fixed stray comma/backtick bug!)
  parsed = parsed.replace(
    /`([^`]+)`/g,
    (_, code) =>
      `<code class="rounded-md border border-border-subtle bg-surface-canvas px-1.5 py-0.5 font-mono text-[0.88em] text-primary break-words">${escapeHtml(code)}</code>`
  );
  return parsed;
}
