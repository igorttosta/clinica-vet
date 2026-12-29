import { http, HttpResponse, delay } from "msw";
import {
  EXAM_FILE_MAX_COUNT,
  VACCINE_PHOTO_MAX_COUNT,
  type AllergySeverity,
  type Consultation,
  type ConsultationInput,
  type ExamStatus,
  type ExamType,
  type ExamTypeInput,
  type Medication,
  type MedicationCatalogInput,
  type PendingVaccine,
  type Pet,
  type PetAllergy,
  type PetAllergyInput,
  type PetCondition,
  type PetConditionInput,
  type PetExam,
  type PetExamInput,
  type PetHealthReport,
  type PetMedication,
  type PetMedicationInput,
  type PetVaccine,
  type PetVaccineInput,
  type PetWeight,
  type PetWeightInput,
  type Role,
  type Vaccine,
  type VaccineCatalogInput,
  type VaccineConfirmation,
  type VeterinarianRef,
  type VisibilityInput,
} from "shared-types";
import { mockClients } from "../data/clients";
import { mockClinic } from "../data/clinic";
import {
  mockAllergies,
  mockConditions,
  mockConsultations,
  mockExamTypes,
  mockMedications,
  mockPetExams,
  mockPetMedications,
  mockPetVaccines,
  mockVaccines,
  mockWeights,
  newId,
  veterinarianRef,
} from "../data/clinical";
import { mockCredentials } from "../data/credentials";
import { mockPets, mockSpecies, toPetProfile } from "../data/pets";
import { mockProfessionals } from "../data/professionals";
import { deleteFileContent, getFileContent, readFileUpload, saveFileContent } from "../files";
import { getSessionCredential, unauthorized } from "../session";

// ── Permissões ───────────────────────────────────────────────────────────────
// O tutor lê, dos próprios pets, só consultas finalizadas e exames liberados. Equipe: ADMIN,
// VETERINARIO e ATENDENTE leem; só ADMIN e VETERINARIO registram. Exceção: o ATENDENTE
// registra vacina aplicada fora da clínica, que fica pendente até um veterinário confirmar.

const STAFF_READ: Role[] = ["ADMIN", "VETERINARIO", "ATENDENTE"];
const STAFF_WRITE: Role[] = ["ADMIN", "VETERINARIO"];
const VACCINE_WRITE: Role[] = ["ADMIN", "VETERINARIO", "ATENDENTE"];

type Session = NonNullable<ReturnType<typeof getSessionCredential>>;

interface Access {
  session: Session;
  pet: Pet;
  staff: boolean; // false = tutor
}

function respond(status: number, message: string) {
  return HttpResponse.json({ message }, { status });
}
const badRequest = (message: string) => respond(400, message);
const forbidden = (message: string) => respond(403, message);
const notFound = (message = "Registro não encontrado.") => respond(404, message);
const conflict = (message: string) => respond(409, message);

function authorize(
  request: Request,
  petId: string,
  mode: "read" | "write",
  writers: Role[] = STAFF_WRITE
): Access | { error: Response } {
  const session = getSessionCredential(request);
  if (!session) return { error: unauthorized() };

  const pet = mockPets.find((p) => p.id === petId);

  if (session.role === "CLIENTE") {
    const client = mockClients.find((c) => c.userId === session.id);
    // Pet de outra pessoa (ou inativo) responde como se não existisse.
    if (!client || !pet || pet.clientId !== client.id || !pet.active) {
      return { error: notFound("Pet não encontrado.") };
    }
    if (mode === "write") {
      return { error: forbidden("Os dados clínicos são registrados pela clínica.") };
    }
    return { session, pet, staff: false };
  }

  if (!STAFF_READ.includes(session.role)) {
    return { error: forbidden("Seu perfil não acessa o prontuário dos pets.") };
  }
  if (!pet) return { error: notFound("Pet não encontrado.") };
  if (mode === "write" && !writers.includes(session.role)) {
    return { error: forbidden("Seu perfil só pode consultar o prontuário, não alterá-lo.") };
  }
  return { session, pet, staff: true };
}

// Registro pelo próprio id (rotas /consultations/:id etc.): a permissão vem do pet dele.
function authorizeRecord<T extends { id: string; petId: string }>(
  request: Request,
  list: T[],
  id: string,
  mode: "read" | "write",
  writers?: Role[]
): (Access & { record: T }) | { error: Response } {
  const record = list.find((r) => r.id === id);
  if (!record) {
    return { error: getSessionCredential(request) ? notFound() : unauthorized() };
  }
  const access = authorize(request, record.petId, mode, writers);
  if ("error" in access) return access;
  return { ...access, record };
}

// ── Utilidades de validação ──────────────────────────────────────────────────

function clean(value: string | null | undefined): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

const today = () => new Date().toLocaleDateString("sv"); // YYYY-MM-DD no fuso local
const localDateOf = (instant: string) => new Date(instant).toLocaleDateString("sv");

function isDateOnly(value: unknown): value is string {
  return (
    typeof value === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    !Number.isNaN(Date.parse(value))
  );
}

// Data que já aconteceu e não é anterior ao nascimento do pet.
function pastDateError(value: unknown, label: string, pet: Pet): string | null {
  if (!isDateOnly(value)) return `Data de ${label} inválida.`;
  if (value > today()) return `A data de ${label} não pode ser futura.`;
  if (pet.birthDate && value < pet.birthDate) {
    return `A data de ${label} não pode ser anterior ao nascimento do pet.`;
  }
  return null;
}

// Data opcional que pode ser futura (próxima dose, fim do tratamento, retorno).
function optionalDateError(value: unknown, label: string): string | null {
  if (value == null || value === "") return null;
  return isDateOnly(value) ? null : `Data de ${label} inválida.`;
}

function tooLong(value: string | null | undefined, max: number, label: string): string | null {
  return (value?.length ?? 0) > max ? `${label} aceita até ${max} caracteres.` : null;
}

function firstError(...checks: (string | null)[]): string | null {
  return checks.find((c) => c !== null) ?? null;
}

const isNumber = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value);

// Veterinário responsável. VETERINARIO é sempre ele mesmo; ADMIN escolhe.
function ownProfessionalId(session: Session) {
  return mockProfessionals.find((p) => p.userId === session.id && p.active)?.id;
}

