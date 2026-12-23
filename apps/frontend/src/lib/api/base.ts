import { useAuthStore } from "@/store/authStore";

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "/api";

interface RequestOptions {
  params?: Record<string, string | number | undefined>;
}

export class ApiError extends Error {
  status: number;
  body: unknown;

  constructor(status: number, message: string, body?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.body = body;
  }
}

function buildUrl(path: string, params?: RequestOptions["params"]) {
  const url = new URL(`${API_BASE}${path}`, window.location.origin);
  if (params) {
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined) url.searchParams.set(key, String(value));
    }
  }
  return url.toString();
}

// Faz a chamada e já converte respostas de erro em ApiError.
async function send(
  method: string,
  path: string,
  options?: RequestOptions & { body?: unknown }
): Promise<Response> {
  const headers: Record<string, string> = {};
  // FormData (upload de arquivo): o navegador define o Content-Type com o boundary.
  const isForm = options?.body instanceof FormData;
  if (options?.body && !isForm) headers["Content-Type"] = "application/json";

  // O backend real identifica o usuário pelo JWT; o mock lê o mesmo header.
  const token = useAuthStore.getState().accessToken;
  if (token) headers["Authorization"] = `Bearer ${token}`;

  const res = await fetch(buildUrl(path, options?.params), {
    method,
    headers,
    body: !options?.body
      ? undefined
      : isForm
        ? (options.body as FormData)
        : JSON.stringify(options.body),
  });

  if (!res.ok) {
    const raw = await res.text();
    let message = `Não foi possível completar a requisição (erro ${res.status}).`;
    let parsedBody: unknown;
    try {
      parsedBody = JSON.parse(raw);
      if (parsedBody && typeof (parsedBody as { message?: unknown }).message === "string") {
        message = (parsedBody as { message: string }).message;
      }
    } catch {
      // resposta sem JSON: mantém a mensagem genérica
    }
    throw new ApiError(res.status, message, parsedBody);
  }

  return res;
}

async function request<T>(
  method: string,
  path: string,
  options?: RequestOptions & { body?: unknown }
): Promise<T> {
  const res = await send(method, path, options);
  return res.json() as Promise<T>;
}

export const apiClient = {
  // Arquivo (ex.: laudo de exame): vai com o token, então não dá para ser um link direto.
  blob: async (path: string) => (await send("GET", path)).blob(),
  get: <T>(path: string, options?: RequestOptions) =>
    request<T>("GET", path, options),
  post: <T>(path: string, body: unknown) => request<T>("POST", path, { body }),
  patch: <T>(path: string, body: unknown) =>
    request<T>("PATCH", path, { body }),
  put: <T>(path: string, body: unknown) => request<T>("PUT", path, { body }),
  delete: <T>(path: string) => request<T>("DELETE", path),
};
