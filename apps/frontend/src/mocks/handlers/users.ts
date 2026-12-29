import { http, HttpResponse, delay } from "msw";
import type {
  AuthUser,
  CreateStaffInput,
  Role,
  SendAccessLinkInput,
  UpdateUserInput,
  UpdateUserRoleInput,
  UpdateUserStatusInput,
} from "shared-types";
import { invalidateAccessLinks, sendAccessLink } from "../data/accessLinks";
import { mockClients } from "../data/clients";
import { mockCredentials } from "../data/credentials";
import { mockPets } from "../data/pets";
import { syncProfessional } from "../data/professionals";
import { applyProfile, clean, profileError } from "../profile";
import { getSessionCredential, unauthorized } from "../session";

const STAFF_ROLES: Role[] = ["ADMIN", "VETERINARIO", "ATENDENTE", "BANHO_TOSA"];
const CRMV = /^[A-Z]{2}-\d{3,6}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const fail = (message: string, status = 400) => HttpResponse.json({ message }, { status });

type Credential = (typeof mockCredentials)[number];

function toUser(credential: Credential): AuthUser {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { password: _password, ...user } = credential;
  return user;
}

// CPF e e-mail identificam a conta: nenhum pode repetir.
function identityError(email: string, cpf: string, ownId?: string): string | null {
  if (!EMAIL.test(email)) return "Informe um e-mail válido.";
  if (cpf.length !== 11) return "O CPF deve ter 11 números.";
  const others = mockCredentials.filter((c) => c.id !== ownId);
  if (others.some((c) => c.cpf === cpf)) return "Já existe um cadastro com esse CPF.";
  if (others.some((c) => c.email.toLowerCase() === email)) {
    return "Já existe um cadastro com esse e-mail.";
  }
  return null;
}

// O que cada perfil que atende precisa informar.
function professionalError(
  role: Role,
  data: { crmv?: string; groomerType?: string }
): string | null {
  if (role === "VETERINARIO" && !CRMV.test(data.crmv ?? "")) {
    return "Informe o CRMV no formato UF-número (ex.: SP-12345).";
  }
  if (role === "BANHO_TOSA" && !["BANHISTA", "TOSADOR"].includes(data.groomerType ?? "")) {
    return "Escolha a função.";
  }
  return null;
}

// Situação da conta antes de ser desativada, para a reativação devolver a mesma.
const statusBeforeInactivation = new Map<string, Credential["accountStatus"]>();

