import { http, HttpResponse, delay } from "msw";
import type {
  AuthUser,
  CreateStaffInput,
  Role,
  SendAccessLinkInput,
  UpdateUserRoleInput,
} from "shared-types";
import { sendAccessLink } from "../data/accessLinks";
import { mockCredentials } from "../data/credentials";
import { mockProfessionals } from "../data/professionals";
import { getSessionCredential, unauthorized } from "../session";

const STAFF_ROLES: Role[] = ["ADMIN", "VETERINARIO", "ATENDENTE", "BANHO_TOSA"];
const CRMV = /^[A-Z]{2}-\d{3,6}$/;

const fail = (message: string, status = 400) => HttpResponse.json({ message }, { status });

// Devolve a mensagem de erro do cadastro de funcionário, ou null se está tudo certo.
function staffError(data: CreateStaffInput, email: string, cpf: string): string | null {
  if (!data.name?.trim()) return "Informe o nome.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return "Informe um e-mail válido.";
  if (cpf.length !== 11) return "O CPF deve ter 11 números.";
  if ((data.phone ?? "").length < 10) return "Informe o telefone com DDD.";
  if (!STAFF_ROLES.includes(data.role)) return "Escolha o perfil.";
  if (data.role === "VETERINARIO" && !CRMV.test(data.crmv ?? "")) {
    return "Informe o CRMV no formato UF-número (ex.: SP-12345).";
  }
  if (data.role === "BANHO_TOSA" && !["BANHISTA", "TOSADOR"].includes(data.groomerType ?? "")) {
    return "Escolha a função.";
  }
  if (mockCredentials.some((c) => c.cpf === cpf)) return "Já existe um cadastro com esse CPF.";
  if (mockCredentials.some((c) => c.email.toLowerCase() === email)) {
    return "Já existe um cadastro com esse e-mail.";
  }
  return null;
}

export const userHandlers = [
  http.get("/api/users", async () => {
    await delay(300);
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const users: AuthUser[] = mockCredentials.map(({ password: _password, ...user }) => user);
    return HttpResponse.json(users);
  }),

  http.post("/api/users", async ({ request }) => {
    await delay(400);
    const session = getSessionCredential(request);
    if (!session) return unauthorized();
    if (session.role !== "ADMIN") {
      return fail("Só administradores cadastram funcionários.", 403);
    }

    const data = (await request.json()) as CreateStaffInput;
    if (session.password !== data.confirmPassword) return fail("Senha incorreta.");

    const email = data.email?.trim().toLowerCase() ?? "";
    const cpf = (data.cpf ?? "").replace(/\D/g, "");
    const invalid = staffError(data, email, cpf);
    if (invalid) return fail(invalid);

    const now = new Date().toISOString();
    const credential = {
      id: crypto.randomUUID(),
      name: data.name.trim(),
      email,
      cpf,
      birthDate: null,
      phone: data.phone,
      address: {
        zipCode: null,
        street: null,
        number: null,
        complement: null,
        neighborhood: null,
        city: null,
        state: null,
      },
      role: data.role,
      accountStatus: "PENDENTE_ATIVACAO" as const,
      createdAt: now,
      updatedAt: now,
      // Ninguém sabe essa senha: a pessoa cria a dela pelo link de acesso.
      password: crypto.randomUUID(),
    };
    mockCredentials.push(credential);

    // Quem atende na agenda precisa também do cadastro de profissional.
    if (data.role === "VETERINARIO" || data.role === "BANHO_TOSA") {
      mockProfessionals.push({
        id: crypto.randomUUID(),
        userId: credential.id,
        type: data.role === "VETERINARIO" ? "VETERINARIO" : data.groomerType!,
        crmv: data.role === "VETERINARIO" ? data.crmv! : null,
        createdAt: now,
        updatedAt: now,
      });
    }

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { password: _password, ...user } = credential;
    return HttpResponse.json<AuthUser>(user, { status: 201 });
  }),

  // Envia o link para a pessoa criar (ou trocar) a senha. A resposta nunca traz o link.
  http.post("/api/users/:id/access-link", async ({ request, params }) => {
    await delay(400);
    const session = getSessionCredential(request);
    if (!session) return unauthorized();

    const target = mockCredentials.find((c) => c.id === params.id);
    if (!target) return fail("Usuário não encontrado.", 404);

    // A recepção envia para clientes; para a equipe, só o admin.
    const allowed =
      session.role === "ADMIN" ||
      (session.role === "ATENDENTE" && target.role === "CLIENTE");
    if (!allowed) return fail("Seu perfil não pode enviar esse link.", 403);

    if (target.accountStatus === "INATIVO") {
      return fail("Conta inativa: reative antes de enviar o link.");
    }

    const { channel } = (await request.json()) as SendAccessLinkInput;
    if (channel !== "EMAIL" && channel !== "WHATSAPP") return fail("Escolha como enviar.");
    if (channel === "WHATSAPP" && !target.phone) return fail("Não há telefone cadastrado.");

    return HttpResponse.json(sendAccessLink(target, channel));
  }),

  http.patch("/api/users/:id/role", async ({ request, params }) => {
    await delay(300);
    const { actingUserId, role, confirmPassword } =
      (await request.json()) as UpdateUserRoleInput;

    const actingUser = mockCredentials.find((c) => c.id === actingUserId);
    if (!actingUser || actingUser.password !== confirmPassword) {
      return HttpResponse.json({ message: "Senha incorreta." }, { status: 401 });
    }
    if (actingUser.role !== "ADMIN") {
      return HttpResponse.json(
        { message: "Só administradores podem alterar perfis." },
        { status: 403 }
      );
    }
    if (actingUser.id === params.id) {
      return HttpResponse.json(
        { message: "Você não pode alterar seu próprio perfil por aqui." },
        { status: 400 }
      );
    }

    const target = mockCredentials.find((c) => c.id === params.id);
    if (!target) return new HttpResponse(null, { status: 404 });

    target.role = role;
    target.updatedAt = new Date().toISOString();

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { password: _password, ...user } = target;
    return HttpResponse.json(user);
  }),
];
