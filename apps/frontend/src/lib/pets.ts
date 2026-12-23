import type { Pet, PetProfile, PetSex } from "shared-types";

export function sexLabel(sex: PetSex): string | null {
  if (sex === "MACHO") return "Macho";
  if (sex === "FEMEA") return "Fêmea";
  return null;
}

export function neuteredLabel(pet: Pick<PetProfile, "neutered" | "sex">): string | null {
  if (pet.neutered === null) return null;
  const female = pet.sex === "FEMEA";
  if (pet.neutered) return female ? "Castrada" : "Castrado";
  return female ? "Não castrada" : "Não castrado";
}

export function speciesAndBreed(pet: PetProfile): string {
  return [pet.species.name, pet.breed?.name].filter(Boolean).join(" · ");
}

export type SpeciesKind = "cao" | "gato" | "ave" | "roedor" | "reptil" | "outro";

// Qual ilustração usar quando o pet não tem foto. Vai pelo nome da espécie
// (sem acento/maiúscula); o que não for reconhecido cai em "outro" (patinha).
export function speciesKind(speciesName: string | undefined): SpeciesKind {
  const name = (speciesName ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

  if (["cao", "cachorro", "cachorra"].includes(name)) return "cao";
  if (["gato", "gata"].includes(name)) return "gato";
  if (["ave", "passaro"].includes(name)) return "ave";
  if (name === "roedor") return "roedor";
  if (name === "reptil") return "reptil";
  return "outro";
}

// Props do PetAvatar a partir de um pet já carregado.
export function petAvatarProps(pet: PetProfile) {
  return {
    name: pet.name,
    photoUrl: pet.photoUrl,
    speciesName: pet.species.name,
    sex: pet.sex,
  };
}

// "2021-05-20" + 25 anos -> "2046-05-20" (sem passar pelo fuso horário).
export function addYears(dateOnly: string, years: number): string {
  const [year, month, day] = dateOnly.slice(0, 10).split("-").map(Number);
  return new Date(Date.UTC(year + years, month - 1, day)).toISOString().slice(0, 10);
}

// Quando o chip deve ser reimplantado: implantação + duração. Só dá para calcular
// com os dois dados preenchidos.
export function microchipRenewalDate(
  pet: Pick<Pet, "microchipImplantDate" | "microchipDurationYears">
): string | null {
  if (!pet.microchipImplantDate || !pet.microchipDurationYears) return null;
  return addYears(pet.microchipImplantDate, pet.microchipDurationYears);
}
