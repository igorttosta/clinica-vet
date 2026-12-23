import { HttpResponse } from "msw";
import { EXAM_FILE_MAX_BYTES } from "shared-types";

// Armazenamento de arquivos clínicos do mock (em memória). No backend real ficam em
// um storage privado, entregues por URL temporária assinada: nunca por link público.
interface StoredFile {
  mimeType: string;
  bytes: Uint8Array<ArrayBuffer>;
}

const store = new Map<string, StoredFile>();

export function saveFileContent(fileId: string, file: StoredFile) {
  store.set(fileId, file);
}

export function getFileContent(fileId: string) {
  return store.get(fileId);
}

export function deleteFileContent(fileId: string) {
  store.delete(fileId);
}

// O tipo vem dos primeiros bytes, não do que o navegador declara (que é só um palpite).
function sniffMimeType(bytes: Uint8Array): string | null {
  const startsWith = (...sig: number[]) => sig.every((b, i) => bytes[i] === b);
  if (startsWith(0x25, 0x50, 0x44, 0x46, 0x2d)) return "application/pdf"; // %PDF-
  if (startsWith(0x89, 0x50, 0x4e, 0x47)) return "image/png";
  if (startsWith(0xff, 0xd8, 0xff)) return "image/jpeg";
  const isWebp =
    startsWith(0x52, 0x49, 0x46, 0x46) && // RIFF
    bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50; // WEBP
  return isWebp ? "image/webp" : null;
}

// Tira pasta, caracteres de controle e exagero de tamanho do nome enviado pelo cliente.
function sanitizeFileName(name: string): string {
  const base = name.split(/[\\/]/).pop() ?? "";
  const cleaned = base.replace(/[\u0000-\u001f]/g, "").trim();
  return (cleaned || "arquivo").slice(0, 120);
}

function badRequest(message: string) {
  return HttpResponse.json({ message }, { status: 400 });
}

export interface FileUpload {
  originalName: string;
  mimeType: string;
  bytes: Uint8Array<ArrayBuffer>;
}

// Lê o multipart (campo "file") e confere tamanho e formato (PDF, JPG, PNG, WebP).
export async function readFileUpload(
  request: Request
): Promise<FileUpload | { error: Response }> {
  let file: FormDataEntryValue | null = null;
  try {
    file = (await request.formData()).get("file");
  } catch {
    // corpo que não é multipart: cai na checagem abaixo
  }

  if (!(file instanceof Blob)) return { error: badRequest("Envie o arquivo no campo \"file\".") };
  if (file.size === 0) return { error: badRequest("O arquivo está vazio.") };
  if (file.size > EXAM_FILE_MAX_BYTES) {
    return { error: badRequest("O arquivo deve ter no máximo 10 MB.") };
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  const mimeType = sniffMimeType(bytes);
  if (!mimeType) {
    return { error: badRequest("Formato não aceito. Envie PDF, JPG, PNG ou WebP.") };
  }

  const name = file instanceof File ? file.name : "";
  return { originalName: sanitizeFileName(name), mimeType, bytes };
}

// PDF mínimo e válido, só para os exames de exemplo terem um laudo que abre de verdade.
export function makeSamplePdf(title: string, lines: string[]): Uint8Array<ArrayBuffer> {
  const ascii = (text: string) =>
    text
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^\x20-\x7e]/g, "?")
      .replace(/([\\()])/g, "\\$1");

  const content = [
    "BT /F1 18 Tf 56 780 Td 20 TL",
    `(${ascii(title)}) Tj`,
    "/F1 11 Tf 14 TL T*",
    ...lines.map((line) => `T* (${ascii(line)}) Tj`),
    "ET",
  ].join("\n");

  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
    `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  ];

  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [];
  objects.forEach((body, index) => {
    offsets.push(pdf.length);
    pdf += `${index + 1} 0 obj\n${body}\nendobj\n`;
  });

  const xrefStart = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const offset of offsets) pdf += `${String(offset).padStart(10, "0")} 00000 n \n`;
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;

  // Tudo ASCII: cada caractere é um byte.
  return Uint8Array.from(pdf, (char) => char.charCodeAt(0));
}
