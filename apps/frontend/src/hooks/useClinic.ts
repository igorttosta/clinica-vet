"use client";

import { useQuery } from "@tanstack/react-query";
import { clinicApi } from "@/lib/api/clinic";

export const CLINIC_KEY = ["clinic"] as const;

// Identidade da clínica (pública). Muda pouco e aparece em quase toda tela.
export const useClinic = () =>
  useQuery({ queryKey: CLINIC_KEY, queryFn: clinicApi.get, staleTime: 5 * 60_000 });
