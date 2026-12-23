import NextLink from "next/link";
import Button from "@mui/material/Button";
import AssignmentOutlinedIcon from "@mui/icons-material/AssignmentOutlined";

// Entrada visível para o prontuário do pet (consultas, vacinas, exames…).
export function PetRecordButton({ href, petName }: { href: string; petName: string }) {
  return (
    <Button
      component={NextLink}
      href={href}
      size="small"
      variant="outlined"
      startIcon={<AssignmentOutlinedIcon fontSize="small" />}
      aria-label={`Abrir o prontuário de ${petName}`}
      sx={{ whiteSpace: "nowrap" }}
    >
      Prontuário
    </Button>
  );
}
