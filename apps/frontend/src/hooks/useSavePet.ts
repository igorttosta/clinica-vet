"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { CreatePetInput, UpdatePetInput } from "shared-types";
import { petsApi } from "@/lib/api/pets";
import { clientPetsKey } from "./useClientPets";

export function useCreatePet(clientId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreatePetInput) => petsApi.create(clientId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: clientPetsKey(clientId) });
      queryClient.invalidateQueries({ queryKey: ["pets"] });
    },
  });
}

// Não recebe o cliente: a edição acontece tanto na página do cliente quanto na
// lista geral, então o cache do tutor vem do próprio pet devolvido pela API.
export function useUpdatePet() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, ...data }: { id: string } & UpdatePetInput) =>
      petsApi.update(id, data),
    onSuccess: (updatedPet) => {
      queryClient.invalidateQueries({ queryKey: clientPetsKey(updatedPet.clientId) });
      queryClient.invalidateQueries({ queryKey: ["pets"] });
    },
  });
}
