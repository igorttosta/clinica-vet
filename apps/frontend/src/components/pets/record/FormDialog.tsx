"use client";

import type { FormEvent, ReactNode } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import Grid from "@mui/material/Grid";

// O Dialog desmonta o conteúdo ao fechar. Por isso cada formulário vive dentro dele
// (como filho), e nasce limpo a cada abertura.
export function FormDialog({
  open,
  onClose,
  children,
}: {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      {children}
    </Dialog>
  );
}

interface FormBodyProps {
  title: string;
  subtitle?: string;
  submitLabel?: string;
  isPending: boolean;
  errorMessage?: string | null;
  onSubmit: () => void;
  onClose: () => void;
  // Campos do formulário: cada um é um <Grid size=…> (ver Field).
  children: ReactNode;
}

export function FormBody({
  title,
  subtitle,
  submitLabel = "Salvar",
  isPending,
  errorMessage,
  onSubmit,
  onClose,
  children,
}: FormBodyProps) {
  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    onSubmit();
  };

  return (
    <Box component="form" onSubmit={handleSubmit} noValidate>
      <DialogTitle>
        {title}
        {subtitle && (
          <Box
            component="span"
            sx={{ display: "block", fontSize: 14, color: "text.secondary", fontWeight: 400 }}
          >
            {subtitle}
          </Box>
        )}
      </DialogTitle>

      <DialogContent>
        <Grid container spacing={2} className="pt-2">
          {children}
          {errorMessage && (
            <Grid size={12}>
              <Alert severity="error">{errorMessage}</Alert>
            </Grid>
          )}
        </Grid>
      </DialogContent>

      <DialogActions>
        <Button onClick={onClose}>Cancelar</Button>
        <Button type="submit" variant="contained" loading={isPending}>
          {submitLabel}
        </Button>
      </DialogActions>
    </Box>
  );
}
