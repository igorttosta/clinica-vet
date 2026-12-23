"use client";

import type { ReactNode } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import CircularProgress from "@mui/material/CircularProgress";
import Paper from "@mui/material/Paper";
import Typography from "@mui/material/Typography";
import AddIcon from "@mui/icons-material/Add";
import type { UseQueryResult } from "@tanstack/react-query";
import { ErrorState } from "@/components/common/ErrorState";

// Título da aba + botão de adicionar (só para quem registra).
export function SectionHeader({
  title,
  addLabel,
  onAdd,
  children,
}: {
  title: string;
  addLabel?: string;
  onAdd?: () => void;
  children?: ReactNode;
}) {
  return (
    <Box className="mb-3 flex flex-wrap items-center justify-between gap-2">
      <Typography variant="h6" component="h2">
        {title}
      </Typography>
      <Box className="flex items-center gap-2">
        {children}
        {onAdd && (
          <Button variant="contained" size="small" startIcon={<AddIcon />} onClick={onAdd}>
            {addLabel ?? "Adicionar"}
          </Button>
        )}
      </Box>
    </Box>
  );
}

export function EmptyState({ children }: { children: ReactNode }) {
  return (
    <Paper variant="outlined" className="p-6 text-center" sx={{ borderStyle: "dashed" }}>
      <Typography color="text.secondary">{children}</Typography>
    </Paper>
  );
}

// Carrega, trata erro e lista vazia; quem usa só descreve cada item.
export function RecordList<T>({
  query,
  emptyText,
  errorText = "Erro ao carregar os registros.",
  children,
}: {
  query: UseQueryResult<T[], Error>;
  emptyText: ReactNode;
  errorText?: string;
  children: (items: T[]) => ReactNode;
}) {
  if (query.isPending) {
    return (
      <Box className="flex justify-center py-10">
        <CircularProgress />
      </Box>
    );
  }
  if (query.isError) return <ErrorState message={errorText} onRetry={() => query.refetch()} />;
  if (query.data.length === 0) return <EmptyState>{emptyText}</EmptyState>;
  return <>{children(query.data)}</>;
}