function resolveVeterinarian(
  session: Session,
  requested: string | null | undefined,
  required: boolean
): { vet: VeterinarianRef | null } | { error: string } {
  if (session.role === "VETERINARIO") {
    // Registro sem veterinário (ex.: vacina aplicada fora) só quando não é obrigatório.
    if (!required && !requested) return { vet: null };
    const own = veterinarianRef(ownProfessionalId(session) ?? "");
    return own ? { vet: own } : { error: "Seu usuário não tem cadastro de veterinário." };
  }
  if (!requested) {
    return required ? { error: "Escolha o veterinário responsável." } : { vet: null };
  }
  const vet = veterinarianRef(requested);
  return vet ? { vet } : { error: "Veterinário inválido." };
}

const byDateDesc = (a: string, b: string) => b.localeCompare(a);

// ── Registros simples do pet (peso, alergias, condições, vacinas, medicamentos) ──

interface Context {
  pet: Pet;
  access: Access;
}

interface PetResource<T extends { id: string; petId: string }, I> {
  collection: string; // /api/pets/:id/<collection>
  item: string; // /api/<item>/:id
  store: T[];
  sort: (a: T, b: T) => number;
  // Valida e monta o registro completo (novo, ou o existente com as mudanças).
  prepare: (input: I, ctx: Context, existing?: T) => { error: string } | { record: T };
  // Impede editar o registro por aqui (ex.: peso que veio de uma consulta).
  guardUpdate?: (existing: T, access: Access) => Response | null;
  writers?: Role[]; // quem cadastra/altera; padrão ADMIN e VETERINARIO
  ownerCanSee?: (record: T) => boolean; // o que o tutor não enxerga
}

function petResourceHandlers<T extends { id: string; petId: string }, I>(
  resource: PetResource<T, I>
) {
  return [
    http.get(`/api/pets/:id/${resource.collection}`, async ({ request, params }) => {
      await delay(250);
      const access = authorize(request, String(params.id), "read");
      if ("error" in access) return access.error;
      const items = resource.store
        .filter(
          (r) =>
            r.petId === access.pet.id && (access.staff || (resource.ownerCanSee?.(r) ?? true))
        )
        .sort(resource.sort);
      return HttpResponse.json(items);
    }),

    http.post(`/api/pets/:id/${resource.collection}`, async ({ request, params }) => {
      await delay(400);
      const access = authorize(request, String(params.id), "write", resource.writers);
      if ("error" in access) return access.error;

      const prepared = resource.prepare((await request.json()) as I, {
        pet: access.pet,
        access,
      });
      if ("error" in prepared) return badRequest(prepared.error);

      resource.store.push(prepared.record);
      return HttpResponse.json(prepared.record, { status: 201 });
    }),

    http.patch(`/api/${resource.item}/:id`, async ({ request, params }) => {
      await delay(400);
      const found = authorizeRecord(
        request,
        resource.store,
        String(params.id),
        "write",
        resource.writers
      );
      if ("error" in found) return found.error;

      const blocked = resource.guardUpdate?.(found.record, found);
      if (blocked) return blocked;

      const prepared = resource.prepare(
        (await request.json()) as I,
        { pet: found.pet, access: found },
        found.record
      );
      if ("error" in prepared) return badRequest(prepared.error);

      Object.assign(found.record, prepared.record);
      return HttpResponse.json(found.record);
    }),
  ];
}

const now = () => new Date().toISOString();

// Peso ─────────────────────────────────────────────────────────────────────────

function validateWeightValue(value: unknown): string | null {
  if (!isNumber(value) || value <= 0 || value > 500) {
    return "Informe um peso entre 0,01 e 500 kg.";
  }
  return null;
}

const round2 = (value: number) => Math.round(value * 100) / 100;

const weightResource: PetResource<PetWeight, PetWeightInput> = {
  collection: "weights",
  item: "pet-weights",
  store: mockWeights,
  sort: (a, b) => byDateDesc(a.measuredOn, b.measuredOn) || byDateDesc(a.createdAt, b.createdAt),
  guardUpdate: (existing) =>
    existing.consultationId
      ? conflict("Este peso foi registrado em uma consulta. Altere-o pela consulta.")
      : null,
  prepare: (input, { pet }, existing) => {
    const error = firstError(
      validateWeightValue(input.weightKg),
      pastDateError(input.measuredOn, "medição", pet)
    );
    if (error) return { error };
    return {
      record: {
        id: existing?.id ?? newId("wgt"),
        petId: pet.id,
        consultationId: existing?.consultationId ?? null,
        weightKg: round2(input.weightKg),
        measuredOn: input.measuredOn,
        createdAt: existing?.createdAt ?? now(),
      },
    };
  },
};

// Alergias e condições ─────────────────────────────────────────────────────────

const SEVERITIES: AllergySeverity[] = ["LEVE", "MODERADA", "GRAVE"];

const allergyResource: PetResource<PetAllergy, PetAllergyInput> = {
  collection: "allergies",
  item: "pet-allergies",
  store: mockAllergies,
  // Ativas primeiro, depois as mais graves.
  sort: (a, b) =>
    Number(b.active) - Number(a.active) ||
    SEVERITIES.indexOf(b.severity ?? "LEVE") - SEVERITIES.indexOf(a.severity ?? "LEVE") ||
    a.description.localeCompare(b.description, "pt-BR"),
  prepare: (input, { pet }, existing) => {
    const description = clean(input.description);
    const error = firstError(
      description ? null : "Informe a alergia ou sensibilidade.",
      tooLong(description, 250, "A descrição"),
      input.severity && !SEVERITIES.includes(input.severity) ? "Gravidade inválida." : null,
      tooLong(input.notes, 2000, "A observação")
    );
    if (error) return { error };
    const at = now();
    return {
      record: {
        id: existing?.id ?? newId("alg"),
        petId: pet.id,
        description: description!,
        severity: input.severity ?? null,
        notes: clean(input.notes),
        active: input.active !== false,
        createdAt: existing?.createdAt ?? at,
        updatedAt: at,
      },
    };
  },
};

