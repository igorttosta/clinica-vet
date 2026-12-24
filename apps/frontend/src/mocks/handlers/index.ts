import { clientHandlers } from "./clients";
import { authHandlers } from "./auth";
import { userHandlers } from "./users";
import { professionalHandlers } from "./professionals";
import { meHandlers } from "./me";
import { petHandlers } from "./pets";
import { clinicalHandlers } from "./clinical";
import { agendaHandlers } from "./agenda";
import { appointmentHandlers } from "./appointments";
import { myAppointmentHandlers } from "./myAppointments";

export const handlers = [
  ...authHandlers,
  ...meHandlers,
  ...myAppointmentHandlers,
  ...petHandlers,
  ...clinicalHandlers,
  ...agendaHandlers,
  ...appointmentHandlers,
  ...clientHandlers,
  ...userHandlers,
  ...professionalHandlers,
];
