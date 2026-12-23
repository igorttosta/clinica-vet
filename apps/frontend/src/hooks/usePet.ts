"use client";

import { useQuery } from "@tanstack/react-query";
import type { PetListItem, PetProfile } from "shared-types";
import { meApi } from "@/lib/api/me";
import { petsApi } from "@/lib/api/pets";
import { useAuthStore } from "@/store/authStore";

export type PetAudience = "staff" | "owner";

// Um pet para a página de detalhe. A clínica usa /pets/:id (já com o tutor);
// o tutor usa /me/pets/:id, que só responde para os pets dele.
// As chaves ficam sob ["pets"] e ["me", userId, "pets"], as mesmas que a edição
// de pet e a troca de foto já invalidam.
export function usePet(petId: string, audience: PetAudience) {
  const userId = useAuthStore((s) => s.user?.id);

  return useQuery<PetListItem | PetProfile>({
    queryKey:
      audience === "staff" ? ["pets", "detail", petId] : ["me", userId, "pets", petId],
    queryFn: () => (audience === "staff" ? petsApi.get(petId) : meApi.pet(petId)),
    enabled: audience === "staff" || !!userId,
  });
}
