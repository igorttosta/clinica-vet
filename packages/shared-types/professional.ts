import type { AuthUser } from "./auth";

export type ProfessionalType = "VETERINARIO" | "BANHISTA" | "TOSADOR";

export interface Professional {
  id: string;
  userId: string;
  type: ProfessionalType;
  crmv: string | null;
  // false = a pessoa mudou de função: o cadastro fica só para o histórico.
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ProfessionalProfile extends Professional {
  user: AuthUser;
  // Atendimentos marcados daqui para a frente e ainda não encerrados.
  upcomingAppointments: number;
}

export interface UpdateProfessionalInput {
  crmv?: string; // veterinário
  type?: "BANHISTA" | "TOSADOR"; // banho e tosa
}
