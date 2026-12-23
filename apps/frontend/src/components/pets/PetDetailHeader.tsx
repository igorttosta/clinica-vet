"use client";

import type { ReactNode } from "react";
import NextLink from "next/link";
import Box from "@mui/material/Box";
import Chip from "@mui/material/Chip";
import MuiLink from "@mui/material/Link";
import Paper from "@mui/material/Paper";
import Typography from "@mui/material/Typography";
import type { PetProfile } from "shared-types";
import { DetailLines } from "@/components/pets/record/RecordCard";
import { formatAge, formatDate } from "@/lib/format";
import {
  microchipRenewalDate,
  neuteredLabel,
  petAvatarProps,
  sexLabel,
  speciesAndBreed,
} from "@/lib/pets";
import { PetAvatar } from "./PetAvatar";

interface Props {
  pet: PetProfile;
  // Tutor, quando a clínica olha o pet; `ownerHref` só para quem abre o cadastro do tutor.
  owner?: { name: string; href?: string };
  actions?: ReactNode;
}

// Cabeçalho da página de detalhe do pet: identificação, cadastro e dados do microchip.
export function PetDetailHeader({ pet, owner, actions }: Props) {
  const chips = [
    sexLabel(pet.sex),
    formatAge(pet.birthDate, pet.approximateBirthDate),
    neuteredLabel(pet),
  ].filter((label): label is string => !!label);

  const renewal = microchipRenewalDate(pet);

  return (
    <Paper variant="outlined" className="p-3 sm:p-4">
      <Box className="flex flex-wrap items-center gap-3 sm:gap-4">
        <PetAvatar {...petAvatarProps(pet)} size={72} />
        {/* Base de 12rem: no celular o botão de ação desce para a linha de baixo em vez de espremer o nome. */}
        <Box sx={{ minWidth: 0, flex: "1 1 12rem" }}>
          <Typography variant="h4" component="h1" sx={{ fontSize: { xs: "1.5rem", sm: "2.125rem" } }}>
            {pet.name}
          </Typography>
          <Typography color="text.secondary">{speciesAndBreed(pet)}</Typography>
          <Box className="mt-1 flex flex-wrap gap-1">
            {!pet.active && <Chip label="Inativo" size="small" color="warning" />}
            {chips.map((label) => (
              <Chip key={label} label={label} size="small" variant="outlined" />
            ))}
          </Box>
        </Box>
        {actions}
      </Box>

      <Box className="mt-3 grid gap-x-8 gap-y-1 sm:grid-cols-2">
        <DetailLines
          items={[
            {
              label: "Tutor",
              value:
                owner &&
                (owner.href ? (
                  <MuiLink component={NextLink} href={owner.href} underline="hover">
                    {owner.name}
                  </MuiLink>
                ) : (
                  owner.name
                )),
            },
            { label: "Código do pet", value: pet.publicCode },
            {
              label: "Nascimento",
              value: pet.birthDate && `${formatDate(pet.birthDate)}${pet.approximateBirthDate ? " (aproximado)" : ""}`,
            },
            { label: "Pelagem/cor", value: pet.color },
            { label: "Data da castração", value: pet.neuteredDate && formatDate(pet.neuteredDate) },
            { label: "Observações", value: pet.notes },
          ]}
        />
        {pet.microchip && (
          <DetailLines
            items={[
              { label: "Microchip", value: pet.microchip },
              {
                label: "Implantado em",
                value: pet.microchipImplantDate && formatDate(pet.microchipImplantDate),
              },
              { label: "Local do implante", value: pet.microchipLocation },
              { label: "Fabricante/marca", value: pet.microchipBrand },
              {
                label: "Duração do chip",
                value:
                  pet.microchipDurationYears &&
                  `${pet.microchipDurationYears} ${pet.microchipDurationYears === 1 ? "ano" : "anos"}`,
              },
              { label: "Nova implantação prevista", value: renewal && formatDate(renewal) },
            ]}
          />
        )}
      </Box>
    </Paper>
  );
}