// Devolve a mensagem de erro do cadastro de funcionário, ou null se está tudo certo.
function staffError(data: CreateStaffInput, email: string, cpf: string): string | null {
  if (!data.name?.trim()) return "Informe o nome.";
  if ((data.phone ?? "").length < 10) return "Informe o telefone com DDD.";
  if (!STAFF_ROLES.includes(data.role)) return "Escolha o perfil.";
  return professionalError(data.role, data) ?? identityError(email, cpf);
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
    syncProfessional(credential.id, data.role, data);

    return HttpResponse.json<AuthUser>(toUser(credential), { status: 201 });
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

  // Dados de qualquer conta, inclusive CPF e e-mail. O dono usa /api/me.
  http.patch("/api/users/:id", async ({ request, params }) => {
    await delay(400);
    const session = getSessionCredential(request);
    if (!session) return unauthorized();
    if (session.role !== "ADMIN") {
      return fail("Só o admin altera os dados de outra conta.", 403);
    }

    const target = mockCredentials.find((c) => c.id === params.id);
    if (!target) return fail("Usuário não encontrado.", 404);

    const data = (await request.json()) as UpdateUserInput;
    const email = data.email?.trim().toLowerCase() ?? "";
    const cpf = (data.cpf ?? "").replace(/\D/g, "");
    const invalid = profileError(data) ?? identityError(email, cpf, target.id);
    if (invalid) return fail(invalid);
    if (data.notes && data.notes.length > 500) {
      return fail("As observações aceitam até 500 caracteres.");
    }

    const emailChanged = email !== target.email.toLowerCase();
    const cpfChanged = cpf !== target.cpf;
    if ((emailChanged || cpfChanged) && data.confirmPassword !== session.password) {
      return fail("Senha incorreta.", 401);
    }
    // Links já enviados iam para o contato antigo: deixam de valer.
    const phoneChanged = clean(data.phone) !== target.phone;
    if (emailChanged || phoneChanged) invalidateAccessLinks(target.id);

    applyProfile(target, data);
    target.email = email;
    target.cpf = cpf;
    target.updatedAt = new Date().toISOString();

    const client = mockClients.find((c) => c.userId === target.id);
    if (client) {
      if (data.notes !== undefined) client.notes = clean(data.notes);
      client.updatedAt = target.updatedAt;
      // O código do pet é formado pelo CPF do tutor.
      if (cpfChanged) {
        mockPets
          .filter((p) => p.clientId === client.id)
          .forEach((p) => (p.publicCode = `${cpf}-${p.petNumber}`));
      }
    }

    return HttpResponse.json<AuthUser>(toUser(target));
  }),

  // Desativa ou reativa o acesso de um funcionário.
  http.patch("/api/users/:id/status", async ({ request, params }) => {
    await delay(300);
    const session = getSessionCredential(request);
    if (!session) return unauthorized();
    if (session.role !== "ADMIN") return fail("Só o admin desativa funcionários.", 403);

    const { status, confirmPassword } = (await request.json()) as UpdateUserStatusInput;
    if (confirmPassword !== session.password) return fail("Senha incorreta.", 401);
    if (session.id === params.id) return fail("Você não pode desativar a própria conta.");

    const target = mockCredentials.find((c) => c.id === params.id);
    if (!target) return fail("Usuário não encontrado.", 404);
    if (!STAFF_ROLES.includes(target.role)) {
      return fail("Para clientes, use o bloqueio no cadastro do cliente.");
    }

    if (status === "INATIVO" && target.accountStatus !== "INATIVO") {
      statusBeforeInactivation.set(target.id, target.accountStatus);
      target.accountStatus = "INATIVO";
      invalidateAccessLinks(target.id);
    } else if (status === "ATIVO" && target.accountStatus === "INATIVO") {
      target.accountStatus = statusBeforeInactivation.get(target.id) ?? "ATIVO";
    }
    target.updatedAt = new Date().toISOString();

    return HttpResponse.json<AuthUser>(toUser(target));
  }),

  http.patch("/api/users/:id/role", async ({ request, params }) => {
    await delay(300);
    const data = (await request.json()) as UpdateUserRoleInput;
    const { actingUserId, role, confirmPassword } = data;

    const actingUser = mockCredentials.find((c) => c.id === actingUserId);
    if (!actingUser || actingUser.password !== confirmPassword) {
      return fail("Senha incorreta.", 401);
    }
    if (actingUser.role !== "ADMIN") return fail("Só administradores podem alterar perfis.", 403);
    if (actingUser.id === params.id) {
      return fail("Você não pode alterar seu próprio perfil por aqui.");
    }

    const target = mockCredentials.find((c) => c.id === params.id);
    if (!target) return fail("Usuário não encontrado.", 404);
    const invalid = professionalError(role, data);
    if (invalid) return fail(invalid);

    target.role = role;
    target.updatedAt = new Date().toISOString();
    syncProfessional(target.id, role, data);

    // Quem vira cliente precisa do cadastro de cliente para ter pets e agendar.
    if (role === "CLIENTE" && !mockClients.some((c) => c.userId === target.id)) {
      mockClients.push({
        id: crypto.randomUUID(),
        userId: target.id,
        nextPetNumber: 1,
        notes: null,
        inactivationType: null,
        blockedReason: null,
        createdAt: target.updatedAt,
        updatedAt: target.updatedAt,
      });
    }

    return HttpResponse.json<AuthUser>(toUser(target));
  }),
];
