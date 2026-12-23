export type PetSex = "MACHO" | "FEMEA" | "NAO_INFORMADO";

export interface Species {
  id: string;
  name: string;
}

export interface Breed {
  id: string;
  speciesId: string;
  name: string;
}

export interface Pet {
  id: string;
  clientId: string;
  petNumber: number;
  publicCode: string; // CPF do tutor + "-" + número do pet
  name: string;
  speciesId: string;
  breedId: string | null;
  sex: PetSex;
  birthDate: string | null;
  approximateBirthDate: boolean;
  color: string | null;
  neutered: boolean | null;
  neuteredDate: string | null; // só faz sentido quando neutered === true
  // Ter microchip = ter o número. Os demais dados só existem junto com ele.
  microchip: string | null;
  microchipImplantDate: string | null;
  microchipLocation: string | null; // onde o chip foi implantado
  microchipBrand: string | null; // fabricante/marca
  microchipDurationYears: number | null; // duração até a nova implantação
  photoUrl: string | null; // enviada pela clínica ou pelo tutor; sem foto = avatar da espécie
  notes: string | null;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

// Pet com espécie e raça já resolvidas (a API real devolve assim, via include).
export interface PetProfile extends Pet {
  species: Species;
  breed: Breed | null;
}

// Pet na listagem geral da clínica: traz o tutor para exibir/abrir o cadastro dele.
export interface PetOwner {
  clientId: string;
  name: string;
}

export interface PetListItem extends PetProfile {
  owner: PetOwner;
}

// Campos que a clínica preenche ao cadastrar um pet.
// petNumber, publicCode e clientId são definidos pelo sistema/rota.
export interface CreatePetInput {
  name: string;
  speciesId: string;
  breedId: string | null;
  sex: PetSex;
  birthDate: string | null;
  approximateBirthDate: boolean;
  color: string | null;
  neutered: boolean | null;
  neuteredDate: string | null;
  microchip: string | null;
  microchipImplantDate: string | null;
  microchipLocation: string | null;
  microchipBrand: string | null;
  microchipDurationYears: number | null;
  notes: string | null;
}

// A foto não vai no JSON: é enviada à parte (multipart) em /pets/:id/photo.
export interface UpdatePetInput extends CreatePetInput {
  active: boolean;
}
