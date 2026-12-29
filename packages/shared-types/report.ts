import type { Address } from "./auth";
import type {
  Consultation,
  PetAllergy,
  PetCondition,
  PetExam,
  PetMedication,
  PetVaccine,
  PetWeight,
} from "./clinical";
import type { PetProfile } from "./pet";

// Tudo o que vai no histórico de saúde em PDF, para o tutor levar a outro veterinário.
// O documento sai da clínica, então o servidor já entrega filtrado pelas regras do tutor
// (consultas finalizadas, exames liberados, sem vacina recusada), seja quem for que peça.
export interface PetHealthReport {
  generatedAt: string;
  clinic: { name: string; phone: string | null; address: Address; logoUrl: string | null };
  pet: PetProfile;
  owner: { name: string; email: string; phone: string | null; address: Address };
  allergies: PetAllergy[];
  conditions: PetCondition[];
  vaccines: PetVaccine[];
  medications: (PetMedication & { activeIngredient: string | null })[];
  consultations: Consultation[];
  exams: PetExam[];
  weights: PetWeight[];
  // Só para a equipe: exames (não cancelados) que ficaram de fora por não estarem liberados.
  withheldExamCount: number;
}
