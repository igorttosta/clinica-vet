import type {
  Consultation,
  ExamType,
  Medication,
  PetAllergy,
  PetCondition,
  PetExam,
  PetMedication,
  PetVaccine,
  PetWeight,
  Vaccine,
  VeterinarianRef,
} from "shared-types";
import { makeSamplePdf, saveFileContent } from "../files";
import { mockCredentials } from "./credentials";
import { mockProfessionals } from "./professionals";

// ── Datas relativas a hoje ───────────────────────────────────────────────────
// Assim "vacina atrasada" e "retorno próximo" continuam fazendo sentido em qualquer dia.

function dateFromToday(offsetDays: number): string {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
  return date.toLocaleDateString("sv"); // YYYY-MM-DD no fuso local
}

const daysAgo = (days: number) => dateFromToday(-days);
const inDays = (days: number) => dateFromToday(days);

function instantDaysAgo(days: number, time: string): string {
  const [hours, minutes] = time.split(":").map(Number);
  const date = new Date();
  date.setDate(date.getDate() - days);
  date.setHours(hours, minutes, 0, 0);
  return date.toISOString();
}

function instantMinutesAgo(minutes: number): string {
  return new Date(Date.now() - minutes * 60_000).toISOString();
}

// ── Veterinários ─────────────────────────────────────────────────────────────

export function veterinarianRef(professionalId: string): VeterinarianRef | undefined {
  const professional = mockProfessionals.find((p) => p.id === professionalId);
  const user = professional && mockCredentials.find((c) => c.id === professional.userId);
  if (!professional || !user || professional.type !== "VETERINARIO") return undefined;
  return { id: professional.id, name: user.name, crmv: professional.crmv };
}

const VET = "prof-0001";
const vet = veterinarianRef(VET)!;

// ── Catálogos ────────────────────────────────────────────────────────────────

export const mockVaccines: Vaccine[] = [
  { id: "vac-v10", name: "V10 (polivalente canina)", speciesId: "sp-cao", defaultManufacturer: "Zoetis", active: true },
  { id: "vac-giardia", name: "Giárdia", speciesId: "sp-cao", defaultManufacturer: "Zoetis", active: true },
  { id: "vac-gripe", name: "Gripe canina (tosse dos canis)", speciesId: "sp-cao", defaultManufacturer: "MSD Saúde Animal", active: true },
  { id: "vac-leish", name: "Leishmaniose", speciesId: "sp-cao", defaultManufacturer: "Ceva", active: true },
  { id: "vac-v4", name: "V4 (polivalente felina)", speciesId: "sp-gato", defaultManufacturer: "Zoetis", active: true },
  { id: "vac-v5", name: "V5 (polivalente felina)", speciesId: "sp-gato", defaultManufacturer: "Zoetis", active: true },
  { id: "vac-felv", name: "FeLV (leucemia felina)", speciesId: "sp-gato", defaultManufacturer: "Boehringer Ingelheim", active: true },
  { id: "vac-raiva", name: "Antirrábica", speciesId: null, defaultManufacturer: "Boehringer Ingelheim", active: true },
];

export const mockMedications: Medication[] = [
  { id: "med-amoxclav", name: "Amoxicilina + clavulanato", activeIngredient: "Amoxicilina + ácido clavulânico", presentation: "Comprimido", active: true },
  { id: "med-meloxicam", name: "Meloxicam", activeIngredient: "Meloxicam", presentation: "Comprimido / suspensão oral", active: true },
  { id: "med-omeprazol", name: "Omeprazol", activeIngredient: "Omeprazol", presentation: "Cápsula", active: true },
  { id: "med-dipirona", name: "Dipirona", activeIngredient: "Dipirona monoidratada", presentation: "Gotas / solução oral", active: true },
  { id: "med-ondansetrona", name: "Ondansetrona", activeIngredient: "Ondansetrona", presentation: "Comprimido", active: true },
  { id: "med-probiotico", name: "Probiótico oral", activeIngredient: null, presentation: "Sachê / pasta", active: true },
  { id: "med-benazepril", name: "Benazepril", activeIngredient: "Cloridrato de benazepril", presentation: "Comprimido", active: true },
  { id: "med-prednisolona", name: "Prednisolona", activeIngredient: "Prednisolona", presentation: "Comprimido", active: true },
  { id: "med-gabapentina", name: "Gabapentina", activeIngredient: "Gabapentina", presentation: "Cápsula", active: true },
  { id: "med-condroitina", name: "Suplemento articular", activeIngredient: "Condroitina + glicosamina", presentation: "Comprimido", active: true },
  { id: "med-vermifugo", name: "Vermífugo", activeIngredient: "Praziquantel + pirantel", presentation: "Comprimido", active: true },
  { id: "med-antipulgas", name: "Antipulgas e carrapatos", activeIngredient: null, presentation: "Comprimido / pipeta", active: true },
];

