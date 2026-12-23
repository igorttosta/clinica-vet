"use client";

import { useQuery } from "@tanstack/react-query";
import { meApi } from "@/lib/api/me";
import { useAuthStore } from "@/store/authStore";

// A chave inclui o id do usuário para que a sessão de outra pessoa
// nunca reaproveite o cache de quem saiu antes.
export function useMe() {
  const userId = useAuthStore((s) => s.user?.id);

  return useQuery({
    queryKey: ["me", userId],
    queryFn: meApi.get,
    enabled: !!userId,
  });
}
