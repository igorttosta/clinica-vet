import type {
  AllergySeverity,
  ConsultationStatus,
  ExamStatus,
  PetMedication,
  PetVaccine,
  PetWeight,
} from "shared-types";

type ChipColor = "default" | "primary" | "success" | "warning" | "error" | "info";

// ── Rótulos ──────────────────────────────────────────────────────────────────

export const CONSULTATION_STATUS: Record<ConsultationStatus, { label: string; color: ChipColor }> = {
  ABERTA: { label: "Em andamento", color: "warning" },
  FINALIZADA: { label: "Finalizada", color: "success" },
  CANCELADA: { label: "Cancelada", color: "default" },
};

export const EXAM_STATUS: Record<ExamStatus, { label: string; color: ChipColor }> = {
  SOLICITADO: { label: "Solicitado", color: "info" },
  REALIZADO: { label: "Realizado", color: "success" },
  CANCELADO: { label: "Cancelado", color: "default" },
};

export const SEVERITY: Record<AllergySeverity, { label: string; color: ChipColor }> = {
  LEVE: { label: "Leve", color: "info" },
  MODERADA: { label: "Moderada", color: "warning" },
  GRAVE: { label: "Grave", color: "error" },
};

// ── Datas de calendário ──────────────────────────────────────────────────────

export function todayDateOnly(): string {
  return new Date().toLocaleDateString("sv"); // YYYY-MM-DD no fuso local
}

// Dias de hoje até a data (negativo = já passou). Compara só o dia, sem hora nem fuso.
export function daysUntil(dateOnly: string): number {
  const [year, month, day] = dateOnly.slice(0, 10).split("-").map(Number);
  const now = new Date();
  const target = Date.UTC(year, month - 1, day);
  const current = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((target - current) / 86_400_000);
}

// ── Vacinas ──────────────────────────────────────────────────────────────────

const SOON_DAYS = 30;

export type VaccineDue =
  | { kind: "none" }
  | { kind: "overdue" | "soon" | "ok"; days: number }; // days: sempre positivo

// Situação da próxima dose. Uma aplicação mais nova da mesma vacina já cumpriu a dose
// prevista nas anteriores, então só a mais recente de cada vacina pode estar atrasada.
export function vaccineDue(record: PetVaccine, all: PetVaccine[]): VaccineDue {
  // Sem confirmação do veterinário o registro não vale para a carteira: não gera aviso
  // nem substitui a dose anterior.
  if (!record.nextDoseOn || record.confirmation !== "CONFIRMADA") return { kind: "none" };

  const superseded = all.some(
    (other) =>
      other.id !== record.id &&
      other.confirmation === "CONFIRMADA" &&
      other.vaccine.id === record.vaccine.id &&
      other.appliedOn > record.appliedOn
  );
  if (superseded) return { kind: "none" };

  const days = daysUntil(record.nextDoseOn);
  if (days < 0) return { kind: "overdue", days: -days };
  return { kind: days <= SOON_DAYS ? "soon" : "ok", days };
}

export function dueLabel(due: VaccineDue): string | null {
  if (due.kind === "none") return null;
  const unit = due.days === 1 ? "dia" : "dias";
  if (due.kind === "overdue") return `Atrasada há ${due.days} ${unit}`;
  if (due.days === 0) return "Próxima dose hoje";
  return `Próxima dose em ${due.days} ${unit}`;
}

export const DUE_COLOR: Record<Exclude<VaccineDue["kind"], "none">, ChipColor> = {
  overdue: "error",
  soon: "warning",
  ok: "success",
};

// ── Medicamentos ─────────────────────────────────────────────────────────────

// Em uso: sem data de término (uso contínuo) ou que ainda não terminou.
export function isMedicationActive(medication: PetMedication): boolean {
  return !medication.endedOn || medication.endedOn >= todayDateOnly();
}

// ── Peso ─────────────────────────────────────────────────────────────────────

export function formatWeight(kg: number): string {
  return `${kg.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 2 })} kg`;
}

// Variação em relação à medição anterior. `weights` vem do mais novo para o mais antigo.
export function weightChange(weights: PetWeight[], index: number): number | null {
  const previous = weights[index + 1];
  if (!previous) return null;
  return Math.round((weights[index].weightKg - previous.weightKg) * 100) / 100;
}

export function formatWeightChange(change: number): string {
  if (change === 0) return "Sem variação";
  const sign = change > 0 ? "+" : "−";
  return `${sign}${Math.abs(change).toLocaleString("pt-BR", { maximumFractionDigits: 2 })} kg`;
}

// ── Arquivos ─────────────────────────────────────────────────────────────────

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} MB`;
}

export const EXAM_FILE_ACCEPT = ".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp";
const EXAM_FILE_TYPES = ["application/pdf", "image/jpeg", "image/png", "image/webp"];

// Conferência rápida antes de enviar (o servidor confere de novo).
export function examFileError(file: File, maxBytes: number): string | null {
  if (!EXAM_FILE_TYPES.includes(file.type)) return "Envie PDF, JPG, PNG ou WebP.";
  if (file.size === 0) return "O arquivo está vazio.";
  if (file.size > maxBytes) return `O arquivo deve ter no máximo ${formatFileSize(maxBytes)}.`;
  return null;
}

// ── Formulários ──────────────────────────────────────────────────────────────

// Data que já aconteceu e não vem antes do nascimento do pet. `undefined` = sem erro.
export function pastDateError(
  value: string,
  birthDate: string | null,
  required = false
): string | undefined {
  if (!value) return required ? "Informe a data." : undefined;
  if (value > todayDateOnly()) return "A data não pode ser futura.";
  if (birthDate && value < birthDate) return "A data não pode ser anterior ao nascimento do pet.";
  return undefined;
}

// <input type="datetime-local"> trabalha em hora local, sem fuso: "2026-12-22T10:30".
export function isoToLocalInput(iso: string): string {
  const date = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function nowLocalInput(): string {
  return isoToLocalInput(new Date().toISOString());
}

export function localInputToIso(value: string): string {
  return new Date(value).toISOString();
}

// 32.4 -> "32,4" (como a pessoa digita no Brasil).
export function decimalToText(value: number | null): string {
  return value == null ? "" : String(value).replace(".", ",");
}
