import type { Appointment, AppointmentStatus, ClientWarning } from "shared-types";
import { toDateOnly } from "@/lib/appointments";
import { localTime, MINUTE } from "@/lib/availability";

// Exemplos sempre nos próximos dias úteis, para a agenda não nascer vazia.
function weekday(offset: number): string {
  const date = new Date();
  let remaining = offset;
  while (date.getDay() === 0 || date.getDay() === 6 || remaining-- > 0) {
    date.setDate(date.getDate() + 1);
  }
  return toDateOnly(date);
}

function seed(
  id: string,
  [day, time, minutes]: [string, string, number],
  data: Pick<Appointment, "clientId" | "petId" | "serviceId" | "professionalId" | "status"> &
    Partial<Appointment>
): Appointment {
  const start = localTime(day, time);
  const createdAt = new Date().toISOString();
  return {
    id,
    box: null,
    origin: "RECEPCAO",
    clientNotes: null,
    startsAt: new Date(start).toISOString(),
    endsAt: new Date(start + minutes * MINUTE).toISOString(),
    notes: null,
    cancellationReason: null,
    cancelledAt: null,
    warned: false,
    createdAt,
    updatedAt: createdAt,
    ...data,
  };
}

// Dia útil "count" dias úteis atrás, para o histórico.
function pastWeekday(count: number): string {
  const date = new Date();
  let remaining = count;
  while (remaining > 0) {
    date.setDate(date.getDate() - 1);
    if (date.getDay() !== 0 && date.getDay() !== 6) remaining--;
  }
  return toDateOnly(date);
}

// [dias úteis atrás, hora, serviço, pet, status (padrão: concluído)]
type Past = [number, string, keyof typeof PAST_SERVICES, keyof typeof PAST_PETS, AppointmentStatus?];

const PAST_SERVICES = {
  consulta: { serviceId: "srv-consulta", professionalId: "prof-0001", minutes: 30, box: null },
  vacina: { serviceId: "srv-vacina", professionalId: "prof-0001", minutes: 15, box: null },
  banho: { serviceId: "srv-banho", professionalId: "prof-0002", minutes: 60, box: 1 },
  tosa: { serviceId: "srv-tosa", professionalId: "prof-0003", minutes: 90, box: 2 },
  banhoTosa: { serviceId: "srv-banho-tosa", professionalId: "prof-0003", minutes: 120, box: 2 },
};

const PAST_PETS = {
  thor: { petId: "pet-0001", clientId: "cli-0001" },
  mimi: { petId: "pet-0002", clientId: "cli-0001" },
  bob: { petId: "pet-0003", clientId: "cli-0002" },
};

// Cerca de dois meses de atendimentos, para o painel ter números do mês.
const PAST: Past[] = [
  [1, "09:00", "banho", "thor"],
  [1, "14:00", "consulta", "bob"],
  [2, "10:00", "banhoTosa", "bob"],
  [3, "09:30", "vacina", "mimi", "NAO_COMPARECEU"],
  [4, "11:00", "banho", "bob"],
  [6, "15:00", "consulta", "thor"],
  [8, "09:00", "tosa", "thor"],
  [9, "10:30", "banho", "mimi", "CANCELADO"],
  [11, "14:00", "vacina", "bob"],
  [12, "09:00", "banho", "thor"],
  [14, "16:00", "consulta", "mimi"],
  [15, "10:00", "banho", "bob"],
  [20, "09:00", "banho", "thor"],
  [22, "14:30", "consulta", "bob"],
  [23, "10:00", "banhoTosa", "thor"],
  [25, "11:00", "vacina", "mimi"],
  [27, "09:00", "banho", "bob", "CANCELADO"],
  [28, "15:00", "tosa", "bob"],
  [30, "10:00", "consulta", "thor", "NAO_COMPARECEU"],
  [33, "09:30", "banho", "thor"],
  [35, "14:00", "consulta", "mimi"],
];

const history: Appointment[] = PAST.map(([daysBack, time, service, pet, status = "CONCLUIDO"], i) => {
  const { minutes, ...data } = PAST_SERVICES[service];
  const day = pastWeekday(daysBack);
  const cancelled = status === "CANCELADO";
  return seed(`apt-hist-${i + 1}`, [day, time, minutes], {
    ...data,
    ...PAST_PETS[pet],
    status,
    cancellationReason: cancelled ? "Imprevisto do tutor" : null,
    cancelledAt: cancelled ? new Date(localTime(pastWeekday(daysBack + 1), time)).toISOString() : null,
  });
});

const first = weekday(0);
const second = weekday(1);
const third = weekday(2);

export const mockAppointments: Appointment[] = [
  ...history,
  seed("apt-0001", [first, "09:00", 30], {
    clientId: "cli-0001",
    petId: "pet-0001",
    serviceId: "srv-consulta",
    professionalId: "prof-0001",
    status: "CONFIRMADO",
  }),
  seed("apt-0002", [first, "10:00", 60], {
    clientId: "cli-0002",
    petId: "pet-0003",
    serviceId: "srv-banho",
    professionalId: "prof-0002",
    status: "PENDENTE",
    box: 1,
    notes: "Não gosta de secador.",
  }),
  seed("apt-0003", [first, "14:00", 30], {
    clientId: "cli-0001",
    petId: "pet-0002",
    serviceId: "srv-consulta",
    professionalId: "prof-0001",
    status: "PENDENTE",
  }),
  seed("apt-0004", [second, "09:30", 15], {
    clientId: "cli-0002",
    petId: "pet-0003",
    serviceId: "srv-vacina",
    professionalId: "prof-0001",
    status: "PENDENTE",
  }),
  seed("apt-0005", [third, "10:00", 60], {
    clientId: "cli-0001",
    petId: "pet-0001",
    serviceId: "srv-banho",
    professionalId: "prof-0002",
    status: "PENDENTE",
    box: 1,
    origin: "SITE",
    clientNotes: "Ele tem medo de barulho.",
  }),
];

// "consumed": já entrou num bloqueio, não conta para o próximo.
export const mockWarnings: (ClientWarning & { clientId: string; consumed: boolean })[] = [];

// clientId -> sem marcar pelo site até (ISO)
export const mockBookingBlocks: Record<string, string> = {};
