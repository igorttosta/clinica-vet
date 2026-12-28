import type {
  AccessLinkInfo,
  ForgotPasswordInput,
  LoginInput,
  LoginResponse,
  MessageResponse,
  SetPasswordInput,
  SetPasswordResponse,
} from "shared-types";
import { apiClient } from "./base";

export const authApi = {
  login: (data: LoginInput) => apiClient.post<LoginResponse>("/auth/login", data),
  reactivate: (data: LoginInput) =>
    apiClient.post<LoginResponse>("/auth/reactivate", data),
  forgotPassword: (data: ForgotPasswordInput) =>
    apiClient.post<MessageResponse>("/auth/forgot-password", data),
  accessLink: (token: string) =>
    apiClient.get<AccessLinkInfo>(`/auth/access-link/${encodeURIComponent(token)}`),
  setPassword: (data: SetPasswordInput) =>
    apiClient.post<SetPasswordResponse>("/auth/set-password", data),
};