export const mockExamTypes: ExamType[] = [
  { id: "ex-hemograma", name: "Hemograma completo", description: null, active: true },
  { id: "ex-bioquimico", name: "Bioquímico (ureia e creatinina)", description: null, active: true },
  { id: "ex-urinalise", name: "Urinálise", description: null, active: true },
  { id: "ex-fezes", name: "Parasitológico de fezes", description: null, active: true },
  { id: "ex-usg", name: "Ultrassonografia abdominal", description: null, active: true },
  { id: "ex-raiox", name: "Radiografia", description: null, active: true },
  { id: "ex-ecg", name: "Eletrocardiograma", description: null, active: true },
  { id: "ex-eco", name: "Ecocardiograma", description: null, active: true },
  { id: "ex-teste-felv-fiv", name: "Teste rápido FIV/FeLV", description: null, active: true },
  { id: "ex-leish", name: "Teste de leishmaniose", description: null, active: true },
  { id: "ex-citologia", name: "Citologia", description: null, active: true },
  { id: "ex-histopatologico", name: "Histopatológico (biópsia)", description: null, active: true },
];

// ── Consultas e peso ─────────────────────────────────────────────────────────

export const mockConsultations: Consultation[] = [
  {
    id: "cons-0001",
    petId: "pet-0001",
    veterinarian: vet,
    consultedAt: instantDaysAgo(10, "10:30"),
    reason: "Vômito e falta de apetite há 2 dias",
    anamnesis:
      "A tutora relata que o Thor comeu um osso de boi no fim de semana. Sem diarreia. Bebendo água normalmente.",
    diagnosis: "Gastroenterite alimentar.",
    conduct: "Dieta leve por 5 dias, probiótico e hidratação. Retornar se o vômito persistir.",
    temperature: 38.9,
    heartRate: 110,
    respiratoryRate: 28,
    weightKg: 32.4,
    returnOn: inDays(4),
    status: "FINALIZADA",
    finalizedAt: instantDaysAgo(10, "11:10"),
    createdAt: instantDaysAgo(10, "10:30"),
    updatedAt: instantDaysAgo(10, "11:10"),
  },
  {
    id: "cons-0002",
    petId: "pet-0001",
    veterinarian: vet,
    consultedAt: instantDaysAgo(120, "15:00"),
    reason: "Claudicação do membro posterior direito",
    anamnesis: "Começou após brincadeira no parque. Piora ao se levantar.",
    diagnosis: "Distensão muscular. Suspeita de displasia coxofemoral leve.",
    conduct: "Repouso por 10 dias e anti-inflamatório. Radiografia de quadril solicitada.",
    temperature: 38.5,
    heartRate: 96,
    respiratoryRate: 24,
    weightKg: 31.9,
    returnOn: null,
    status: "FINALIZADA",
    finalizedAt: instantDaysAgo(120, "15:40"),
    createdAt: instantDaysAgo(120, "15:00"),
    updatedAt: instantDaysAgo(120, "15:40"),
  },
  {
    id: "cons-0003",
    petId: "pet-0002",
    veterinarian: vet,
    consultedAt: instantMinutesAgo(90),
    reason: "Perda de peso e aumento da sede",
    anamnesis: "Bebe muita água e urina fora da caixa há cerca de 3 semanas.",
    diagnosis: null,
    conduct: null,
    temperature: 38.3,
    heartRate: 180,
    respiratoryRate: 32,
    weightKg: 3.9,
    returnOn: null,
    status: "ABERTA",
    finalizedAt: null,
    createdAt: instantMinutesAgo(90),
    updatedAt: instantMinutesAgo(60),
  },
  {
    id: "cons-0004",
    petId: "pet-0002",
    veterinarian: vet,
    consultedAt: instantDaysAgo(60, "09:20"),
    reason: "Avaliação dos exames de sangue",
    anamnesis: "Gata mais quieta e comendo menos nas últimas semanas.",
    diagnosis: "Doença renal crônica (estágio 2).",
    conduct: "Dieta renal, benazepril uma vez ao dia e estímulo à ingestão de água. Reavaliar em 60 dias.",
    temperature: 38.4,
    heartRate: 170,
    respiratoryRate: 30,
    weightKg: 4.1,
    returnOn: inDays(3),
    status: "FINALIZADA",
    finalizedAt: instantDaysAgo(60, "10:00"),
    createdAt: instantDaysAgo(60, "09:20"),
    updatedAt: instantDaysAgo(60, "10:00"),
  },
  {
    id: "cons-0005",
    petId: "pet-0003",
    veterinarian: vet,
    consultedAt: instantDaysAgo(200, "14:10"),
    reason: "Consulta de rotina",
    anamnesis: null,
    diagnosis: "Paciente saudável.",
    conduct: "Manter vacinação e vermifugação em dia.",
    temperature: 38.6,
    heartRate: 100,
    respiratoryRate: 22,
    weightKg: 14.2,
    returnOn: null,
    status: "FINALIZADA",
    finalizedAt: instantDaysAgo(200, "14:35"),
    createdAt: instantDaysAgo(200, "14:10"),
    updatedAt: instantDaysAgo(200, "14:35"),
  },
];

