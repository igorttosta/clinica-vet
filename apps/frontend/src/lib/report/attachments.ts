import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import { toJpegImage } from "@/lib/image";

// Laudos anexados aos exames viram páginas no final do histórico: PDF entra com as páginas
// originais, foto ganha uma página A4 própria.

const A4: [number, number] = [595.28, 841.89];
const MARGIN = 36;
const IMAGE_MAX_SIDE = 2000;

export interface AttachmentSource {
  id: string;
  label: string; // identificação carimbada no rodapé da página (já tratada por pdfText)
  mimeType: string;
  load: () => Promise<Blob>;
}

export interface Annex {
  document: PDFDocument;
  numbers: Map<string, number>; // id do arquivo -> número do anexo; o que falhou fica de fora
}

async function appendPdf(annex: PDFDocument, blob: Blob): Promise<PDFPage[]> {
  const source = await PDFDocument.load(await blob.arrayBuffer());
  const pages = await annex.copyPages(source, source.getPageIndices());
  return pages.map((page) => annex.addPage(page));
}

async function appendImage(annex: PDFDocument, blob: Blob): Promise<PDFPage[]> {
  const image = await toJpegImage(blob, IMAGE_MAX_SIDE);
  const embedded = await annex.embedJpg(image.dataUrl);
  const page = annex.addPage(A4);
  const scale = Math.min((A4[0] - 2 * MARGIN) / image.width, (A4[1] - 2 * MARGIN) / image.height);
  const width = image.width * scale;
  const height = image.height * scale;
  page.drawImage(embedded, { x: (A4[0] - width) / 2, y: (A4[1] - height) / 2, width, height });
  return [page];
}

// Carimbo pequeno na margem de baixo: diz de qual exame e de qual pet é a folha.
function stamp(page: PDFPage, font: PDFFont, text: string) {
  const box = page.getCropBox();
  const size = 8;
  let label = text;
  while (label.length > 1 && font.widthOfTextAtSize(label, size) > box.width - 24) {
    label = label.slice(0, -1);
  }
  page.drawRectangle({
    x: box.x + 8,
    y: box.y + 6,
    width: font.widthOfTextAtSize(label, size) + 8,
    height: 13,
    color: rgb(1, 1, 1),
  });
  page.drawText(label, { x: box.x + 12, y: box.y + 9.5, size, font, color: rgb(0.25, 0.25, 0.25) });
}

export async function buildAnnex(files: AttachmentSource[]): Promise<Annex> {
  const document = await PDFDocument.create();
  const font = await document.embedFont(StandardFonts.Helvetica);
  const numbers = new Map<string, number>();

  // Um por vez, para a numeração seguir a ordem em que os exames aparecem.
  for (const file of files) {
    try {
      const blob = await file.load();
      const append = file.mimeType === "application/pdf" ? appendPdf : appendImage;
      const pages = await append(document, blob);
      const number = numbers.size + 1;
      pages.forEach((page, index) => {
        const part = pages.length > 1 ? ` (${index + 1}/${pages.length})` : "";
        stamp(page, font, `Anexo ${number}${part} · ${file.label}`);
      });
      numbers.set(file.id, number);
    } catch {
      // Arquivo protegido por senha ou danificado: o histórico é gerado sem ele e avisa.
    }
  }
  return { document, numbers };
}

// Junta o relatório e os anexos em um arquivo só.
export async function appendAnnex(report: ArrayBuffer, annex: Annex): Promise<Uint8Array> {
  if (annex.numbers.size === 0) return new Uint8Array(report);

  const output = await PDFDocument.load(report);
  // Salvar e reabrir garante que fontes e imagens do anexo já estejam gravadas.
  const source = await PDFDocument.load(await annex.document.save());
  const pages = await output.copyPages(source, source.getPageIndices());
  pages.forEach((page) => output.addPage(page));
  return output.save();
}
