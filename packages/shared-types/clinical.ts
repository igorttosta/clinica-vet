// Prontuário do pet (documento de arquitetura, seção 7.11 a 7.21).
// A API devolve cada registro com o veterinário e o item do catálogo já resolvidos.

// Datas "YYYY-MM-DD" são datas de calendário (sem hora); "…At" são instantes ISO.

export interface VeterinarianRef {
  id: string; // id do profissional
  name: string;
  crmv: string | null;
}

// ── Consultas ────────────────────────────────────────────────────────────────

export type ConsultationStatus = "ABERTA" | "FINALIZADA" | "CANCELADA";

export interface Consultation {
  id: string;
  petId: string;
  veterinarian: VeterinarianRef;
  consultedAt: string;
  reason: string;
  anamnesis: string | null;
  diagnosis: string | null;
  conduct: string | null;
  temperature: number | null; // °C
  heartRate: number | null; // bpm
  respiratoryRate: number | null; // mpm
  weightKg: number | null; // vira também um registro no histórico de peso
  returnOn: string | null;
  status: ConsultationStatus;
  finalizedAt: string | null;
  // O tutor vê a consulta assim que ela é finalizada (não precisa de liberação, ao contrário dos exames).
  createdAt: string;
  updatedAt: string;
}

export interface ConsultationInput {
  // ADMIN escolhe o veterinário; VETERINARIO é sempre ele mesmo.
  veterinarianId: string | null;
  consultedAt: string;
  reason: string;
  anamnesis: string | null;
  diagnosis: string | null;
  conduct: string | null;
  temperature: number | null;
  heartRate: number | null;
  respiratoryRate: number | null;
  weightKg: number | null;
  returnOn: string | null;
}

// Liberação de exame para o tutor.
export interface VisibilityInput {
  sharedWithOwner: boolean;
}

// ── Peso ─────────────────────────────────────────────────────────────────────

export interface PetWeight {
  id: string;
  petId: string;
  consultationId: string | null; // quando veio de uma consulta, edita-se por lá
  weightKg: number;
  measuredOn: string;
  createdAt: string;
}

export interface PetWeightInput {
  weightKg: number;
  measuredOn: string;
}

// ── Alergias e condições ─────────────────────────────────────────────────────

export type AllergySeverity = "LEVE" | "MODERADA" | "GRAVE";

export interface PetAllergy {
  id: string;
  petId: string;
  description: string;
  severity: AllergySeverity | null;
  notes: string | null;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PetAllergyInput {
  description: string;
  severity: AllergySeverity | null;
  notes: string | null;
  active: boolean;
}

export interface PetCondition {
  id: string;
  petId: string;
  description: string;
  diagnosedOn: string | null;
  notes: string | null;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PetConditionInput {
  description: string;
  diagnosedOn: string | null;
  notes: string | null;
  active: boolean;
}

// ── Vacinas ──────────────────────────────────────────────────────────────────

export interface Vaccine {
  id: string;
  name: string;
  speciesId: string | null; // null = serve para várias espécies
  defaultManufacturer: string | null;
  active: boolean; // inativa: não aparece em novos registros, mas o histórico continua
}

export type VaccineCatalogInput = Omit<Vaccine, "id">;

// Vacina aplicada na clínica nasce confirmada. A de fora, registrada pela recepção, fica
// pendente até um veterinário conferir.
export type VaccineConfirmation = "PENDENTE" | "CONFIRMADA" | "RECUSADA";

export interface PetVaccine {
  id: string;
  petId: string;
  vaccine: Pick<Vaccine, "id" | "name">;
  // Aplicada fora desta clínica (caderneta do tutor, outra clínica): entra no histórico, mas
  // sem veterinário daqui. Os demais campos (data, lote, fabricante…) são os mesmos.
  outsideClinic: boolean;
  veterinarian: VeterinarianRef | null; // só quando aplicada na clínica
  outsideProvider: string | null; // quando aplicada fora: clínica ou veterinário que aplicou
  confirmation: VaccineConfirmation;
  reviewedByName: string | null; // quem confirmou ou recusou
  rejectionReason: string | null; // só quando recusada
  photos: RecordFile[]; // foto da vacina (selo, etiqueta): comprovante para o veterinário
  appliedOn: string;
  nextDoseOn: string | null;
  doseNumber: number | null;
  batch: string | null;
  manufacturer: string | null;
  batchExpiresOn: string | null;
  applicationSite: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PetVaccineInput {
  vaccineId: string;
  outsideClinic: boolean;
  // Na clínica: ADMIN escolhe o veterinário, VETERINARIO é sempre ele mesmo. Fora: ignorado.
  veterinarianId: string | null;
  outsideProvider: string | null; // só quando aplicada fora

  appliedOn: string;
  nextDoseOn: string | null;
  doseNumber: number | null;
  batch: string | null;
  manufacturer: string | null;
  batchExpiresOn: string | null;
  applicationSite: string | null;
  notes: string | null;
}

// Item da fila de confirmação do veterinário.
export interface PendingVaccine extends PetVaccine {
  petName: string;
  ownerName: string;
}

// ── Medicamentos ─────────────────────────────────────────────────────────────

export interface Medication {
  id: string;
  name: string;
  activeIngredient: string | null;
  presentation: string | null;
  active: boolean;
}

export type MedicationCatalogInput = Omit<Medication, "id">;

export interface PetMedication {
  id: string;
  petId: string;
  medication: Pick<Medication, "id" | "name">;
  veterinarian: VeterinarianRef | null;
  dosage: string | null;
  frequency: string | null;
  route: string | null; // via de administração
  startedOn: string | null;
  endedOn: string | null; // sem data final = uso contínuo
  instructions: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PetMedicationInput {
  medicationId: string;
  veterinarianId: string | null;
  dosage: string | null;
  frequency: string | null;
  route: string | null;
  startedOn: string | null;
  endedOn: string | null;
  instructions: string | null;
}

// ── Exames ───────────────────────────────────────────────────────────────────

export type ExamStatus = "SOLICITADO" | "REALIZADO" | "CANCELADO";

export interface ExamType {
  id: string;
  name: string;
  description: string | null;
  active: boolean;
}

export type ExamTypeInput = Omit<ExamType, "id">;

// Arquivo anexado a um registro do prontuário (laudo de exame, foto de vacina).
export interface RecordFile {
  id: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  uploadedByName: string;
  uploadedAt: string;
}

export interface ExamFile extends RecordFile {
  examId: string;
}

export interface PetExam {
  id: string;
  petId: string;
  examType: Pick<ExamType, "id" | "name">;
  veterinarian: VeterinarianRef | null;
  requestedOn: string | null;
  performedOn: string | null;
  laboratory: string | null;
  resultText: string | null;
  notes: string | null;
  status: ExamStatus;
  sharedWithOwner: boolean;
  files: ExamFile[];
  createdAt: string;
  updatedAt: string;
}

export interface PetExamInput {
  examTypeId: string;
  veterinarianId: string | null;
  requestedOn: string | null;
  performedOn: string | null;
  laboratory: string | null;
  resultText: string | null;
  notes: string | null;
  status: ExamStatus;
}

// Laudos: PDF ou imagem, até 10 MB, no campo multipart "file".
export const EXAM_FILE_MAX_BYTES = 10 * 1024 * 1024;
export const EXAM_FILE_MAX_COUNT = 10; // por exame
export const VACCINE_PHOTO_MAX_COUNT = 3; // por vacina; mesmo tamanho e formatos do exame
