import type { AppointmentStatus, AvailabilitySlot, DayHours } from "shared-types";

// Regras de horário livre. Puras (sem acesso a dados): o backend real segue as mesmas.

export const SLOT_STEP_MINUTES = 15;
// Quem chegou há pouco ainda pode pegar o horário que acabou de começar.
export const LATE_TOLERANCE_MINUTES = 15;
export const MINUTE = 60_000;

// Cancelado e não comparecimento liberam o horário.
export const isOccupying = (status: AppointmentStatus) =>
  status !== "CANCELADO" && status !== "NAO_COMPARECEU";

export interface Interval {
  start: number; // epoch em ms
  end: number;
}

export const overlaps = (a: Interval, b: Interval) => a.start < b.end && b.start < a.end;

// "2026-12-24" + "08:30" no fuso local.
export const localTime = (date: string, time: string) => new Date(`${date}T${time}:00`).getTime();

// Janelas de trabalho do dia (antes e depois do intervalo).
function windows(date: string, day: DayHours | undefined): Interval[] {
  if (!day?.open) return [];
  const start = localTime(date, day.start);
  const end = localTime(date, day.end);
  if (!day.breakStart || !day.breakEnd) return [{ start, end }];
  return [
    { start, end: localTime(date, day.breakStart) },
    { start: localTime(date, day.breakEnd), end },
  ];
}

const fits = (slot: Interval, list: Interval[]) =>
  list.some((w) => slot.start >= w.start && slot.end <= w.end);

export interface BusyAppointment extends Interval {
  professionalId: string;
  petId: string;
  box: number | null;
}

export interface AvailabilityContext {
  date: string; // YYYY-MM-DD
  durationMinutes: number;
  requiresBox: boolean;
  boxCount: number;
  petId?: string;
  clinicDay: DayHours | undefined;
  professionals: { id: string; day: DayHours | undefined }[]; // só quem faz o serviço e está ativo
  blocks: (Interval & { professionalId: string | null })[];
  busy: BusyAppointment[]; // agendamentos que ocupam horário
  notBefore: number;
}

// Primeiro box vago durante todo o intervalo (1..boxCount).
export function freeBox(slot: Interval, context: AvailabilityContext): number | null {
  for (let box = 1; box <= context.boxCount; box++) {
    if (!context.busy.some((a) => a.box === box && overlaps(a, slot))) return box;
  }
  return null;
}

// Quem pode atender no intervalo, já considerando clínica, box e o próprio pet.
export function freeProfessionals(slot: Interval, context: AvailabilityContext): string[] {
  const { date, petId, busy, blocks } = context;

  if (slot.start < context.notBefore) return [];
  if (!fits(slot, windows(date, context.clinicDay))) return [];
  if (petId && busy.some((a) => a.petId === petId && overlaps(a, slot))) return [];
  if (context.requiresBox && freeBox(slot, context) === null) return [];

  return context.professionals
    .filter(
      (p) =>
        fits(slot, windows(date, p.day)) &&
        !blocks.some(
          (b) => (b.professionalId === null || b.professionalId === p.id) && overlaps(b, slot)
        ) &&
        !busy.some((a) => a.professionalId === p.id && overlaps(a, slot))
    )
    .map((p) => p.id);
}

export function findSlots(context: AvailabilityContext): AvailabilitySlot[] {
  const day = context.clinicDay;
  if (!day?.open) return [];

  const duration = context.durationMinutes * MINUTE;
  const last = localTime(context.date, day.end) - duration;
  const slots: AvailabilitySlot[] = [];

  for (
    let start = localTime(context.date, day.start);
    start <= last;
    start += SLOT_STEP_MINUTES * MINUTE
  ) {
    const professionalIds = freeProfessionals({ start, end: start + duration }, context);
    if (professionalIds.length > 0) {
      slots.push({ startsAt: new Date(start).toISOString(), professionalIds });
    }
  }
  return slots;
}
