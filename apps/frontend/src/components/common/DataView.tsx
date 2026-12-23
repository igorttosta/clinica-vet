import type { ReactNode } from "react";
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
}

// Mostra a mesma coleção como tabela ou como grade de cards.
// Cada página só descreve as colunas e o card; o chaveamento fica aqui.
export function DataView<T>({ items, view, getKey, columns, renderCard }: Props<T>) {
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
            <TableRow key={getKey(item)} hover>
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
