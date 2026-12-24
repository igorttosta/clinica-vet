export type AppointmentStatus =
  | "PENDENTE" // marcado, aguardando o cliente confirmar
  | "CONFIRMADO"
  | "EM_ATENDIMENTO"
  | "CONCLUIDO"
  | "CANCELADO"
  | "NAO_COMPARECEU";

export type AppointmentOrigin = "RECEPCAO" | "SITE";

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
  origin: AppointmentOrigin;
  notes: string | null; // observações internas, não vão para o cliente
  clientNotes: string | null; // recado do cliente ao marcar pelo site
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

// ── Área do cliente ──

// O que o tutor vê do próprio agendamento (sem observações internas).
export interface MyAppointment {
  id: string;
  petId: string;
  petName: string;
  serviceName: string;
  professionalName: string;
  startsAt: string;
  endsAt: string;
  status: AppointmentStatus;
  clientNotes: string | null;
  cancellationReason: string | null;
}

// Serviço disponível no site, com quem pode realizar (só nome: sem dados pessoais).
export interface BookingService {
  id: string;
  name: string;
  description: string | null;
  durationMinutes: number;
  professionals: { id: string; name: string }[];
}

export interface MyBookingStatus {
  activeWarnings: number;
  warningLimit: number;
  blockedUntil: string | null;
}
