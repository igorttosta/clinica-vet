import { http, HttpResponse, delay } from "msw";
import type {
  Breed,
  CreatePetInput,
  Paginated,
  Pet,
  PetListItem,
  PetProfile,
  Role,
  Species,
  UpdatePetInput,
} from "shared-types";
import { mockClients } from "../data/clients";
import { mockCredentials } from "../data/credentials";
import { mockBreeds, mockPets, mockSpecies, toPetProfile } from "../data/pets";
import { readPhotoUpload } from "../photos";
import { getSessionCredential, unauthorized } from "../session";

const CAN_VIEW: Role[] = ["ADMIN", "ATENDENTE", "VETERINARIO"];
const CAN_EDIT: Role[] = ["ADMIN", "ATENDENTE"];

function forbidden(message: string) {
  return HttpResponse.json({ message }, { status: 403 });
}

function badRequest(message: string) {
  return HttpResponse.json({ message }, { status: 400 });
}

function clean(value: string | null | undefined): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

function today() {
  return new Date().toLocaleDateString("sv"); // YYYY-MM-DD no fuso local
}

const MAX_TEXT_LENGTH = 80;

// Data "YYYY-MM-DD" que existe, não é futura e não é anterior ao nascimento do pet.
function checkDate(value: string, label: string, birthDate: string | null): string | null {
  const valid = /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value));
  if (!valid || value > today()) return `Data de ${label} inválida.`;
  if (birthDate && value < birthDate) {
    return `A data de ${label} não pode ser anterior ao nascimento.`;
  }
  return null;
}

function validatePet(data: CreatePetInput): string | null {
  if (!data.name?.trim()) return "Informe o nome do pet.";
  if (!mockSpecies.some((s) => s.id === data.speciesId)) return "Escolha a espécie.";
  if (data.breedId) {
    const breed = mockBreeds.find((b) => b.id === data.breedId);
    if (!breed || breed.speciesId !== data.speciesId) {
      return "A raça não pertence à espécie escolhida.";
    }
  }

  const birthDate = clean(data.birthDate);
  if (birthDate) {
    const valid = /^\d{4}-\d{2}-\d{2}$/.test(birthDate);
    if (!valid || birthDate > today()) return "Data de nascimento inválida.";
  }

  if (data.neuteredDate) {
    if (data.neutered !== true) return "A data de castração só vale para pets castrados.";
    const error = checkDate(data.neuteredDate, "castração", birthDate);
    if (error) return error;
  }

  if (data.microchip && !/^\d{15}$/.test(data.microchip)) {
    return "O microchip deve ter 15 dígitos.";
  }
  const hasChipDetails =
    !!data.microchipImplantDate ||
    !!clean(data.microchipLocation) ||
    !!clean(data.microchipBrand) ||
    data.microchipDurationYears != null;
  if (hasChipDetails && !data.microchip) return "Informe o número do microchip.";

  if (data.microchipImplantDate) {
    const error = checkDate(data.microchipImplantDate, "implantação", birthDate);
    if (error) return error;
  }
  const years = data.microchipDurationYears;
  if (years != null && (!Number.isInteger(years) || years < 1 || years > 50)) {
    return "A duração do chip deve ser um número inteiro de 1 a 50 anos.";
  }
  if (
    (data.microchipLocation?.length ?? 0) > MAX_TEXT_LENGTH ||
    (data.microchipBrand?.length ?? 0) > MAX_TEXT_LENGTH
  ) {
    return `Local e fabricante do chip aceitam até ${MAX_TEXT_LENGTH} caracteres.`;
  }
  return null;
}

