"use client";

import { useState, type ReactNode } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import CircularProgress from "@mui/material/CircularProgress";
import { ErrorState } from "@/components/common/ErrorState";
import { CardList } from "@/components/pets/record/RecordCard";
import { EmptyState, SectionHeader } from "@/components/pets/record/RecordList";

const LIMIT = 4;

interface Props<T> {
  title: string;
  items: T[] | undefined; // undefined enquanto carrega ou quando falha
  isError: boolean;
  onRetry: () => void;
  emptyText: string;
  errorText: string;
  renderItem: (item: T) => ReactNode; // precisa devolver um elemento com key
}

// Uma fila do painel: título com a quantidade e só os primeiros itens à vista.
export function DashboardList<T>({
  title,
  items,
  isError,
  onRetry,
  emptyText,
  errorText,
  renderItem,
}: Props<T>) {
  const [expanded, setExpanded] = useState(false);

  return (
    <Box>
      <SectionHeader title={items?.length ? `${title} (${items.length})` : title} />
      {isError && !items ? (
        <ErrorState message={errorText} onRetry={onRetry} />
      ) : !items ? (
        <Box className="flex justify-center py-6">
          <CircularProgress />
        </Box>
      ) : items.length === 0 ? (
        <EmptyState>{emptyText}</EmptyState>
      ) : (
        <>
          <CardList>{(expanded ? items : items.slice(0, LIMIT)).map(renderItem)}</CardList>
          {items.length > LIMIT && (
            <Button
              size="small"
              aria-expanded={expanded}
              onClick={() => setExpanded(!expanded)}
              sx={{ mt: 1 }}
            >
              {expanded ? "Mostrar menos" : `Mostrar todos (${items.length})`}
            </Button>
          )}
        </>
      )}
    </Box>
  );
}
