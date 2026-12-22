export async function extractPdfText(file: File, maxPages = 10): Promise<string> {
  try {
    const pdfjsLib = await import("pdfjs-dist");
    if (typeof window !== "undefined") {
      pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.mjs`;
    }

    const buffer = await file.arrayBuffer();
    const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buffer) });
    const pdf = await loadingTask.promise;
    const total = Math.min(pdf.numPages, maxPages);
    const chunks: string[] = [];

    for (let pageNum = 1; pageNum <= total; pageNum += 1) {
      const page = await pdf.getPage(pageNum);
      const textContent = await page.getTextContent();
      const pageText = textContent.items
        .map((item) => ("str" in item ? item.str : ""))
        .join(" ")
        .replace(/\s+/g, " ")
        .trim();

      if (pageText) {
        chunks.push(`[Page ${pageNum}]\n${pageText}`);
      }
    }

    return chunks.join("\n\n").slice(0, 16000);
  } catch (err) {
    console.warn("PDF text extraction failed:", err);
    return "";
  }
}
