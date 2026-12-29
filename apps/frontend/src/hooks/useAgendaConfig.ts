"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ClinicSettings, DayHours, ScheduleBlockInput, ServiceInput } from "shared-types";
import {
  clinicSettingsApi,
  scheduleBlocksApi,
  schedulesApi,
  servicesApi,
} from "@/lib/api/agenda";
import { CLINIC_KEY } from "./useClinic";

const SETTINGS = ["clinic-settings"] as const;
const SERVICES = ["services"] as const;
const SCHEDULES = ["professional-schedules"] as const;
const BLOCKS = ["schedule-blocks"] as const;

// `also`: outras consultas que mostram o mesmo dado (ex.: a página inicial).
function useInvalidating<V, T>(
  key: readonly string[],
  mutationFn: (variables: V) => Promise<T>,
  also?: readonly string[]
) {
  const queryClient = useQueryClient();
  return useMutation<T, Error, V>({
    mutationFn,
    onSuccess: () => {
      if (also) queryClient.invalidateQueries({ queryKey: also });
      return queryClient.invalidateQueries({ queryKey: key });
    },
  });
}

export const useClinicSettings = () =>
  useQuery({ queryKey: SETTINGS, queryFn: clinicSettingsApi.get });

export const useSaveClinicSettings = () =>
  useInvalidating(SETTINGS, (input: ClinicSettings) => clinicSettingsApi.save(input), CLINIC_KEY);

export const useServices = () => useQuery({ queryKey: SERVICES, queryFn: servicesApi.list });

// Com `id` edita; sem `id` cadastra.
export const useSaveService = () =>
  useInvalidating(
    SERVICES,
    ({ id, input }: { id?: string; input: ServiceInput }) =>
      id ? servicesApi.update(id, input) : servicesApi.create(input),
    CLINIC_KEY
  );

export const useSchedules = () => useQuery({ queryKey: SCHEDULES, queryFn: schedulesApi.list });

export const useSaveSchedule = () =>
  useInvalidating(SCHEDULES, ({ professionalId, days }: { professionalId: string; days: DayHours[] }) =>
    schedulesApi.save(professionalId, days)
  );

export const useScheduleBlocks = () =>
  useQuery({ queryKey: BLOCKS, queryFn: scheduleBlocksApi.list });

export const useCreateBlock = () =>
  useInvalidating(BLOCKS, (input: ScheduleBlockInput) => scheduleBlocksApi.create(input));

export const useDeleteBlock = () =>
  useInvalidating(BLOCKS, (id: string) => scheduleBlocksApi.remove(id));
