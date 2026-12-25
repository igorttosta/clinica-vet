"use client";

import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { PendingVaccines } from "@/components/admin/PendingVaccines";
import { UnconfirmedAppointments } from "@/components/admin/UnconfirmedAppointments";
import { PageHeader } from "@/components/common/PageHeader";
import { OpenConsultations, PendingExams } from "@/components/dashboard/ClinicalPending";
import { MonthSection } from "@/components/dashboard/MonthSection";
import { ReturnReminders, VaccineReminders } from "@/components/dashboard/Reminders";
import { TodaySection } from "@/components/dashboard/TodaySection";
import { canEditClinical, canEditPets } from "@/lib/permissions";
import { useAuthStore } from "@/store/authStore";

// Cada perfil vê o seu: recepção avisa clientes, veterinário resolve pendências clínicas,
// banho e tosa só a própria agenda e o admin vê tudo.
export default function AdminDashboardPage() {
  const user = useAuthStore((s) => s.user);
  if (!user) return null;

  const { role } = user;
  const manages = canEditPets(role);
  const clinical = canEditClinical(role);
  const today = new Date().toLocaleDateString("pt-BR", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });

  return (
    <Box className="flex flex-col gap-8" sx={{ maxWidth: 1100 }}>
      <Box>
        <PageHeader title={`Olá, ${user.name}`} />
        <Typography color="text.secondary" sx={{ mt: -1 }}>
          Hoje é {today}.
        </Typography>
      </Box>

      <TodaySection ownOnly={role === "VETERINARIO" || role === "BANHO_TOSA"} />

      {(manages || clinical) && (
        <Box className={`grid items-start gap-6 ${manages && clinical ? "lg:grid-cols-2" : ""}`}>
          {manages && (
            <Box className="flex min-w-0 flex-col gap-6">
              <UnconfirmedAppointments />
              <VaccineReminders />
              <ReturnReminders />
            </Box>
          )}
          {clinical && (
            <Box className="flex min-w-0 flex-col gap-6">
              <PendingVaccines />
              <OpenConsultations />
              <PendingExams />
            </Box>
          )}
        </Box>
      )}

      {role === "ADMIN" && <MonthSection />}
    </Box>
  );
}
