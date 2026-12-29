import type { Address, ClinicProfile } from "shared-types";

// Diferente do resto dos dados de teste, a identidade fica guardada no navegador: senão o
// nome e o logo escolhidos sumiriam a cada recarregamento.
const STORAGE_KEY = "clinica-vet-mock-identity";

const noAddress: Address = {
  zipCode: null,
  street: null,
  number: null,
  complement: null,
  neighborhood: null,
  city: null,
  state: null,
};

const EMPTY_CLINIC: ClinicProfile = {
  name: "",
  tagline: null,
  about: null,
  cnpj: null,
  phone: null,
  whatsapp: null,
  email: null,
  instagram: null,
  facebook: null,
  address: noAddress,
  logoUrl: null,
  coverUrl: null,
};

// Clínica de exemplo (fictícia).
const DEMO_CLINIC: ClinicProfile = {
  ...EMPTY_CLINIC,
  name: "Clínica Veterinária Exemplo",
  tagline: "Cuidado completo para o seu pet",
  about:
    "Atendimento clínico, vacinação, exames e banho e tosa em um só lugar, com o histórico do seu pet sempre à mão.",
  phone: "1133334444",
  whatsapp: "11955500000",
  email: "contato@example.com",
  instagram: "clinicaexemplo",
  address: {
    zipCode: "01001000",
    street: "Rua das Acácias",
    number: "123",
    complement: null,
    neighborhood: "Centro",
    city: "São Paulo",
    state: "SP",
  },
};

interface StoredClinic {
  configured: boolean;
  profile: ClinicProfile;
}

function load(): StoredClinic {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) return JSON.parse(stored) as StoredClinic;
  } catch {
    // sem armazenamento (ou renderizando no servidor): vale o exemplo
  }
  return { configured: true, profile: { ...DEMO_CLINIC } };
}

export const mockClinic = load();

export function saveMockClinic() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(mockClinic));
  } catch {
    // armazenamento cheio ou bloqueado: a mudança vale até recarregar
  }
}

// Ferramentas de teste. Recarregam a página para o mock recomeçar do estado escolhido.
export function simulateFreshInstall() {
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({ configured: false, profile: EMPTY_CLINIC } satisfies StoredClinic)
  );
  // Recarga de propósito: o mock precisa recomeçar do zero.
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination
  location.assign("/instalacao");
}

export function restoreDemoClinic() {
  localStorage.removeItem(STORAGE_KEY);
  // Recarga de propósito: o mock precisa recomeçar do zero.
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination
  location.assign("/");
}
