import type {
  ClinicSettings,
  DayHours,
  ProfessionalSchedule,
  ScheduleBlock,
  ScheduleBlockInput,
  Service,
  ServiceInput,
} from "shared-types";
import { apiClient } from "./base";

export const clinicSettingsApi = {
  get: () => apiClient.get<ClinicSettings>("/clinic-settings"),
  save: (input: ClinicSettings) => apiClient.put<ClinicSettings>("/clinic-settings", input),
};

export const servicesApi = {
  list: () => apiClient.get<Service[]>("/services"),
  create: (input: ServiceInput) => apiClient.post<Service>("/services", input),
  update: (id: string, input: ServiceInput) => apiClient.patch<Service>(`/services/${id}`, input),
};

export const schedulesApi = {
  list: () => apiClient.get<ProfessionalSchedule[]>("/professional-schedules"),
  save: (professionalId: string, days: DayHours[]) =>
    apiClient.put<ProfessionalSchedule>(`/professionals/${professionalId}/schedule`, { days }),
};

export const scheduleBlocksApi = {
  list: () => apiClient.get<ScheduleBlock[]>("/schedule-blocks"),
  create: (input: ScheduleBlockInput) => apiClient.post<ScheduleBlock>("/schedule-blocks", input),
  remove: (id: string) => apiClient.delete<ScheduleBlock>(`/schedule-blocks/${id}`),
};
