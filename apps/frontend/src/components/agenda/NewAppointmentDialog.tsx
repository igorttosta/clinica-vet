"use client";

import { useState } from "react";
import Alert from "@mui/material/Alert";
import Autocomplete from "@mui/material/Autocomplete";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import CircularProgress from "@mui/material/CircularProgress";
import FormHelperText from "@mui/material/FormHelperText";
import Grid from "@mui/material/Grid";
import MenuItem from "@mui/material/MenuItem";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import type { AppointmentDetails, PetListItem } from "shared-types";
import { RegisterClientFlow } from "@/components/clients/RegisterClientFlow";
import { emptyToNull, Field } from "@/components/pets/record/Field";
import { FormBody, FormDialog } from "@/components/pets/record/FormDialog";
import { useClinicSettings, useServices } from "@/hooks/useAgendaConfig";
import { useAvailability, useBookingStatus, useCreateAppointment } from "@/hooks/useAppointments";
import { useClient } from "@/hooks/useClient";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { usePets } from "@/hooks/usePets";
import { useProfessionals } from "@/hooks/useProfessionals";
import { formatTime } from "@/lib/appointments";
import { todayDateOnly } from "@/lib/clinical";

const ANY = "qualquer";

interface Props {
  open: boolean;
  initialDate: string;
  onClose: () => void;
  onCreated: (appointment: AppointmentDetails) => void;
}

export function NewAppointmentDialog({ open, ...props }: Props) {
  return (
    <FormDialog open={open} onClose={props.onClose}>
      <AppointmentForm {...props} />
    </FormDialog>
  );
}

