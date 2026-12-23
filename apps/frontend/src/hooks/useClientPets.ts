"use client";

import { useQuery } from "@tanstack/react-query";
import { petsApi } from "@/lib/api/pets";

export const clientPetsKey = (clientId: string) =>
  ["clients", "detail", clientId, "pets"] as const;

export function useClientPets(clientId: string) {
  return useQuery({
    queryKey: clientPetsKey(clientId),
    queryFn: () => petsApi.listByClient(clientId),
  });
}