const conditionResource: PetResource<PetCondition, PetConditionInput> = {
  collection: "conditions",
  item: "pet-conditions",
  store: mockConditions,
  sort: (a, b) =>
    Number(b.active) - Number(a.active) ||
    byDateDesc(a.diagnosedOn ?? "", b.diagnosedOn ?? ""),
  prepare: (input, { pet }, existing) => {
    const description = clean(input.description);
    const error = firstError(
      description ? null : "Informe a condição clínica.",
      tooLong(description, 250, "A descrição"),
      input.diagnosedOn ? pastDateError(input.diagnosedOn, "diagnóstico", pet) : null,
      tooLong(input.notes, 2000, "A observação")
    );
    if (error) return { error };
    const at = now();
    return {
      record: {
        id: existing?.id ?? newId("cnd"),
        petId: pet.id,
        description: description!,
        diagnosedOn: input.diagnosedOn || null,
        notes: clean(input.notes),
        active: input.active !== false,
        createdAt: existing?.createdAt ?? at,
        updatedAt: at,
      },
    };
  },
};

// Vacinas ──────────────────────────────────────────────────────────────────────

// A recepção só mexe no que veio de fora e o veterinário ainda não confirmou.
function receptionGuard(record: PetVaccine, { session }: Access): Response | null {
  return session.role === "ATENDENTE" &&
    !(record.outsideClinic && record.confirmation !== "CONFIRMADA")
    ? forbidden("A recepção só altera vacinas de fora que ainda não foram confirmadas.")
    : null;
}

const vaccineResource: PetResource<PetVaccine, PetVaccineInput> = {
  collection: "vaccines",
  item: "pet-vaccines",
  store: mockPetVaccines,
  sort: (a, b) => byDateDesc(a.appliedOn, b.appliedOn) || byDateDesc(a.createdAt, b.createdAt),
  writers: VACCINE_WRITE,
  ownerCanSee: (record) => record.confirmation !== "RECUSADA",
  guardUpdate: receptionGuard,
  prepare: (input, { pet, access }, existing) => {
    const catalog = mockVaccines.find((v) => v.id === input.vaccineId);
    if (!catalog) return { error: "Escolha a vacina." };
    // Manter a vacina que o registro já tem vale mesmo que o catálogo tenha mudado depois.
    const keeping = existing?.vaccine.id === catalog.id;
    if (!keeping && !catalog.active) return { error: "Essa vacina está desativada no catálogo." };
    if (!keeping && catalog.speciesId && catalog.speciesId !== pet.speciesId) {
      return { error: "Essa vacina não é indicada para a espécie do pet." };
    }

    // Aplicada na clínica: o veterinário é obrigatório. Aplicada fora: não existe veterinário
    // daqui, só o texto de quem aplicou (o campo é ignorado se vier preenchido por engano).
    const outside = input.outsideClinic === true;
    const reception = access.session.role === "ATENDENTE";
    if (reception && !outside) {
      return { error: "A recepção só registra vacinas aplicadas fora da clínica." };
    }
    const vet = outside
      ? { vet: null }
      : resolveVeterinarian(access.session, input.veterinarianId, true);
    if ("error" in vet) return { error: vet.error };

    const dose = input.doseNumber;
    const error = firstError(
      pastDateError(input.appliedOn, "aplicação", pet),
      optionalDateError(input.nextDoseOn, "próxima dose"),
      input.nextDoseOn && isDateOnly(input.appliedOn) && input.nextDoseOn <= input.appliedOn
        ? "A próxima dose deve ser depois da aplicação."
        : null,
      dose != null && (!Number.isInteger(dose) || dose < 1 || dose > 20)
        ? "A dose deve ser um número de 1 a 20."
        : null,
      optionalDateError(input.batchExpiresOn, "validade do lote"),
      input.batchExpiresOn && isDateOnly(input.appliedOn) && input.batchExpiresOn < input.appliedOn
        ? "O lote estava vencido na data da aplicação."
        : null,
      tooLong(input.batch, 80, "O lote"),
      tooLong(input.manufacturer, 120, "O fabricante"),
      tooLong(input.applicationSite, 150, "O local de aplicação"),
      tooLong(input.outsideProvider, 150, "O nome de quem aplicou"),
      tooLong(input.notes, 2000, "A observação")
    );
    if (error) return { error };

    // Na clínica: confirmada. De fora, pela recepção: volta para a fila do veterinário.
    // De fora, editada pelo veterinário: mantém a situação (confirmar é um passo à parte).
    const previous = existing?.outsideClinic ? existing : undefined;
    let confirmation: VaccineConfirmation = "CONFIRMADA";
    let reviewedByName: string | null = null;
    if (outside) {
      if (reception) confirmation = "PENDENTE";
      else if (previous) {
        confirmation = previous.confirmation;
        reviewedByName = previous.reviewedByName;
      } else reviewedByName = access.session.name;
    }

    const at = now();
    return {
      record: {
        id: existing?.id ?? newId("pv"),
        petId: pet.id,
        vaccine: { id: catalog.id, name: catalog.name },
        outsideClinic: outside,
        veterinarian: vet.vet,
        outsideProvider: outside ? clean(input.outsideProvider) : null,
        confirmation,
        reviewedByName,
        rejectionReason:
          confirmation === "RECUSADA" ? (previous?.rejectionReason ?? null) : null,
        photos: existing?.photos ?? [],
        appliedOn: input.appliedOn,
        nextDoseOn: input.nextDoseOn || null,
        doseNumber: dose ?? null,
        batch: clean(input.batch),
        manufacturer: clean(input.manufacturer),
        batchExpiresOn: input.batchExpiresOn || null,
        applicationSite: clean(input.applicationSite),
        notes: clean(input.notes),
        createdAt: existing?.createdAt ?? at,
        updatedAt: at,
      },
    };
  },
};

// Medicamentos ─────────────────────────────────────────────────────────────────

