import Avatar from "@mui/material/Avatar";
import Badge from "@mui/material/Badge";
import { useTheme } from "@mui/material/styles";
import FemaleIcon from "@mui/icons-material/Female";
import MaleIcon from "@mui/icons-material/Male";
import PetsIcon from "@mui/icons-material/Pets";
import type { PetSex } from "shared-types";
import { speciesKind } from "@/lib/pets";
import { PetIllustration } from "./PetIllustration";

interface Props {
  name: string;
  photoUrl?: string | null;
  speciesName?: string;
  sex?: PetSex;
  size?: number;
}

// Cores só de enfeite: quem consulta o sexo pelo símbolo (e não pela cor) também enxerga.
const SEX_BADGE = {
  MACHO: { label: "Macho", color: "#2f6fb5", Icon: MaleIcon },
  FEMEA: { label: "Fêmea", color: "#c2447a", Icon: FemaleIcon },
} as const;

// Foto do pet; sem foto, ilustração da espécie. O símbolo ♂/♀ fica no canto.
export function PetAvatar({ name, photoUrl, speciesName, sex = "NAO_INFORMADO", size = 48 }: Props) {
  const theme = useTheme();
  const kind = speciesKind(speciesName);

  const avatar = (
    <Avatar
      src={photoUrl ?? undefined}
      alt={photoUrl ? `Foto de ${name}` : ""}
      sx={{ width: size, height: size, bgcolor: "primary.main", color: "common.white" }}
    >
      {kind === "outro" ? (
        <PetsIcon sx={{ fontSize: size * 0.58 }} />
      ) : (
        <PetIllustration kind={kind} featureColor={theme.palette.primary.main} size={size * 0.74} />
      )}
    </Avatar>
  );

  if (sex === "NAO_INFORMADO") return avatar;

  const { label, color, Icon } = SEX_BADGE[sex];
  const badgeSize = Math.max(16, Math.round(size * 0.36));

  return (
    <Badge
      overlap="circular"
      anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
      badgeContent={<Icon sx={{ fontSize: badgeSize * 0.78 }} />}
      slotProps={{ badge: { role: "img", "aria-label": label, title: label } }}
      sx={{
        "& .MuiBadge-badge": {
          width: badgeSize,
          height: badgeSize,
          minWidth: 0,
          padding: 0,
          borderRadius: "50%",
          bgcolor: "common.white",
          color,
          boxShadow: `0 0 0 2px ${theme.palette.background.paper}, 0 1px 3px rgba(0,0,0,0.25)`,
        },
      }}
    >
      {avatar}
    </Badge>
  );
}
