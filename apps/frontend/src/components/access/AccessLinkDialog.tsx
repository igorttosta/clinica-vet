"use client";

import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import Typography from "@mui/material/Typography";
import type { AuthUser } from "shared-types";
import { SendAccessLink } from "./SendAccessLink";

interface Props {
  user: AuthUser | null; // null = fechado
  onClose: () => void;
}

export function AccessLinkDialog({ user, onClose }: Props) {
  const pending = user?.accountStatus === "PENDENTE_ATIVACAO";

  return (
    <Dialog open={!!user} onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle>Link de acesso</DialogTitle>
      {user && (
        <DialogContent>
          <Typography sx={{ mb: 2 }}>
            {pending
              ? `${user.name} ainda não tem senha. Envie o link para criar uma.`
              : `Envie um link para ${user.name} criar uma nova senha.`}
          </Typography>
          {/* key: trocar de pessoa zera o "enviado". */}
          <SendAccessLink key={user.id} user={user} />
        </DialogContent>
      )}
      <DialogActions>
        <Button onClick={onClose}>Fechar</Button>
      </DialogActions>
    </Dialog>
  );
}
