"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { CreateAppointmentInput } from "shared-types";
import type { AvailabilityParams } from "@/lib/api/appointments";
import { meApi } from "@/lib/api/me";
import { useAuthStore } from "@/store/authStore";

// Como nas demais telas do cliente, a chave leva o id de quem está logado.
function useMeKey(...rest: unknown[]) {
  const userId = useAuthStore((s) => s.user?.id);
  return { queryKey: ["me", userId, ...rest], enabled: !!userId };
}

export function useMyAppointments() {
  return useQuery({
    ...useMeKey("appointments"),
    queryFn: meApi.appointments,
    // Os botões dependem do horário: a tela se atualiza sozinha.
    refetchInterval: 60_000,
  });
}

export function useMyBookingStatus() {
  return useQuery({ ...useMeKey("booking-status"), queryFn: meApi.bookingStatus });
}

export function useBookingServices() {
  return useQuery({ ...useMeKey("booking-services"), queryFn: meApi.bookingServices });
}

export function useBookingSlots(params: AvailabilityParams | null) {
  const key = useMeKey("booking-slots", params);
  return useQuery({
    queryKey: key.queryKey,
    enabled: key.enabled && !!params,
    queryFn: () => meApi.bookingSlots(params!),
    staleTime: 0,
    gcTime: 0,
  });
}

// Qualquer mudança (ou recusa) atualiza a lista, os horários e o bloqueio.
function useMyMutation<V, R>(mutationFn: (variables: V) => Promise<R>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["me"] }),
  });
}

export const useBookAppointment = () =>
  useMyMutation((data: CreateAppointmentInput) => meApi.book(data));

export const useConfirmMyAppointment = () =>
  useMyMutation((id: string) => meApi.confirmAppointment(id));

export const useCancelMyAppointment = () =>
  useMyMutation(({ id, reason }: { id: string; reason: string }) =>
    meApi.cancelAppointment(id, reason)
  );
