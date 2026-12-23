import type { ReactNode } from "react";
import NextLink from "next/link";
import Box from "@mui/material/Box";
import Chip from "@mui/material/Chip";
import MuiLink from "@mui/material/Link";
import Paper from "@mui/material/Paper";
import Typography from "@mui/material/Typography";
import type { PetProfile } from "shared-types";
import { formatAge, formatDate } from "@/lib/format";
import { neuteredLabel, petAvatarProps, sexLabel, speciesAndBreed } from "@/lib/pets";
import { PetAvatar } from "./PetAvatar";
import { PetRecordButton } from "./PetRecordButton";

interface Props {
  pet: PetProfile;
  // Botões da equipe (ex.: editar). Na área do cliente fica vazio.
  actions?: ReactNode;
  // Tutor, nas listagens da clínica. Na área do cliente (só pets dele) fica vazio.
  owner?: ReactNode;
  // Botões de foto no rodapé (na área do tutor). Na clínica a foto é trocada na edição.
  photoActions?: ReactNode;
  // Página de detalhe (prontuário) do pet: o cartão inteiro vira clicável e ganha o botão "Prontuário".
  href?: string;
}

// Itens que continuam clicáveis por cima do cartão inteiro clicável.
const above = { position: "relative", zIndex: 1 } as const;

export function PetCard({ pet, actions, owner, photoActions, href }: Props) {
  const chips = [
    sexLabel(pet.sex),
    formatAge(pet.birthDate, pet.approximateBirthDate),
    neuteredLabel(pet),
  ].filter((label): label is string => !!label);

  return (
    <Paper
      variant="outlined"
      className="flex h-full flex-col gap-3 p-4"
      sx={{
        position: "relative",
        opacity: pet.active ? 1 : 0.7,
        ...(href && { cursor: "pointer", "&:hover": { borderColor: "primary.main" } }),
      }}
    >
      <Box className="flex items-center gap-3">
        <PetAvatar {...petAvatarProps(pet)} size={56} />
        <Box className="min-w-0 flex-1">
          <Typography variant="h6" component="h3" noWrap>
            {href ? (
              // O ::after estica o link por cima do cartão todo: clicar em qualquer ponto abre o prontuário.
              <MuiLink
                component={NextLink}
                href={href}
                color="inherit"
                underline="hover"
                sx={{ "&::after": { content: '""', position: "absolute", inset: 0 } }}
              >
                {pet.name}
              </MuiLink>
            ) : (
              pet.name
            )}
          </Typography>
          <Typography variant="body2" color="text.secondary" noWrap>
            {speciesAndBreed(pet)}
          </Typography>
        </Box>
        {actions && <Box sx={above}>{actions}</Box>}
      </Box>

      <Box className="flex flex-wrap gap-1">
        {!pet.active && <Chip label="Inativo" size="small" color="warning" />}
        {chips.map((label) => (
          <Chip key={label} label={label} size="small" variant="outlined" />
        ))}
      </Box>

      <Box className="mt-auto">
        {owner && (
          <Typography variant="caption" color="text.secondary" component="div">
            Tutor: <Box component="span" sx={above}>{owner}</Box>
          </Typography>
        )}
        {pet.color && (
          <Typography variant="caption" color="text.secondary" component="div">
            Pelagem/cor: {pet.color}
          </Typography>
        )}
        {pet.neuteredDate && (
          <Typography variant="caption" color="text.secondary" component="div">
            Data da castração: {formatDate(pet.neuteredDate)}
          </Typography>
        )}
        {pet.microchip && (
          <Typography variant="caption" color="text.secondary" component="div">
            Microchip: {pet.microchip}
            {pet.microchipImplantDate && ` · implantado em ${formatDate(pet.microchipImplantDate)}`}
          </Typography>
        )}
        <Typography variant="caption" color="text.secondary" component="div">
          Código do pet: {pet.publicCode}
        </Typography>
      </Box>

      {href && (
        <Box sx={{ ...above, alignSelf: "flex-start" }}>
          <PetRecordButton href={href} petName={pet.name} />
        </Box>
      )}

      {photoActions && <Box sx={above}>{photoActions}</Box>}
    </Paper>
  );
}
