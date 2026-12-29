import { http, HttpResponse, delay } from "msw";
import type { Professional, ProfessionalProfile, UpdateProfessionalInput } from "shared-types";
import { mockAppointments } from "../data/appointments";
import { mockCredentials } from "../data/credentials";
import { mockProfessionals } from "../data/professionals";
import { getSessionCredential, unauthorized } from "../session";

const CLOSED = ["CANCELADO", "CONCLUIDO", "NAO_COMPARECEU"];

function toProfile(professional: Professional): ProfessionalProfile | undefined {
  const credential = mockCredentials.find((c) => c.id === professional.userId);
  if (!credential) return undefined;
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { password: _password, ...user } = credential;
  const upcomingAppointments = mockAppointments.filter(
    (a) =>
      a.professionalId === professional.id &&
      !CLOSED.includes(a.status) &&
      new Date(a.startsAt).getTime() > Date.now()
  ).length;
  return { ...professional, user, upcomingAppointments };
}

export const professionalHandlers = [
  http.get("/api/professionals", async () => {
    await delay(300);

    const profiles = mockProfessionals
      .map(toProfile)
      .filter((p): p is ProfessionalProfile => p !== undefined);

    return HttpResponse.json(profiles);
  }),

  http.patch("/api/professionals/:id", async ({ request, params }) => {
    await delay(300);
    const session = getSessionCredential(request);
    if (!session) return unauthorized();
    const fail = (message: string, status = 400) => HttpResponse.json({ message }, { status });
    if (session.role !== "ADMIN") return fail("Só o admin altera profissionais.", 403);

    const professional = mockProfessionals.find((p) => p.id === params.id);
    if (!professional) return fail("Profissional não encontrado.", 404);

    const data = (await request.json()) as UpdateProfessionalInput;
    if (professional.type === "VETERINARIO") {
      if (!/^[A-Z]{2}-\d{3,6}$/.test(data.crmv ?? "")) {
        return fail("Informe o CRMV no formato UF-número (ex.: SP-12345).");
      }
      professional.crmv = data.crmv!;
    } else {
      if (data.type !== "BANHISTA" && data.type !== "TOSADOR") return fail("Escolha a função.");
      professional.type = data.type;
    }
    professional.updatedAt = new Date().toISOString();

    return HttpResponse.json(toProfile(professional));
  }),
];
