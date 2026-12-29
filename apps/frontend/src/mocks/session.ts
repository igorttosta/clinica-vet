import { HttpResponse } from "msw";
import { mockCredentials } from "./data/credentials";

// Token do mock: "mock-token.<userId>.<timestamp>" (ver handlers/auth.ts).
// O backend real valida o JWT; aqui só extraímos o id do usuário.
export function getSessionCredential(request: Request) {
  const token = request.headers.get("Authorization")?.replace(/^Bearer\s+/i, "");
  const userId = token?.split(".")[1];
  // Conta desativada perde o acesso na hora, mesmo com a sessão ainda aberta.
  return mockCredentials.find((c) => c.id === userId && c.accountStatus !== "INATIVO");
}

export function unauthorized() {
  return HttpResponse.json(
    { message: "Sessão expirada. Faça login novamente." },
    { status: 401 }
  );
}
