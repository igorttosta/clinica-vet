import { http, HttpResponse, delay } from "msw";
import type {
  ClinicImageKind,
  ClinicProfileInput,
  LoginResponse,
  PublicClinic,
  SetupInput,
} from "shared-types";
import { MIN_PASSWORD_LENGTH, PASSWORD_TOO_SHORT } from "@/lib/password";
import { mockClinicSettings, mockServices } from "../data/agenda";
import { mockClinic, saveMockClinic } from "../data/clinic";
import { mockCredentials } from "../data/credentials";
import { readPhotoUpload } from "../photos";
import { clean } from "../profile";
import { getSessionCredential, unauthorized } from "../session";
import { toLoginResponse } from "./auth";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const HANDLE = /^[A-Za-z0-9._-]{1,60}$/;

const fail = (message: string, status = 400) => HttpResponse.json({ message }, { status });

function toPublic(): PublicClinic {
  return {
    ...mockClinic.profile,
    configured: mockClinic.configured,
    openingHours: mockClinicSettings.openingHours,
    services: mockServices
      .filter((s) => s.active)
      .map(({ id, name, type, description }) => ({ id, name, type, description })),
  };
}

function clinicError(data: ClinicProfileInput): string | null {
  if (!data.name?.trim()) return "Informe o nome da clínica.";
  if (data.name.trim().length > 80) return "O nome aceita até 80 caracteres.";
  if ((data.tagline?.length ?? 0) > 120) return "A frase aceita até 120 caracteres.";
  if ((data.about?.length ?? 0) > 1000) return "A descrição aceita até 1000 caracteres.";
  if (data.cnpj && !/^\d{14}$/.test(data.cnpj)) return "O CNPJ deve ter 14 números.";
  for (const phone of [data.phone, data.whatsapp]) {
    if (phone && !/^\d{10,11}$/.test(phone)) return "Telefone inválido. Use DDD + número.";
  }
  if (data.email && !EMAIL.test(data.email)) return "Informe um e-mail válido.";
  // Viram endereço de link na página inicial: só o nome de usuário.
  for (const handle of [data.instagram, data.facebook]) {
    if (handle && !HANDLE.test(handle)) return "Informe só o nome de usuário da rede social.";
  }
  if (data.address.zipCode && !/^\d{8}$/.test(data.address.zipCode)) return "CEP inválido.";
  if (data.address.state && !/^[A-Za-z]{2}$/.test(data.address.state)) return "UF inválida.";
  return null;
}

function applyClinic(data: ClinicProfileInput) {
  Object.assign(mockClinic.profile, {
    name: data.name.trim(),
    tagline: clean(data.tagline),
    about: clean(data.about),
    cnpj: clean(data.cnpj),
    phone: clean(data.phone),
    whatsapp: clean(data.whatsapp),
    email: clean(data.email),
    instagram: clean(data.instagram),
    facebook: clean(data.facebook),
    address: {
      zipCode: clean(data.address.zipCode),
      street: clean(data.address.street),
      number: clean(data.address.number),
      complement: clean(data.address.complement),
      neighborhood: clean(data.address.neighborhood),
      city: clean(data.address.city),
      state: clean(data.address.state)?.toUpperCase() ?? null,
    },
  });
}

// Só o admin mexe na identidade.
function adminOnly(request: Request) {
  const session = getSessionCredential(request);
  if (!session) return unauthorized();
  return session.role === "ADMIN" ? null : fail("Só o admin altera os dados da clínica.", 403);
}

const imageField = (kind: unknown) =>
  kind === "logo" ? "logoUrl" : kind === "cover" ? "coverUrl" : null;

export const clinicHandlers = [
  // Público: é o que a página inicial e os cabeçalhos mostram.
  http.get("/api/clinic", async () => {
    await delay(150);
    return HttpResponse.json(toPublic());
  }),

  http.put("/api/clinic", async ({ request }) => {
    await delay(400);
    const denied = adminOnly(request);
    if (denied) return denied;

    const data = (await request.json()) as ClinicProfileInput;
    const invalid = clinicError(data);
    if (invalid) return fail(invalid);

    applyClinic(data);
    saveMockClinic();
    return HttpResponse.json(toPublic());
  }),

  http.put("/api/clinic/images/:kind", async ({ request, params }) => {
    await delay(400);
    const denied = adminOnly(request);
    if (denied) return denied;
    const field = imageField(params.kind as ClinicImageKind);
    if (!field) return fail("Imagem desconhecida.", 404);

    const upload = await readPhotoUpload(request);
    if ("error" in upload) return upload.error;

    mockClinic.profile[field] = upload.dataUrl;
    saveMockClinic();
    return HttpResponse.json(toPublic());
  }),

  http.delete("/api/clinic/images/:kind", async ({ request, params }) => {
    await delay(300);
    const denied = adminOnly(request);
    if (denied) return denied;
    const field = imageField(params.kind);
    if (!field) return fail("Imagem desconhecida.", 404);

    mockClinic.profile[field] = null;
    saveMockClinic();
    return HttpResponse.json(toPublic());
  }),

  // Sem login, por isso só vale enquanto o sistema não foi instalado.
  http.post("/api/setup", async ({ request }) => {
    await delay(500);
    if (mockClinic.configured) return fail("O sistema já está instalado.", 409);

    const { clinic, admin } = (await request.json()) as SetupInput;
    const invalid = clinicError(clinic);
    if (invalid) return fail(invalid);

    const email = admin.email?.trim().toLowerCase() ?? "";
    const cpf = (admin.cpf ?? "").replace(/\D/g, "");
    if (!admin.name?.trim()) return fail("Informe o nome do administrador.");
    if (!EMAIL.test(email)) return fail("Informe um e-mail válido.");
    if (cpf.length !== 11) return fail("O CPF deve ter 11 números.");
    if ((admin.phone ?? "").length < 10) return fail("Informe o telefone com DDD.");
    if ((admin.password ?? "").length < MIN_PASSWORD_LENGTH) return fail(PASSWORD_TOO_SHORT);
    // No mock os usuários de exemplo continuam existindo.
    if (mockCredentials.some((c) => c.cpf === cpf || c.email.toLowerCase() === email)) {
      return fail("Já existe um cadastro com esse CPF ou e-mail.");
    }

    const now = new Date().toISOString();
    const credential = {
      id: crypto.randomUUID(),
      name: admin.name.trim(),
      email,
      cpf,
      birthDate: null,
      phone: admin.phone,
      address: {
        zipCode: null,
        street: null,
        number: null,
        complement: null,
        neighborhood: null,
        city: null,
        state: null,
      },
      role: "ADMIN" as const,
      accountStatus: "ATIVO" as const,
      createdAt: now,
      updatedAt: now,
      password: admin.password,
    };
    mockCredentials.push(credential);

    applyClinic(clinic);
    mockClinic.configured = true;
    saveMockClinic();

    return HttpResponse.json<LoginResponse>(toLoginResponse(credential), { status: 201 });
  }),
];
