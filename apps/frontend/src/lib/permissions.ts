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

// Prontuário: a equipe clínica e o atendente consultam; só ADMIN e VETERINARIO registram
// (atendente não altera registro clínico). BANHO_TOSA não acessa o prontuário.
export const CLINICAL_EDITOR_ROLES: Role[] = ["ADMIN", "VETERINARIO"];

export function canEditClinical(role: Role | undefined): boolean {
  return !!role && CLINICAL_EDITOR_ROLES.includes(role);
}

// A recepção registra vacina aplicada fora da clínica; ela fica aguardando o veterinário.
export function canRegisterOutsideVaccineOnly(role: Role | undefined): boolean {
  return role === "ATENDENTE";
}
