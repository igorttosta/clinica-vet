import type { Professional, ProfessionalType, Role } from "shared-types";

export const mockProfessionals: Professional[] = [
  {
    id: "prof-0001",
    userId: "u-vet-0001",
    type: "VETERINARIO",
    crmv: "SP-12345",
    active: true,
    createdAt: "2025-06-01T09:00:00Z",
    updatedAt: "2025-06-01T09:00:00Z",
  },
  {
    id: "prof-0002",
    userId: "u-banhotosa-0001",
    type: "BANHISTA",
    crmv: null,
    active: true,
    createdAt: "2025-06-01T09:00:00Z",
    updatedAt: "2025-06-01T09:00:00Z",
  },
  {
    id: "prof-0003",
    userId: "u-banhotosa-0002",
    type: "TOSADOR",
    crmv: null,
    active: true,
    createdAt: "2025-06-01T09:00:00Z",
    updatedAt: "2026-04-10T09:00:00Z",
  },
];

const isVet = (type: ProfessionalType) => type === "VETERINARIO";

// Deixa o cadastro profissional de acordo com o perfil da pessoa. O que ela deixou de
// exercer não é apagado (o histórico aponta para ele), só fica inativo.
export function syncProfessional(
  userId: string,
  role: Role,
  data: { crmv?: string; groomerType?: "BANHISTA" | "TOSADOR" }
) {
  const type: ProfessionalType | null =
    role === "VETERINARIO" ? "VETERINARIO" : role === "BANHO_TOSA" ? data.groomerType! : null;
  const now = new Date().toISOString();
  const current = type
    ? mockProfessionals.find((p) => p.userId === userId && isVet(p.type) === isVet(type))
    : undefined;

  for (const other of mockProfessionals) {
    if (other.userId === userId && other !== current && other.active) {
      other.active = false;
      other.updatedAt = now;
    }
  }
  if (!type) return;

  const crmv = type === "VETERINARIO" ? data.crmv! : null;
  if (current) {
    Object.assign(current, { type, crmv, active: true, updatedAt: now });
  } else {
    mockProfessionals.push({
      id: crypto.randomUUID(),
      userId,
      type,
      crmv,
      active: true,
      createdAt: now,
      updatedAt: now,
    });
  }
}