function weight(
  id: string,
  petId: string,
  daysBack: number,
  weightKg: number,
  consultationId: string | null = null
): PetWeight {
  const at = instantDaysAgo(daysBack, "12:00");
  return { id, petId, consultationId, weightKg, measuredOn: daysAgo(daysBack), createdAt: at };
}

export const mockWeights: PetWeight[] = [
  weight("wgt-0001", "pet-0001", 700, 28.9),
  weight("wgt-0002", "pet-0001", 500, 30.1),
  weight("wgt-0003", "pet-0001", 340, 31.0),
  weight("wgt-0004", "pet-0001", 200, 31.8),
  weight("wgt-0005", "pet-0001", 120, 31.9, "cons-0002"),
  weight("wgt-0006", "pet-0001", 10, 32.4, "cons-0001"),
  weight("wgt-0007", "pet-0002", 400, 4.6),
  weight("wgt-0008", "pet-0002", 200, 4.4),
  weight("wgt-0009", "pet-0002", 60, 4.1, "cons-0004"),
  weight("wgt-0010", "pet-0002", 0, 3.9, "cons-0003"),
  weight("wgt-0011", "pet-0003", 200, 14.2, "cons-0005"),
];

// ── Alergias e condições ─────────────────────────────────────────────────────

export const mockAllergies: PetAllergy[] = [
  {
    id: "alg-0001",
    petId: "pet-0001",
    description: "Proteína de frango",
    severity: "MODERADA",
    notes: "Causa coceira e otite. Evitar rações e petiscos com frango.",
    active: true,
    createdAt: instantDaysAgo(700, "10:00"),
    updatedAt: instantDaysAgo(700, "10:00"),
  },
  {
    id: "alg-0002",
    petId: "pet-0001",
    description: "Picada de pulga (DAPP)",
    severity: "LEVE",
    notes: "Sem crises desde o uso do antipulgas.",
    active: false,
    createdAt: instantDaysAgo(600, "10:00"),
    updatedAt: instantDaysAgo(300, "10:00"),
  },
];

export const mockConditions: PetCondition[] = [
  {
    id: "cnd-0001",
    petId: "pet-0001",
    description: "Displasia coxofemoral leve",
    diagnosedOn: daysAgo(118),
    notes: "Acompanhar com radiografia anual e manter o peso sob controle.",
    active: true,
    createdAt: instantDaysAgo(118, "16:00"),
    updatedAt: instantDaysAgo(118, "16:00"),
  },
  {
    id: "cnd-0002",
    petId: "pet-0001",
    description: "Otite externa recorrente",
    diagnosedOn: daysAgo(500),
    notes: null,
    active: false,
    createdAt: instantDaysAgo(500, "10:00"),
    updatedAt: instantDaysAgo(260, "10:00"),
  },
  {
    id: "cnd-0003",
    petId: "pet-0002",
    description: "Doença renal crônica (estágio 2)",
    diagnosedOn: daysAgo(60),
    notes: "Dieta renal. Controlar ureia e creatinina a cada 60 dias.",
    active: true,
    createdAt: instantDaysAgo(60, "10:00"),
    updatedAt: instantDaysAgo(60, "10:00"),
  },
];

// ── Vacinas ──────────────────────────────────────────────────────────────────

function vaccine(
  id: string,
  petId: string,
  vaccineId: string,
  appliedDaysAgo: number,
  fields: Partial<PetVaccine> = {}
): PetVaccine {
  const catalog = mockVaccines.find((v) => v.id === vaccineId)!;
  const at = instantDaysAgo(appliedDaysAgo, "11:00");
  return {
    id,
    petId,
    vaccine: { id: catalog.id, name: catalog.name },
    outsideClinic: false,
    veterinarian: vet,
    outsideProvider: null,
    confirmation: "CONFIRMADA",
    reviewedByName: null,
    rejectionReason: null,
    photos: [],
    appliedOn: daysAgo(appliedDaysAgo),
    nextDoseOn: null,
    doseNumber: null,
    batch: null,
    manufacturer: catalog.defaultManufacturer,
    batchExpiresOn: null,
    applicationSite: null,
    notes: null,
    createdAt: at,
    updatedAt: at,
    ...fields,
  };
}

