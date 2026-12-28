import type {
  AuthUser,
  CreateStaffInput,
  SendAccessLinkInput,
  SendAccessLinkResponse,
  UpdateUserRoleInput,
} from "shared-types";
import { apiClient } from "./base";

export const usersApi = {
  list: () => apiClient.get<AuthUser[]>("/users"),
  createStaff: (data: CreateStaffInput) => apiClient.post<AuthUser>("/users", data),
  sendAccessLink: (id: string, data: SendAccessLinkInput) =>
    apiClient.post<SendAccessLinkResponse>(`/users/${id}/access-link`, data),
  updateRole: (id: string, data: UpdateUserRoleInput) =>
    apiClient.patch<AuthUser>(`/users/${id}/role`, data),
};
