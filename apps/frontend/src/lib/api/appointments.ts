import type {
  AppointmentDetails,
  AvailabilitySlot,
  ClientBookingStatus,
  CreateAppointmentInput,
  UpdateAppointmentStatusInput,
  UpdateAppointmentStatusResult,
} from "shared-types";
import { apiClient } from "./base";

export interface AvailabilityParams {
  serviceId: string;
  date: string;
  petId?: string;
  professionalId?: string;
}

export const appointmentsApi = {
  list: (date: string) =>
    apiClient.get<AppointmentDetails[]>("/appointments", { params: { date } }),
  unconfirmed: () => apiClient.get<AppointmentDetails[]>("/appointments/unconfirmed"),
  availability: (params: AvailabilityParams) =>
    apiClient.get<AvailabilitySlot[]>("/availability", { params: { ...params } }),
  create: (data: CreateAppointmentInput) =>
    apiClient.post<AppointmentDetails>("/appointments", data),
  updateStatus: (id: string, data: UpdateAppointmentStatusInput) =>
    apiClient.patch<UpdateAppointmentStatusResult>(`/appointments/${id}/status`, data),
  bookingStatus: (clientId: string) =>
    apiClient.get<ClientBookingStatus>(`/clients/${clientId}/booking-status`),
};
