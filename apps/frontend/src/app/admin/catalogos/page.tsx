"use client";

import { useState } from "react";
import Box from "@mui/material/Box";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import { RequireRole } from "@/components/admin/RequireRole";
import { ExamTypeCatalog } from "@/components/catalogs/ExamTypeCatalog";
import { MedicationCatalog } from "@/components/catalogs/MedicationCatalog";
import { VaccineCatalog } from "@/components/catalogs/VaccineCatalog";
import { PageHeader } from "@/components/common/PageHeader";

type CatalogKey = "vacinas" | "medicamentos" | "exames";

export default function CatalogosPage() {
  return (
    <RequireRole roles={["ADMIN"]}>
      <Catalogos />
    </RequireRole>
  );
}

function Catalogos() {
  const [tab, setTab] = useState<CatalogKey>("vacinas");

  return (
    <Box sx={{ maxWidth: 800 }}>
      <PageHeader title="Catálogos" />

      <Box sx={{ borderBottom: 1, borderColor: "divider", mb: 2 }}>
        <Tabs
          value={tab}
          onChange={(_, value: CatalogKey) => setTab(value)}
          variant="scrollable"
          scrollButtons="auto"
          allowScrollButtonsMobile
          aria-label="Catálogos da clínica"
        >
          <Tab value="vacinas" label="Vacinas" />
          <Tab value="medicamentos" label="Medicamentos" />
          <Tab value="exames" label="Tipos de exame" />
        </Tabs>
      </Box>

      {tab === "vacinas" && <VaccineCatalog />}
      {tab === "medicamentos" && <MedicationCatalog />}
      {tab === "exames" && <ExamTypeCatalog />}
    </Box>
  );
}
