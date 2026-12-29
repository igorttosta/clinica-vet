import { http, HttpResponse, delay } from "msw";
import type {
  AccessLinkInfo,
  AuthUser,
  ForgotPasswordInput,
  InactiveAccountError,
  LoginInput,
  LoginResponse,
  MessageResponse,
  SetPasswordInput,
  SetPasswordResponse,
} from "shared-types";
import { MIN_PASSWORD_LENGTH, PASSWORD_TOO_SHORT } from "@/lib/password";
import {
  findAccessLink,
  linkPurpose,
  mockSentMessages,
  sendAccessLink,
} from "../data/accessLinks";
import { mockCredentials } from "../data/credentials";
import { mockClients } from "../data/clients";

function findCredential(email: string, password: string) {
  return mockCredentials.find(
    (c) =>
      c.email.toLowerCase() === email.trim().toLowerCase() &&
      c.password === password
  );
}

function findCredentialByEmail(email: string) {
  return mockCredentials.find(
    (c) => c.email.toLowerCase() === email.trim().toLowerCase()
  );
}

const expiredLink = () =>
  HttpResponse.json(
    { message: "Este link não vale mais. Ele dura 24 horas e só pode ser usado uma vez." },
    { status: 400 }
  );

export function toLoginResponse(match: (typeof mockCredentials)[number]): LoginResponse {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { password: _password, ...user } = match;
  return {
    user: user as AuthUser,
    accessToken: `mock-token.${user.id}.${Date.now()}`,
  };
}

export const authHandlers = [
  http.post("/api/auth/login", async ({ request }) => {
    await delay(400);
    const { email, password } = (await request.json()) as LoginInput;
    const match = findCredential(email, password);

    if (!match) {
      return HttpResponse.json(
        { message: "E-mail ou senha inválidos." },
        { status: 401 }
      );
    }

    if (match.accountStatus === "INATIVO") {
      const client = mockClients.find((c) => c.userId === match.id);
      const isVoluntary = match.role === "CLIENTE" && client?.inactivationType === "VOLUNTARIO";

      let message = "Esta conta está inativa. Fale com a administração da clínica.";
      if (isVoluntary) {
        message = "Esta conta está inativa.";
      } else if (client?.inactivationType === "BLOQUEADO") {
        message = `Esta conta foi bloqueada. Motivo: ${client.blockedReason ?? "não informado"}. Fale com a administração da clínica.`;
      }

      const body: InactiveAccountError = { message, reactivatable: isVoluntary };
      return HttpResponse.json(body, { status: 403 });
    }

    return HttpResponse.json(toLoginResponse(match));
  }),

  http.post("/api/auth/reactivate", async ({ request }) => {
    await delay(400);
    const { email, password } = (await request.json()) as LoginInput;
    const match = findCredential(email, password);

    if (!match) {
      return HttpResponse.json(
        { message: "E-mail ou senha inválidos." },
        { status: 401 }
      );
    }

    const client = mockClients.find((c) => c.userId === match.id);
    const canSelfReactivate =
      match.accountStatus === "INATIVO" &&
      match.role === "CLIENTE" &&
      client?.inactivationType === "VOLUNTARIO";

    if (!canSelfReactivate) {
      return HttpResponse.json(
        { message: "Essa conta não pode ser reativada por aqui." },
        { status: 403 }
      );
    }

    match.accountStatus = "ATIVO";
    match.updatedAt = new Date().toISOString();
    client!.inactivationType = null;
    client!.blockedReason = null;
    client!.updatedAt = match.updatedAt;

    return HttpResponse.json(toLoginResponse(match));
  }),

  // Responde sempre igual, exista ou não a conta: senão daria para descobrir quem é cliente.
  http.post("/api/auth/forgot-password", async ({ request }) => {
    await delay(400);
    const { email } = (await request.json()) as ForgotPasswordInput;
    const match = findCredentialByEmail(email ?? "");
    if (match) sendAccessLink(match, "EMAIL");

    return HttpResponse.json<MessageResponse>({
      message:
        "Se houver uma conta com esse e-mail, enviamos um link para criar uma nova senha. Ele vale por 24 horas.",
    });
  }),

  http.get("/api/auth/access-link/:token", async ({ params }) => {
    await delay(200);
    const found = findAccessLink(String(params.token));
    if (!found) return expiredLink();

    return HttpResponse.json<AccessLinkInfo>({
      name: found.user.name,
      email: found.user.email,
      purpose: linkPurpose(found.user),
    });
  }),

  // Mesmo caminho para o primeiro acesso e para quem esqueceu a senha.
  http.post("/api/auth/set-password", async ({ request }) => {
    await delay(400);
    const { token, password } = (await request.json()) as SetPasswordInput;
    const found = findAccessLink(token);
    if (!found) return expiredLink();
    if (!password || password.length < MIN_PASSWORD_LENGTH) {
      return HttpResponse.json({ message: PASSWORD_TOO_SHORT }, { status: 400 });
    }

    const { link, user } = found;
    link.used = true;
    user.password = password;
    if (user.accountStatus === "PENDENTE_ATIVACAO") user.accountStatus = "ATIVO";
    user.updatedAt = new Date().toISOString();

    // Conta inativa não volta a valer só por trocar a senha.
    return HttpResponse.json<SetPasswordResponse>({
      session: user.accountStatus === "ATIVO" ? toLoginResponse(user) : null,
    });
  }),

  // Só no mock: as mensagens que teriam saído por e-mail ou WhatsApp.
  http.get("/api/dev/messages", async () => {
    await delay(150);
    return HttpResponse.json(mockSentMessages);
  }),
];
