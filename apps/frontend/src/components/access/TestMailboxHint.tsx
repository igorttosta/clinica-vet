import Link from "next/link";
import Typography from "@mui/material/Typography";

// Só aparece com os dados de teste (mock): não há e-mail nem WhatsApp de verdade.
export function TestMailboxHint() {
  if (process.env.NEXT_PUBLIC_USE_MOCKS === "false") return null;

  return (
    <Typography variant="caption" color="text.secondary" component="p">
      Ambiente de teste, sem envio de verdade.{" "}
      <Link href="/teste/mensagens" className="font-medium underline">
        Ver mensagens enviadas
      </Link>
    </Typography>
  );
}
