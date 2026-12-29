"use client";

import { Suspense, useState, type FormEvent } from "react";
import NextLink from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMutation, useQuery } from "@tanstack/react-query";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import CircularProgress from "@mui/material/CircularProgress";
import Container from "@mui/material/Container";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { authApi } from "@/lib/api/auth";
import { ApiError } from "@/lib/api/base";
import { MIN_PASSWORD_LENGTH, PASSWORD_TOO_SHORT } from "@/lib/password";
import { useAuthStore } from "@/store/authStore";
import { AuthBrand } from "@/components/clinic/AuthBrand";

// Destino do link enviado por e-mail ou WhatsApp (primeiro acesso e senha esquecida).
export default function DefinirSenhaPage() {
  return (
    <Container maxWidth="xs" className="flex min-h-screen flex-col justify-center gap-6 py-12">
      <AuthBrand />
      {/* useSearchParams exige Suspense no build. */}
      <Suspense fallback={<Loading />}>
        <DefinirSenha />
      </Suspense>
    </Container>
  );
}

const Loading = () => (
  <Box className="flex justify-center">
    <CircularProgress />
  </Box>
);

function DefinirSenha() {
  const token = useSearchParams().get("token") ?? "";
  const router = useRouter();
  const setSession = useAuthStore((s) => s.setSession);

  const link = useQuery({
    queryKey: ["access-link", token],
    queryFn: () => authApi.accessLink(token),
    enabled: !!token,
    staleTime: Infinity,
    gcTime: 0,
  });
  const save = useMutation({
    mutationFn: authApi.setPassword,
    onSuccess: ({ session }) => {
      if (!session) return;
      setSession(session.user, session.accessToken);
      router.push(session.user.role === "CLIENTE" ? "/minha-conta" : "/admin");
    },
  });

  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const errors = {
    password: password.length < MIN_PASSWORD_LENGTH ? PASSWORD_TOO_SHORT : undefined,
    confirmation: confirmation !== password ? "As senhas não coincidem." : undefined,
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    setSubmitted(true);
    if (errors.password || errors.confirmation) return;
    save.mutate({ token, password });
  };

  // Vem antes dos estados do link: depois de salvar, ele já está usado.
  if (save.isSuccess) {
    if (save.data.session) return <Loading />;
    return (
      <>
        <Alert severity="info">
          Senha salva. Sua conta está inativa: entre pela tela de login para ver o que fazer.
        </Alert>
        <Button component={NextLink} href="/login" variant="contained">
          Ir para o login
        </Button>
      </>
    );
  }

  const linkError = !token || link.isError;
  if (linkError) {
    const expired = !token || (link.error instanceof ApiError && link.error.status === 400);
    return (
      <>
        <Typography variant="h5" component="h1">
          {expired ? "Este link não vale mais" : "Não foi possível abrir o link"}
        </Typography>
        <Typography color="text.secondary">
          {expired
            ? "Ele dura 24 horas e só pode ser usado uma vez. Peça um novo para continuar."
            : "Tente de novo em instantes."}
        </Typography>
        {expired ? (
          <Button component={NextLink} href="/esqueci-senha" variant="contained">
            Pedir um novo link
          </Button>
        ) : (
          <Button variant="contained" onClick={() => link.refetch()}>
            Tentar de novo
          </Button>
        )}
        <Button component={NextLink} href="/login">
          Ir para o login
        </Button>
      </>
    );
  }

  if (!link.data) return <Loading />;

  return (
    <>
      <Box>
        <Typography variant="h5" component="h1" gutterBottom>
          {link.data.purpose === "PRIMEIRO_ACESSO" ? "Crie sua senha" : "Nova senha"}
        </Typography>
        <Typography color="text.secondary">
          {link.data.name}, esta senha será usada com o e-mail <strong>{link.data.email}</strong>.
        </Typography>
      </Box>

      <Box component="form" onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        <TextField
          label="Senha"
          type="password"
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={submitted && !!errors.password}
          helperText={
            (submitted && errors.password) || `Mínimo de ${MIN_PASSWORD_LENGTH} caracteres.`
          }
          required
          fullWidth
          autoFocus
        />
        <TextField
          label="Repita a senha"
          type="password"
          autoComplete="new-password"
          value={confirmation}
          onChange={(e) => setConfirmation(e.target.value)}
          error={submitted && !!errors.confirmation}
          helperText={submitted ? errors.confirmation : undefined}
          required
          fullWidth
        />
        {save.isError && <Alert severity="error">{save.error.message}</Alert>}
        <Button type="submit" variant="contained" size="large" loading={save.isPending}>
          Salvar e entrar
        </Button>
      </Box>
    </>
  );
}