const medicationResource: PetResource<PetMedication, PetMedicationInput> = {
  collection: "medications",
  item: "pet-medications",
  store: mockPetMedications,
  sort: (a, b) =>
    byDateDesc(a.startedOn ?? "", b.startedOn ?? "") || byDateDesc(a.createdAt, b.createdAt),
  prepare: (input, { pet, access }, existing) => {
    const catalog = mockMedications.find((m) => m.id === input.medicationId);
    if (!catalog) return { error: "Escolha o medicamento." };
    if (!catalog.active && existing?.medication.id !== catalog.id) {
      return { error: "Esse medicamento está desativado no catálogo." };
    }

    const vet = resolveVeterinarian(access.session, input.veterinarianId, false);
    if ("error" in vet) return { error: vet.error };

    const error = firstError(
      input.startedOn ? pastDateError(input.startedOn, "início", pet) : null,
      optionalDateError(input.endedOn, "término"),
      input.endedOn && input.startedOn && input.endedOn < input.startedOn
        ? "O término não pode ser antes do início."
        : null,
      tooLong(input.dosage, 100, "A dose"),
      tooLong(input.frequency, 100, "A frequência"),
      tooLong(input.route, 80, "A via de administração"),
      tooLong(input.instructions, 2000, "A orientação")
    );
    if (error) return { error };

    const at = now();
    return {
      record: {
        id: existing?.id ?? newId("pm"),
        petId: pet.id,
        medication: { id: catalog.id, name: catalog.name },
        veterinarian: vet.vet,
        dosage: clean(input.dosage),
        frequency: clean(input.frequency),
        route: clean(input.route),
        startedOn: input.startedOn || null,
        endedOn: input.endedOn || null,
        instructions: clean(input.instructions),
        createdAt: existing?.createdAt ?? at,
        updatedAt: at,
      },
    };
  },
};

// ── Consultas ────────────────────────────────────────────────────────────────

const FIVE_MINUTES = 5 * 60_000;

function validateConsultation(input: ConsultationInput, pet: Pet): string | null {
  const at = Date.parse(input.consultedAt);
  const reason = clean(input.reason);
  const { temperature: temp, heartRate, respiratoryRate, weightKg } = input;

  return firstError(
    Number.isNaN(at) ? "Data e hora da consulta inválidas." : null,
    at > Date.now() + FIVE_MINUTES ? "A consulta não pode estar no futuro." : null,
    !Number.isNaN(at) && pet.birthDate && localDateOf(input.consultedAt) < pet.birthDate
      ? "A consulta não pode ser anterior ao nascimento do pet."
      : null,
    reason ? null : "Informe o motivo da consulta.",
    tooLong(reason, 300, "O motivo"),
    tooLong(input.anamnesis, 5000, "A anamnese"),
    tooLong(input.diagnosis, 5000, "O diagnóstico"),
    tooLong(input.conduct, 5000, "A conduta"),
    temp != null && (!isNumber(temp) || temp < 30 || temp > 45)
      ? "Temperatura inválida (de 30 a 45 °C)."
      : null,
    heartRate != null && (!Number.isInteger(heartRate) || heartRate < 20 || heartRate > 400)
      ? "Frequência cardíaca inválida (de 20 a 400 bpm)."
      : null,
    respiratoryRate != null &&
      (!Number.isInteger(respiratoryRate) || respiratoryRate < 5 || respiratoryRate > 200)
      ? "Frequência respiratória inválida (de 5 a 200 mpm)."
      : null,
    weightKg != null ? validateWeightValue(weightKg) : null,
    optionalDateError(input.returnOn, "retorno"),
    input.returnOn && !Number.isNaN(at) && input.returnOn < localDateOf(input.consultedAt)
      ? "O retorno não pode ser antes da consulta."
      : null
  );
}

// O peso medido na consulta também entra no histórico de peso, ligado a ela.
function syncConsultationWeight(consultation: Consultation) {
  const index = mockWeights.findIndex((w) => w.consultationId === consultation.id);

  if (consultation.weightKg == null || consultation.status === "CANCELADA") {
    if (index >= 0) mockWeights.splice(index, 1);
    return;
  }

  const measuredOn = localDateOf(consultation.consultedAt);
  if (index >= 0) {
    mockWeights[index].weightKg = consultation.weightKg;
    mockWeights[index].measuredOn = measuredOn;
  } else {
    mockWeights.push({
      id: newId("wgt"),
      petId: consultation.petId,
      consultationId: consultation.id,
      weightKg: consultation.weightKg,
      measuredOn,
      createdAt: now(),
    });
  }
}

function applyConsultationFields(target: Consultation, input: ConsultationInput) {
  target.consultedAt = new Date(input.consultedAt).toISOString();
  target.reason = clean(input.reason)!;
  target.anamnesis = clean(input.anamnesis);
  target.diagnosis = clean(input.diagnosis);
  target.conduct = clean(input.conduct);
  target.temperature = input.temperature != null ? Math.round(input.temperature * 10) / 10 : null;
  target.heartRate = input.heartRate ?? null;
  target.respiratoryRate = input.respiratoryRate ?? null;
  target.weightKg = input.weightKg != null ? round2(input.weightKg) : null;
  target.returnOn = input.returnOn || null;
  target.updatedAt = now();
}

// Só o veterinário responsável (ou o ADMIN) mexe na consulta dele.
function canHandleConsultation(access: Access, consultation: Consultation) {
  return (
    access.session.role === "ADMIN" ||
    consultation.veterinarian.id === ownProfessionalId(access.session)
  );
}

// O tutor vê as consultas finalizadas. Em andamento (rascunho) ou canceladas, só a equipe.
function consultationsOf(petId: string, staff: boolean) {
  return mockConsultations
    .filter((c) => c.petId === petId)
    .filter((c) => staff || c.status === "FINALIZADA")
    .sort((a, b) => byDateDesc(a.consultedAt, b.consultedAt));
}

