import type {
  Consultation,
  ConsultationInput,
  ExamType,
  ExamTypeInput,
  Medication,
  MedicationCatalogInput,
  PendingVaccine,
  PetAllergy,
  PetAllergyInput,
  PetCondition,
  PetConditionInput,
  PetExam,
  PetExamInput,
  PetHealthReport,
  PetMedication,
  PetMedicationInput,
  PetVaccine,
  PetVaccineInput,
  PetWeight,
  PetWeightInput,
  Vaccine,
  VaccineCatalogInput,
} from "shared-types";
import { apiClient } from "./base";

// Dados do histórico de saúde em PDF (o arquivo é montado no navegador).
export const healthReportApi = {
  get: (petId: string) => apiClient.get<PetHealthReport>(`/pets/${petId}/health-report`),
};

// Registros que ficam sob o pet: lista e cadastro em /pets/:id/<coleção>,
// alteração em /<item>/:id.
function petCollection<T, I>(collection: string, item: string) {
  return {
    list: (petId: string) => apiClient.get<T[]>(`/pets/${petId}/${collection}`),
    create: (petId: string, input: I) =>
      apiClient.post<T>(`/pets/${petId}/${collection}`, input),
    update: (id: string, input: I) => apiClient.patch<T>(`/${item}/${id}`, input),
  };
}

export const weightsApi = petCollection<PetWeight, PetWeightInput>("weights", "pet-weights");
export const allergiesApi = petCollection<PetAllergy, PetAllergyInput>(
  "allergies",
  "pet-allergies"
);
export const conditionsApi = petCollection<PetCondition, PetConditionInput>(
  "conditions",
  "pet-conditions"
);
export const vaccinesApi = {
  ...petCollection<PetVaccine, PetVaccineInput>("vaccines", "pet-vaccines"),
  // Vacinas de fora esperando o veterinário.
  pending: () => apiClient.get<PendingVaccine[]>("/pet-vaccines/pending"),
  confirm: (id: string) => apiClient.post<PetVaccine>(`/pet-vaccines/${id}/confirm`, {}),
  reject: (id: string, reason: string) =>
    apiClient.post<PetVaccine>(`/pet-vaccines/${id}/reject`, { reason }),
  // Foto da vacina: multipart, no campo "file".
  uploadFile: (id: string, file: File) => {
    const form = new FormData();
    form.append("file", file);
    return apiClient.post<PetVaccine>(`/pet-vaccines/${id}/files`, form);
  },
  removeFile: (id: string, fileId: string) =>
    apiClient.delete<PetVaccine>(`/pet-vaccines/${id}/files/${fileId}`),
  downloadFile: (id: string, fileId: string) =>
    apiClient.blob(`/pet-vaccines/${id}/files/${fileId}`),
};
export const medicationsApi = petCollection<PetMedication, PetMedicationInput>(
  "medications",
  "pet-medications"
);

export const consultationsApi = {
  ...petCollection<Consultation, ConsultationInput>("consultations", "consultations"),
  finalize: (id: string) => apiClient.post<Consultation>(`/consultations/${id}/finalize`, {}),
  cancel: (id: string) => apiClient.post<Consultation>(`/consultations/${id}/cancel`, {}),
  // Reabrir é exceção do ADMIN e pede a senha dele.
  reopen: (id: string, password: string) =>
    apiClient.post<Consultation>(`/consultations/${id}/reopen`, { password }),
};

export const examsApi = {
  ...petCollection<PetExam, PetExamInput>("exams", "exams"),
  setVisibility: (id: string, sharedWithOwner: boolean) =>
    apiClient.patch<PetExam>(`/exams/${id}/visibility`, { sharedWithOwner }),
  // O laudo vai como multipart, no campo "file".
  uploadFile: (examId: string, file: File) => {
    const form = new FormData();
    form.append("file", file);
    return apiClient.post<PetExam>(`/exams/${examId}/files`, form);
  },
  removeFile: (examId: string, fileId: string) =>
    apiClient.delete<PetExam>(`/exams/${examId}/files/${fileId}`),
  downloadFile: (examId: string, fileId: string) =>
    apiClient.blob(`/exams/${examId}/files/${fileId}`),
};

// Catálogos: os formulários leem; o administrador cadastra e altera.
function catalogResource<T, I>(path: string) {
  return {
    list: () => apiClient.get<T[]>(`/${path}`),
    create: (input: I) => apiClient.post<T>(`/${path}`, input),
    update: (id: string, input: I) => apiClient.patch<T>(`/${path}/${id}`, input),
  };
}

export const vaccineCatalogApi = catalogResource<Vaccine, VaccineCatalogInput>("vaccines");
export const medicationCatalogApi = catalogResource<Medication, MedicationCatalogInput>(
  "medications"
);
export const examTypeApi = catalogResource<ExamType, ExamTypeInput>("exam-types");
