import { http, HttpResponse, delay } from "msw";
import type {
  Appointment,
  AppointmentDetails,
  AppointmentOrigin,
  ClientBookingStatus,
  CreateAppointmentInput,
  Role,
  Service,
  UpdateAppointmentStatusInput,
  UpdateAppointmentStatusResult,
} from "shared-types";
import {
  allowedTransitions,
  isConfirmationOverdue,
  isLateCancellation,
  toDateOnly,
} from "@/lib/appointments";
import {
  findSlots,
  freeBox,
  freeProfessionals,
  isOccupying,
  LATE_TOLERANCE_MINUTES,
  MINUTE,
  overlaps,
  type AvailabilityContext,
} from "@/lib/availability";
import { mockBlocks, mockClinicSettings, mockSchedules, mockServices } from "../data/agenda";
import { mockAppointments, mockBookingBlocks, mockWarnings } from "../data/appointments";
import { mockClients } from "../data/clients";
import { mockCredentials } from "../data/credentials";
import { mockPets } from "../data/pets";
import { mockProfessionals } from "../data/professionals";
import { getSessionCredential, unauthorized } from "../session";

const STAFF: Role[] = ["ADMIN", "VETERINARIO", "ATENDENTE", "BANHO_TOSA"];
const MANAGERS: Role[] = ["ADMIN", "ATENDENTE"]; // marcam, confirmam e cancelam

const respond = (status: number, message: string) => HttpResponse.json({ message }, { status });
const badRequest = (message: string) => respond(400, message);
const forbidden = () => respond(403, "Seu perfil não pode fazer isso na agenda.");

function authorize(request: Request, allowed: Role[]) {
  const session = getSessionCredential(request);
  if (!session) return { denied: unauthorized() };
  if (!allowed.includes(session.role)) return { denied: forbidden() };
  return { session };
}

const professionalUser = (professionalId: string) => {
  const professional = mockProfessionals.find((p) => p.id === professionalId);
  return mockCredentials.find((c) => c.id === professional?.userId);
};

const clientUser = (clientId: string) => {
  const client = mockClients.find((c) => c.id === clientId);
  return mockCredentials.find((c) => c.id === client?.userId);
};

function toDetails(appointment: Appointment): AppointmentDetails {
  const owner = clientUser(appointment.clientId);
  const slot = {
    start: Date.parse(appointment.startsAt),
    end: Date.parse(appointment.endsAt),
  };
  // Só interessa avisar enquanto ainda dá para remanejar.
  const waiting = appointment.status === "PENDENTE" || appointment.status === "CONFIRMADO";
  const block = waiting
    ? mockBlocks.find(
        (b) =>
          (b.professionalId === null || b.professionalId === appointment.professionalId) &&
          overlaps(slot, { start: Date.parse(b.startsAt), end: Date.parse(b.endsAt) })
      )
    : undefined;

  return {
    ...appointment,
    petName: mockPets.find((p) => p.id === appointment.petId)?.name ?? "Pet",
    ownerName: owner?.name ?? "Cliente",
    ownerPhone: owner?.phone ?? null,
    serviceName: mockServices.find((s) => s.id === appointment.serviceId)?.name ?? "Serviço",
    professionalName: professionalUser(appointment.professionalId)?.name ?? "Profissional",
    blockedBy: block ? (block.reason ?? "Bloqueio de agenda") : null,
  };
}

const byStart = (a: Appointment, b: Appointment) => a.startsAt.localeCompare(b.startsAt);

export function availabilityContext(
  service: Service,
  date: string,
  petId: string | undefined,
  professionalId: string | null,
  notBefore = Date.now() - LATE_TOLERANCE_MINUTES * MINUTE
): AvailabilityContext {
  const weekday = new Date(`${date}T12:00:00`).getDay();
  return {
    date,
    petId,
    durationMinutes: service.durationMinutes,
    requiresBox: service.requiresBox,
    boxCount: mockClinicSettings.boxCount,
    clinicDay: mockClinicSettings.openingHours.find((d) => d.weekday === weekday),
    professionals: mockProfessionals
      .filter(
        (p) =>
          p.active &&
          service.professionalTypes.includes(p.type) &&
          (!professionalId || p.id === professionalId) &&
          professionalUser(p.id)?.accountStatus === "ATIVO"
      )
      .map((p) => ({
        id: p.id,
        day: mockSchedules
          .find((s) => s.professionalId === p.id)
          ?.days.find((d) => d.weekday === weekday),
      })),
    blocks: mockBlocks.map((b) => ({
      professionalId: b.professionalId,
      start: Date.parse(b.startsAt),
      end: Date.parse(b.endsAt),
    })),
    busy: mockAppointments
      .filter((a) => isOccupying(a.status))
      .map((a) => ({
        professionalId: a.professionalId,
        petId: a.petId,
        box: a.box,
        start: Date.parse(a.startsAt),
        end: Date.parse(a.endsAt),
      })),
    notBefore,
  };
}

