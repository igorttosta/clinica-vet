"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { CreateAppointmentInput, UpdateAppointmentStatusInput } from "shared-types";
import { appointmentsApi, type AvailabilityParams } from "@/lib/api/appointments";

// De minuto em minuto, para o aviso de "confirmação atrasada" aparecer sozinho.
const REFRESH = 60_000;

export function useDayAppointments(date: string) {
  return useQuery({
    queryKey: ["appointments", "day", date],
    queryFn: () => appointmentsApi.list(date),
    refetchInterval: REFRESH,
  });
}

export function useUnconfirmedAppointments() {
  return useQuery({
    queryKey: ["appointments", "unconfirmed"],
    queryFn: appointmentsApi.unconfirmed,
    refetchInterval: REFRESH,
  });
}

// null enquanto faltar serviço ou dia.
export function useAvailability(params: AvailabilityParams | null) {
  return useQuery({
    queryKey: ["availability", params],
    queryFn: () => appointmentsApi.availability(params!),
    enabled: !!params,
    staleTime: 0,
    gcTime: 0,
  });
}

export function useBookingStatus(clientId: string | undefined) {
  return useQuery({
    queryKey: ["booking-status", clientId],
    queryFn: () => appointmentsApi.bookingStatus(clientId!),
    enabled: !!clientId,
  });
}

export function useCreateAppointment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateAppointmentInput) => appointmentsApi.create(data),
    // Também no erro: se o horário foi tomado, a lista de livres precisa atualizar.
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["appointments"] });
      queryClient.invalidateQueries({ queryKey: ["availability"] });
    },
  });
}

export function useUpdateAppointmentStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...data }: UpdateAppointmentStatusInput & { id: string }) =>
      appointmentsApi.updateStatus(id, data),
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["appointments"] });
      queryClient.invalidateQueries({ queryKey: ["booking-status"] });
    },
  });
}
