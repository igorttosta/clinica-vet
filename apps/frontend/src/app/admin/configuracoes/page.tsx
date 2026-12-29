"use client";

import { useState } from "react";
import Box from "@mui/material/Box";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import { RequireRole } from "@/components/admin/RequireRole";
import { PageHeader } from "@/components/common/PageHeader";
import { BlocksTab } from "@/components/settings/BlocksTab";
import { ClinicTab } from "@/components/settings/ClinicTab";
import { IdentityTab } from "@/components/settings/IdentityTab";
import { ServicesTab } from "@/components/settings/ServicesTab";
import { TeamTab } from "@/components/settings/TeamTab";

const TABS = [
  { key: "identidade", label: "Dados da clínica", Content: IdentityTab },
  { key: "funcionamento", label: "Funcionamento", Content: ClinicTab },
  { key: "servicos", label: "Serviços", Content: ServicesTab },
  { key: "equipe", label: "Equipe", Content: TeamTab },
  { key: "bloqueios", label: "Bloqueios", Content: BlocksTab },
];

export default function ConfiguracoesPage() {
  return (
    <RequireRole roles={["ADMIN"]}>
      <Configuracoes />
    </RequireRole>
  );
}

function Configuracoes() {
  const [tab, setTab] = useState(TABS[0].key);
  const { Content } = TABS.find((t) => t.key === tab) ?? TABS[0];

  return (
    <Box sx={{ maxWidth: 800 }}>
      <PageHeader title="Configurações" />

      <Box sx={{ borderBottom: 1, borderColor: "divider", mb: 2 }}>
        <Tabs
          value={tab}
          onChange={(_, value: string) => setTab(value)}
          variant="scrollable"
          scrollButtons="auto"
          allowScrollButtonsMobile
          aria-label="Configurações da clínica"
        >
          {TABS.map((item) => (
            <Tab key={item.key} value={item.key} label={item.label} />
          ))}
        </Tabs>
      </Box>

      <Content />
    </Box>
  );
}
