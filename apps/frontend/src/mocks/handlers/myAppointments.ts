import { http, HttpResponse, delay } from "msw";
import type {
  Appointment,
  BookingService,
  CreateAppointmentInput,
  MyAppointment,
  MyBookingStatus,
} from "shared-types";
import { addDays, clientCanCancel, clientCanConfirm, toDateOnly } from "@/lib/appointments";
import { findSlots, MINUTE } from "@/lib/availability";
import { mockClinicSettings, mockServices } from "../data/agenda";
import { mockAppointments } from "../data/appointments";
import { mockClients } from "../data/clients";
import { mockCredentials } from "../data/credentials";
import { mockPets } from "../data/pets";
import { mockProfessionals } from "../data/professionals";
import { getSessionCredential, unauthorized } from "../session";
import { availabilityContext, bookingStatus, createAppointment, SLOT_TAKEN } from "./appointments";

// Agendamentos do próprio tutor. Tudo é filtrado pelo cliente da sessão.

const respond = (status: number, message: string) => HttpResponse.json({ message }, { status });
const badRequest = (message: string) => respond(400, message);

function authorize(request: Request) {
  const session = getSessionCredential(request);
  if (!session) return { denied: unauthorized() };
  const client = mockClients.find((c) => c.userId === session.id);
  if (!client) return { denied: respond(403, "Apenas clientes têm agendamentos próprios.") };
  return { client };
}

const professionalUser = (professionalId: string) => {
  const professional = mockProfessionals.find((p) => p.id === professionalId);
  return mockCredentials.find((c) => c.id === professional?.userId);
};

function toMine(appointment: Appointment): MyAppointment {
  return {
    id: appointment.id,
    petId: appointment.petId,
    petName: mockPets.find((p) => p.id === appointment.petId)?.name ?? "Pet",
    serviceName: mockServices.find((s) => s.id === appointment.serviceId)?.name ?? "Serviço",
    professionalName: professionalUser(appointment.professionalId)?.name ?? "Profissional",
    startsAt: appointment.startsAt,
    endsAt: appointment.endsAt,
    status: appointment.status,
    clientNotes: appointment.clientNotes,
    cancellationReason: appointment.cancellationReason,
  };
}

const onlineService = (id: string | null) =>
  mockServices.find((s) => s.id === id && s.active && s.onlineBooking);

const earliest = () => Date.now() + mockClinicSettings.onlineMinAdvanceMinutes * MINUTE;
const lastDay = () => addDays(toDateOnly(Date.now()), mockClinicSettings.onlineMaxAdvanceDays);

const blockedMessage = (until: string) =>
  `Você está sem marcar pelo site até ${new Date(until).toLocaleDateString("pt-BR")}. Fale com a clínica.`;

// Agendamento do cliente da sessão; o de outra pessoa responde como inexistente.
function findOwn(request: Request, id: string | readonly string[] | undefined) {
  const { denied, client } = authorize(request);
  if (denied) return { denied };
  const appointment = mockAppointments.find((a) => a.id === id && a.clientId === client.id);
  if (!appointment) return { denied: respond(404, "Agendamento não encontrado.") };
  return { appointment };
}

