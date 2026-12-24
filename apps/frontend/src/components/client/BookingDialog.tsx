"use client";

import { useState } from "react";
import MenuItem from "@mui/material/MenuItem";
import type { ClinicSettings, MyAppointment, PetProfile } from "shared-types";
import { SlotPicker } from "@/components/agenda/SlotPicker";
import { emptyToNull, Field } from "@/components/pets/record/Field";
import { FormBody, FormDialog } from "@/components/pets/record/FormDialog";
import { useBookAppointment, useBookingServices, useBookingSlots } from "@/hooks/useMyAppointments";
import { addDays, toDateOnly } from "@/lib/appointments";
import { localTime, MINUTE } from "@/lib/availability";

const ANY = "qualquer";

interface Props {
  open: boolean;
  pets: PetProfile[];
  settings: ClinicSettings;
  onClose: () => void;
  onBooked: (appointment: MyAppointment) => void;
}

export function BookingDialog({ open, ...props }: Props) {
  return (
    <FormDialog open={open} onClose={props.onClose}>
      <BookingForm {...props} />
    </FormDialog>
  );
}

const weekdayOf = (date: string) => new Date(`${date}T12:00:00`).getDay();

// Primeiro dia que ainda tem expediente depois da antecedência mínima (`earliest`).
function firstOpenDay(settings: ClinicSettings, earliest: number): string {
  const from = toDateOnly(earliest);
  for (let offset = 0; offset <= 7; offset++) {
    const date = addDays(from, offset);
    const day = settings.openingHours.find((d) => d.weekday === weekdayOf(date));
    if (day?.open && localTime(date, day.end) - 30 * MINUTE >= earliest) return date;
  }
  return from;
}

function BookingForm({ pets, settings, onClose, onBooked }: Omit<Props, "open">) {
  const [range] = useState(() => {
    const earliest = Date.now() + settings.onlineMinAdvanceMinutes * MINUTE;
    return {
      earliest,
      min: toDateOnly(earliest),
      max: addDays(toDateOnly(Date.now()), settings.onlineMaxAdvanceDays),
    };
  });

  const [petId, setPetId] = useState(pets.length === 1 ? pets[0].id : "");
  const [serviceId, setServiceId] = useState("");
  const [date, setDate] = useState(() => firstOpenDay(settings, range.earliest));
  const [professionalId, setProfessionalId] = useState(ANY);
  const [startsAt, setStartsAt] = useState("");
  const [notes, setNotes] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const services = useBookingServices();
  const book = useBookAppointment();
  const service = services.data?.find((s) => s.id === serviceId);

  const inRange = date >= range.min && date <= range.max;
  const ready = !!service && !!date && inRange;
  const slots = useBookingSlots(
    ready
      ? {
          serviceId,
          date,
          petId: petId || undefined,
          professionalId: professionalId === ANY ? undefined : professionalId,
        }
      : null
  );
  const slot = slots.data?.find((s) => s.startsAt === startsAt);

  const closed = !settings.openingHours.find((d) => d.weekday === weekdayOf(date))?.open;

  const submit = () => {
    setSubmitted(true);
    if (!petId || !service || !slot) return;
    book.mutate(
      {
        petId,
        serviceId,
        professionalId: professionalId === ANY ? null : professionalId,
        startsAt: slot.startsAt,
        notes: emptyToNull(notes),
      },
      { onSuccess: onBooked }
    );
  };

  return (
    <FormBody
      title="Agendar"
      submitLabel="Agendar"
      isPending={book.isPending}
      errorMessage={book.error?.message}
      onSubmit={submit}
      onClose={onClose}
    >
      <Field
        select
        size={6}
        label="Pet"
        value={petId}
        onChange={setPetId}
        error={submitted && !petId ? "Escolha o pet." : undefined}
        required
      >
        {pets.map((pet) => (
          <MenuItem key={pet.id} value={pet.id}>
            {pet.name}
          </MenuItem>
        ))}
      </Field>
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
        helperText={service?.description ?? undefined}
        required
      >
        {(services.data ?? []).map((s) => (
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
        min={range.min}
        max={range.max}
        error={date && !inRange ? "Fora do período liberado no site." : undefined}
        required
      />
      <Field
        select
        size={6}
        label="Profissional"
        value={professionalId}
        onChange={setProfessionalId}
        disabled={!service}
      >
        <MenuItem value={ANY}>Qualquer profissional</MenuItem>
        {service?.professionals.map((p) => (
          <MenuItem key={p.id} value={p.id}>
            {p.name}
          </MenuItem>
        ))}
      </Field>

      <SlotPicker
        query={slots}
        ready={ready}
        value={startsAt}
        onChange={setStartsAt}
        emptyText={
          closed
            ? "A clínica não abre nesse dia."
            : "Nenhum horário livre nesse dia. Tente outra data."
        }
        error={submitted && service && !slot ? "Escolha um horário." : undefined}
      />

      <Field
        label="Recado para a clínica"
        value={notes}
        onChange={setNotes}
        helperText="Opcional. Ex.: comportamento ou o que está acontecendo."
        multiline
        rows={2}
        maxLength={500}
      />
    </FormBody>
  );
}
