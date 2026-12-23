"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Paper from "@mui/material/Paper";
import Typography from "@mui/material/Typography";
import { ConfirmWithPasswordDialog } from "@/components/common/ConfirmWithPasswordDialog";
import { useInactivateMyAccount } from "@/hooks/useInactivateMyAccount";
import { useAuthStore } from "@/store/authStore";

// Só para CLIENTE: é a inativação "voluntária", que o próprio cliente desfaz no login.
export function InactivateAccountCard() {
  const [open, setOpen] = useState(false);
  const inactivate = useInactivateMyAccount();
  const logout = useAuthStore((s) => s.logout);
  const router = useRouter();

  const handleConfirm = (password: string) => {
    inactivate.mutate(
      { password },
      {
        onSuccess: () => {
          logout();
          router.replace("/login");
        },
      }
    );
  };

  const handleOpen = () => {
    inactivate.reset();
    setOpen(true);
  };

  return (
    <Paper variant="outlined" className="p-4 sm:p-6" sx={{ borderColor: "error.light" }}>
      <Typography variant="h6" component="h2" sx={{ mb: 0.5 }}>
        Inativar minha conta
      </Typography>
      <Typography color="text.secondary" sx={{ mb: 2 }}>
        Você deixa de acessar o sistema, mas seus dados e os dos seus pets ficam
        guardados. Para voltar, basta entrar de novo com seu e-mail e senha e
        reativar a conta.
      </Typography>

      <Box>
        <Button color="error" variant="outlined" onClick={handleOpen}>
          Inativar conta
        </Button>
      </Box>

      <ConfirmWithPasswordDialog
        open={open}
        title="Inativar sua conta?"
        description="Você será desconectado agora. Confirme com a sua senha para continuar."
        confirmLabel="Inativar conta"
        isPending={inactivate.isPending}
        errorMessage={
          inactivate.isError && inactivate.error instanceof Error
            ? inactivate.error.message
            : null
        }
        onConfirm={handleConfirm}
        onClose={() => setOpen(false)}
      />
    </Paper>
  );
}
