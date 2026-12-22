/** Текст из файла резюме: PDF, DOCX или TXT. Сам файл нигде не сохраняется. */
export const CV_ACCEPT = ".pdf,.docx,.txt";
const MAX = 8 * 1024 * 1024;

export async function fileToText(file: File): Promise<string> {
  if (file.size > MAX) throw new Error("Файл больше 8 МБ. Сохрани резюме без фото или вставь текст.");
  const ext = file.name.toLowerCase().split(".").pop();
  let text = "";
  try {
    if (ext === "pdf") text = await pdfText(await file.arrayBuffer());
    else if (ext === "docx") text = await docxText(await file.arrayBuffer());
    else if (ext === "txt") text = await file.text();
    else throw new Error("format");
  } catch (e) {
    if ((e as Error).message === "format") throw new Error("Подойдёт PDF, DOCX или TXT. Старый DOC сохрани как DOCX.");
    throw new Error("Не получилось открыть файл. Попробуй другой или вставь текст.");
  }
  if (text.replace(/\s/g, "").length < 40) throw new Error("В файле нет текста — похоже на скан или фото. Вставь текст или собери резюме с Coach.");
  return text;
}

async function pdfText(data: ArrayBuffer): Promise<string> {
  const pdf = await import("pdfjs-dist");
  pdf.GlobalWorkerOptions.workerSrc = (await import("pdfjs-dist/build/pdf.worker.min.mjs?url")).default;
  const task = pdf.getDocument({ data });
  const doc = await task.promise;
  const out: string[] = [];
  for (let n = 1; n <= Math.min(doc.numPages, 6); n++) {
    const { items } = await (await doc.getPage(n)).getTextContent();
    // Строка — куски на одной высоте; перенос приходит от hasEOL или смены высоты.
    let y: number | null = null;
    let end = 0;
    let line = "";
    for (const it of items) {
      if (!("str" in it)) continue;
      const top = it.transform[5] as number;
      const left = it.transform[4] as number;
      if (y !== null && Math.abs(top - y) > 3) { out.push(line); line = ""; }
      // Большой пробел между кусками — это колонка, а не слово: разбор увидит её по трём пробелам.
      else if (it.str.trim() && line.trim() && left - end > 18) line = `${line.trimEnd()}   `;
      line += it.str;
      if (it.str.trim()) end = left + it.width;
      y = top;
    }
    out.push(line);
  }
  await task.destroy();
  return out.map((l) => l.trim()).filter(Boolean).join("\n");
}

/** DOCX — это zip: находим word/document.xml в оглавлении и распаковываем встроенным DecompressionStream. */
async function docxText(data: ArrayBuffer): Promise<string> {
  const v = new DataView(data);
  let end = data.byteLength - 22;
  while (end >= 0 && v.getUint32(end, true) !== 0x06054b50) end--;
  if (end < 0) throw new Error("zip");
  let at = v.getUint32(end + 16, true);
  for (let i = v.getUint16(end + 10, true); i > 0; i--) {
    const nameLen = v.getUint16(at + 28, true);
    const name = new TextDecoder().decode(new Uint8Array(data, at + 46, nameLen));
    if (name === "word/document.xml") {
      const local = v.getUint32(at + 42, true);
      const from = local + 30 + v.getUint16(local + 26, true) + v.getUint16(local + 28, true);
      const packed = new Uint8Array(data, from, v.getUint32(at + 20, true));
      const xml = v.getUint16(at + 10, true) === 0 ? new TextDecoder().decode(packed) : await new Response(new Blob([packed]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).text();
      const doc = new DOMParser().parseFromString(xml, "application/xml");
      return [...doc.getElementsByTagName("w:p")]
        .map((p) => {
          const bullet = p.getElementsByTagName("w:numPr").length ? "• " : "";
          const text = [...p.getElementsByTagName("*")].map((e) => (e.tagName === "w:t" ? e.textContent : e.tagName === "w:tab" ? " " : e.tagName === "w:br" ? "\n" : "")).join("");
          return text.trim() ? bullet + text : "";
        })
        .join("\n");
    }
    at += 46 + nameLen + v.getUint16(at + 30, true) + v.getUint16(at + 32, true);
  }
  throw new Error("docx");
}
