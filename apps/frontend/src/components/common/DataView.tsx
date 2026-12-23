"use client";

import type { ReactNode } from "react";
import { useRouter } from "next/navigation";
import Grid from "@mui/material/Grid";
import Paper from "@mui/material/Paper";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import type { ViewMode } from "@/store/useViewModeStore";

export interface DataColumn<T> {
  header: string;
  render: (item: T) => ReactNode;
}

interface Props<T> {
  items: T[];
  view: ViewMode;
  getKey: (item: T) => string;
  columns: DataColumn<T>[]; // usadas na lista (tabela)
  renderCard: (item: T) => ReactNode; // usado na grade
  // Na lista, clicar na linha abre este endereço (links e botões da própria linha seguem funcionando).
  rowHref?: (item: T) => string;
}

// Mostra a mesma coleção como tabela ou como grade de cards.
// Cada página só descreve as colunas e o card; o chaveamento fica aqui.
export function DataView<T>({ items, view, getKey, columns, renderCard, rowHref }: Props<T>) {
  const router = useRouter();

  if (view === "grid") {
    return (
      <Grid container spacing={2}>
        {items.map((item) => (
          <Grid key={getKey(item)} size={{ xs: 12, sm: 6, lg: 4 }}>
            {renderCard(item)}
          </Grid>
        ))}
      </Grid>
    );
  }

  return (
    <TableContainer component={Paper}>
      <Table>
        <TableHead>
          <TableRow>
            {columns.map((column) => (
              <TableCell key={column.header}>{column.header}</TableCell>
            ))}
          </TableRow>
        </TableHead>
        <TableBody>
          {items.map((item) => (
            <TableRow
              key={getKey(item)}
              hover
              sx={rowHref ? { cursor: "pointer" } : undefined}
              onClick={
                rowHref
                  ? (event) => {
                      // Clique em link, botão ou campo da linha faz a ação dele, não abre a linha.
                      if ((event.target as HTMLElement).closest("a, button, input, label")) return;
                      router.push(rowHref(item));
                    }
                  : undefined
              }
            >
              {columns.map((column) => (
                <TableCell key={column.header}>{column.render(item)}</TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
