"use client";

import Box from "@mui/material/Box";
import Paper from "@mui/material/Paper";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Typography from "@mui/material/Typography";
import type { PetProfile, PetWeight } from "shared-types";
import { usePetWeights, useSaveWeight } from "@/hooks/useClinical";
import { formatWeight, formatWeightChange, weightChange } from "@/lib/clinical";
import { formatDate } from "@/lib/format";
import { EditButton } from "./RecordCard";
import { RecordList, SectionHeader } from "./RecordList";
import { useRecordDialog } from "./useRecordForm";
import { WeightDialog } from "./WeightDialog";

interface Props {
  pet: PetProfile;
  canEdit: boolean;
}

export function WeightsTab({ pet, canEdit }: Props) {
  const query = usePetWeights(pet.id);
  const save = useSaveWeight(pet.id);
  const dialog = useRecordDialog<PetWeight>();

  const open = (record: PetWeight | null) => {
    save.reset();
    dialog.show(record);
  };

  return (
    <Box>
      <SectionHeader
        title="Histórico de peso"
        addLabel="Registrar peso"
        onAdd={canEdit ? () => open(null) : undefined}
      />

      <RecordList query={query} emptyText="Nenhuma medição de peso registrada.">
        {(weights) => (
          <Box className="flex flex-col gap-3">
            <Paper variant="outlined" className="p-3 sm:p-4">
              <Typography variant="caption" color="text.secondary">
                Última medição, em {formatDate(weights[0].measuredOn)}
              </Typography>
              <Typography variant="h5" component="p" sx={{ fontWeight: 600 }}>
                {formatWeight(weights[0].weightKg)}
              </Typography>
            </Paper>

            <TableContainer component={Paper} variant="outlined">
              {/* Sem quebra de linha nas células: no celular a tabela rola de lado em vez de espremer. */}
              <Table size="small" sx={{ "& th, & td": { whiteSpace: "nowrap" } }}>
                <TableHead>
                  <TableRow>
                    <TableCell>Data</TableCell>
                    <TableCell>Peso</TableCell>
                    <TableCell>Variação</TableCell>
                    <TableCell>Origem</TableCell>
                    {canEdit && <TableCell align="right" sx={{ width: 48 }} />}
                  </TableRow>
                </TableHead>
                <TableBody>
                  {weights.map((weight, index) => {
                    const change = weightChange(weights, index);
                    return (
                      <TableRow key={weight.id} hover>
                        <TableCell>{formatDate(weight.measuredOn)}</TableCell>
                        <TableCell>{formatWeight(weight.weightKg)}</TableCell>
                        <TableCell sx={{ color: "text.secondary" }}>
                          {change === null ? "—" : formatWeightChange(change)}
                        </TableCell>
                        <TableCell sx={{ color: "text.secondary" }}>
                          {weight.consultationId ? "Consulta" : "Avulso"}
                        </TableCell>
                        {canEdit && (
                          <TableCell align="right">
                            {/* Peso de consulta se altera pela consulta. */}
                            {!weight.consultationId && (
                              <EditButton
                                label={`Editar peso de ${formatDate(weight.measuredOn)}`}
                                onClick={() => open(weight)}
                              />
                            )}
                          </TableCell>
                        )}
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </TableContainer>
          </Box>
        )}
      </RecordList>

      <WeightDialog
        open={dialog.open}
        record={dialog.record}
        petName={pet.name}
        birthDate={pet.birthDate}
        isPending={save.isPending}
        errorMessage={save.error?.message}
        onSubmit={(input) =>
          save.mutate({ id: dialog.record?.id, input }, { onSuccess: dialog.close })
        }
        onClose={dialog.close}
      />
    </Box>
  );
}
