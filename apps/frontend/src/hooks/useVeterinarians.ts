"use client";

import { useMemo } from "react";
import type { VeterinarianRef } from "shared-types";
import { isAttending } from "@/lib/professionals";
import { useAuthStore } from "@/store/authStore";
import { useProfessionals } from "./useProfessionals";

// Veterinários da clínica, para o campo "Veterinário responsável" dos formulários.
// `ownId` é o profissional do usuário logado quando ele é veterinário.
export function useVeterinarians() {
  const userId = useAuthStore((s) => s.user?.id);
  const query = useProfessionals();

  return useMemo(() => {
    // `available` = ainda atende; os demais ficam só para os registros antigos.
    const vets: (VeterinarianRef & { available: boolean })[] = (query.data ?? [])
      .filter((p) => p.type === "VETERINARIO")
      .map((p) => ({ id: p.id, name: p.user.name, crmv: p.crmv, available: isAttending(p) }));
    const ownId = (query.data ?? []).find((p) => p.userId === userId && p.active)?.id ?? null;
    return {
      vets,
      ownId,
      isPending: query.isPending,
      isError: query.isError,
      refetch: query.refetch,
    };
  }, [query.data, query.isPending, query.isError, query.refetch, userId]);
}

export type VeterinarianOptions = Pick<
  ReturnType<typeof useVeterinarians>,
  "vets" | "ownId"
>;
