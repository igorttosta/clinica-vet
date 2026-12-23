"use client";

import Box from "@mui/material/Box";
import Chip from "@mui/material/Chip";
import FormControlLabel from "@mui/material/FormControlLabel";
import FormHelperText from "@mui/material/FormHelperText";
import Grid from "@mui/material/Grid";
import Switch from "@mui/material/Switch";
import type { UseQueryResult } from "@tanstack/react-query";
import { CardList, EditButton, RecordCard } from "@/components/pets/record/RecordCard";
import { RecordList, SectionHeader } from "@/components/pets/record/RecordList";

interface CatalogItem {
  id: string;
  name: string;
  active: boolean;
}

// Lista de um catálogo; os inativos ficam no fim, esmaecidos.
export function CatalogList<T extends CatalogItem>({
  title,
  addLabel,
  emptyText,
  query,
  describe,
  onAdd,
  onEdit,
}: {
  title: string;
  addLabel: string;
  emptyText: string;
  query: UseQueryResult<T[], Error>;
  describe: (item: T) => string;
  onAdd: () => void;
  onEdit: (item: T) => void;
}) {
  return (
    <Box>
      <SectionHeader title={title} addLabel={addLabel} onAdd={onAdd} />
      <RecordList query={query} emptyText={emptyText} errorText="Erro ao carregar o catálogo.">
        {(items) => (
          <CardList>
            {[...items]
              .sort((a, b) => Number(b.active) - Number(a.active))
              .map((item) => (
                <RecordCard
                  key={item.id}
                  title={item.name}
                  subtitle={describe(item)}
                  chips={!item.active && <Chip size="small" label="Inativo" />}
                  actions={<EditButton label={`Editar ${item.name}`} onClick={() => onEdit(item)} />}
                  dimmed={!item.active}
                />
              ))}
          </CardList>
        )}
      </RecordList>
    </Box>
  );
}

// Interruptor "ativo" dos formulários de catálogo (não há exclusão).
export function ActiveSwitch({
  checked,
  onChange,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <Grid size={12}>
      <FormControlLabel
        control={<Switch checked={checked} onChange={(event) => onChange(event.target.checked)} />}
        label="Ativo"
      />
      <FormHelperText sx={{ mt: -0.5, ml: 0 }}>
        Desativado, deixa de aparecer em novos registros. O histórico continua igual.
      </FormHelperText>
    </Grid>
  );
}
