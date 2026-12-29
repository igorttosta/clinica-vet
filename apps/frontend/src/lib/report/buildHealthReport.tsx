// Monta o PDF do histórico de saúde no navegador. Traz as bibliotecas de PDF, que são
// pesadas: importe este módulo só na hora do clique (import() dinâmico).
import { pdf } from "@react-pdf/renderer";
import { HealthReportDocument } from "@/components/pets/report/HealthReportDocument";
import { examsApi, healthReportApi } from "@/lib/api/clinical";
import { todayDateOnly } from "@/lib/clinical";
import { formatDate } from "@/lib/format";
import { toJpegImage, toPngImage } from "@/lib/image";
import { appendAnnex, buildAnnex } from "./attachments";
import { pdfText, pdfTextDeep } from "./pdfText";

export interface HealthReportFile {
  blob: Blob;
  fileName: string;
  withheldExamCount: number; // exames não liberados que ficaram de fora (aviso à equipe)
  missingFileCount: number; // laudos que não deu para incluir
}

// Sem foto, ou com foto que não abre, o documento sai assim mesmo.
async function loadPhoto(url: string | null): Promise<string | null> {
  if (!url) return null;
  try {
    const blob = await (await fetch(url)).blob();
    return (await toJpegImage(blob, 600)).dataUrl;
  } catch {
    return null;
  }
}

async function loadLogo(url: string | null): Promise<string | null> {
  if (!url) return null;
  try {
    return await toPngImage(await (await fetch(url)).blob(), 256);
  } catch {
    return null;
  }
}

// "Thor Júnior" -> "thor-junior"
function slug(text: string): string {
  return (
    text
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "pet"
  );
}

export async function buildHealthReport(petId: string): Promise<HealthReportFile> {
  const data = await healthReportApi.get(petId);
  const photo = await loadPhoto(data.pet.photoUrl);
  const logo = await loadLogo(data.clinic.logoUrl);

  const files = data.exams.flatMap((exam) =>
    exam.files.map((file) => ({
      id: file.id,
      label: pdfText(
        [
          data.pet.name,
          exam.examType.name,
          formatDate(exam.performedOn ?? exam.requestedOn),
          file.originalName,
        ].join(" · ")
      ),
      mimeType: file.mimeType,
      load: () => examsApi.downloadFile(exam.id, file.id),
    }))
  );
  // Os anexos são preparados antes, para o relatório já saber o número de cada um.
  const annex = await buildAnnex(files);

  const report = await pdf(
    <HealthReportDocument
      data={pdfTextDeep({
        ...data,
        pet: { ...data.pet, photoUrl: null },
        clinic: { ...data.clinic, logoUrl: null },
      })}
      photo={photo}
      logo={logo}
      annexNumbers={annex.numbers}
    />
  ).toBlob();
  const bytes = await appendAnnex(await report.arrayBuffer(), annex);

  return {
    blob: new Blob([new Uint8Array(bytes)], { type: "application/pdf" }),
    fileName: `historico-${slug(data.pet.name)}-${todayDateOnly()}.pdf`,
    withheldExamCount: data.withheldExamCount,
    missingFileCount: files.length - annex.numbers.size,
  };
}
