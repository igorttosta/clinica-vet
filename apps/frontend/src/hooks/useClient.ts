"use client";

import { useQuery } from "@tanstack/react-query";
import { clientsApi } from "@/lib/api/clients";

// Chave sob "clients": mudanças de status do cliente já invalidam este cache.
export function useClient(id: string) {
  return useQuery({
    queryKey: ["clients", "detail", id],
    queryFn: () => clientsApi.getById(id),
    enabled: !!id,
  });
}