export function bookingStatus(clientId: string): ClientBookingStatus {
  const own = mockWarnings.filter((w) => w.clientId === clientId);
  const until = mockBookingBlocks[clientId];
  return {
    warnings: own
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      .map(({ clientId: _clientId, consumed: _consumed, ...warning }) => warning)
      .reverse(),
    activeWarnings: own.filter((w) => !w.consumed).length,
    warningLimit: mockClinicSettings.warningLimit,
    blockedUntil: until && until > new Date().toISOString() ? until : null,
  };
}

// Registra a advertência; ao atingir o limite, bloqueia o site. Devolve o fim do bloqueio.
function addWarning(appointment: Appointment, reason: string, author: string): string | null {
  mockWarnings.push({
    id: `wrn-${crypto.randomUUID()}`,
    clientId: appointment.clientId,
    appointmentId: appointment.id,
    reason,
    createdByName: author,
    createdAt: new Date().toISOString(),
    consumed: false,
  });
  appointment.warned = true;

  const active = mockWarnings.filter((w) => w.clientId === appointment.clientId && !w.consumed);
  if (active.length < mockClinicSettings.warningLimit) return null;

  const until = new Date(Date.now() + mockClinicSettings.blockDays * 24 * 60 * MINUTE);
  active.forEach((w) => (w.consumed = true));
  mockBookingBlocks[appointment.clientId] = until.toISOString();
  return mockBookingBlocks[appointment.clientId];
}

export const SLOT_TAKEN = "Esse horário não está mais livre.";

// Grava o agendamento se o horário ainda estiver livre (recepção e site).
export function createAppointment(
  context: AvailabilityContext,
  data: {
    pet: { id: string; clientId: string };
    service: Service;
    start: number;
    origin: AppointmentOrigin;
    notes: string | null;
    clientNotes: string | null;
  }
): Appointment | null {
  const { pet, service, start } = data;
  const slot = { start, end: start + service.durationMinutes * MINUTE };
  const free = freeProfessionals(slot, context);
  if (free.length === 0) return null;

  // "Qualquer profissional": quem tem menos atendimentos no dia.
  const load = (id: string) =>
    context.busy.filter((a) => a.professionalId === id && toDateOnly(a.start) === context.date)
      .length;
  const professionalId = [...free].sort((a, b) => load(a) - load(b))[0];

  // Marcado em cima da hora não dá mais para pedir confirmação: nasce confirmado.
  const notice = mockClinicSettings.confirmationNoticeMinutes * MINUTE;
  const now = new Date().toISOString();
  const appointment: Appointment = {
    id: `apt-${crypto.randomUUID()}`,
    clientId: pet.clientId,
    petId: pet.id,
    serviceId: service.id,
    professionalId,
    box: service.requiresBox ? freeBox(slot, context) : null,
    startsAt: new Date(slot.start).toISOString(),
    endsAt: new Date(slot.end).toISOString(),
    status: start - Date.now() <= notice ? "CONFIRMADO" : "PENDENTE",
    origin: data.origin,
    notes: data.notes,
    clientNotes: data.clientNotes,
    cancellationReason: null,
    cancelledAt: null,
    warned: false,
    createdAt: now,
    updatedAt: now,
  };
  mockAppointments.push(appointment);
  return appointment;
}

