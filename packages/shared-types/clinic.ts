import type { DayHours, Service } from "./agenda";
import type { Address } from "./auth";

// Identidade da clínica, preenchida na instalação. Alimenta a página inicial, os
// cabeçalhos, o título da aba e o PDF do histórico: nada disso é fixo no código.
export interface ClinicProfileInput {
  name: string;
  tagline: string | null; // frase de destaque da página inicial
  about: string | null;
  cnpj: string | null; // só números
  phone: string | null; // recepção
  whatsapp: string | null;
  email: string | null;
  instagram: string | null; // usuário, sem @
  facebook: string | null;
  address: Address;
}

export interface ClinicProfile extends ClinicProfileInput {
  logoUrl: string | null;
  coverUrl: string | null; // foto da fachada ou do ambiente
}

export type ClinicImageKind = "logo" | "cover";

// O que qualquer visitante pode ver, sem login.
export interface PublicClinic extends ClinicProfile {
  configured: boolean; // false = ainda falta a instalação
  openingHours: DayHours[];
  services: Pick<Service, "id" | "name" | "type" | "description">[];
}

// Instalação: os dados da clínica e o primeiro administrador. Só funciona uma vez.
export interface SetupInput {
  clinic: ClinicProfileInput;
  admin: {
    name: string;
    cpf: string;
    email: string;
    phone: string;
    password: string;
  };
}
