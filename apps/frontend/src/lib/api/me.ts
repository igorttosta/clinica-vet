import type {
  AuthUser,
  AvailabilitySlot,
  BookingService,
  ChangePasswordInput,
  CreateAppointmentInput,
  InactivateMyAccountInput,
  MessageResponse,
  MyAppointment,
  MyBookingStatus,
  PetProfile,
  UpdateMyProfileInput,
} from "shared-types";
import type { AvailabilityParams } from "./appointments";
import { apiClient } from "./base";

export const meApi = {
  get: () => apiClient.get<AuthUser>("/me"),
  update: (data: UpdateMyProfileInput) => apiClient.patch<AuthUser>("/me", data),
  changePassword: (data: ChangePasswordInput) =>
    apiClient.post<MessageResponse>("/me/password", data),
  inactivate: (data: InactivateMyAccountInput) =>
    apiClient.post<MessageResponse>("/me/inactivate", data),
  pets: () => apiClient.get<PetProfile[]>("/me/pets"),
  pet: (petId: string) => apiClient.get<PetProfile>(`/me/pets/${petId}`),
  // O tutor só mexe na foto dos próprios pets; o resto do cadastro é da clínica.
  uploadPetPhoto: (petId: string, file: File) => {
    const form = new FormData();
    form.append("photo", file);
    return apiClient.put<PetProfile>(`/me/pets/${petId}/photo`, form);
  },
  removePetPhoto: (petId: string) =>
    apiClient.delete<PetProfile>(`/me/pets/${petId}/photo`),

  // ── Agendamentos ──
  appointments: () => apiClient.get<MyAppointment[]>("/me/appointments"),
  bookingStatus: () => apiClient.get<MyBookingStatus>("/me/booking-status"),
  bookingServices: () => apiClient.get<BookingService[]>("/me/booking/services"),
  bookingSlots: (params: AvailabilityParams) =>
    apiClient.get<AvailabilitySlot[]>("/me/booking/slots", { params: { ...params } }),
  book: (data: CreateAppointmentInput) =>
    apiClient.post<MyAppointment>("/me/appointments", data),
  confirmAppointment: (id: string) =>
    apiClient.post<MyAppointment>(`/me/appointments/${id}/confirm`, {}),
  cancelAppointment: (id: string, reason: string) =>
    apiClient.post<MyAppointment>(`/me/appointments/${id}/cancel`, { reason }),
};
