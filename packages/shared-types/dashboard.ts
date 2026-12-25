// Painel da equipe. Cada bloco tem sua rota, liberada conforme o perfil.

export interface OwnerContact {
  petId: string;
  petName: string;
  ownerName: string;
  ownerPhone: string | null;
}

// ── Quem avisar (recepção e admin) ───────────────────────────────────────────

export interface VaccineReminder extends OwnerContact {
  id: string; // registro da vacina
  vaccineName: string;
  dueOn: string; // próxima dose (YYYY-MM-DD)
  scheduledFor: string | null; // vacinação já marcada: não precisa ligar
}

export interface ReturnReminder extends OwnerContact {
  id: string; // consulta que pediu o retorno
  reason: string;
  returnOn: string;
  veterinarianName: string;
  scheduledFor: string | null; // consulta já marcada
}

export interface DashboardReminders {
  vaccines: VaccineReminder[];
  returns: ReturnReminder[];
}

// ── Pendências clínicas (veterinário e admin) ────────────────────────────────

export interface OpenConsultation {
  id: string;
  petId: string;
  petName: string;
  veterinarianName: string;
  consultedAt: string;
  reason: string;
}

export interface PendingExam {
  id: string;
  petId: string;
  petName: string;
  examName: string;
  stage: "SEM_RESULTADO" | "NAO_LIBERADO";
  since: string; // pedido em (sem resultado) ou realizado em (não liberado)
}

export interface DashboardClinical {
  openConsultations: OpenConsultation[];
  exams: PendingExam[];
}

// ── Números do mês (admin) ───────────────────────────────────────────────────

export interface MonthTotals {
  completed: number;
  noShows: number;
  cancellations: number;
  newClients: number;
  newPets: number;
}

export interface DashboardMonth {
  month: string; // YYYY-MM
  totals: MonthTotals;
  previous: MonthTotals;
  byService: { serviceId: string; serviceName: string; count: number }[]; // só concluídos
}
