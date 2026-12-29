"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useMutation } from "@tanstack/react-query";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Container from "@mui/material/Container";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { TestMailboxHint } from "@/components/access/TestMailboxHint";
import { authApi } from "@/lib/api/auth";
import { AuthBrand } from "@/components/clinic/AuthBrand";

export default function EsqueciSenhaPage() {
  const [email, setEmail] = useState("");
  const request = useMutation({ mutationFn: authApi.forgotPassword });

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    request.mutate({ email });
  };

  return (
    <Container maxWidth="xs" className="flex min-h-screen flex-col justify-center gap-6 py-12">
      <AuthBrand />
      <Box>
        <Typography variant="h5" component="h1" gutterBottom>
          Esqueci minha senha
        </Typography>
        <Typography color="text.secondary">
          Informe o e-mail da conta. Vale também para quem foi cadastrado pela clínica e ainda
          não criou a senha.
        </Typography>
      </Box>

      {request.isSuccess ? (
        <Box className="flex flex-col gap-3">
          <Alert severity="success">{request.data.message}</Alert>
          <TestMailboxHint />
        </Box>
      ) : (
        <Box component="form" onSubmit={handleSubmit} className="flex flex-col gap-4">
          <TextField
            label="E-mail"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            fullWidth
          />
          {request.isError && <Alert severity="error">{request.error.message}</Alert>}
          <Button type="submit" variant="contained" size="large" loading={request.isPending}>
            Enviar link
          </Button>
        </Box>
      )}

      <Typography variant="body2" color="text.secondary">
        <Link href="/login" className="font-medium underline">
          Voltar para o login
        </Link>
      </Typography>
    </Container>
  );
}
