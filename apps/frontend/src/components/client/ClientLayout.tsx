"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import AppBar from "@mui/material/AppBar";
import Box from "@mui/material/Box";
import CircularProgress from "@mui/material/CircularProgress";
import Container from "@mui/material/Container";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import Toolbar from "@mui/material/Toolbar";
import Typography from "@mui/material/Typography";
import EventIcon from "@mui/icons-material/Event";
import PersonIcon from "@mui/icons-material/Person";
import PetsIcon from "@mui/icons-material/Pets";
import { SessionControls } from "@/components/common/SessionControls";
import { useAuthStore } from "@/store/authStore";
import { canAccessAdminArea } from "@/lib/permissions";

const TABS = [
  { href: "/minha-conta", label: "Meus dados", icon: <PersonIcon /> },
  { href: "/minha-conta/pets", label: "Meus pets", icon: <PetsIcon /> },
  { href: "/minha-conta/agendamentos", label: "Agendamentos", icon: <EventIcon /> },
];

export default function ClientLayout({ children }: { children: React.ReactNode }) {
  const hasHydrated = useAuthStore((s) => s.hasHydrated);
  const role = useAuthStore((s) => s.user?.role);
  const router = useRouter();
  const pathname = usePathname();
  const allowed = role === "CLIENTE";

  useEffect(() => {
    if (!hasHydrated || allowed) return;
    // Equipe não usa a área do cliente: manda para o painel.
    router.replace(canAccessAdminArea(role) ? "/admin" : "/login");
  }, [hasHydrated, allowed, role, router]);

  if (!hasHydrated || !allowed) {
    return (
      <Box className="flex min-h-screen items-center justify-center">
        <CircularProgress />
      </Box>
    );
  }

  const activeTab =
    TABS.filter((t) => pathname === t.href || pathname.startsWith(`${t.href}/`))
      .sort((a, b) => b.href.length - a.href.length)[0]?.href ?? false;

  return (
    <Box className="min-h-screen">
      <AppBar position="static" color="primary" elevation={0}>
        <Toolbar sx={{ justifyContent: "space-between", gap: 1 }}>
          <Typography
            variant="h6"
            component="span"
            noWrap
            sx={{ fontSize: { xs: "1rem", sm: "1.25rem" } }}
          >
            Clínica Veterinária
          </Typography>
          <SessionControls />
        </Toolbar>
      </AppBar>

      <Box sx={{ bgcolor: "background.paper", borderBottom: 1, borderColor: "divider" }}>
        <Container maxWidth="md" disableGutters>
          <Tabs value={activeTab} variant="fullWidth" aria-label="Navegação da área do cliente">
            {TABS.map((tab) => (
              <Tab
                key={tab.href}
                component={Link}
                href={tab.href}
                value={tab.href}
                label={tab.label}
                icon={tab.icon}
                iconPosition="top"
                sx={{ px: 0.5, fontSize: { xs: "0.75rem", sm: "0.875rem" } }}
              />
            ))}
          </Tabs>
        </Container>
      </Box>

      <Container maxWidth="md" component="main" className="py-4 sm:py-6">
        {children}
      </Container>
    </Box>
  );
}
