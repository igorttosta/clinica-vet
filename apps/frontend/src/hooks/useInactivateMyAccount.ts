"use client";

import { useMutation } from "@tanstack/react-query";
import { meApi } from "@/lib/api/me";

export function useInactivateMyAccount() {
  return useMutation({ mutationFn: meApi.inactivate });
}
