import type {
  AuthUser,
  CreateStaffInput,
  SendAccessLinkInput,
  SendAccessLinkResponse,
  UpdateUserInput,
  UpdateUserRoleInput,
  UpdateUserStatusInput,
} from "shared-types";
import { apiClient } from "./base";

export const usersApi = {
  list: () => apiClient.get<AuthUser[]>("/users"),
  createStaff: (data: CreateStaffInput) => apiClient.post<AuthUser>("/users", data),
  sendAccessLink: (id: string, data: SendAccessLinkInput) =>
    apiClient.post<SendAccessLinkResponse>(`/users/${id}/access-link`, data),
  update: (id: string, data: UpdateUserInput) => apiClient.patch<AuthUser>(`/users/${id}`, data),
  updateStatus: (id: string, data: UpdateUserStatusInput) =>
    apiClient.patch<AuthUser>(`/users/${id}/status`, data),
  updateRole: (id: string, data: UpdateUserRoleInput) =>
    apiClient.patch<AuthUser>(`/users/${id}/role`, data),
};
