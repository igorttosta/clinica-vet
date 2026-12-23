"use client";

import type { PetProfile } from "shared-types";
import { useMyPetPhoto } from "@/hooks/useMyPetPhoto";
import { PetPhotoActions } from "./PetPhotoActions";

// Botões de foto no cartão do tutor: aqui a foto é enviada na hora.
export function MyPetPhotoActions({ pet }: { pet: PetProfile }) {
  const { upload, remove } = useMyPetPhoto();

  return (
    <PetPhotoActions
      hasPhoto={!!pet.photoUrl}
      busy={upload.isPending || remove.isPending}
      onSelect={(file) => upload.mutateAsync({ petId: pet.id, file })}
      onRemove={() => remove.mutateAsync(pet.id)}
    />
  );
}
