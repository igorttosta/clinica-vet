"use client";

import { useRouter } from "next/navigation";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import IconButton from "@mui/material/IconButton";
import Typography from "@mui/material/Typography";
import LogoutIcon from "@mui/icons-material/Logout";
import { ROLE_LABELS } from "@/lib/roles";
import { useAuthStore } from "@/store/authStore";

// Nome do usuário + botão de sair, compartilhado pelas barras do admin e do cliente.
// Em telas pequenas some o texto: fica só o ícone de sair (e o chip de perfil, se pedido).
export function SessionControls({ showRole = false }: { showRole?: boolean }) {
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const router = useRouter();

  if (!user) return null;

  const handleLogout = () => {
    logout();
    router.push("/login");
  };

  return (
    <Box sx={{ display: "flex", alignItems: "center", gap: { xs: 1, sm: 1.5 }, flexShrink: 0 }}>
      <Box sx={{ display: { xs: "none", sm: "block" }, textAlign: "right", lineHeight: 1.2 }}>
        <Typography variant="body2">{user.name}</Typography>
      </Box>
      {showRole && <Chip label={ROLE_LABELS[user.role]} size="small" color="secondary" />}
      <Button
        color="inherit"
        startIcon={<LogoutIcon />}
        onClick={handleLogout}
        sx={{ display: { xs: "none", sm: "inline-flex" } }}
      >
        Sair
      </Button>
      <IconButton
        color="inherit"
        onClick={handleLogout}
        aria-label="Sair"
        sx={{ display: { xs: "inline-flex", sm: "none" } }}
      >
        <LogoutIcon />
      </IconButton>
    </Box>
  );
}
