"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { meApi } from "@/lib/api/me";
import { useAuthStore } from "@/store/authStore";

export function useUpdateMyProfile() {
  const queryClient = useQueryClient();
  const setUser = useAuthStore((s) => s.setUser);

  return useMutation({
    mutationFn: meApi.update,
    onSuccess: (updatedUser) => {
      queryClient.setQueryData(["me", updatedUser.id], updatedUser);
      // Mantém o nome do topbar e o cache persistido em sincronia.
      setUser(updatedUser);
    },
  });
}
