import { http, HttpResponse, delay } from "msw";
import type {
  ClinicSettings,
  DayHours,
  ProfessionalType,
  Role,
  ScheduleBlock,
  ScheduleBlockInput,
  Service,
  ServiceInput,
} from "shared-types";
import {
  dayHoursError,
  outsideClinicHours,
  PROFESSIONAL_TYPE_LABELS,
  SERVICE_TYPES,
  WEEKDAY_NAMES,
} from "@/lib/schedule";
import { mockBlocks, mockClinicSettings, mockSchedules, mockServices } from "../data/agenda";
import { mockCredentials } from "../data/credentials";
import { mockProfessionals } from "../data/professionals";
import { getSessionCredential, unauthorized } from "../session";

// Configuração da agenda: só o ADMIN altera. Regras e serviços são lidos por qualquer
// usuário logado (o agendamento do cliente vai precisar); grades e bloqueios, só pela equipe.

const STAFF: Role[] = ["ADMIN", "VETERINARIO", "ATENDENTE", "BANHO_TOSA"];

const respond = (status: number, message: string) => HttpResponse.json({ message }, { status });
const badRequest = (message: string) => respond(400, message);
const notFound = (message: string) => respond(404, message);

// Devolve a resposta de recusa, ou null se o perfil pode.
function deny(request: Request, allowed?: Role[]) {
  const session = getSessionCredential(request);
  if (!session) return unauthorized();
  if (allowed && !allowed.includes(session.role)) {
    return respond(403, "Seu perfil não tem acesso a essa configuração.");
  }
  return null;
}

const isInteger = (value: unknown, min: number, max: number) =>
  typeof value === "number" && Number.isInteger(value) && value >= min && value <= max;

// Confere os sete dias e devolve só os campos conhecidos.
function parseWeek(input: unknown): { error: string } | { days: DayHours[] } {
  if (!Array.isArray(input) || input.length !== 7) return { error: "Informe os sete dias." };

  const days: DayHours[] = [];
  for (let weekday = 0; weekday < 7; weekday++) {
    const raw = (input as DayHours[]).find((d) => d?.weekday === weekday);
    if (!raw) return { error: "Informe os sete dias." };
    const day: DayHours = {
      weekday,
      open: raw.open === true,
      start: raw.start,
      end: raw.end,
      breakStart: raw.breakStart || null,
      breakEnd: raw.breakEnd || null,
    };
    const error = dayHoursError(day);
    if (error) return { error: `${WEEKDAY_NAMES[weekday]}: ${error}` };
    days.push(day);
  }
  return { days };
}

function parseService(input: ServiceInput, ownId?: string): { error: string } | { data: ServiceInput } {
  const name = input.name?.trim();
  if (!name) return { error: "Informe o nome." };
  if (name.length > 120) return { error: "O nome aceita até 120 caracteres." };
  if (
    mockServices.some(
      (s) => s.id !== ownId && s.name.toLocaleLowerCase("pt-BR") === name.toLocaleLowerCase("pt-BR")
    )
  ) {
    return { error: "Já existe um serviço com esse nome." };
  }
  if (!(input.type in SERVICE_TYPES)) return { error: "Tipo de serviço inválido." };
  if (!isInteger(input.durationMinutes, 5, 480)) {
    return { error: "A duração deve ser de 5 a 480 minutos." };
  }
  const types = (input.professionalTypes ?? []).filter(
    (t): t is ProfessionalType => t in PROFESSIONAL_TYPE_LABELS
  );
  if (types.length === 0) return { error: "Escolha quem realiza o serviço." };
  const description = input.description?.trim() || null;
  if (description && description.length > 500) {
    return { error: "A descrição aceita até 500 caracteres." };
  }
  return {
    data: {
      name,
      type: input.type,
      description,
      durationMinutes: input.durationMinutes,
      professionalTypes: [...new Set(types)],
      requiresBox: input.requiresBox === true,
      onlineBooking: input.onlineBooking !== false,
      active: input.active !== false,
    },
  };
}

function professionalName(professionalId: string): string | null {
  const professional = mockProfessionals.find((p) => p.id === professionalId);
  return mockCredentials.find((c) => c.id === professional?.userId)?.name ?? null;
}

