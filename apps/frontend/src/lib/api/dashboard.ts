import type { DashboardClinical, DashboardMonth, DashboardReminders } from "shared-types";
import { apiClient } from "./base";

export const dashboardApi = {
  reminders: () => apiClient.get<DashboardReminders>("/dashboard/reminders"),
  clinical: () => apiClient.get<DashboardClinical>("/dashboard/clinical"),
  month: (month: string) =>
    apiClient.get<DashboardMonth>("/dashboard/month", { params: { month } }),
};
