"use client";

import { useMutation } from "@tanstack/react-query";
import { meApi } from "@/lib/api/me";

export function useChangePassword() {
  return useMutation({ mutationFn: meApi.changePassword });
}
