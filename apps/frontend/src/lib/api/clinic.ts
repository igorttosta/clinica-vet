import type {
  ClinicImageKind,
  ClinicProfileInput,
  LoginResponse,
  PublicClinic,
  SetupInput,
} from "shared-types";
import { apiClient } from "./base";

export const clinicApi = {
  get: () => apiClient.get<PublicClinic>("/clinic"),
  save: (input: ClinicProfileInput) => apiClient.put<PublicClinic>("/clinic", input),
  // A imagem vai como multipart, no campo "photo", como a foto do pet.
  uploadImage: (kind: ClinicImageKind, file: File) => {
    const form = new FormData();
    form.append("photo", file);
    return apiClient.put<PublicClinic>(`/clinic/images/${kind}`, form);
  },
  removeImage: (kind: ClinicImageKind) =>
    apiClient.delete<PublicClinic>(`/clinic/images/${kind}`),
  setup: (input: SetupInput) => apiClient.post<LoginResponse>("/setup", input),
};
