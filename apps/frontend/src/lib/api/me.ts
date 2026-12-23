import type {
  AuthUser,
  ChangePasswordInput,
  InactivateMyAccountInput,
  MessageResponse,
  PetProfile,
  UpdateMyProfileInput,
} from "shared-types";
import { apiClient } from "./base";

export const meApi = {
  get: () => apiClient.get<AuthUser>("/me"),
  update: (data: UpdateMyProfileInput) => apiClient.patch<AuthUser>("/me", data),
  changePassword: (data: ChangePasswordInput) =>
    apiClient.post<MessageResponse>("/me/password", data),
  inactivate: (data: InactivateMyAccountInput) =>
    apiClient.post<MessageResponse>("/me/inactivate", data),
  pets: () => apiClient.get<PetProfile[]>("/me/pets"),
  pet: (petId: string) => apiClient.get<PetProfile>(`/me/pets/${petId}`),
  // O tutor só mexe na foto dos próprios pets; o resto do cadastro é da clínica.
  uploadPetPhoto: (petId: string, file: File) => {
    const form = new FormData();
    form.append("photo", file);
    return apiClient.put<PetProfile>(`/me/pets/${petId}/photo`, form);
  },
  removePetPhoto: (petId: string) =>
    apiClient.delete<PetProfile>(`/me/pets/${petId}/photo`),
};
