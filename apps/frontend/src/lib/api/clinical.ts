import type {
  Consultation,
  ConsultationInput,
  ExamType,
  Medication,
  PetAllergy,
  PetAllergyInput,
  PetCondition,
  PetConditionInput,
  PetExam,
  PetExamInput,
  PetMedication,
  PetMedicationInput,
  PetVaccine,
  PetVaccineInput,
  PetWeight,
  PetWeightInput,
  Vaccine,
} from "shared-types";
import { apiClient } from "./base";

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
export const vaccinesApi = petCollection<PetVaccine, PetVaccineInput>(
  "vaccines",
  "pet-vaccines"
);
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

// Catálogos usados nos formulários (só leitura por enquanto).
export const catalogApi = {
  vaccines: () => apiClient.get<Vaccine[]>("/vaccines"),
  medications: () => apiClient.get<Medication[]>("/medications"),
  examTypes: () => apiClient.get<ExamType[]>("/exam-types"),
};
