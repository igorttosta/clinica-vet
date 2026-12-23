"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { CreatePetInput, UpdatePetInput } from "shared-types";
import { petsApi } from "@/lib/api/pets";
import { clientPetsKey } from "./useClientPets";

export function useCreatePet(clientId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreatePetInput) => petsApi.create(clientId, data),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: clientPetsKey(clientId) }),
  });
}

export function useUpdatePet(clientId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, ...data }: { id: string } & UpdatePetInput) =>
      petsApi.update(id, data),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: clientPetsKey(clientId) }),
  });
}
