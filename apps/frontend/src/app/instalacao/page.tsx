"use client";

import { useState, type FormEvent } from "react";
import NextLink from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import CircularProgress from "@mui/material/CircularProgress";
import Container from "@mui/material/Container";
import Grid from "@mui/material/Grid";
import Paper from "@mui/material/Paper";
import Step from "@mui/material/Step";
import StepLabel from "@mui/material/StepLabel";
import Stepper from "@mui/material/Stepper";
import Typography from "@mui/material/Typography";
import type { ClinicImageKind } from "shared-types";
import { ClinicFields, useClinicForm } from "@/components/clinic/ClinicFields";
import { ImagePicker } from "@/components/clinic/ImagePicker";
import { TestClinicTools } from "@/components/clinic/TestClinicTools";
import { Field } from "@/components/pets/record/Field";
import { useRecordForm } from "@/components/pets/record/useRecordForm";
import { CLINIC_KEY, useClinic } from "@/hooks/useClinic";
import { clinicApi } from "@/lib/api/clinic";
import { formatCpf, formatPhone, onlyDigits } from "@/lib/masks";
import { MIN_PASSWORD_LENGTH, PASSWORD_TOO_SHORT } from "@/lib/password";
import { useAuthStore } from "@/store/authStore";

interface Picked {
  file: File;
  url: string; // prévia
}

const STEPS = ["Sua clínica", "Administrador"];

function preview(file: File): Promise<string> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.readAsDataURL(file);
  });
}

