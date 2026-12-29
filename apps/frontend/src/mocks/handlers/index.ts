import { clientHandlers } from "./clients";
import { clinicHandlers } from "./clinic";
import { authHandlers } from "./auth";
import { userHandlers } from "./users";
import { professionalHandlers } from "./professionals";
import { meHandlers } from "./me";
import { petHandlers } from "./pets";
import { clinicalHandlers } from "./clinical";
import { agendaHandlers } from "./agenda";
import { appointmentHandlers } from "./appointments";
import { myAppointmentHandlers } from "./myAppointments";
import { dashboardHandlers } from "./dashboard";

export const handlers = [
  ...clinicHandlers,
  ...authHandlers,
  ...meHandlers,
  ...myAppointmentHandlers,
  ...petHandlers,
  ...clinicalHandlers,
  ...agendaHandlers,
  ...appointmentHandlers,
  ...dashboardHandlers,
  ...clientHandlers,
  ...userHandlers,
  ...professionalHandlers,
];
