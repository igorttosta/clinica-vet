"use client";

import { useQuery } from "@tanstack/react-query";
import { meApi } from "@/lib/api/me";
import { useAuthStore } from "@/store/authStore";

export function useMyPets() {
  const userId = useAuthStore((s) => s.user?.id);

  return useQuery({
    queryKey: ["me", userId, "pets"],
    queryFn: meApi.pets,
    enabled: !!userId,
  });
}
