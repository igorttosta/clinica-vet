import type { ProfessionalType } from "./professional";

// Configuração da agenda: o que a clínica oferece, quando e com quem.

// Horário de um dia da semana. Vale para o funcionamento da clínica e para a grade de
// cada profissional.
export interface DayHours {
  weekday: number; // 0 = domingo … 6 = sábado
  open: boolean; // a clínica abre / o profissional trabalha
  start: string; // "HH:mm"
  end: string;
  breakStart: string | null; // intervalo (almoço); os dois ou nenhum
  breakEnd: string | null;
}

export interface ClinicSettings {
  openingHours: DayHours[]; // um item por dia da semana
  boxCount: number; // boxes de banho e tosa
  confirmationNoticeMinutes: number; // cliente confirma até X minutos antes
  cancellationNoticeMinutes: number; // depois disso, cancelar só pela recepção
  warningLimit: number; // advertências até bloquear o agendamento pelo site
  blockDays: number; // duração do bloqueio
  onlineMinAdvanceMinutes: number; // pelo site, só marca com essa antecedência
  onlineMaxAdvanceDays: number; // e até tantos dias à frente
  phone: string | null; // telefone da recepção, mostrado ao cliente
}

export type ServiceType = "CONSULTA" | "VACINACAO" | "BANHO" | "TOSA" | "OUTRO";

export interface Service {
  id: string;
  name: string;
  type: ServiceType;
  description: string | null;
  durationMinutes: number;
  professionalTypes: ProfessionalType[]; // quem pode realizar
  requiresBox: boolean; // ocupa um box além do profissional
  onlineBooking: boolean; // o cliente pode marcar pelo site
  active: boolean;
}

export type ServiceInput = Omit<Service, "id">;

export interface ProfessionalSchedule {
  professionalId: string;
  days: DayHours[];
}

// Período em que não se agenda: férias, folga, feriado.
export interface ScheduleBlock {
  id: string;
  professionalId: string | null; // null = clínica inteira
  professionalName: string | null;
  startsAt: string; // instante ISO
  endsAt: string;
  reason: string | null;
}

export type ScheduleBlockInput = Omit<ScheduleBlock, "id" | "professionalName">;