export const appointmentHandlers = [
  http.get("/api/appointments", async ({ request }) => {
    await delay(250);
    const { denied } = authorize(request, STAFF);
    if (denied) return denied;

    const date = new URL(request.url).searchParams.get("date");
    if (!date) return badRequest("Informe o dia.");
    return HttpResponse.json(
      mockAppointments
        .filter((a) => toDateOnly(a.startsAt) === date)
        .sort(byStart)
        .map(toDetails)
    );
  }),

  // Fila da recepção: passaram do prazo de confirmação.
  http.get("/api/appointments/unconfirmed", async ({ request }) => {
    await delay(250);
    const { denied } = authorize(request, MANAGERS);
    if (denied) return denied;

    return HttpResponse.json(
      mockAppointments
        .filter((a) => isConfirmationOverdue(a, mockClinicSettings.confirmationNoticeMinutes))
        .sort(byStart)
        .map(toDetails)
    );
  }),

  http.get("/api/availability", async ({ request }) => {
    await delay(250);
    const { denied } = authorize(request, MANAGERS);
    if (denied) return denied;

    const params = new URL(request.url).searchParams;
    const service = mockServices.find((s) => s.id === params.get("serviceId") && s.active);
    const date = params.get("date");
    if (!service || !date) return badRequest("Informe o serviço e o dia.");

    return HttpResponse.json(
      findSlots(
        availabilityContext(
          service,
          date,
          params.get("petId") ?? undefined,
          params.get("professionalId")
        )
      )
    );
  }),

  http.post("/api/appointments", async ({ request }) => {
    await delay(400);
    const { denied } = authorize(request, MANAGERS);
    if (denied) return denied;

    const input = (await request.json()) as CreateAppointmentInput;
    const pet = mockPets.find((p) => p.id === input.petId);
    if (!pet) return badRequest("Escolha o pet.");
    if (!pet.active) return badRequest("Esse pet está inativo.");
    const service = mockServices.find((s) => s.id === input.serviceId && s.active);
    if (!service) return badRequest("Escolha um serviço ativo.");
    const start = Date.parse(input.startsAt);
    if (Number.isNaN(start)) return badRequest("Escolha o horário.");
    const notes = input.notes?.trim() || null;
    if (notes && notes.length > 500) return badRequest("As observações aceitam até 500 caracteres.");

    const appointment = createAppointment(
      availabilityContext(service, toDateOnly(start), pet.id, input.professionalId),
      { pet, service, start, origin: "RECEPCAO", notes, clientNotes: null }
    );
    if (!appointment) return respond(409, SLOT_TAKEN);
    return HttpResponse.json(toDetails(appointment), { status: 201 });
  }),

  http.patch("/api/appointments/:id/status", async ({ request, params }) => {
    await delay(350);
    const { denied, session } = authorize(request, STAFF);
    if (denied) return denied;

    const appointment = mockAppointments.find((a) => a.id === params.id);
    if (!appointment) return respond(404, "Agendamento não encontrado.");

    const { status, reason, warn } = (await request.json()) as UpdateAppointmentStatusInput;

    // Veterinário, banhista e tosador só iniciam e concluem os próprios atendimentos.
    if (!MANAGERS.includes(session.role)) {
      const own = professionalUser(appointment.professionalId)?.id === session.id;
      if (!own || (status !== "EM_ATENDIMENTO" && status !== "CONCLUIDO")) return forbidden();
    }
    if (!allowedTransitions(appointment).includes(status)) {
      return badRequest("Essa mudança de status não é permitida agora.");
    }

    const text = reason?.trim() ?? "";
    if (status === "CANCELADO" && !text) return badRequest("Informe o motivo do cancelamento.");
    if (text.length > 300) return badRequest("O motivo aceita até 300 caracteres.");

    const canWarn =
      status === "NAO_COMPARECEU" ||
      (status === "CANCELADO" &&
        isLateCancellation(appointment.startsAt, mockClinicSettings.cancellationNoticeMinutes));
    if (warn && !canWarn) {
      return badRequest("Advertência só vale para falta ou cancelamento em cima da hora.");
    }

    appointment.status = status;
    appointment.updatedAt = new Date().toISOString();
    if (status === "CANCELADO") {
      appointment.cancellationReason = text;
      appointment.cancelledAt = appointment.updatedAt;
    }
    const blockedUntil = warn
      ? addWarning(appointment, text || "Não compareceu", session.name)
      : null;

    return HttpResponse.json<UpdateAppointmentStatusResult>({
      appointment: toDetails(appointment),
      clientBlockedUntil: blockedUntil,
    });
  }),

  http.get("/api/clients/:id/booking-status", async ({ request, params }) => {
    await delay(200);
    const { denied } = authorize(request, MANAGERS);
    if (denied) return denied;
    return HttpResponse.json(bookingStatus(String(params.id)));
  }),
];