const consultationHandlers = [
  http.get("/api/pets/:id/consultations", async ({ request, params }) => {
    await delay(300);
    const access = authorize(request, String(params.id), "read");
    if ("error" in access) return access.error;

    return HttpResponse.json(consultationsOf(access.pet.id, access.staff));
  }),

  http.post("/api/pets/:id/consultations", async ({ request, params }) => {
    await delay(450);
    const access = authorize(request, String(params.id), "write");
    if ("error" in access) return access.error;

    const input = (await request.json()) as ConsultationInput;
    const vet = resolveVeterinarian(access.session, input.veterinarianId, true);
    if ("error" in vet) return badRequest(vet.error);
    const error = validateConsultation(input, access.pet);
    if (error) return badRequest(error);

    const at = now();
    const consultation: Consultation = {
      id: newId("cons"),
      petId: access.pet.id,
      veterinarian: vet.vet!,
      consultedAt: at,
      reason: "",
      anamnesis: null,
      diagnosis: null,
      conduct: null,
      temperature: null,
      heartRate: null,
      respiratoryRate: null,
      weightKg: null,
      returnOn: null,
      status: "ABERTA",
      finalizedAt: null,
      createdAt: at,
      updatedAt: at,
    };
    applyConsultationFields(consultation, input);
    mockConsultations.push(consultation);
    syncConsultationWeight(consultation);

    return HttpResponse.json(consultation, { status: 201 });
  }),

  http.patch("/api/consultations/:id", async ({ request, params }) => {
    await delay(450);
    const found = authorizeRecord(request, mockConsultations, String(params.id), "write");
    if ("error" in found) return found.error;
    const consultation = found.record;

    if (consultation.status === "FINALIZADA") {
      return conflict(
        "Consulta finalizada não pode ser editada. Peça ao administrador para reabri-la."
      );
    }
    if (consultation.status === "CANCELADA") {
      return conflict("Consulta cancelada não pode ser editada.");
    }
    if (!canHandleConsultation(found, consultation)) {
      return forbidden("Só o veterinário responsável ou o administrador edita esta consulta.");
    }

    const input = (await request.json()) as ConsultationInput;
    const error = validateConsultation(input, found.pet);
    if (error) return badRequest(error);

    // ADMIN pode trocar o veterinário responsável; o veterinário não.
    if (found.session.role === "ADMIN" && input.veterinarianId) {
      const vet = resolveVeterinarian(found.session, input.veterinarianId, true);
      if ("error" in vet) return badRequest(vet.error);
      consultation.veterinarian = vet.vet!;
    }

    applyConsultationFields(consultation, input);
    syncConsultationWeight(consultation);
    return HttpResponse.json(consultation);
  }),

  http.post("/api/consultations/:id/finalize", async ({ request, params }) => {
    await delay(400);
    const found = authorizeRecord(request, mockConsultations, String(params.id), "write");
    if ("error" in found) return found.error;
    const consultation = found.record;

    if (consultation.status !== "ABERTA") {
      return conflict("Só consultas abertas podem ser finalizadas.");
    }
    if (!canHandleConsultation(found, consultation)) {
      return forbidden("Só o veterinário responsável ou o administrador finaliza esta consulta.");
    }
    if (!consultation.diagnosis && !consultation.conduct) {
      return badRequest("Informe ao menos o diagnóstico ou a conduta antes de finalizar.");
    }

    consultation.status = "FINALIZADA";
    consultation.finalizedAt = now();
    consultation.updatedAt = consultation.finalizedAt;
    return HttpResponse.json(consultation);
  }),

  http.post("/api/consultations/:id/cancel", async ({ request, params }) => {
    await delay(400);
    const found = authorizeRecord(request, mockConsultations, String(params.id), "write");
    if ("error" in found) return found.error;
    const consultation = found.record;

    if (consultation.status !== "ABERTA") {
      return conflict("Só consultas abertas podem ser canceladas.");
    }
    if (!canHandleConsultation(found, consultation)) {
      return forbidden("Só o veterinário responsável ou o administrador cancela esta consulta.");
    }

    consultation.status = "CANCELADA";
    consultation.updatedAt = now();
    syncConsultationWeight(consultation);
    return HttpResponse.json(consultation);
  }),

  // Reabrir uma consulta finalizada é exceção: só o ADMIN, confirmando a própria senha.
  // O backend real também gravaria isso na trilha de auditoria.
  http.post("/api/consultations/:id/reopen", async ({ request, params }) => {
    await delay(400);
    const found = authorizeRecord(request, mockConsultations, String(params.id), "write");
    if ("error" in found) return found.error;
    const consultation = found.record;

    if (found.session.role !== "ADMIN") {
      return forbidden("Só o administrador pode reabrir uma consulta finalizada.");
    }
    const { password } = (await request.json()) as { password?: string };
    if (found.session.password !== password) return badRequest("Senha incorreta.");
    if (consultation.status !== "FINALIZADA") {
      return conflict("Só consultas finalizadas podem ser reabertas.");
    }

    consultation.status = "ABERTA";
    consultation.finalizedAt = null;
    // Aberta de novo, a consulta volta a ser rascunho: o tutor deixa de vê-la até ser finalizada.
    consultation.updatedAt = now();
    return HttpResponse.json(consultation);
  }),
];

// ── Exames ───────────────────────────────────────────────────────────────────

// Entrega o conteúdo de um anexo (só chega aqui quem já passou pela conferência de acesso).
function fileResponse(file: { id: string; originalName: string }) {
  const content = getFileContent(file.id);
  if (!content) return notFound("Arquivo não encontrado.");

  return new HttpResponse(content.bytes, {
    headers: {
      "Content-Type": content.mimeType,
      "Content-Disposition": `inline; filename*=UTF-8''${encodeURIComponent(file.originalName)}`,
      "Cache-Control": "private, no-store",
    },
  });
}

const EXAM_STATUSES: ExamStatus[] = ["SOLICITADO", "REALIZADO", "CANCELADO"];

function prepareExam(
  input: PetExamInput,
  { pet, access }: Context,
  existing?: PetExam
): { error: string } | { record: PetExam } {
  const type = mockExamTypes.find((t) => t.id === input.examTypeId);
  if (!type) return { error: "Escolha o tipo de exame." };
  if (!type.active && existing?.examType.id !== type.id) {
    return { error: "Esse tipo de exame está desativado no catálogo." };
  }
  if (!EXAM_STATUSES.includes(input.status)) return { error: "Situação do exame inválida." };

  const vet = resolveVeterinarian(access.session, input.veterinarianId, false);
  if ("error" in vet) return { error: vet.error };

  if (existing?.status === "CANCELADO") return { error: "Exame cancelado não pode ser alterado." };
  if (existing?.status === "REALIZADO" && input.status === "SOLICITADO") {
    return { error: "Um exame realizado não volta a ser solicitado." };
  }
  if (existing?.status === "REALIZADO" && input.status === "CANCELADO") {
    return { error: "Um exame realizado não pode ser cancelado." };
  }

  const done = input.status === "REALIZADO";
  const error = firstError(
    input.requestedOn ? pastDateError(input.requestedOn, "solicitação", pet) : null,
    done && !input.performedOn ? "Informe a data de realização do exame." : null,
    !done && input.performedOn ? "A data de realização só vale para exames realizados." : null,
    input.performedOn ? pastDateError(input.performedOn, "realização", pet) : null,
    input.requestedOn && input.performedOn && input.performedOn < input.requestedOn
      ? "A realização não pode ser antes da solicitação."
      : null,
    !done && clean(input.resultText)
      ? "O resultado só pode ser informado em exames realizados."
      : null,
    tooLong(input.laboratory, 150, "O laboratório"),
    tooLong(input.resultText, 10000, "O resultado"),
    tooLong(input.notes, 2000, "A observação")
  );
  if (error) return { error };

  const at = now();
  return {
    record: {
      id: existing?.id ?? newId("exam"),
      petId: pet.id,
      examType: { id: type.id, name: type.name },
      veterinarian: vet.vet,
      requestedOn: input.requestedOn || null,
      performedOn: done ? input.performedOn : null,
      laboratory: clean(input.laboratory),
      resultText: clean(input.resultText),
      notes: clean(input.notes),
      status: input.status,
      // Exame cancelado nunca fica visível ao tutor.
      sharedWithOwner: input.status === "CANCELADO" ? false : (existing?.sharedWithOwner ?? false),
      files: existing?.files ?? [],
      createdAt: existing?.createdAt ?? at,
      updatedAt: at,
    },
  };
}

