import type { Appointment, ClientWarning } from "shared-types";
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

const first = weekday(0);
const second = weekday(1);
const third = weekday(2);

export const mockAppointments: Appointment[] = [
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
