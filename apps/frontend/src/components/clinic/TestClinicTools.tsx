"use client";

import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import { restoreDemoClinic, simulateFreshInstall } from "@/mocks/data/clinic";
import { useAuthStore } from "@/store/authStore";

// Só com os dados de teste: permite ver a instalação sem montar um sistema novo.
export function TestClinicTools() {
  const logout = useAuthStore((s) => s.logout);

  if (process.env.NEXT_PUBLIC_USE_MOCKS === "false") return null;

  return (
    <Box className="flex flex-wrap gap-2">
      <Button
        size="small"
        color="inherit"
        onClick={() => {
          logout();
          simulateFreshInstall();
        }}
      >
        Simular instalação nova
      </Button>
      <Button size="small" color="inherit" onClick={restoreDemoClinic}>
        Voltar à clínica de exemplo
      </Button>
    </Box>
  );
}
