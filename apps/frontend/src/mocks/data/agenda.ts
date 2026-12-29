import type {
  ClinicSettings,
  DayHours,
  ProfessionalSchedule,
  ScheduleBlock,
  Service,
} from "shared-types";

function week(
  workdays: number[],
  start: string,
  end: string,
  lunch: [string, string] | null,
  saturday?: [string, string]
): DayHours[] {
  return [0, 1, 2, 3, 4, 5, 6].map((weekday) => {
    const half = weekday === 6 && saturday;
    return {
      weekday,
      open: workdays.includes(weekday),
      start: half ? saturday[0] : start,
      end: half ? saturday[1] : end,
      breakStart: half || !lunch ? null : lunch[0],
      breakEnd: half || !lunch ? null : lunch[1],
    };
  });
}

export const mockClinicSettings: ClinicSettings = {
  openingHours: week([1, 2, 3, 4, 5, 6], "08:00", "18:00", null, ["08:00", "12:00"]),
  boxCount: 3,
  confirmationNoticeMinutes: 60,
  cancellationNoticeMinutes: 60,
  warningLimit: 3,
  blockDays: 30,
  onlineMinAdvanceMinutes: 120,
  onlineMaxAdvanceDays: 60,
};

export const mockServices: Service[] = [
  { id: "srv-consulta", name: "Consulta", type: "CONSULTA", description: "Atendimento clínico completo com nossos veterinários.", durationMinutes: 30, professionalTypes: ["VETERINARIO"], requiresBox: false, onlineBooking: true, active: true },
  { id: "srv-vacina", name: "Vacinação", type: "VACINACAO", description: "Carteira de vacinação digital, sempre disponível para você.", durationMinutes: 15, professionalTypes: ["VETERINARIO"], requiresBox: false, onlineBooking: true, active: true },
  { id: "srv-banho", name: "Banho", type: "BANHO", description: "Banho com produtos adequados para cada tipo de pelo.", durationMinutes: 60, professionalTypes: ["BANHISTA", "TOSADOR"], requiresBox: true, onlineBooking: true, active: true },
  { id: "srv-tosa", name: "Tosa", type: "TOSA", description: "Tosa higiênica ou na máquina e tesoura, como você preferir.", durationMinutes: 90, professionalTypes: ["TOSADOR"], requiresBox: true, onlineBooking: true, active: true },
  { id: "srv-banho-tosa", name: "Banho e tosa", type: "TOSA", description: "O cuidado completo em um só horário.", durationMinutes: 120, professionalTypes: ["TOSADOR"], requiresBox: true, onlineBooking: true, active: true },
];

export const mockSchedules: ProfessionalSchedule[] = [
  { professionalId: "prof-0001", days: week([1, 2, 3, 4, 5], "08:00", "17:00", ["12:00", "13:00"]) },
  { professionalId: "prof-0002", days: week([1, 2, 3, 4, 5, 6], "08:00", "17:00", ["12:00", "13:00"], ["08:00", "12:00"]) },
  { professionalId: "prof-0003", days: week([2, 3, 4, 5, 6], "09:00", "18:00", ["13:00", "14:00"], ["08:00", "12:00"]) },
];

// Datas relativas a hoje, para os exemplos continuarem no futuro.
function instant(daysAhead: number, time: string): string {
  const [hours, minutes] = time.split(":").map(Number);
  const date = new Date();
  date.setDate(date.getDate() + daysAhead);
  date.setHours(hours, minutes, 0, 0);
  return date.toISOString();
}

export const mockBlocks: ScheduleBlock[] = [
  {
    id: "blk-0001",
    professionalId: "prof-0001",
    professionalName: "Dr. Rafael Nunes",
    startsAt: instant(5, "14:00"),
    endsAt: instant(5, "17:00"),
    reason: "Curso de atualização",
  },
  {
    id: "blk-0002",
    professionalId: null,
    professionalName: null,
    startsAt: instant(12, "00:00"),
    endsAt: instant(12, "23:59"),
    reason: "Dedetização",
  },
];
