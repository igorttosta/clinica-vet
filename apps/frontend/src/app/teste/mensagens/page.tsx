"use client";

import NextLink from "next/link";
import { notFound } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import CircularProgress from "@mui/material/CircularProgress";
import Container from "@mui/material/Container";
import Paper from "@mui/material/Paper";
import Typography from "@mui/material/Typography";
import { useClinic } from "@/hooks/useClinic";
import { apiClient } from "@/lib/api/base";
import { formatPhone } from "@/lib/masks";
import type { SentMessage } from "@/mocks/data/accessLinks";

// Só existe com os dados de teste: faz o papel da caixa de entrada de quem recebe o link.
// No sistema real não há esta tela, e ninguém da clínica vê o link.
export default function MensagensDeTestePage() {
  if (process.env.NEXT_PUBLIC_USE_MOCKS === "false") notFound();

  const clinic = useClinic();
  const messages = useQuery({
    queryKey: ["dev-messages"],
    queryFn: () => apiClient.get<SentMessage[]>("/dev/messages"),
    gcTime: 0,
  });

  return (
    <Container maxWidth="sm" className="flex flex-col gap-4 py-8">
      <Box>
        <Typography variant="h5" component="h1" gutterBottom>
          Mensagens de teste
        </Typography>
        <Typography color="text.secondary">
          O que teria chegado por e-mail ou WhatsApp. Recarregar a página apaga tudo.
        </Typography>
      </Box>

      {messages.isPending && (
        <Box className="flex justify-center py-8">
          <CircularProgress />
        </Box>
      )}

      {messages.data?.length === 0 && (
        <Typography color="text.secondary">Nenhuma mensagem enviada ainda.</Typography>
      )}

      {messages.data?.map((message) => (
        <Paper key={message.id} variant="outlined" className="flex flex-col gap-2 p-4">
          <Typography variant="caption" color="text.secondary">
            {message.channel === "WHATSAPP"
              ? `WhatsApp para ${formatPhone(message.to)}`
              : `E-mail para ${message.to}`}{" "}
            · {new Date(message.sentAt).toLocaleTimeString("pt-BR", { timeStyle: "short" })}
          </Typography>
          <Typography>
            {message.name},{" "}
            {message.purpose === "PRIMEIRO_ACESSO"
              ? `sua conta na ${clinic.data?.name ?? "clínica"} foi criada. Crie sua senha pelo link (vale 24 horas).`
              : "recebemos um pedido de nova senha. O link vale 24 horas."}
          </Typography>
          <Box>
            <Button
              component={NextLink}
              href={`/definir-senha?token=${message.token}`}
              variant="outlined"
              size="small"
            >
              Abrir o link
            </Button>
          </Box>
        </Paper>
      ))}

      <Button component={NextLink} href="/login">
        Voltar para o login
      </Button>
    </Container>
  );
}
