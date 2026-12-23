"use client";

import type { ReactNode } from "react";
import Box from "@mui/material/Box";
import IconButton from "@mui/material/IconButton";
import Paper from "@mui/material/Paper";
import Typography from "@mui/material/Typography";
import EditIcon from "@mui/icons-material/Edit";

interface RecordCardProps {
  title: ReactNode;
  subtitle?: ReactNode;
  chips?: ReactNode;
  actions?: ReactNode;
  dimmed?: boolean; // registro encerrado (concluído, inativo)
  children?: ReactNode;
}

// Cartão padrão de um registro do prontuário.
export function RecordCard({ title, subtitle, chips, actions, dimmed, children }: RecordCardProps) {
  return (
    <Paper variant="outlined" className="p-3 sm:p-4" sx={{ opacity: dimmed ? 0.75 : 1 }}>
      <Box className="flex items-start justify-between gap-2">
        <Box className="min-w-0 flex-1">
          <Typography variant="subtitle1" component="h3" sx={{ fontWeight: 600 }}>
            {title}
          </Typography>
          {subtitle && (
            <Typography variant="body2" color="text.secondary">
              {subtitle}
            </Typography>
          )}
        </Box>
        {actions && <Box className="flex shrink-0 items-center">{actions}</Box>}
      </Box>
      {chips && <Box className="mt-1.5 flex flex-wrap items-center gap-1">{chips}</Box>}
      {children && <Box className="mt-2">{children}</Box>}
    </Paper>
  );
}

// "Rótulo: valor" em linhas; ignora o que está vazio.
export function DetailLines({
  items,
}: {
  items: { label: string; value: ReactNode | null | undefined | false }[];
}) {
  const filled = items.filter((item) => item.value);
  if (filled.length === 0) return null;
  return (
    <Box className="flex flex-col gap-0.5">
      {filled.map((item) => (
        <Typography key={item.label} variant="body2" color="text.secondary">
          {item.label}:{" "}
          <Box component="span" sx={{ color: "text.primary", whiteSpace: "pre-wrap" }}>
            {item.value}
          </Box>
        </Typography>
      ))}
    </Box>
  );
}

export function EditButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <IconButton aria-label={label} size="small" onClick={onClick}>
      <EditIcon fontSize="small" />
    </IconButton>
  );
}

export function CardList({ children }: { children: ReactNode }) {
  return <Box className="flex flex-col gap-2">{children}</Box>;
}
