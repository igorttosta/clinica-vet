import Box from "@mui/material/Box";
import type { PetProfile } from "shared-types";
import { petAvatarProps } from "@/lib/pets";
import { PetAvatar } from "./PetAvatar";

// Coluna "Nome" das tabelas de pets: miniatura + nome.
export function PetNameCell({ pet }: { pet: PetProfile }) {
  return (
    <Box className="flex items-center gap-2">
      <PetAvatar {...petAvatarProps(pet)} size={32} />
      <span>{pet.name}</span>
    </Box>
  );
}
