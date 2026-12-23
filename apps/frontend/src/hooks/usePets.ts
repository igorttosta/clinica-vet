"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { petsApi, type PetListParams } from "@/lib/api/pets";

// Mantém a lista anterior na tela enquanto a busca/filtro novo carrega.
export function usePets(params: PetListParams) {
  return useQuery({
    queryKey: ["pets", params],
    queryFn: () => petsApi.list(params),
    placeholderData: keepPreviousData,
  });
}
