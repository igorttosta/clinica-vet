"use client";

import { useState } from "react";
import Box from "@mui/material/Box";
import CircularProgress from "@mui/material/CircularProgress";
import IconButton from "@mui/material/IconButton";
import Paper from "@mui/material/Paper";
import Typography from "@mui/material/Typography";
import ChevronLeftIcon from "@mui/icons-material/ChevronLeft";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import type { MonthTotals } from "shared-types";
import { ErrorState } from "@/components/common/ErrorState";
import { SectionHeader } from "@/components/pets/record/RecordList";
import { useMonthNumbers } from "@/hooks/useDashboard";
import { todayDateOnly } from "@/lib/clinical";
import { ServiceBars } from "./ServiceBars";
import { StatTile } from "./StatTile";

const TILES: { key: keyof MonthTotals; label: string }[] = [
  { key: "completed", label: "Concluídos" },
  { key: "noShows", label: "Faltas" },
  { key: "cancellations", label: "Cancelamentos" },
  { key: "newClients", label: "Clientes novos" },
  { key: "newPets", label: "Pets novos" },
];

function shiftMonth(month: string, step: number): string {
  const [year, number] = month.split("-").map(Number);
  return new Date(year, number - 1 + step, 1).toLocaleDateString("sv").slice(0, 7);
}

function monthLabel(month: string): string {
  const [year, number] = month.split("-").map(Number);
  return new Date(year, number - 1, 1).toLocaleDateString("pt-BR", {
    month: "long",
    year: "numeric",
  });
}

export function MonthSection() {
  const current = todayDateOnly().slice(0, 7);
  const [month, setMonth] = useState(current);
  const { data, isError, isPlaceholderData, refetch } = useMonthNumbers(month);

  return (
    <Box>
      <SectionHeader title="Números do mês">
        <IconButton aria-label="Mês anterior" onClick={() => setMonth(shiftMonth(month, -1))}>
          <ChevronLeftIcon />
        </IconButton>
        <Typography aria-live="polite" sx={{ minWidth: 150, textAlign: "center" }}>
          {monthLabel(month)}
        </Typography>
        <IconButton
          aria-label="Próximo mês"
          disabled={month >= current}
          onClick={() => setMonth(shiftMonth(month, 1))}
        >
          <ChevronRightIcon />
        </IconButton>
      </SectionHeader>

      {isError && !data ? (
        <ErrorState message="Erro ao carregar os números do mês." onRetry={() => refetch()} />
      ) : (
        <Box sx={{ opacity: isPlaceholderData ? 0.5 : 1 }}>
          <Box className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5 [&>*:first-child]:col-span-2 lg:[&>*:first-child]:col-span-1">
            {TILES.map(({ key, label }) => (
              <StatTile
                key={key}
                label={label}
                value={data?.totals[key]}
                hint={data && `Mês anterior: ${data.previous[key]}`}
              />
            ))}
          </Box>

          <Paper variant="outlined" className="mt-3 p-3 sm:p-4">
            <Typography variant="subtitle2" component="h3" sx={{ mb: 1 }}>
              Atendimentos concluídos por serviço
            </Typography>
            {!data ? (
              <Box className="flex justify-center py-6">
                <CircularProgress />
              </Box>
            ) : data.byService.length === 0 ? (
              <Typography variant="body2" color="text.secondary">
                Nenhum atendimento concluído nesse mês.
              </Typography>
            ) : (
              <ServiceBars items={data.byService} />
            )}
          </Paper>
        </Box>
      )}
    </Box>
  );
}
