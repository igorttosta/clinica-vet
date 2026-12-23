"use client";

import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import GridViewIcon from "@mui/icons-material/GridView";
import ViewListIcon from "@mui/icons-material/ViewList";
import type { ViewMode } from "@/store/useViewModeStore";

export function ViewToggle({
  value,
  onChange,
}: {
  value: ViewMode;
  onChange: (mode: ViewMode) => void;
}) {
  return (
    <ToggleButtonGroup
      exclusive
      size="small"
      value={value}
      // Clicar no botão já ativo devolve null: ignoramos para não ficar sem modo.
      onChange={(_, next: ViewMode | null) => next && onChange(next)}
      aria-label="Modo de visualização"
    >
      <ToggleButton value="list" aria-label="Ver em lista" title="Lista">
        <ViewListIcon fontSize="small" />
      </ToggleButton>
      <ToggleButton value="grid" aria-label="Ver em grade" title="Grade">
        <GridViewIcon fontSize="small" />
      </ToggleButton>
    </ToggleButtonGroup>
  );
}
