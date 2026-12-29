import type { ProfessionalProfile, UpdateProfessionalInput } from "shared-types";
import { apiClient } from "./base";

export const professionalsApi = {
  list: () => apiClient.get<ProfessionalProfile[]>("/professionals"),
  update: (id: string, data: UpdateProfessionalInput) =>
    apiClient.patch<ProfessionalProfile>(`/professionals/${id}`, data),
};