function applyFields(pet: Pet, data: CreatePetInput) {
  pet.name = data.name.trim();
  pet.speciesId = data.speciesId;
  pet.breedId = data.breedId || null;
  pet.sex = data.sex;
  pet.birthDate = clean(data.birthDate);
  pet.approximateBirthDate = !!data.birthDate && data.approximateBirthDate;
  pet.color = clean(data.color);
  pet.neutered = data.neutered;
  pet.neuteredDate = data.neutered === true ? clean(data.neuteredDate) : null;
  pet.microchip = clean(data.microchip);
  // Os dados do chip só existem junto com o número.
  const hasChip = !!pet.microchip;
  pet.microchipImplantDate = hasChip ? clean(data.microchipImplantDate) : null;
  pet.microchipLocation = hasChip ? clean(data.microchipLocation) : null;
  pet.microchipBrand = hasChip ? clean(data.microchipBrand) : null;
  pet.microchipDurationYears = hasChip ? (data.microchipDurationYears ?? null) : null;
  pet.notes = clean(data.notes);
}

function normalize(text: string) {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

function toListItem(pet: Pet): PetListItem | undefined {
  const profile = toPetProfile(pet);
  const client = mockClients.find((c) => c.id === pet.clientId);
  const owner = client && mockCredentials.find((c) => c.id === client.userId);
  if (!profile || !client || !owner) return undefined;
  return { ...profile, owner: { clientId: client.id, name: owner.name } };
}

export const petHandlers = [
  http.get("/api/pets", async ({ request }) => {
    await delay(300);
    const session = getSessionCredential(request);
    if (!session) return unauthorized();
    if (!CAN_VIEW.includes(session.role)) {
      return forbidden("Seu perfil não pode ver a lista de pets.");
    }

    const url = new URL(request.url);
    const search = normalize(url.searchParams.get("search")?.trim() ?? "");
    const speciesId = url.searchParams.get("speciesId");
    const status = url.searchParams.get("status") ?? "todos";

    const items = mockPets
      .map(toListItem)
      .filter((p): p is PetListItem => p !== undefined)
      .filter((p) => !speciesId || p.speciesId === speciesId)
      .filter((p) => status === "todos" || p.active === (status === "ativos"))
      .filter(
        (p) =>
          !search ||
          [p.name, p.owner.name, p.publicCode, p.microchip ?? ""].some((field) =>
            normalize(field).includes(search)
          )
      )
      .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));

    const body: Paginated<PetListItem> = {
      items,
      total: items.length,
      page: 1,
      pageSize: items.length,
    };
    return HttpResponse.json(body);
  }),

  // Página de detalhe do pet (prontuário). Mesmas regras da lista geral.
  http.get("/api/pets/:id", async ({ request, params }) => {
    await delay(250);
    const session = getSessionCredential(request);
    if (!session) return unauthorized();
    if (!CAN_VIEW.includes(session.role)) {
      return forbidden("Seu perfil não pode ver os dados do pet.");
    }

    const pet = mockPets.find((p) => p.id === params.id);
    const item = pet && toListItem(pet);
    if (!item) return HttpResponse.json({ message: "Pet não encontrado." }, { status: 404 });
    return HttpResponse.json<PetListItem>(item);
  }),

  http.get("/api/species", async ({ request }) => {
    await delay(150);
    if (!getSessionCredential(request)) return unauthorized();
    return HttpResponse.json<Species[]>(mockSpecies);
  }),

  http.get("/api/breeds", async ({ request }) => {
    await delay(150);
    if (!getSessionCredential(request)) return unauthorized();
    const speciesId = new URL(request.url).searchParams.get("speciesId");
    const breeds = speciesId
      ? mockBreeds.filter((b) => b.speciesId === speciesId)
      : mockBreeds;
    return HttpResponse.json<Breed[]>(breeds);
  }),

  http.get("/api/clients/:id/pets", async ({ request, params }) => {
    await delay(300);
    const session = getSessionCredential(request);
    if (!session) return unauthorized();
    if (!CAN_VIEW.includes(session.role)) {
      return forbidden("Seu perfil não pode ver os pets de clientes.");
    }

    const client = mockClients.find((c) => c.id === params.id);
    if (!client) return new HttpResponse(null, { status: 404 });

    // A clínica vê também os pets inativos.
    const pets = mockPets
      .filter((p) => p.clientId === client.id)
      .sort((a, b) => a.petNumber - b.petNumber)
      .map(toPetProfile)
      .filter((p): p is PetProfile => p !== undefined);

    return HttpResponse.json(pets);
  }),

  http.post("/api/clients/:id/pets", async ({ request, params }) => {
    await delay(400);
    const session = getSessionCredential(request);
    if (!session) return unauthorized();
    if (!CAN_EDIT.includes(session.role)) {
      return forbidden("Seu perfil não pode cadastrar pets.");
    }

    const client = mockClients.find((c) => c.id === params.id);
    const owner = client && mockCredentials.find((c) => c.id === client.userId);
    if (!client || !owner) return new HttpResponse(null, { status: 404 });

    const data = (await request.json()) as CreatePetInput;
    const error = validatePet(data);
    if (error) return badRequest(error);

    const now = new Date().toISOString();
    const petNumber = client.nextPetNumber;
    client.nextPetNumber += 1;
    client.updatedAt = now;

    const pet: Pet = {
      id: `pet-${crypto.randomUUID()}`,
      clientId: client.id,
      petNumber,
      publicCode: `${owner.cpf}-${petNumber}`,
      name: "",
      speciesId: "",
      breedId: null,
      sex: "NAO_INFORMADO",
      birthDate: null,
      approximateBirthDate: false,
      color: null,
      neutered: null,
      neuteredDate: null,
      microchip: null,
      microchipImplantDate: null,
      microchipLocation: null,
      microchipBrand: null,
      microchipDurationYears: null,
      photoUrl: null,
      notes: null,
      active: true,
      createdAt: now,
      updatedAt: now,
    };
    applyFields(pet, data);
    mockPets.push(pet);

    return HttpResponse.json(toPetProfile(pet), { status: 201 });
  }),

  http.patch("/api/pets/:id", async ({ request, params }) => {
    await delay(400);
    const session = getSessionCredential(request);
    if (!session) return unauthorized();
    if (!CAN_EDIT.includes(session.role)) {
      return forbidden("Seu perfil não pode editar pets.");
    }

    const pet = mockPets.find((p) => p.id === params.id);
    if (!pet) return new HttpResponse(null, { status: 404 });

    const data = (await request.json()) as UpdatePetInput;
    const error = validatePet(data);
    if (error) return badRequest(error);

    applyFields(pet, data);
    pet.active = data.active;
    pet.updatedAt = new Date().toISOString();

    return HttpResponse.json(toPetProfile(pet));
  }),

  // Foto: a clínica troca/remove a de qualquer pet (o tutor usa /api/me/pets/:id/photo).
  http.put("/api/pets/:id/photo", async ({ request, params }) => {
    await delay(600);
    const session = getSessionCredential(request);
    if (!session) return unauthorized();
    if (!CAN_EDIT.includes(session.role)) {
      return forbidden("Seu perfil não pode alterar a foto do pet.");
    }

    const pet = mockPets.find((p) => p.id === params.id);
    if (!pet) return new HttpResponse(null, { status: 404 });

    const upload = await readPhotoUpload(request);
    if ("error" in upload) return upload.error;

    pet.photoUrl = upload.dataUrl;
    pet.updatedAt = new Date().toISOString();
    return HttpResponse.json(toPetProfile(pet));
  }),

  http.delete("/api/pets/:id/photo", async ({ request, params }) => {
    await delay(400);
    const session = getSessionCredential(request);
    if (!session) return unauthorized();
    if (!CAN_EDIT.includes(session.role)) {
      return forbidden("Seu perfil não pode alterar a foto do pet.");
    }

    const pet = mockPets.find((p) => p.id === params.id);
    if (!pet) return new HttpResponse(null, { status: 404 });

    pet.photoUrl = null;
    pet.updatedAt = new Date().toISOString();
    return HttpResponse.json(toPetProfile(pet));
  }),
];
