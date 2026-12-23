import type { PetProfile, PetSex } from "shared-types";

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