export const myAppointmentHandlers = [
  http.get("/api/me/appointments", async ({ request }) => {
    await delay(300);
    const { denied, client } = authorize(request);
    if (denied) return denied;

    return HttpResponse.json(
      mockAppointments
        .filter((a) => a.clientId === client.id)
        .sort((a, b) => a.startsAt.localeCompare(b.startsAt))
        .map(toMine)
    );
  }),

  http.get("/api/me/booking-status", async ({ request }) => {
    await delay(200);
    const { denied, client } = authorize(request);
    if (denied) return denied;

    const { activeWarnings, warningLimit, blockedUntil } = bookingStatus(client.id);
    return HttpResponse.json<MyBookingStatus>({ activeWarnings, warningLimit, blockedUntil });
  }),

  http.get("/api/me/booking/services", async ({ request }) => {
    await delay(250);
    const { denied } = authorize(request);
    if (denied) return denied;

    const services: BookingService[] = mockServices
      .filter((s) => s.active && s.onlineBooking)
      .map((service) => ({
        id: service.id,
        name: service.name,
        description: service.description,
        durationMinutes: service.durationMinutes,
        professionals: mockProfessionals
          .filter(
            (p) =>
              p.active &&
              service.professionalTypes.includes(p.type) &&
              professionalUser(p.id)?.accountStatus === "ATIVO"
          )
          .map((p) => ({ id: p.id, name: professionalUser(p.id)!.name })),
      }))
      .filter((s) => s.professionals.length > 0)
      .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));

    return HttpResponse.json(services);
  }),

  http.get("/api/me/booking/slots", async ({ request }) => {
    await delay(250);
    const { denied, client } = authorize(request);
    if (denied) return denied;

    const params = new URL(request.url).searchParams;
    const service = onlineService(params.get("serviceId"));
    const date = params.get("date");
    if (!service || !date) return badRequest("Informe o serviço e o dia.");
    if (date > lastDay()) return HttpResponse.json([]);

    // Pet de outra pessoa não entra na conta (não revela a agenda dele).
    const pet = mockPets.find((p) => p.id === params.get("petId") && p.clientId === client.id);
    return HttpResponse.json(
      findSlots(
        availabilityContext(service, date, pet?.id, params.get("professionalId"), earliest())
      )
    );
  }),

  http.post("/api/me/appointments", async ({ request }) => {
    await delay(400);
    const { denied, client } = authorize(request);
    if (denied) return denied;

    const { blockedUntil } = bookingStatus(client.id);
    if (blockedUntil) return respond(403, blockedMessage(blockedUntil));

    const input = (await request.json()) as CreateAppointmentInput;
    const pet = mockPets.find(
      (p) => p.id === input.petId && p.clientId === client.id && p.active
    );
    if (!pet) return badRequest("Escolha o pet.");
    const service = onlineService(input.serviceId);
    if (!service) return badRequest("Esse serviço não pode ser marcado pelo site.");
    const start = Date.parse(input.startsAt);
    if (Number.isNaN(start)) return badRequest("Escolha o horário.");
    const date = toDateOnly(start);
    if (date > lastDay()) return badRequest("Essa data está além do que o site permite marcar.");
    const clientNotes = input.notes?.trim() || null;
    if (clientNotes && clientNotes.length > 500) {
      return badRequest("O recado aceita até 500 caracteres.");
    }

    const appointment = createAppointment(
      availabilityContext(service, date, pet.id, input.professionalId, earliest()),
      { pet, service, start, origin: "SITE", notes: null, clientNotes }
    );
    if (!appointment) return respond(409, SLOT_TAKEN);
    return HttpResponse.json(toMine(appointment), { status: 201 });
  }),

  http.post("/api/me/appointments/:id/confirm", async ({ request, params }) => {
    await delay(300);
    const { denied, appointment } = findOwn(request, params.id);
    if (denied) return denied;

    if (!clientCanConfirm(appointment, mockClinicSettings.confirmationNoticeMinutes)) {
      return badRequest("Não dá mais para confirmar pelo site. Fale com a clínica.");
    }
    appointment.status = "CONFIRMADO";
    appointment.updatedAt = new Date().toISOString();
    return HttpResponse.json(toMine(appointment));
  }),

  http.post("/api/me/appointments/:id/cancel", async ({ request, params }) => {
    await delay(350);
    const { denied, appointment } = findOwn(request, params.id);
    if (denied) return denied;

    if (!clientCanCancel(appointment, mockClinicSettings.cancellationNoticeMinutes)) {
      return badRequest("Não dá mais para cancelar pelo site. Fale com a clínica.");
    }
    const reason = ((await request.json()) as { reason?: string }).reason?.trim();
    if (!reason) return badRequest("Informe o motivo do cancelamento.");
    if (reason.length > 300) return badRequest("O motivo aceita até 300 caracteres.");

    appointment.status = "CANCELADO";
    appointment.cancellationReason = reason;
    appointment.cancelledAt = appointment.updatedAt = new Date().toISOString();
    return HttpResponse.json(toMine(appointment));
  }),
];
