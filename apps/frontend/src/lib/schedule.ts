import type { DayHours, ProfessionalType, ServiceType } from "shared-types";

// Regras dos horários, usadas pelos formulários e pelo servidor de mentira.

export const WEEKDAY_NAMES = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];
const WEEKDAY_SHORT = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
export const WEEKDAY_ORDER = [1, 2, 3, 4, 5, 6, 0]; // a semana começa na segunda

export const SERVICE_TYPES: Record<
  ServiceType,
  { label: string; professionalTypes: ProfessionalType[]; requiresBox: boolean }
> = {
  // Sugestões ao cadastrar; o administrador pode mudar em cada serviço.
  CONSULTA: { label: "Consulta", professionalTypes: ["VETERINARIO"], requiresBox: false },
  VACINACAO: { label: "Vacinação", professionalTypes: ["VETERINARIO"], requiresBox: false },
  BANHO: { label: "Banho", professionalTypes: ["BANHISTA", "TOSADOR"], requiresBox: true },
  TOSA: { label: "Tosa", professionalTypes: ["TOSADOR"], requiresBox: true },
  OUTRO: { label: "Outro", professionalTypes: [], requiresBox: false },
};

export const PROFESSIONAL_TYPE_LABELS: Record<ProfessionalType, string> = {
  VETERINARIO: "Veterinário",
  BANHISTA: "Banhista",
  TOSADOR: "Tosador",
};

const isTime = (value: string | null | undefined): value is string =>
  !!value && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);

// Os horários "HH:mm" se comparam como texto.
export function dayHoursError(day: DayHours): string | null {
  if (!day.open) return null;
  if (!isTime(day.start) || !isTime(day.end)) return "Informe o início e o fim.";
  if (day.start >= day.end) return "O fim deve ser depois do início.";
  if (!day.breakStart && !day.breakEnd) return null;
  if (!isTime(day.breakStart) || !isTime(day.breakEnd)) {
    return "Preencha o início e o fim do intervalo, ou deixe os dois vazios.";
  }
  if (!(day.start < day.breakStart && day.breakStart < day.breakEnd && day.breakEnd < day.end)) {
    return "O intervalo deve ficar dentro do horário.";
  }
  return null;
}

// Horário do profissional que passa do funcionamento da clínica.
export function outsideClinicHours(day: DayHours, clinicDay: DayHours | undefined): boolean {
  if (!day.open) return false;
  if (!clinicDay?.open) return true;
  return day.start < clinicDay.start || day.end > clinicDay.end;
}

const hoursText = (day: DayHours) =>
  `${day.start}–${day.end}` +
  (day.breakStart && day.breakEnd ? ` (intervalo ${day.breakStart}–${day.breakEnd})` : "");

// "Seg a Sex 08:00–18:00 · Sáb 08:00–12:00"
export function summarizeWeek(days: DayHours[]): string {
  const groups: { first: number; last: number; text: string }[] = [];
  let previousText: string | null = null;

  for (const weekday of WEEKDAY_ORDER) {
    const day = days.find((d) => d.weekday === weekday);
    const text = day?.open ? hoursText(day) : null;
    if (text) {
      if (text === previousText) groups[groups.length - 1].last = weekday;
      else groups.push({ first: weekday, last: weekday, text });
    }
    previousText = text;
  }

  return groups
    .map(({ first, last, text }) => {
      const label =
        first === last ? WEEKDAY_SHORT[first] : `${WEEKDAY_SHORT[first]} a ${WEEKDAY_SHORT[last]}`;
      return `${label} ${text}`;
    })
    .join(" · ");
}
