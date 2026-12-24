import type { Appointment, AppointmentStatus } from "shared-types";
import { MINUTE } from "./availability";

export const STATUS_LABELS: Record<AppointmentStatus, string> = {
  PENDENTE: "Aguardando confirmação",
  CONFIRMADO: "Confirmado",
  EM_ATENDIMENTO: "Em atendimento",
  CONCLUIDO: "Concluído",
  CANCELADO: "Cancelado",
  NAO_COMPARECEU: "Não compareceu",
};

export const STATUS_COLORS: Record<
  AppointmentStatus,
  "default" | "info" | "primary" | "success" | "error"
> = {
  PENDENTE: "default",
  CONFIRMADO: "info",
  EM_ATENDIMENTO: "primary",
  CONCLUIDO: "success",
  CANCELADO: "default",
  NAO_COMPARECEU: "error",
};

export const toDateOnly = (value: string | number | Date) =>
  new Date(value).toLocaleDateString("sv"); // YYYY-MM-DD no fuso local

export function addDays(dateOnly: string, days: number): string {
  const date = new Date(`${dateOnly}T12:00:00`);
  date.setDate(date.getDate() + days);
  return toDateOnly(date);
}

export const formatTime = (iso: string) =>
  new Date(iso).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });

// Passou do prazo para o cliente confirmar e o horário ainda não acabou: a recepção liga.
export function isConfirmationOverdue(
  appointment: Pick<Appointment, "status" | "startsAt" | "endsAt">,
  noticeMinutes: number,
  now = Date.now()
): boolean {
  return (
    appointment.status === "PENDENTE" &&
    now >= Date.parse(appointment.startsAt) - noticeMinutes * MINUTE &&
    now < Date.parse(appointment.endsAt)
  );
}

// Cancelamento em cima da hora (ou depois do horário): pode gerar advertência.
export function isLateCancellation(
  startsAt: string,
  noticeMinutes: number,
  now = Date.now()
): boolean {
  return now > Date.parse(startsAt) - noticeMinutes * MINUTE;
}

// Próximos status possíveis. Atender só no dia; falta só depois do horário marcado.
export function allowedTransitions(
  appointment: Pick<Appointment, "status" | "startsAt">,
  now = Date.now()
): AppointmentStatus[] {
  const { status, startsAt } = appointment;
  if (status !== "PENDENTE" && status !== "CONFIRMADO") {
    return status === "EM_ATENDIMENTO" ? ["CONCLUIDO"] : [];
  }

  const next: AppointmentStatus[] = status === "PENDENTE" ? ["CONFIRMADO"] : [];
  if (toDateOnly(startsAt) <= toDateOnly(now)) next.push("EM_ATENDIMENTO");
  if (Date.parse(startsAt) <= now) next.push("NAO_COMPARECEU");
  next.push("CANCELADO");
  return next;
}

// O cliente confirma pelo site só dentro do prazo; depois, apenas a recepção.
export function clientCanConfirm(
  appointment: Pick<Appointment, "status" | "startsAt">,
  noticeMinutes: number,
  now = Date.now()
): boolean {
  return (
    appointment.status === "PENDENTE" &&
    now < Date.parse(appointment.startsAt) - noticeMinutes * MINUTE
  );
}

// Ainda dá para o cliente resolver pelo site: marcado e não em cima da hora.
export function clientCanCancel(
  appointment: Pick<Appointment, "status" | "startsAt">,
  noticeMinutes: number,
  now = Date.now()
): boolean {
  return (
    (appointment.status === "PENDENTE" || appointment.status === "CONFIRMADO") &&
    !isLateCancellation(appointment.startsAt, noticeMinutes, now)
  );
}

export const isUpcoming = (
  appointment: Pick<Appointment, "status" | "endsAt">,
  now = Date.now()
) =>
  appointment.status === "EM_ATENDIMENTO" ||
  ((appointment.status === "PENDENTE" || appointment.status === "CONFIRMADO") &&
    Date.parse(appointment.endsAt) >= now);
