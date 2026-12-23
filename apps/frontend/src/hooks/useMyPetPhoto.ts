"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { meApi } from "@/lib/api/me";
import { useAuthStore } from "@/store/authStore";

// Foto dos pets do tutor logado (a única parte do pet que ele altera).
export function useMyPetPhoto() {
  const queryClient = useQueryClient();
  const userId = useAuthStore((s) => s.user?.id);
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["me", userId, "pets"] });

  const upload = useMutation({
    mutationFn: ({ petId, file }: { petId: string; file: File }) =>
      meApi.uploadPetPhoto(petId, file),
    onSuccess: refresh,
  });
  const remove = useMutation({
    mutationFn: (petId: string) => meApi.removePetPhoto(petId),
    onSuccess: refresh,
  });

  return { upload, remove };
}
