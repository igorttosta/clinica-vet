"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import Alert from "@mui/material/Alert";
import type { AuthUser } from "shared-types";
import { ConfirmWithPasswordDialog } from "@/components/common/ConfirmWithPasswordDialog";
import { usersApi } from "@/lib/api/users";
import { upcomingWarning } from "@/lib/professionals";

interface Props {
  open: boolean;
  user: AuthUser | null;
  upcomingAppointments: number;
  onClose: () => void;
}

// Desativa ou reativa o acesso de um funcionário, conforme a situação atual dele.
export function StaffStatusDialog({ open, user, upcomingAppointments, onClose }: Props) {
  const queryClient = useQueryClient();
  const update = useMutation({
    mutationFn: (password: string) =>
      usersApi.updateStatus(user!.id, {
        status: user!.accountStatus === "INATIVO" ? "ATIVO" : "INATIVO",
        confirmPassword: password,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["users"] });
      queryClient.invalidateQueries({ queryKey: ["professionals"] });
      close();
    },
  });

  function close() {
    onClose();
    update.reset();
  }

  const reactivating = user?.accountStatus === "INATIVO";

  return (
    <ConfirmWithPasswordDialog
      open={open}
      title={reactivating ? "Reativar acesso" : "Desativar acesso"}
      description={
        reactivating
          ? `${user?.name} volta a entrar no sistema.`
          : `${user?.name} deixa de entrar no sistema e de receber agendamentos. O histórico é mantido.`
      }
      confirmLabel={reactivating ? "Reativar" : "Desativar"}
      isPending={update.isPending}
      errorMessage={update.error?.message}
      onConfirm={(password) => update.mutate(password)}
      onClose={close}
    >
      {!reactivating && user && upcomingAppointments > 0 && (
        <Alert severity="warning">{upcomingWarning(user.name, upcomingAppointments)}</Alert>
      )}
    </ConfirmWithPasswordDialog>
  );
}
