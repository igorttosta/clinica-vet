import type { Role } from "shared-types";

export const ADMIN_AREA_ROLES: Role[] = [
  "ADMIN",
  "VETERINARIO",
  "ATENDENTE",
  "BANHO_TOSA",
];

export function canAccessAdminArea(role: Role | undefined): boolean {
  return !!role && ADMIN_AREA_ROLES.includes(role);
}

// Quem pode abrir a lista geral de pets (somente leitura para VETERINARIO).
export const PET_VIEWER_ROLES: Role[] = ["ADMIN", "ATENDENTE", "VETERINARIO"];

// Quem cadastra/edita pets e abre o cadastro do tutor.
export const PET_EDITOR_ROLES: Role[] = ["ADMIN", "ATENDENTE"];

export function canEditPets(role: Role | undefined): boolean {
  return !!role && PET_EDITOR_ROLES.includes(role);
}
