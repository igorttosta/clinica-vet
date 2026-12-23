import Avatar from "@mui/material/Avatar";
import Box from "@mui/material/Box";
import Chip from "@mui/material/Chip";
import Paper from "@mui/material/Paper";
import Typography from "@mui/material/Typography";
import PetsIcon from "@mui/icons-material/Pets";
import type { PetProfile, PetSex } from "shared-types";
import { formatAge } from "@/lib/format";

function sexLabel(sex: PetSex): string | null {
  if (sex === "MACHO") return "Macho";
  if (sex === "FEMEA") return "Fêmea";
  return null;
}

function neuteredLabel(pet: PetProfile): string | null {
  if (pet.neutered === null) return null;
  const female = pet.sex === "FEMEA";
  if (pet.neutered) return female ? "Castrada" : "Castrado";
  return female ? "Não castrada" : "Não castrado";
}

export function PetCard({ pet }: { pet: PetProfile }) {
  const chips = [
    sexLabel(pet.sex),
    formatAge(pet.birthDate, pet.approximateBirthDate),
    neuteredLabel(pet),
  ].filter((label): label is string => !!label);

  return (
    <Paper variant="outlined" className="flex h-full flex-col gap-3 p-4">
      <Box className="flex items-center gap-3">
        <Avatar src={pet.photoUrl ?? undefined} sx={{ bgcolor: "primary.main", width: 48, height: 48 }}>
          <PetsIcon />
        </Avatar>
        <Box className="min-w-0">
          <Typography variant="h6" component="h3" noWrap>
            {pet.name}
          </Typography>
          <Typography variant="body2" color="text.secondary" noWrap>
            {[pet.species.name, pet.breed?.name].filter(Boolean).join(" · ")}
          </Typography>
        </Box>
      </Box>

      <Box className="flex flex-wrap gap-1">
        {chips.map((label) => (
          <Chip key={label} label={label} size="small" variant="outlined" />
        ))}
      </Box>

      <Box className="mt-auto">
        {pet.color && (
          <Typography variant="caption" color="text.secondary" component="div">
            Pelagem/cor: {pet.color}
          </Typography>
        )}
        <Typography variant="caption" color="text.secondary" component="div">
          Código do pet: {pet.publicCode}
        </Typography>
      </Box>
    </Paper>
  );
}
