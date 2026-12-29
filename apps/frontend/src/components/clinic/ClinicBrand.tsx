"use client";

import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { useClinic } from "@/hooks/useClinic";

// Logo e nome da clínica, para os cabeçalhos. Enquanto carrega, só guarda o lugar.
export function ClinicBrand() {
  const { data } = useClinic();

  return (
    <Box sx={{ display: "flex", alignItems: "center", gap: 1, minWidth: 0, minHeight: 36 }}>
      {data?.logoUrl && (
        <Box
          component="img"
          src={data.logoUrl}
          alt=""
          // Fundo branco: o logo precisa aparecer também sobre a barra colorida.
          sx={{
            height: 36,
            maxWidth: 96,
            flexShrink: 0,
            objectFit: "contain",
            bgcolor: "common.white",
            borderRadius: 1,
            p: 0.25,
          }}
        />
      )}
      <Typography
        variant="h6"
        component="span"
        // Nome comprido ocupa até duas linhas antes de ser cortado (celular).
        sx={{
          fontWeight: 700,
          fontSize: { xs: "0.95rem", sm: "1.25rem" },
          lineHeight: 1.2,
          display: "-webkit-box",
          WebkitBoxOrient: "vertical",
          WebkitLineClamp: 2,
          overflow: "hidden",
        }}
      >
        {data?.name}
      </Typography>
    </Box>
  );
}
