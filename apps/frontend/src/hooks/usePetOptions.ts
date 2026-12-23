"use client";

import { useQuery } from "@tanstack/react-query";
import { petsApi } from "@/lib/api/pets";

// Espécies e raças mudam raramente: não precisa recarregar a cada abertura do formulário.
const FIVE_MINUTES = 5 * 60 * 1000;

export function useSpecies() {
  return useQuery({
    queryKey: ["species"],
    queryFn: petsApi.species,
    staleTime: FIVE_MINUTES,
  });
}

export function useBreeds(speciesId: string) {
  return useQuery({
    queryKey: ["breeds", speciesId],
    queryFn: () => petsApi.breeds(speciesId),
    enabled: !!speciesId,
    staleTime: FIVE_MINUTES,
  });
}
