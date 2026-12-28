import { http, HttpResponse, delay } from "msw";
import type {
  AuthUser,
  ChangePasswordInput,
  InactivateMyAccountInput,
  MessageResponse,
  PetProfile,
  UpdateMyProfileInput,
} from "shared-types";
import { MIN_PASSWORD_LENGTH } from "@/lib/password";
import { mockClients } from "../data/clients";
import { mockPets, toPetProfile } from "../data/pets";
import { readPhotoUpload } from "../photos";
import { getSessionCredential, unauthorized } from "../session";

function clean(value: string | null | undefined): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

function badRequest(message: string) {
  return HttpResponse.json({ message }, { status: 400 });
}

function validateProfile(data: UpdateMyProfileInput): string | null {
  if (!data.name?.trim()) return "Informe o seu nome.";
  if (data.phone && !/^\d{10,11}$/.test(data.phone)) {
    return "Telefone inválido. Use DDD + número.";
  }
  if (data.address.zipCode && !/^\d{8}$/.test(data.address.zipCode)) {
    return "CEP inválido.";
  }
  if (data.address.state && !/^[A-Za-z]{2}$/.test(data.address.state)) {
    return "UF inválida.";
  }
  if (data.birthDate) {
    const valid = /^\d{4}-\d{2}-\d{2}$/.test(data.birthDate);
    if (!valid || data.birthDate > new Date().toISOString().slice(0, 10)) {
      return "Data de nascimento inválida.";
    }
  }
  return null;
}

// Pet do tutor logado. Pet de outra pessoa (ou inativo, que o tutor nem enxerga)
// responde 404, como se não existisse.
function findOwnPet(request: Request, petId: string | readonly string[] | undefined) {
  const credential = getSessionCredential(request);
  if (!credential) return { error: unauthorized() };

  const client = mockClients.find((c) => c.userId === credential.id);
  if (!client) {
    return {
      error: HttpResponse.json(
        { message: "Apenas clientes possuem pets cadastrados." },
        { status: 403 }
      ),
    };
  }

  const pet = mockPets.find((p) => p.id === petId && p.clientId === client.id && p.active);
  if (!pet) {
    return {
      error: HttpResponse.json({ message: "Pet não encontrado." }, { status: 404 }),
    };
  }
  return { pet };
}

export const meHandlers = [
  http.get("/api/me", async ({ request }) => {
    await delay(200);
    const credential = getSessionCredential(request);
    if (!credential) return unauthorized();

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { password: _password, ...user } = credential;
    return HttpResponse.json<AuthUser>(user);
  }),

  http.patch("/api/me", async ({ request }) => {
    await delay(400);
    const credential = getSessionCredential(request);
    if (!credential) return unauthorized();

    const data = (await request.json()) as UpdateMyProfileInput;
    const error = validateProfile(data);
    if (error) return badRequest(error);

    credential.name = data.name.trim();
    credential.birthDate = clean(data.birthDate);
    credential.phone = clean(data.phone);
    credential.address = {
      zipCode: clean(data.address.zipCode),
      street: clean(data.address.street),
      number: clean(data.address.number),
      complement: clean(data.address.complement),
      neighborhood: clean(data.address.neighborhood),
      city: clean(data.address.city),
      state: clean(data.address.state)?.toUpperCase() ?? null,
    };
    credential.updatedAt = new Date().toISOString();

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { password: _password, ...user } = credential;
    return HttpResponse.json<AuthUser>(user);
  }),

  http.post("/api/me/password", async ({ request }) => {
    await delay(400);
    const credential = getSessionCredential(request);
    if (!credential) return unauthorized();

    const { currentPassword, newPassword } =
      (await request.json()) as ChangePasswordInput;

    if (credential.password !== currentPassword) {
      return badRequest("Senha atual incorreta.");
    }
    if (!newPassword || newPassword.length < MIN_PASSWORD_LENGTH) {
      return badRequest(
        `A nova senha deve ter ao menos ${MIN_PASSWORD_LENGTH} caracteres.`
      );
    }
    if (newPassword === currentPassword) {
      return badRequest("A nova senha deve ser diferente da atual.");
    }

    credential.password = newPassword;
    credential.updatedAt = new Date().toISOString();

    return HttpResponse.json<MessageResponse>({ message: "Senha alterada." });
  }),

  // Cliente inativa a própria conta. Equipe não tem essa opção (só o admin
  // inativa funcionário), e o motivo fica VOLUNTARIO para permitir reativar.
  http.post("/api/me/inactivate", async ({ request }) => {
    await delay(400);
    const credential = getSessionCredential(request);
    if (!credential) return unauthorized();

    const { password } = (await request.json()) as InactivateMyAccountInput;
    if (credential.password !== password) return badRequest("Senha incorreta.");

    const client = mockClients.find((c) => c.userId === credential.id);
    if (credential.role !== "CLIENTE" || !client) {
      return HttpResponse.json(
        { message: "Esta conta não pode ser inativada por aqui." },
        { status: 403 }
      );
    }

    const now = new Date().toISOString();
    credential.accountStatus = "INATIVO";
    credential.updatedAt = now;
    client.inactivationType = "VOLUNTARIO";
    client.blockedReason = null;
    client.updatedAt = now;

    return HttpResponse.json<MessageResponse>({ message: "Conta inativada." });
  }),

  http.get("/api/me/pets", async ({ request }) => {
    await delay(300);
    const credential = getSessionCredential(request);
    if (!credential) return unauthorized();

    const client = mockClients.find((c) => c.userId === credential.id);
    if (!client) {
      return HttpResponse.json(
        { message: "Apenas clientes possuem pets cadastrados." },
        { status: 403 }
      );
    }

    const pets = mockPets
      .filter((p) => p.clientId === client.id && p.active)
      .map(toPetProfile)
      .filter((p): p is PetProfile => p !== undefined);

    return HttpResponse.json(pets);
  }),

  // Página de detalhe de um pet do tutor.
  http.get("/api/me/pets/:id", async ({ request, params }) => {
    await delay(250);
    const own = findOwnPet(request, params.id);
    if ("error" in own) return own.error;
    return HttpResponse.json(toPetProfile(own.pet));
  }),

  // O tutor só altera a foto dos próprios pets; o cadastro em si é da clínica.
  http.put("/api/me/pets/:id/photo", async ({ request, params }) => {
    await delay(600);
    const own = findOwnPet(request, params.id);
    if ("error" in own) return own.error;

    const upload = await readPhotoUpload(request);
    if ("error" in upload) return upload.error;

    own.pet.photoUrl = upload.dataUrl;
    own.pet.updatedAt = new Date().toISOString();
    return HttpResponse.json(toPetProfile(own.pet));
  }),

  http.delete("/api/me/pets/:id/photo", async ({ request, params }) => {
    await delay(400);
    const own = findOwnPet(request, params.id);
    if ("error" in own) return own.error;

    own.pet.photoUrl = null;
    own.pet.updatedAt = new Date().toISOString();
    return HttpResponse.json(toPetProfile(own.pet));
  }),
];
