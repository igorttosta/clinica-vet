import { clientHandlers } from "./clients";
import { authHandlers } from "./auth";
import { userHandlers } from "./users";
import { professionalHandlers } from "./professionals";
import { meHandlers } from "./me";
import { petHandlers } from "./pets";

export const handlers = [
  ...authHandlers,
  ...meHandlers,
  ...petHandlers,
  ...clientHandlers,
  ...userHandlers,
  ...professionalHandlers,
];