// Primeiro acesso de uma instalação nova: os dados da clínica e quem vai administrar.
export default function InstalacaoPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const clinic = useClinic();
  const setSession = useAuthStore((s) => s.setSession);

  const [step, setStep] = useState(0);
  const [images, setImages] = useState<Partial<Record<ClinicImageKind, Picked>>>({});
  const clinicForm = useClinicForm();
  const adminForm = useRecordForm(
    { name: "", cpf: "", email: "", phone: "", password: "", confirmation: "" },
    (values) => ({
      name: values.name.trim() ? undefined : "Informe o nome.",
      cpf: values.cpf.length === 11 ? undefined : "O CPF deve ter 11 números.",
      email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())
        ? undefined
        : "Informe um e-mail válido.",
      phone: values.phone.length >= 10 ? undefined : "Informe o telefone com DDD.",
      password: values.password.length >= MIN_PASSWORD_LENGTH ? undefined : PASSWORD_TOO_SHORT,
      confirmation:
        values.confirmation === values.password ? undefined : "As senhas não são iguais.",
    })
  );

  const setup = useMutation({
    mutationFn: async () => {
      const admin = adminForm.values;
      const session = await clinicApi.setup({
        clinic: clinicForm.input,
        admin: {
          name: admin.name.trim(),
          cpf: admin.cpf,
          email: admin.email.trim(),
          phone: admin.phone,
          password: admin.password,
        },
      });
      setSession(session.user, session.accessToken);
      // As imagens são opcionais: se uma falhar, dá para enviar depois em Configurações.
      for (const [kind, picked] of Object.entries(images)) {
        await clinicApi.uploadImage(kind as ClinicImageKind, picked.file).catch(() => undefined);
      }
      // Só sai daqui sabendo que o sistema está instalado, senão voltaria para cá.
      await queryClient.refetchQueries({ queryKey: CLINIC_KEY });
    },
    onSuccess: () => router.replace("/admin/configuracoes"),
  });

  const picker = (kind: ClinicImageKind) => ({
    kind,
    url: images[kind]?.url ?? null,
    onPick: async (file: File) => {
      const url = await preview(file);
      setImages((previous) => ({ ...previous, [kind]: { file, url } }));
    },
    onRemove: () => setImages((previous) => ({ ...previous, [kind]: undefined })),
  });

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (step === 0) {
      clinicForm.submit(() => setStep(1))();
    } else {
      adminForm.submit(() => setup.mutate())();
    }
  };

  if (clinic.isPending) {
    return (
      <Box className="flex min-h-screen items-center justify-center">
        <CircularProgress />
      </Box>
    );
  }

  if (clinic.data?.configured && !setup.isPending && !setup.isSuccess) {
    return (
      <Container maxWidth="xs" className="flex min-h-screen flex-col justify-center gap-4 py-12">
        <Alert severity="info">O sistema já está instalado.</Alert>
        <Button component={NextLink} href="/" variant="contained">
          Ir para a página inicial
        </Button>
      </Container>
    );
  }

  const { values, set, error } = adminForm;

  return (
    <Container maxWidth="sm" className="flex flex-col gap-4 py-8">
      <Box>
        <Typography variant="h5" component="h1" gutterBottom>
          Instalação
        </Typography>
        <Typography color="text.secondary">
          Informe os dados da clínica e crie o primeiro acesso. Tudo pode ser mudado depois.
        </Typography>
      </Box>

      <Stepper activeStep={step}>
        {STEPS.map((label) => (
          <Step key={label}>
            <StepLabel>{label}</StepLabel>
          </Step>
        ))}
      </Stepper>

      <Box component="form" noValidate onSubmit={handleSubmit} className="flex flex-col gap-3">
        <Paper variant="outlined" className="p-3 sm:p-4">
          <Grid container spacing={2}>
            {step === 0 ? (
              <>
                <Grid size={{ xs: 12, sm: 4 }}>
                  <ImagePicker {...picker("logo")} label="Logo" help="Opcional." />
                </Grid>
                <Grid size={{ xs: 12, sm: 8 }}>
                  <ImagePicker {...picker("cover")} label="Foto da clínica" help="Opcional." />
                </Grid>
                <ClinicFields form={clinicForm} />
              </>
            ) : (
              <>
                <Field
                  label="Nome completo"
                  value={values.name}
                  onChange={(v) => set("name", v)}
                  error={error("name")}
                  maxLength={120}
                  required
                  autoFocus
                />
                <Field
                  size={6}
                  label="CPF"
                  value={formatCpf(values.cpf)}
                  onChange={(v) => set("cpf", onlyDigits(v).slice(0, 11))}
                  error={error("cpf")}
                  inputMode="numeric"
                  required
                />
                <Field
                  size={6}
                  label="Telefone"
                  value={formatPhone(values.phone)}
                  onChange={(v) => set("phone", onlyDigits(v).slice(0, 11))}
                  error={error("phone")}
                  inputMode="numeric"
                  required
                />
                <Field
                  label="E-mail de acesso"
                  value={values.email}
                  onChange={(v) => set("email", v)}
                  error={error("email")}
                  maxLength={160}
                  required
                />
                <Field
                  size={6}
                  type="password"
                  label="Senha"
                  value={values.password}
                  onChange={(v) => set("password", v)}
                  error={error("password")}
                  required
                />
                <Field
                  size={6}
                  type="password"
                  label="Repita a senha"
                  value={values.confirmation}
                  onChange={(v) => set("confirmation", v)}
                  error={error("confirmation")}
                  required
                />
              </>
            )}
          </Grid>
        </Paper>

        {setup.error && <Alert severity="error">{setup.error.message}</Alert>}

        <Box className="flex justify-between gap-2">
          <Button onClick={() => setStep(0)} disabled={step === 0 || setup.isPending}>
            Voltar
          </Button>
          <Button type="submit" variant="contained" loading={setup.isPending}>
            {step === 0 ? "Continuar" : "Concluir instalação"}
          </Button>
        </Box>
      </Box>

      {process.env.NEXT_PUBLIC_USE_MOCKS !== "false" && (
        <Alert severity="info">
          <Typography variant="caption" component="p" gutterBottom>
            Simulação: os usuários e dados de teste continuam existindo.
          </Typography>
          <TestClinicTools />
        </Alert>
      )}
    </Container>
  );
}
