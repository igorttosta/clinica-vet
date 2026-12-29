import Paper from "@mui/material/Paper";
import Typography from "@mui/material/Typography";
import type { AuthUser } from "shared-types";
import { SendAccessLink } from "@/components/access/SendAccessLink";

export function AccessPanel({ user }: { user: AuthUser }) {
  if (user.accountStatus === "INATIVO") return null;

  return (
    <Paper variant="outlined" className="mb-6 p-4 sm:p-6">
      <Typography variant="subtitle1" component="h2" sx={{ fontWeight: 600 }}>
        Acesso à conta
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
        {user.accountStatus === "PENDENTE_ATIVACAO"
          ? "Ainda sem senha. Envie o link para o cliente criar a senha."
          : "Esqueceu a senha? Envie um link para criar uma nova."}
      </Typography>
      {/* key: trocar de cliente zera o "enviado". */}
      <SendAccessLink key={user.id} user={user} />
    </Paper>
  );
}