export const mockPetVaccines: PetVaccine[] = [
  // Thor: V10 em dia (próxima dose em breve), antirrábica em dia, giárdia atrasada.
  vaccine("pv-0001", "pet-0001", "vac-v10", 710, {
    doseNumber: 2,
    nextDoseOn: daysAgo(345),
    batch: "L2301",
    applicationSite: "Subcutânea, região dorsal",
  }),
  vaccine("pv-0002", "pet-0001", "vac-v10", 345, {
    doseNumber: 3,
    nextDoseOn: inDays(20),
    batch: "L2455",
    batchExpiresOn: inDays(300),
    applicationSite: "Subcutânea, região dorsal",
  }),
  vaccine("pv-0003", "pet-0001", "vac-raiva", 200, {
    nextDoseOn: inDays(165),
    batch: "R8821",
    batchExpiresOn: inDays(400),
  }),
  vaccine("pv-0004", "pet-0001", "vac-giardia", 500, {
    outsideClinic: true,
    veterinarian: null,
    outsideProvider: "Clínica Pet Amigo",
    doseNumber: 2,
    nextDoseOn: daysAgo(135),
    batch: "G7714",
    manufacturer: "Zoetis",
    notes: "Registrada a partir da caderneta de vacinação do tutor.",
    reviewedByName: "Dr. Rafael Nunes",
  }),
  // Mimi: V4 atrasada, antirrábica em dia.
  vaccine("pv-0005", "pet-0002", "vac-v4", 420, {
    doseNumber: 3,
    nextDoseOn: daysAgo(55),
    batch: "F1190",
  }),
  vaccine("pv-0006", "pet-0002", "vac-raiva", 300, {
    nextDoseOn: inDays(65),
    batch: "R8790",
  }),
  // Enviada pela tutora à recepção: aguarda o veterinário confirmar.
  vaccine("pv-0009", "pet-0002", "vac-felv", 150, {
    outsideClinic: true,
    veterinarian: null,
    outsideProvider: "Clínica Pet Amigo",
    confirmation: "PENDENTE",
    doseNumber: 1,
    nextDoseOn: inDays(215),
    batch: "B3302",
    notes: "Caderneta enviada pela tutora.",
    photos: [
      sampleRecordFile(
        "file-0004",
        "selo-vacina-felv.pdf",
        "Juliana Prado",
        1,
        "Comprovante de vacina - Mimi",
        ["Documento de exemplo (dados ficticios).", "FeLV - lote B3302 - Clinica Pet Amigo."]
      ),
    ],
  }),
  // Bob
  vaccine("pv-0007", "pet-0003", "vac-v10", 180, {
    doseNumber: 3,
    nextDoseOn: inDays(185),
    batch: "L2460",
  }),
  vaccine("pv-0008", "pet-0003", "vac-raiva", 180, { nextDoseOn: inDays(185), batch: "R8830" }),
];

// ── Medicamentos ─────────────────────────────────────────────────────────────

function medication(
  id: string,
  petId: string,
  medicationId: string,
  startedDaysAgo: number,
  fields: Partial<PetMedication> = {}
): PetMedication {
  const catalog = mockMedications.find((m) => m.id === medicationId)!;
  const at = instantDaysAgo(startedDaysAgo, "11:30");
  return {
    id,
    petId,
    medication: { id: catalog.id, name: catalog.name },
    veterinarian: vet,
    dosage: null,
    frequency: null,
    route: null,
    startedOn: daysAgo(startedDaysAgo),
    endedOn: null,
    instructions: null,
    createdAt: at,
    updatedAt: at,
    ...fields,
  };
}