function AppointmentForm({ initialDate, onClose, onCreated }: Omit<Props, "open">) {
  const [pet, setPet] = useState<PetListItem | null>(null);
  const [search, setSearch] = useState("");
  const [serviceId, setServiceId] = useState("");
  const [date, setDate] = useState(initialDate < todayDateOnly() ? todayDateOnly() : initialDate);
  const [professionalId, setProfessionalId] = useState(ANY);
  const [startsAt, setStartsAt] = useState("");
  const [notes, setNotes] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [registering, setRegistering] = useState(false);

  const pets = usePets({ search: useDebouncedValue(search), status: "ativos" });
  const services = useServices();
  const professionals = useProfessionals();
  const settings = useClinicSettings();
  const booking = useBookingStatus(pet?.owner.clientId);
  const owner = useClient(pet?.owner.clientId ?? "");
  const create = useCreateAppointment();

  const service = services.data?.find((s) => s.id === serviceId);
  const eligible = (professionals.data ?? []).filter(
    (p) => service?.professionalTypes.includes(p.type) && p.user.accountStatus === "ATIVO"
  );

  const availability = useAvailability(
    service && date
      ? {
          serviceId,
          date,
          petId: pet?.id,
          professionalId: professionalId === ANY ? undefined : professionalId,
        }
      : null
  );
  // O horário escolhido só vale se continuar livre depois de mudar serviço, dia ou profissional.
  const slot = availability.data?.find((s) => s.startsAt === startsAt);

  const clinicDay = settings.data?.openingHours.find(
    (d) => d.weekday === new Date(`${date}T12:00:00`).getDay()
  );
  const emptyReason =
    clinicDay && !clinicDay.open
      ? "A clínica não abre nesse dia."
      : professionals.data && eligible.length === 0
        ? "Nenhum profissional ativo faz esse serviço."
        : "Nenhum horário livre nesse dia.";

  const submit = () => {
    setSubmitted(true);
    if (!pet || !service || !slot) return;
    create.mutate(
      {
        petId: pet.id,
        serviceId,
        professionalId: professionalId === ANY ? null : professionalId,
        startsAt: slot.startsAt,
        notes: emptyToNull(notes),
      },
      { onSuccess: onCreated }
    );
  };

  return (
    <>
      <FormBody
        title="Novo agendamento"
        submitLabel="Agendar"
        isPending={create.isPending}
        errorMessage={create.error?.message}
        onSubmit={submit}
        onClose={onClose}
      >
        <Grid size={12}>
          <Autocomplete
            options={pets.data?.items ?? []}
            value={pet}
            onChange={(_, value) => setPet(value)}
            onInputChange={(_, value, reason) => setSearch(reason === "input" ? value : "")}
            filterOptions={(options) => options} // a busca é feita no servidor
            getOptionKey={(option) => option.id}
            getOptionLabel={(option) => `${option.name} · ${option.owner.name}`}
            isOptionEqualToValue={(a, b) => a.id === b.id}
            loading={pets.isFetching}
            noOptionsText="Nenhum pet encontrado."
            renderInput={(params) => (
              <TextField
                {...params}
                label="Pet (busque pelo nome, tutor ou CPF)"
                required
                error={submitted && !pet}
                helperText={submitted && !pet ? "Escolha o pet." : undefined}
              />
            )}
          />
          <Button size="small" onClick={() => setRegistering(true)} sx={{ mt: 0.5 }}>
            Cliente sem cadastro? Cadastrar
          </Button>
        </Grid>

        {owner.data?.inactivationType === "BLOQUEADO" && (
          <Grid size={12}>
            <Alert severity="warning">
              Conta bloqueada pela clínica
              {owner.data.blockedReason ? `: ${owner.data.blockedReason}` : "."}
            </Alert>
          </Grid>
        )}
        {booking.data?.blockedUntil && (
          <Grid size={12}>
            <Alert severity="warning">
              Cliente sem marcar pelo site até{" "}
              {new Date(booking.data.blockedUntil).toLocaleDateString("pt-BR")} por advertências. A
              recepção ainda pode marcar.
            </Alert>
          </Grid>
        )}

        <Field
          select
          size={6}
          label="Serviço"
          value={serviceId}
          onChange={(value) => {
            setServiceId(value);
            setProfessionalId(ANY);
          }}
          error={submitted && !service ? "Escolha o serviço." : undefined}
          required
        >
          {(services.data ?? [])
            .filter((s) => s.active)
            .map((s) => (
              <MenuItem key={s.id} value={s.id}>
                {s.name} · {s.durationMinutes} min
              </MenuItem>
            ))}
        </Field>
        <Field
          size={6}
          type="date"
          label="Dia"
          value={date}
          onChange={setDate}
          min={todayDateOnly()}
          required
        />
        <Field
          select
          label="Profissional"
          value={professionalId}
          onChange={setProfessionalId}
          disabled={!service}
        >
          <MenuItem value={ANY}>Qualquer profissional livre</MenuItem>
          {eligible.map((p) => (
            <MenuItem key={p.id} value={p.id}>
              {p.user.name}
            </MenuItem>
          ))}
        </Field>

        <Grid size={12}>
          <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 1 }}>
            Horários livres
          </Typography>
          {!service || !date ? (
            <Typography variant="body2" color="text.secondary">
              Escolha o serviço e o dia.
            </Typography>
          ) : availability.isPending ? (
            <CircularProgress size={24} />
          ) : availability.isError ? (
            <Alert severity="error">Erro ao buscar os horários.</Alert>
          ) : availability.data.length === 0 ? (
            <Typography variant="body2" color="text.secondary">
              {emptyReason}
            </Typography>
          ) : (
            <Box
              role="group"
              aria-label="Horários livres"
              className="flex flex-wrap gap-1"
              sx={{ maxHeight: 180, overflowY: "auto" }}
            >
              {availability.data.map((s) => (
                <Button
                  key={s.startsAt}
                  size="small"
                  variant={s.startsAt === startsAt ? "contained" : "outlined"}
                  aria-pressed={s.startsAt === startsAt}
                  onClick={() => setStartsAt(s.startsAt)}
                >
                  {formatTime(s.startsAt)}
                </Button>
              ))}
            </Box>
          )}
          {submitted && service && !slot && (
            <FormHelperText error>Escolha um horário.</FormHelperText>
          )}
        </Grid>

        <Field
          label="Observações internas"
          value={notes}
          onChange={setNotes}
          helperText="Só a equipe vê. Opcional."
          multiline
          rows={2}
          maxLength={500}
        />
      </FormBody>

      {registering && (
        <RegisterClientFlow
          onCancel={() => setRegistering(false)}
          onDone={(client, created) => {
            setRegistering(false);
            if (created) {
              setPet({ ...created, owner: { clientId: client.id, name: client.user.name } });
              setSearch("");
            }
          }}
        />
      )}
    </>
  );
}
