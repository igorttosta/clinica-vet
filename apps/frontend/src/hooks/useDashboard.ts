"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { dashboardApi } from "@/lib/api/dashboard";

export const useReminders = () =>
  useQuery({ queryKey: ["dashboard", "reminders"], queryFn: dashboardApi.reminders });

export const useClinicalPending = () =>
  useQuery({ queryKey: ["dashboard", "clinical"], queryFn: dashboardApi.clinical });

export const useMonthNumbers = (month: string) =>
  useQuery({
    queryKey: ["dashboard", "month", month],
    queryFn: () => dashboardApi.month(month),
    // Trocando de mês, o anterior fica na tela até o novo chegar.
    placeholderData: keepPreviousData,
  });
