export type AppointmentStatus =
  | "PENDENTE" // marcado, aguardando o cliente confirmar
  | "CONFIRMADO"
  | "EM_ATENDIMENTO"
  | "CONCLUIDO"
  | "CANCELADO"
  | "NAO_COMPARECEU";

export interface Appointment {
  id: string;
  clientId: string;
  petId: string;
  serviceId: string;
  professionalId: string;
  box: number | null; // só para serviços que ocupam box
  startsAt: string;
  endsAt: string;
  status: AppointmentStatus;
  notes: string | null; // observações internas, não vão para o cliente
  cancellationReason: string | null;
  cancelledAt: string | null;
  warned: boolean; // gerou advertência ao cliente
  createdAt: string;
  updatedAt: string;
}

export interface AppointmentDetails extends Appointment {
  petName: string;
  ownerName: string;
  ownerPhone: string | null;
  serviceName: string;
  professionalName: string;
  blockedBy: string | null; // bloqueio criado depois da marcação
}

export interface CreateAppointmentInput {
  petId: string;
  serviceId: string;
  professionalId: string | null; // null = qualquer um livre
  startsAt: string;
  notes: string | null;
}

export interface UpdateAppointmentStatusInput {
  status: AppointmentStatus;
  reason?: string; // obrigatório ao cancelar
  warn?: boolean; // registrar advertência (cancelamento em cima da hora ou falta)
}

export interface UpdateAppointmentStatusResult {
  appointment: AppointmentDetails;
  clientBlockedUntil: string | null; // preenchido quando a advertência atingiu o limite
}

export interface AvailabilitySlot {
  startsAt: string;
  professionalIds: string[]; // quem está livre nesse horário
}

export interface ClientWarning {
  id: string;
  appointmentId: string;
  reason: string;
  createdByName: string;
  createdAt: string;
}

export interface ClientBookingStatus {
  warnings: ClientWarning[];
  activeWarnings: number; // contam para o próximo bloqueio
  warningLimit: number;
  blockedUntil: string | null; // sem marcar pelo site até essa data
}