// O tutor vê só os exames liberados pelo veterinário.
function examsOf(petId: string, staff: boolean) {
  return mockPetExams
    .filter((e) => e.petId === petId)
    .filter((e) => staff || e.sharedWithOwner)
    .sort(
      (a, b) =>
        byDateDesc(a.performedOn ?? a.requestedOn ?? "", b.performedOn ?? b.requestedOn ?? "") ||
        byDateDesc(a.createdAt, b.createdAt)
    );
}

const examHandlers = [
  http.get("/api/pets/:id/exams", async ({ request, params }) => {
    await delay(300);
    const access = authorize(request, String(params.id), "read");
    if ("error" in access) return access.error;

    return HttpResponse.json(examsOf(access.pet.id, access.staff));
  }),

  http.post("/api/pets/:id/exams", async ({ request, params }) => {
    await delay(450);
    const access = authorize(request, String(params.id), "write");
    if ("error" in access) return access.error;

    const prepared = prepareExam((await request.json()) as PetExamInput, {
      pet: access.pet,
      access,
    });
    if ("error" in prepared) return badRequest(prepared.error);

    mockPetExams.push(prepared.record);
    return HttpResponse.json(prepared.record, { status: 201 });
  }),

  http.patch("/api/exams/:id", async ({ request, params }) => {
    await delay(450);
    const found = authorizeRecord(request, mockPetExams, String(params.id), "write");
    if ("error" in found) return found.error;

    const prepared = prepareExam(
      (await request.json()) as PetExamInput,
      { pet: found.pet, access: found },
      found.record
    );
    if ("error" in prepared) return badRequest(prepared.error);

    Object.assign(found.record, prepared.record);
    return HttpResponse.json(found.record);
  }),

  http.patch("/api/exams/:id/visibility", async ({ request, params }) => {
    await delay(300);
    const found = authorizeRecord(request, mockPetExams, String(params.id), "write");
    if ("error" in found) return found.error;

    if (found.record.status === "CANCELADO") {
      return conflict("Exame cancelado não pode ser liberado ao tutor.");
    }
    const { sharedWithOwner } = (await request.json()) as VisibilityInput;
    found.record.sharedWithOwner = sharedWithOwner === true;
    found.record.updatedAt = now();
    return HttpResponse.json(found.record);
  }),

  http.post("/api/exams/:id/files", async ({ request, params }) => {
    await delay(700);
    const found = authorizeRecord(request, mockPetExams, String(params.id), "write");
    if ("error" in found) return found.error;
    const exam = found.record;

    if (exam.status === "CANCELADO") {
      return conflict("Não é possível anexar arquivos a um exame cancelado.");
    }
    if (exam.files.length >= EXAM_FILE_MAX_COUNT) {
      return badRequest(`Cada exame aceita até ${EXAM_FILE_MAX_COUNT} arquivos.`);
    }

    const upload = await readFileUpload(request);
    if ("error" in upload) return upload.error;

    const fileId = newId("file");
    saveFileContent(fileId, { mimeType: upload.mimeType, bytes: upload.bytes });
    exam.files.push({
      id: fileId,
      examId: exam.id,
      originalName: upload.originalName,
      mimeType: upload.mimeType,
      sizeBytes: upload.bytes.byteLength,
      uploadedByName: found.session.name,
      uploadedAt: now(),
    });
    exam.updatedAt = now();
    return HttpResponse.json(exam, { status: 201 });
  }),

  http.delete("/api/exams/:id/files/:fileId", async ({ request, params }) => {
    await delay(400);
    const found = authorizeRecord(request, mockPetExams, String(params.id), "write");
    if ("error" in found) return found.error;

    const index = found.record.files.findIndex((f) => f.id === params.fileId);
    if (index < 0) return notFound("Arquivo não encontrado.");

    deleteFileContent(found.record.files[index].id);
    found.record.files.splice(index, 1);
    found.record.updatedAt = now();
    return HttpResponse.json(found.record);
  }),

  // Entrega do laudo. Exige sessão e confere o acesso a cada pedido; o backend real
  // trocaria isto por uma URL temporária assinada de um storage privado.
  http.get("/api/exams/:id/files/:fileId", async ({ request, params }) => {
    await delay(200);
    const found = authorizeRecord(request, mockPetExams, String(params.id), "read");
    if ("error" in found) return found.error;

    // Exame que o tutor não pode ver responde como inexistente.
    if (!found.staff && !found.record.sharedWithOwner) return notFound("Arquivo não encontrado.");

    const file = found.record.files.find((f) => f.id === params.fileId);
    return file ? fileResponse(file) : notFound("Arquivo não encontrado.");
  }),
];

// ── Catálogos ────────────────────────────────────────────────────────────────
const sameName = (value: string) =>
  value.normalize("NFD").replace(/\p{Diacritic}/gu, "").trim().toLowerCase();

interface CatalogResource<T extends { id: string; name: string; active: boolean }, I> {
  path: string;
  idPrefix: string;
  items: T[];
  prepare: (input: I) => { error: string } | { data: Omit<T, "id"> };
  // Os registros do pet guardam o nome do item: renomear precisa chegar neles.
  rename: (item: T) => void;
}

