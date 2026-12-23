import type {
  Breed,
  CreatePetInput,
  Paginated,
  PetListItem,
  PetProfile,
  Species,
  UpdatePetInput,
} from "shared-types";
import { apiClient } from "./base";

export type PetStatusFilter = "ativos" | "inativos" | "todos";

export interface PetListParams {
  search?: string;
  speciesId?: string;
  status?: PetStatusFilter;
}

export const petsApi = {
  list: (params?: PetListParams) =>
    apiClient.get<Paginated<PetListItem>>("/pets", { params: { ...params } }),
  // Página de detalhe do pet (clínica). O tutor usa meApi.pet.
  get: (id: string) => apiClient.get<PetListItem>(`/pets/${id}`),
  species: () => apiClient.get<Species[]>("/species"),
  breeds: (speciesId: string) =>
    apiClient.get<Breed[]>("/breeds", { params: { speciesId } }),
  listByClient: (clientId: string) =>
    apiClient.get<PetProfile[]>(`/clients/${clientId}/pets`),
  create: (clientId: string, data: CreatePetInput) =>
    apiClient.post<PetProfile>(`/clients/${clientId}/pets`, data),
  update: (petId: string, data: UpdatePetInput) =>
    apiClient.patch<PetProfile>(`/pets/${petId}`, data),
  // A foto vai como multipart, no campo "photo" (o backend real recebe igual).
  uploadPhoto: (id: string, file: File) => {
    const form = new FormData();
    form.append("photo", file);
    return apiClient.put<PetProfile>(`/pets/${id}/photo`, form);
  },
  removePhoto: (id: string) => apiClient.delete<PetProfile>(`/pets/${id}/photo`),
};
