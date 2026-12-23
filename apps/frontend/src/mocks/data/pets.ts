import type { Breed, Pet, PetProfile, Species } from "shared-types";

export const mockSpecies: Species[] = [
  { id: "sp-cao", name: "Cão" },
  { id: "sp-gato", name: "Gato" },
  { id: "sp-ave", name: "Ave" },
  { id: "sp-roedor", name: "Roedor" },
  { id: "sp-reptil", name: "Réptil" },
  { id: "sp-outro", name: "Outro" },
];

export const mockBreeds: Breed[] = [
  { id: "br-golden", speciesId: "sp-cao", name: "Golden Retriever" },
  { id: "br-beagle", speciesId: "sp-cao", name: "Beagle" },
  { id: "br-labrador", speciesId: "sp-cao", name: "Labrador" },
  { id: "br-poodle", speciesId: "sp-cao", name: "Poodle" },
  { id: "br-srd-cao", speciesId: "sp-cao", name: "Sem raça definida" },
  { id: "br-siames", speciesId: "sp-gato", name: "Siamês" },
  { id: "br-persa", speciesId: "sp-gato", name: "Persa" },
  { id: "br-srd-gato", speciesId: "sp-gato", name: "Sem raça definida" },
];

// publicCode = CPF do tutor + "-" + número do pet.
// nextPetNumber de cada cliente (data/clients.ts) é o próximo número livre.
export const mockPets: Pet[] = [
  {
    id: "pet-0001",
    clientId: "cli-0001",
    petNumber: 1,
    publicCode: "11122233344-1",
    name: "Thor",
    speciesId: "sp-cao",
    breedId: "br-golden",
    sex: "MACHO",
    birthDate: "2021-03-14",
    approximateBirthDate: false,
    color: "Dourado",
    neutered: true,
    microchip: "985112003456789",
    photoUrl: null,
    notes: "Alérgico a frango.",
    active: true,
    createdAt: "2026-02-10T13:30:00Z",
    updatedAt: "2026-02-10T13:30:00Z",
  },
  {
    id: "pet-0002",
    clientId: "cli-0001",
    petNumber: 2,
    publicCode: "11122233344-2",
    name: "Mimi",
    speciesId: "sp-gato",
    breedId: "br-srd-gato",
    sex: "FEMEA",
    birthDate: "2019-08-01",
    approximateBirthDate: true,
    color: "Rajado",
    neutered: true,
    microchip: null,
    photoUrl: null,
    notes: null,
    active: true,
    createdAt: "2026-02-10T13:40:00Z",
    updatedAt: "2026-02-10T13:40:00Z",
  },
  {
    id: "pet-0003",
    clientId: "cli-0002",
    petNumber: 1,
    publicCode: "22233344455-1",
    name: "Bob",
    speciesId: "sp-cao",
    breedId: "br-beagle",
    sex: "MACHO",
    birthDate: "2020-11-20",
    approximateBirthDate: false,
    color: "Tricolor",
    neutered: false,
    microchip: null,
    photoUrl: null,
    notes: null,
    active: true,
    createdAt: "2026-01-22T11:00:00Z",
    updatedAt: "2026-01-22T11:00:00Z",
  },
  {
    id: "pet-0004",
    clientId: "cli-0004",
    petNumber: 1,
    publicCode: "44455566677-1",
    name: "Luna",
    speciesId: "sp-gato",
    breedId: "br-siames",
    sex: "FEMEA",
    birthDate: "2023-05-09",
    approximateBirthDate: false,
    color: "Creme",
    neutered: false,
    microchip: null,
    photoUrl: null,
    notes: null,
    active: true,
    createdAt: "2025-09-14T17:00:00Z",
    updatedAt: "2025-09-14T17:00:00Z",
  },
];

export function toPetProfile(pet: Pet): PetProfile | undefined {
  const species = mockSpecies.find((s) => s.id === pet.speciesId);
  if (!species) return undefined;
  const breed = mockBreeds.find((b) => b.id === pet.breedId) ?? null;
  return { ...pet, species, breed };
}