// Catálogo: qualquer usuário logado lê; só o ADMIN cadastra e altera. Não há exclusão
// (o histórico aponta para os itens): o que sai de uso é desativado.
function catalogHandlers<T extends { id: string; name: string; active: boolean }, I>(
  catalog: CatalogResource<T, I>
) {
  const adminOnly = (request: Request) => {
    const session = getSessionCredential(request);
    if (!session) return unauthorized();
    return session.role === "ADMIN"
      ? null
      : forbidden("Só o administrador altera os catálogos.");
  };

  const validate = (input: I, ownId?: string) => {
    const prepared = catalog.prepare(input);
    if ("error" in prepared) return { response: badRequest(prepared.error) };
    const name = sameName(prepared.data.name);
    if (catalog.items.some((i) => i.id !== ownId && sameName(i.name) === name)) {
      return { response: conflict("Já existe um item com esse nome.") };
    }
    return { data: prepared.data };
  };

  return [
    http.get(catalog.path, async ({ request }) => {
      await delay(150);
      if (!getSessionCredential(request)) return unauthorized();
      return HttpResponse.json(
        [...catalog.items].sort((a, b) => a.name.localeCompare(b.name, "pt-BR"))
      );
    }),

    http.post(catalog.path, async ({ request }) => {
      await delay(300);
      const denied = adminOnly(request);
      if (denied) return denied;

      const result = validate((await request.json()) as I);
      if ("response" in result) return result.response;

      const item = { id: newId(catalog.idPrefix), ...result.data } as T;
      catalog.items.push(item);
      return HttpResponse.json(item, { status: 201 });
    }),

    http.patch(`${catalog.path}/:id`, async ({ request, params }) => {
      await delay(300);
      const denied = adminOnly(request);
      if (denied) return denied;

      const item = catalog.items.find((i) => i.id === params.id);
      if (!item) return notFound();

      const result = validate((await request.json()) as I, item.id);
      if ("response" in result) return result.response;

      Object.assign(item, result.data);
      catalog.rename(item);
      return HttpResponse.json(item);
    }),
  ];
}

function nameError(value: unknown): string | null {
  if (typeof value !== "string" || !value.trim()) return "Informe o nome.";
  return tooLong(value, 120, "O nome");
}

const vaccineCatalog: CatalogResource<Vaccine, VaccineCatalogInput> = {
  path: "/api/vaccines",
  idPrefix: "vac",
  items: mockVaccines,
  prepare: (input) => {
    const error = firstError(
      nameError(input.name),
      input.speciesId && !mockSpecies.some((s) => s.id === input.speciesId)
        ? "Espécie inválida."
        : null,
      tooLong(input.defaultManufacturer, 120, "O fabricante")
    );
    if (error) return { error };
    return {
      data: {
        name: input.name.trim(),
        speciesId: input.speciesId || null,
        defaultManufacturer: clean(input.defaultManufacturer),
        active: input.active !== false,
      },
    };
  },
  rename: (item) => {
    for (const record of mockPetVaccines) {
      if (record.vaccine.id === item.id) record.vaccine = { id: item.id, name: item.name };
    }
  },
};

const medicationCatalog: CatalogResource<Medication, MedicationCatalogInput> = {
  path: "/api/medications",
  idPrefix: "med",
  items: mockMedications,
  prepare: (input) => {
    const error = firstError(
      nameError(input.name),
      tooLong(input.activeIngredient, 150, "O princípio ativo"),
      tooLong(input.presentation, 100, "A apresentação")
    );
    if (error) return { error };
    return {
      data: {
        name: input.name.trim(),
        activeIngredient: clean(input.activeIngredient),
        presentation: clean(input.presentation),
        active: input.active !== false,
      },
    };
  },
  rename: (item) => {
    for (const record of mockPetMedications) {
      if (record.medication.id === item.id) record.medication = { id: item.id, name: item.name };
    }
  },
};

const examTypeCatalog: CatalogResource<ExamType, ExamTypeInput> = {
  path: "/api/exam-types",
  idPrefix: "ex",
  items: mockExamTypes,
  prepare: (input) => {
    const error = firstError(
      nameError(input.name),
      tooLong(input.description, 500, "A descrição")
    );
    if (error) return { error };
    return {
      data: {
        name: input.name.trim(),
        description: clean(input.description),
        active: input.active !== false,
      },
    };
  },
  rename: (item) => {
    for (const record of mockPetExams) {
      if (record.examType.id === item.id) record.examType = { id: item.id, name: item.name };
    }
  },
};

// ── Confirmação de vacina de fora (veterinário) ──────────────────────────────

const vaccineReviewHandlers = [
  // Fila de tudo o que espera confirmação, do mais antigo para o mais novo.
  http.get("/api/pet-vaccines/pending", async ({ request }) => {
    await delay(250);
    const session = getSessionCredential(request);
    if (!session) return unauthorized();
    if (!STAFF_WRITE.includes(session.role)) {
      return forbidden("Só o veterinário e o administrador confirmam vacinas.");
    }

    const pending = mockPetVaccines
      .filter((r) => r.confirmation === "PENDENTE")
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
      .flatMap<PendingVaccine>((record) => {
        const pet = mockPets.find((p) => p.id === record.petId);
        const client = pet && mockClients.find((c) => c.id === pet.clientId);
        const owner = client && mockCredentials.find((c) => c.id === client.userId);
        return pet?.active && owner
          ? [{ ...record, petName: pet.name, ownerName: owner.name }]
          : [];
      });
    return HttpResponse.json(pending);
  }),

  http.post("/api/pet-vaccines/:id/confirm", async ({ request, params }) => {
    await delay(300);
    const found = authorizeRecord(request, mockPetVaccines, String(params.id), "write");
    if ("error" in found) return found.error;
    if (found.record.confirmation === "CONFIRMADA") {
      return conflict("Essa vacina já está confirmada.");
    }
    Object.assign(found.record, {
      confirmation: "CONFIRMADA",
      reviewedByName: found.session.name,
      rejectionReason: null,
      updatedAt: now(),
    });
    return HttpResponse.json(found.record);
  }),

  http.post("/api/pet-vaccines/:id/reject", async ({ request, params }) => {
    await delay(300);
    const found = authorizeRecord(request, mockPetVaccines, String(params.id), "write");
    if ("error" in found) return found.error;
    if (found.record.confirmation !== "PENDENTE") {
      return conflict("Só dá para recusar uma vacina pendente.");
    }
    const reason = clean(((await request.json()) as { reason?: string }).reason);
    if (!reason) return badRequest("Informe o motivo da recusa.");
    if (reason.length > 300) return badRequest("O motivo aceita até 300 caracteres.");

    Object.assign(found.record, {
      confirmation: "RECUSADA",
      reviewedByName: found.session.name,
      rejectionReason: reason,
      updatedAt: now(),
    });
    return HttpResponse.json(found.record);
  }),
];

