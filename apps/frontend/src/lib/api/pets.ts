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
  species: () => apiClient.get<Species[]>("/species"),
  breeds: (speciesId: string) =>
    apiClient.get<Breed[]>("/breeds", { params: { speciesId } }),
  listByClient: (clientId: string) =>
    apiClient.get<PetProfile[]>(`/clients/${clientId}/pets`),
  create: (clientId: string, data: CreatePetInput) =>
    apiClient.post<PetProfile>(`/clients/${clientId}/pets`, data),
  update: (petId: string, data: UpdatePetInput) =>
    apiClient.patch<PetProfile>(`/pets/${petId}`, data),
};
