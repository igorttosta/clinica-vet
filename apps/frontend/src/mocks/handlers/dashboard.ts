import { http, HttpResponse, delay } from "msw";
import type {
  DashboardClinical,
  DashboardMonth,
  DashboardReminders,
  MonthTotals,
  OwnerContact,
  Role,
  ServiceType,
} from "shared-types";
import { toDateOnly } from "@/lib/appointments";
import { daysUntil, todayDateOnly, vaccineDue } from "@/lib/clinical";
import { mockServices } from "../data/agenda";
import { mockAppointments } from "../data/appointments";
import { mockClients } from "../data/clients";
import { mockConsultations, mockPetExams, mockPetVaccines } from "../data/clinical";
import { mockCredentials } from "../data/credentials";
import { mockPets } from "../data/pets";
import { mockProfessionals } from "../data/professionals";
import { getSessionCredential, unauthorized } from "../session";

const RETURN_WINDOW_DAYS = 7;

function authorize(request: Request, allowed: Role[]) {
  const session = getSessionCredential(request);
  if (!session) return { denied: unauthorized() };
  if (!allowed.includes(session.role)) {
    return {
      denied: HttpResponse.json(
        { message: "Seu perfil não acessa essa parte do painel." },
        { status: 403 }
      ),
    };
  }
  return { session };
}

const activePet = (petId: string) => mockPets.find((p) => p.id === petId && p.active);

// Pet ativo com o contato do tutor; null tira o registro das listas.
function contactOf(petId: string): OwnerContact | null {
  const pet = activePet(petId);
  const client = pet && mockClients.find((c) => c.id === pet.clientId);
  const owner = client && mockCredentials.find((c) => c.id === client.userId);
  if (!pet || !owner) return null;
  return { petId: pet.id, petName: pet.name, ownerName: owner.name, ownerPhone: owner.phone };
}

// Próximo horário já marcado do pet para um tipo de serviço: não precisa ligar.
function scheduledFor(petId: string, type: ServiceType): string | null {
  const today = todayDateOnly();
  const starts = mockAppointments
    .filter(
      (a) =>
        a.petId === petId &&
        (a.status === "PENDENTE" || a.status === "CONFIRMADO") &&
        toDateOnly(a.startsAt) >= today &&
        mockServices.find((s) => s.id === a.serviceId)?.type === type
    )
    .map((a) => a.startsAt)
    .sort();
  return starts[0] ?? null;
}

function reminders(): DashboardReminders {
  const vaccines = mockPetVaccines
    .flatMap((record) => {
      const due = vaccineDue(
        record,
        mockPetVaccines.filter((v) => v.petId === record.petId)
      );
      if (due.kind !== "overdue" && due.kind !== "soon") return [];
      const contact = contactOf(record.petId);
      if (!contact) return [];
      return [
        {
          ...contact,
          id: record.id,
          vaccineName: record.vaccine.name,
          dueOn: record.nextDoseOn!,
          scheduledFor: scheduledFor(record.petId, "VACINACAO"),
        },
      ];
    })
    .sort((a, b) => a.dueOn.localeCompare(b.dueOn));

  const returns = mockConsultations
    .flatMap((consultation) => {
      const { returnOn, petId, consultedAt, status } = consultation;
      if (status !== "FINALIZADA" || !returnOn) return [];
      const days = daysUntil(returnOn);
      if (days < 0 || days > RETURN_WINDOW_DAYS) return [];
      // O pet já voltou a ser atendido depois dessa consulta: o retorno está cumprido.
      const cameBack = mockConsultations.some(
        (c) => c.petId === petId && c.status !== "CANCELADA" && c.consultedAt > consultedAt
      );
      const contact = contactOf(petId);
      if (cameBack || !contact) return [];
      return [
        {
          ...contact,
          id: consultation.id,
          reason: consultation.reason,
          returnOn,
          veterinarianName: consultation.veterinarian.name,
          scheduledFor: scheduledFor(petId, "CONSULTA"),
        },
      ];
    })
    .sort((a, b) => a.returnOn.localeCompare(b.returnOn));

  return { vaccines, returns };
}