// ── Foto da vacina ───────────────────────────────────────────────────────────

const vaccinePhotoHandlers = [
  http.post("/api/pet-vaccines/:id/files", async ({ request, params }) => {
    await delay(700);
    const found = authorizeRecord(
      request,
      mockPetVaccines,
      String(params.id),
      "write",
      VACCINE_WRITE
    );
    if ("error" in found) return found.error;
    const blocked = receptionGuard(found.record, found);
    if (blocked) return blocked;

    const record = found.record;
    if (record.photos.length >= VACCINE_PHOTO_MAX_COUNT) {
      return badRequest(`Cada vacina aceita até ${VACCINE_PHOTO_MAX_COUNT} arquivos.`);
    }

    const upload = await readFileUpload(request);
    if ("error" in upload) return upload.error;

    const fileId = newId("file");
    saveFileContent(fileId, { mimeType: upload.mimeType, bytes: upload.bytes });
    record.photos.push({
      id: fileId,
      originalName: upload.originalName,
      mimeType: upload.mimeType,
      sizeBytes: upload.bytes.byteLength,
      uploadedByName: found.session.name,
      uploadedAt: now(),
    });
    // Comprovante novo numa vacina recusada: volta para o veterinário conferir.
    if (found.session.role === "ATENDENTE" && record.confirmation === "RECUSADA") {
      record.confirmation = "PENDENTE";
      record.reviewedByName = null;
      record.rejectionReason = null;
    }
    record.updatedAt = now();
    return HttpResponse.json(record, { status: 201 });
  }),

  http.delete("/api/pet-vaccines/:id/files/:fileId", async ({ request, params }) => {
    await delay(400);
    const found = authorizeRecord(
      request,
      mockPetVaccines,
      String(params.id),
      "write",
      VACCINE_WRITE
    );
    if ("error" in found) return found.error;
    const blocked = receptionGuard(found.record, found);
    if (blocked) return blocked;

    const index = found.record.photos.findIndex((f) => f.id === params.fileId);
    if (index < 0) return notFound("Arquivo não encontrado.");

    deleteFileContent(found.record.photos[index].id);
    found.record.photos.splice(index, 1);
    found.record.updatedAt = now();
    return HttpResponse.json(found.record);
  }),

  http.get("/api/pet-vaccines/:id/files/:fileId", async ({ request, params }) => {
    await delay(200);
    const found = authorizeRecord(request, mockPetVaccines, String(params.id), "read");
    if ("error" in found) return found.error;

    // Vacina recusada não existe para o tutor.
    if (!found.staff && found.record.confirmation === "RECUSADA") {
      return notFound("Arquivo não encontrado.");
    }

    const file = found.record.photos.find((f) => f.id === params.fileId);
    return file ? fileResponse(file) : notFound("Arquivo não encontrado.");
  }),
];

// ── Histórico de saúde (PDF) ─────────────────────────────────────────────────

// O que o tutor enxerga de cada cadastro, na mesma ordem das telas.
function ownerView<T extends { id: string; petId: string }, I>(
  resource: PetResource<T, I>,
  petId: string
): T[] {
  return resource.store
    .filter((r) => r.petId === petId && (resource.ownerCanSee?.(r) ?? true))
    .sort(resource.sort);
}

// O documento vai para fora da clínica: segue a visão do tutor mesmo quando quem pede é a
// equipe. Assim um exame não liberado não sai por engano.
const healthReportHandlers = [
  http.get("/api/pets/:id/health-report", async ({ request, params }) => {
    await delay(300);
    const access = authorize(request, String(params.id), "read");
    if ("error" in access) return access.error;
    const { pet, staff } = access;

    const profile = toPetProfile(pet);
    const client = mockClients.find((c) => c.id === pet.clientId);
    const owner = client && mockCredentials.find((c) => c.id === client.userId);
    if (!profile || !owner) return notFound("Pet não encontrado.");

    return HttpResponse.json<PetHealthReport>({
      generatedAt: now(),
      clinic: {
        name: mockClinic.profile.name,
        phone: mockClinic.profile.phone,
        address: mockClinic.profile.address,
        logoUrl: mockClinic.profile.logoUrl,
      },
      pet: profile,
      owner: {
        name: owner.name,
        email: owner.email,
        phone: owner.phone,
        address: owner.address,
      },
      allergies: ownerView(allergyResource, pet.id),
      conditions: ownerView(conditionResource, pet.id),
      vaccines: ownerView(vaccineResource, pet.id),
      medications: ownerView(medicationResource, pet.id).map((record) => ({
        ...record,
        activeIngredient:
          mockMedications.find((m) => m.id === record.medication.id)?.activeIngredient ?? null,
      })),
      consultations: consultationsOf(pet.id, false),
      exams: examsOf(pet.id, false),
      weights: ownerView(weightResource, pet.id),
      withheldExamCount: staff
        ? examsOf(pet.id, true).filter((e) => !e.sharedWithOwner && e.status !== "CANCELADO").length
        : 0,
    });
  }),
];

export const clinicalHandlers = [
  ...catalogHandlers(vaccineCatalog),
  ...catalogHandlers(medicationCatalog),
  ...catalogHandlers(examTypeCatalog),
  ...vaccineReviewHandlers,
  ...vaccinePhotoHandlers,
  ...petResourceHandlers(weightResource),
  ...petResourceHandlers(allergyResource),
  ...petResourceHandlers(conditionResource),
  ...petResourceHandlers(vaccineResource),
  ...petResourceHandlers(medicationResource),
  ...consultationHandlers,
  ...examHandlers,
  ...healthReportHandlers,
];
