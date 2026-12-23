import { clientHandlers } from "./clients";
import { authHandlers } from "./auth";
import { userHandlers } from "./users";
import { professionalHandlers } from "./professionals";
import { meHandlers } from "./me";

export const handlers = [
  ...authHandlers,
  ...meHandlers,
  ...clientHandlers,
  ...userHandlers,
  ...professionalHandlers,
];