export const mockPetMedications: PetMedication[] = [
  medication("pm-0001", "pet-0001", "med-probiotico", 10, {
    dosage: "1 sachê",
    frequency: "1 vez ao dia",
    route: "Via oral",
    endedOn: daysAgo(5),
    instructions: "Misturar na ração úmida.",
  }),
  medication("pm-0002", "pet-0001", "med-meloxicam", 120, {
    dosage: "0,1 mg/kg",
    frequency: "A cada 24 horas",
    route: "Via oral",
    endedOn: daysAgo(110),
    instructions: "Dar sempre após a refeição.",
  }),
  medication("pm-0003", "pet-0001", "med-condroitina", 118, {
    dosage: "1 comprimido",
    frequency: "1 vez ao dia",
    route: "Via oral",
    instructions: "Uso contínuo. Reavaliar com o veterinário a cada 6 meses.",
  }),
  medication("pm-0004", "pet-0002", "med-benazepril", 60, {
    dosage: "0,5 mg/kg",
    frequency: "1 vez ao dia",
    route: "Via oral",
    instructions: "Dar sempre no mesmo horário, com um pouco de ração úmida.",
  }),
];

// ── Exames ───────────────────────────────────────────────────────────────────

function sampleRecordFile(
  fileId: string,
  originalName: string,
  uploadedByName: string,
  uploadedDaysAgo: number,
  title: string,
  lines: string[]
) {
  const bytes = makeSamplePdf(title, lines);
  saveFileContent(fileId, { mimeType: "application/pdf", bytes });
  return {
    id: fileId,
    originalName,
    mimeType: "application/pdf",
    sizeBytes: bytes.byteLength,
    uploadedByName,
    uploadedAt: instantDaysAgo(uploadedDaysAgo, "16:20"),
  };
}

function sampleFile(
  fileId: string,
  examId: string,
  originalName: string,
  uploadedDaysAgo: number,
  title: string,
  lines: string[]
) {
  return {
    examId,
    ...sampleRecordFile(fileId, originalName, vet.name, uploadedDaysAgo, title, lines),
  };
}

function exam(
  id: string,
  petId: string,
  examTypeId: string,
  createdDaysAgo: number,
  fields: Partial<PetExam> = {}
): PetExam {
  const type = mockExamTypes.find((t) => t.id === examTypeId)!;
  const at = instantDaysAgo(createdDaysAgo, "11:45");
  return {
    id,
    petId,
    examType: { id: type.id, name: type.name },
    veterinarian: vet,
    requestedOn: daysAgo(createdDaysAgo),
    performedOn: null,
    laboratory: null,
    resultText: null,
    notes: null,
    status: "SOLICITADO",
    sharedWithOwner: false,
    files: [],
    createdAt: at,
    updatedAt: at,
    ...fields,
  };
}

export const mockPetExams: PetExam[] = [
  exam("exam-0001", "pet-0001", "ex-hemograma", 11, {
    status: "REALIZADO",
    performedOn: daysAgo(10),
    laboratory: "LabVet Diagnósticos",
    resultText:
      "Leve leucocitose, compatível com quadro inflamatório. Demais parâmetros dentro da referência.",
    sharedWithOwner: true,
    files: [
      sampleFile("file-0001", "exam-0001", "hemograma-thor.pdf", 10, "Hemograma completo - Thor", [
        "Documento de exemplo (dados ficticios).",
        "Leucocitos: levemente aumentados.",
        "Demais parametros dentro da referencia.",
      ]),
    ],
  }),
  exam("exam-0002", "pet-0001", "ex-usg", 10, {
    notes: "Realizar apenas se o vômito persistir.",
  }),
  exam("exam-0003", "pet-0001", "ex-raiox", 120, {
    status: "REALIZADO",
    performedOn: daysAgo(118),
    laboratory: "Setor de imagem da clínica",
    resultText:
      "Sem sinais de displasia grave. Leve remodelação do acetábulo à direita, compatível com displasia leve.",
    files: [
      sampleFile("file-0002", "exam-0003", "radiografia-quadril.pdf", 118, "Radiografia de quadril - Thor", [
        "Documento de exemplo (dados ficticios).",
        "Leve remodelacao do acetabulo a direita.",
      ]),
    ],
  }),
  exam("exam-0004", "pet-0002", "ex-bioquimico", 62, {
    status: "REALIZADO",
    performedOn: daysAgo(61),
    laboratory: "LabVet Diagnósticos",
    resultText: "Creatinina e ureia acima da referência, compatíveis com doença renal crônica.",
    sharedWithOwner: true,
    files: [
      sampleFile("file-0003", "exam-0004", "bioquimico-mimi.pdf", 61, "Bioquimico - Mimi", [
        "Documento de exemplo (dados ficticios).",
        "Creatinina e ureia acima da referencia.",
      ]),
    ],
  }),
  exam("exam-0005", "pet-0002", "ex-urinalise", 0, {
    notes: "Coleta por cistocentese, se possível.",
  }),
];

// Os próximos ids de registros criados no mock não colidem com os de exemplo.
export function newId(prefix: string) {
  return `${prefix}-${crypto.randomUUID()}`;
}
