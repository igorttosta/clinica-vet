import NextLink from "next/link";
import Box from "@mui/material/Box";
import MuiLink from "@mui/material/Link";
import type { PetProfile } from "shared-types";
import { petAvatarProps } from "@/lib/pets";
import { PetAvatar } from "./PetAvatar";

// Coluna "Nome" das tabelas de pets: miniatura + nome (link para o prontuário, se houver).
export function PetNameCell({ pet, href }: { pet: PetProfile; href?: string }) {
  return (
    <Box className="flex items-center gap-2">
      <PetAvatar {...petAvatarProps(pet)} size={32} />
      {href ? (
        <MuiLink component={NextLink} href={href} underline="hover" color="inherit">
          {pet.name}
        </MuiLink>
      ) : (
        <span>{pet.name}</span>
      )}
    </Box>
  );
}
