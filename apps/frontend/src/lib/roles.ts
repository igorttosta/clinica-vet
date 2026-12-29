import type { Role } from "shared-types";

// Nome do perfil como aparece na tela.
export const ROLE_LABELS: Record<Role, string> = {
  ADMIN: "Administrador",
  ATENDENTE: "Recepção",
  VETERINARIO: "Veterinário",
  BANHO_TOSA: "Banho e tosa",
  CLIENTE: "Cliente",
};

export const ROLES = Object.keys(ROLE_LABELS) as Role[];
