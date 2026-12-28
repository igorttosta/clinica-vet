"use client";

import { useMutation } from "@tanstack/react-query";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";
import EmailOutlinedIcon from "@mui/icons-material/EmailOutlined";
import WhatsAppIcon from "@mui/icons-material/WhatsApp";
import type { AccessLinkChannel, AuthUser } from "shared-types";
import { usersApi } from "@/lib/api/users";
import { formatPhone } from "@/lib/masks";

// Envia o link direto para o contato cadastrado. Quem clica nunca vê o link.
export function SendAccessLink({ user }: { user: AuthUser }) {
  const send = useMutation({
    mutationFn: (channel: AccessLinkChannel) => usersApi.sendAccessLink(user.id, { channel }),
  });
  const sending = (channel: AccessLinkChannel) => send.isPending && send.variables === channel;

  return (
    <Box className="flex flex-col gap-2">
      <Box className="flex flex-wrap gap-2">
        <Button
          variant="outlined"
          startIcon={<EmailOutlinedIcon />}
          loading={sending("EMAIL")}
          disabled={send.isPending}
          onClick={() => send.mutate("EMAIL")}
        >
          Enviar por e-mail
        </Button>
        <Button
          variant="outlined"
          startIcon={<WhatsAppIcon />}
          loading={sending("WHATSAPP")}
          disabled={send.isPending || !user.phone}
          onClick={() => send.mutate("WHATSAPP")}
        >
          Enviar por WhatsApp
        </Button>
      </Box>

      {!user.phone && (
        <Typography variant="caption" color="text.secondary">
          Sem telefone cadastrado: só dá para enviar por e-mail.
        </Typography>
      )}

      {send.isSuccess && (
        <Alert severity="success">
          Link enviado para{" "}
          {send.data.channel === "WHATSAPP"
            ? `o WhatsApp ${formatPhone(send.data.sentTo)}`
            : send.data.sentTo}
          . Vale por 24 horas.
        </Alert>
      )}

      {send.isError && <Alert severity="error">{send.error.message}</Alert>}
    </Box>
  );
}
