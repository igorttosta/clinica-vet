import type { ProfessionalProfile } from "shared-types";

// Quem ainda atende: exerce a função e não teve o acesso desativado.
export const isAttending = (professional: ProfessionalProfile) =>
  professional.active && professional.user.accountStatus !== "INATIVO";

// Aviso de quem tem horários marcados e está para deixar de atender.
export function upcomingWarning(name: string, count: number): string {
  const what = count === 1 ? "1 atendimento marcado" : `${count} atendimentos marcados`;
  return `Há ${what} com ${name}. ${count === 1 ? "Ele continua" : "Eles continuam"} na agenda: remarque ou cancele.`;
}
