"use client";

import type { FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import CircularProgress from "@mui/material/CircularProgress";
import Grid from "@mui/material/Grid";
import Paper from "@mui/material/Paper";
import type { ClinicImageKind, ClinicProfileInput, PublicClinic } from "shared-types";
import { ClinicFields, useClinicForm } from "@/components/clinic/ClinicFields";
import { ImagePicker } from "@/components/clinic/ImagePicker";
import { ErrorState } from "@/components/common/ErrorState";
import { CLINIC_KEY, useClinic } from "@/hooks/useClinic";
import { clinicApi } from "@/lib/api/clinic";

export function IdentityTab() {
  const query = useClinic();

  if (query.isPending) {
    return (
      <Box className="flex justify-center py-10">
        <CircularProgress />
      </Box>
    );
  }
  if (query.isError) {
    return (
      <ErrorState message="Erro ao carregar os dados da clínica." onRetry={() => query.refetch()} />
    );
  }
  return <IdentityForm clinic={query.data} />;
}

function IdentityForm({ clinic }: { clinic: PublicClinic }) {
  const queryClient = useQueryClient();
  const form = useClinicForm(clinic);
  const refresh = () => queryClient.invalidateQueries({ queryKey: CLINIC_KEY });

  const save = useMutation({
    mutationFn: (input: ClinicProfileInput) => clinicApi.save(input),
    onSuccess: refresh,
  });
  // Logo e foto são gravados assim que escolhidos, sem esperar o "Salvar".
  const image = useMutation({
    mutationFn: ({ kind, file }: { kind: ClinicImageKind; file: File | null }) =>
      file ? clinicApi.uploadImage(kind, file) : clinicApi.removeImage(kind),
    onSuccess: refresh,
  });

  const picker = (kind: ClinicImageKind) => ({
    kind,
    busy: image.isPending && image.variables.kind === kind,
    onPick: (file: File) => image.mutate({ kind, file }),
    onRemove: () => image.mutate({ kind, file: null }),
  });

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    form.submit(() => save.mutate(form.input))();
  };

  return (
    <Box className="flex flex-col gap-3">
      <Paper variant="outlined" className="p-3 sm:p-4">
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, sm: 4 }}>
            <ImagePicker
              {...picker("logo")}
              label="Logo"
              help="Aparece no topo das telas e no PDF."
              url={clinic.logoUrl}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 8 }}>
            <ImagePicker
              {...picker("cover")}
              label="Foto da clínica"
              help="Fundo do destaque da página inicial."
              url={clinic.coverUrl}
            />
          </Grid>
          {image.error && (
            <Grid size={12}>
              <Alert severity="error">{image.error.message}</Alert>
            </Grid>
          )}
        </Grid>
      </Paper>

      <Box component="form" noValidate onSubmit={handleSubmit} className="flex flex-col gap-3">
        <Paper variant="outlined" className="p-3 sm:p-4">
          <Grid container spacing={2}>
            <ClinicFields
              form={{
                ...form,
                set: (key, value) => {
                  save.reset();
                  form.set(key, value);
                },
              }}
            />
          </Grid>
        </Paper>

        {save.error && <Alert severity="error">{save.error.message}</Alert>}
        {save.isSuccess && <Alert severity="success">Dados da clínica salvos.</Alert>}

        <Button
          type="submit"
          variant="contained"
          loading={save.isPending}
          sx={{ alignSelf: "flex-end" }}
        >
          Salvar
        </Button>
      </Box>
    </Box>
  );
}