export const agendaHandlers = [
  // ── Regras da clínica ──
  http.get("/api/clinic-settings", async ({ request }) => {
    await delay(200);
    return deny(request) ?? HttpResponse.json(mockClinicSettings);
  }),

  http.put("/api/clinic-settings", async ({ request }) => {
    await delay(400);
    const denied = deny(request, ["ADMIN"]);
    if (denied) return denied;

    const input = (await request.json()) as ClinicSettings;
    const week = parseWeek(input.openingHours);
    if ("error" in week) return badRequest(week.error);
    if (!week.days.some((d) => d.open)) return badRequest("A clínica precisa abrir em algum dia.");
    if (!isInteger(input.boxCount, 0, 50)) return badRequest("Informe de 0 a 50 boxes.");
    if (!isInteger(input.confirmationNoticeMinutes, 0, 2880)) {
      return badRequest("O prazo de confirmação vai de 0 a 2880 minutos.");
    }
    if (!isInteger(input.cancellationNoticeMinutes, 0, 2880)) {
      return badRequest("O prazo de cancelamento vai de 0 a 2880 minutos.");
    }
    if (!isInteger(input.warningLimit, 1, 20)) {
      return badRequest("O limite de advertências vai de 1 a 20.");
    }
    if (!isInteger(input.blockDays, 1, 365)) return badRequest("O bloqueio vai de 1 a 365 dias.");
    if (!isInteger(input.onlineMinAdvanceMinutes, 0, 10080)) {
      return badRequest("A antecedência pelo site vai de 0 a 10080 minutos.");
    }
    if (!isInteger(input.onlineMaxAdvanceDays, 1, 365)) {
      return badRequest("O agendamento pelo site vai de 1 a 365 dias à frente.");
    }
    const phone = input.phone?.replace(/\D/g, "") || null;
    if (phone && (phone.length < 10 || phone.length > 11)) {
      return badRequest("Telefone inválido. Use DDD + número.");
    }

    Object.assign(mockClinicSettings, {
      openingHours: week.days,
      boxCount: input.boxCount,
      confirmationNoticeMinutes: input.confirmationNoticeMinutes,
      cancellationNoticeMinutes: input.cancellationNoticeMinutes,
      warningLimit: input.warningLimit,
      blockDays: input.blockDays,
      onlineMinAdvanceMinutes: input.onlineMinAdvanceMinutes,
      onlineMaxAdvanceDays: input.onlineMaxAdvanceDays,
      phone,
    });
    return HttpResponse.json(mockClinicSettings);
  }),

  // ── Serviços (sem exclusão: desativa) ──
  http.get("/api/services", async ({ request }) => {
    await delay(200);
    return (
      deny(request) ??
      HttpResponse.json([...mockServices].sort((a, b) => a.name.localeCompare(b.name, "pt-BR")))
    );
  }),

  http.post("/api/services", async ({ request }) => {
    await delay(300);
    const denied = deny(request, ["ADMIN"]);
    if (denied) return denied;

    const parsed = parseService((await request.json()) as ServiceInput);
    if ("error" in parsed) return badRequest(parsed.error);
    const service: Service = { id: `srv-${crypto.randomUUID()}`, ...parsed.data };
    mockServices.push(service);
    return HttpResponse.json(service, { status: 201 });
  }),

  http.patch("/api/services/:id", async ({ request, params }) => {
    await delay(300);
    const denied = deny(request, ["ADMIN"]);
    if (denied) return denied;

    const service = mockServices.find((s) => s.id === params.id);
    if (!service) return notFound("Serviço não encontrado.");
    const parsed = parseService((await request.json()) as ServiceInput, service.id);
    if ("error" in parsed) return badRequest(parsed.error);
    Object.assign(service, parsed.data);
    return HttpResponse.json(service);
  }),

  // ── Grade semanal dos profissionais ──
  http.get("/api/professional-schedules", async ({ request }) => {
    await delay(250);
    return deny(request, STAFF) ?? HttpResponse.json(mockSchedules);
  }),

  http.put("/api/professionals/:id/schedule", async ({ request, params }) => {
    await delay(400);
    const denied = deny(request, ["ADMIN"]);
    if (denied) return denied;

    const professionalId = String(params.id);
    if (!mockProfessionals.some((p) => p.id === professionalId)) {
      return notFound("Profissional não encontrado.");
    }
    const week = parseWeek(((await request.json()) as { days?: unknown }).days);
    if ("error" in week) return badRequest(week.error);

    const outside = week.days.find((day) =>
      outsideClinicHours(
        day,
        mockClinicSettings.openingHours.find((d) => d.weekday === day.weekday)
      )
    );
    if (outside) {
      return badRequest(
        `${WEEKDAY_NAMES[outside.weekday]}: fora do horário de funcionamento da clínica.`
      );
    }

    const existing = mockSchedules.find((s) => s.professionalId === professionalId);
    if (existing) existing.days = week.days;
    else mockSchedules.push({ professionalId, days: week.days });
    return HttpResponse.json({ professionalId, days: week.days });
  }),

  // ── Bloqueios ──
  http.get("/api/schedule-blocks", async ({ request }) => {
    await delay(250);
    const denied = deny(request, STAFF);
    if (denied) return denied;
    // Só o que ainda não terminou, do mais próximo ao mais distante.
    const now = new Date().toISOString();
    return HttpResponse.json(
      mockBlocks.filter((b) => b.endsAt >= now).sort((a, b) => a.startsAt.localeCompare(b.startsAt))
    );
  }),

  http.post("/api/schedule-blocks", async ({ request }) => {
    await delay(400);
    const denied = deny(request, ["ADMIN"]);
    if (denied) return denied;

    const input = (await request.json()) as ScheduleBlockInput;
    const start = Date.parse(input.startsAt);
    const end = Date.parse(input.endsAt);
    if (Number.isNaN(start) || Number.isNaN(end)) return badRequest("Informe o início e o fim.");
    if (end <= start) return badRequest("O fim deve ser depois do início.");
    if (end < Date.now()) return badRequest("Esse período já passou.");

    const name = input.professionalId ? professionalName(input.professionalId) : null;
    if (input.professionalId && !name) return badRequest("Profissional inválido.");
    const reason = input.reason?.trim() || null;
    if (reason && reason.length > 200) return badRequest("O motivo aceita até 200 caracteres.");

    const block: ScheduleBlock = {
      id: `blk-${crypto.randomUUID()}`,
      professionalId: input.professionalId || null,
      professionalName: name,
      startsAt: new Date(start).toISOString(),
      endsAt: new Date(end).toISOString(),
      reason,
    };
    mockBlocks.push(block);
    return HttpResponse.json(block, { status: 201 });
  }),

  http.delete("/api/schedule-blocks/:id", async ({ request, params }) => {
    await delay(300);
    const denied = deny(request, ["ADMIN"]);
    if (denied) return denied;

    const index = mockBlocks.findIndex((b) => b.id === params.id);
    if (index < 0) return notFound("Bloqueio não encontrado.");
    const [removed] = mockBlocks.splice(index, 1);
    return HttpResponse.json(removed);
  }),
];