// veterinarianId null = todas (admin); senão, as daquele veterinário.
function clinicalPending(veterinarianId: string | null): DashboardClinical {
  const mine = (id: string | undefined) => !veterinarianId || !id || id === veterinarianId;

  const openConsultations = mockConsultations
    .filter((c) => c.status === "ABERTA" && mine(c.veterinarian.id))
    .flatMap((c) => {
      const pet = activePet(c.petId);
      if (!pet) return [];
      return [
        {
          id: c.id,
          petId: pet.id,
          petName: pet.name,
          veterinarianName: c.veterinarian.name,
          consultedAt: c.consultedAt,
          reason: c.reason,
        },
      ];
    })
    .sort((a, b) => a.consultedAt.localeCompare(b.consultedAt));

  const exams = mockPetExams
    .flatMap((exam) => {
      const stage =
        exam.status === "SOLICITADO"
          ? ("SEM_RESULTADO" as const)
          : exam.status === "REALIZADO" && !exam.sharedWithOwner
            ? ("NAO_LIBERADO" as const)
            : null;
      const pet = activePet(exam.petId);
      if (!stage || !pet || !mine(exam.veterinarian?.id)) return [];
      const date = stage === "SEM_RESULTADO" ? exam.requestedOn : exam.performedOn;
      return [
        {
          id: exam.id,
          petId: pet.id,
          petName: pet.name,
          examName: exam.examType.name,
          stage,
          since: date ?? toDateOnly(exam.createdAt),
        },
      ];
    })
    .sort((a, b) => a.since.localeCompare(b.since));

  return { openConsultations, exams };
}

// ── Números do mês ───────────────────────────────────────────────────────────

const inMonth = (instant: string, month: string) => toDateOnly(instant).startsWith(month);

function previousMonth(month: string): string {
  const [year, number] = month.split("-").map(Number);
  return toDateOnly(new Date(year, number - 2, 1)).slice(0, 7);
}

function totalsOf(month: string): MonthTotals {
  const appointments = mockAppointments.filter((a) => inMonth(a.startsAt, month));
  const count = (status: string) => appointments.filter((a) => a.status === status).length;
  return {
    completed: count("CONCLUIDO"),
    noShows: count("NAO_COMPARECEU"),
    cancellations: count("CANCELADO"),
    newClients: mockClients.filter((c) => inMonth(c.createdAt, month)).length,
    newPets: mockPets.filter((p) => inMonth(p.createdAt, month)).length,
  };
}

function byService(month: string): DashboardMonth["byService"] {
  return mockServices
    .map((service) => ({
      serviceId: service.id,
      serviceName: service.name,
      count: mockAppointments.filter(
        (a) =>
          a.serviceId === service.id && a.status === "CONCLUIDO" && inMonth(a.startsAt, month)
      ).length,
    }))
    .filter((item) => item.count > 0)
    .sort((a, b) => b.count - a.count || a.serviceName.localeCompare(b.serviceName));
}

export const dashboardHandlers = [
  http.get("/api/dashboard/reminders", async ({ request }) => {
    await delay(250);
    const { denied } = authorize(request, ["ADMIN", "ATENDENTE"]);
    if (denied) return denied;
    return HttpResponse.json(reminders());
  }),

  http.get("/api/dashboard/clinical", async ({ request }) => {
    await delay(250);
    const { denied, session } = authorize(request, ["ADMIN", "VETERINARIO"]);
    if (denied) return denied;

    if (session.role === "ADMIN") return HttpResponse.json(clinicalPending(null));
    const own = mockProfessionals.find((p) => p.userId === session.id && p.active);
    // Veterinário sem cadastro profissional não tem pendências próprias.
    return HttpResponse.json(clinicalPending(own?.id ?? "nenhum"));
  }),

  http.get("/api/dashboard/month", async ({ request }) => {
    await delay(250);
    const { denied } = authorize(request, ["ADMIN"]);
    if (denied) return denied;

    const month = new URL(request.url).searchParams.get("month") ?? "";
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
      return HttpResponse.json({ message: "Informe o mês." }, { status: 400 });
    }
    return HttpResponse.json<DashboardMonth>({
      month,
      totals: totalsOf(month),
      previous: totalsOf(previousMonth(month)),
      byService: byService(month),
    });
  }),
];
