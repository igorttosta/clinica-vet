"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import AppBar from "@mui/material/AppBar";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import CircularProgress from "@mui/material/CircularProgress";
import Container from "@mui/material/Container";
import Grid from "@mui/material/Grid";
import MuiLink from "@mui/material/Link";
import Paper from "@mui/material/Paper";
import Toolbar from "@mui/material/Toolbar";
import Typography from "@mui/material/Typography";
import ContentCutIcon from "@mui/icons-material/ContentCut";
import EmailOutlinedIcon from "@mui/icons-material/EmailOutlined";
import EventAvailableIcon from "@mui/icons-material/EventAvailable";
import FacebookIcon from "@mui/icons-material/Facebook";
import InstagramIcon from "@mui/icons-material/Instagram";
import PetsIcon from "@mui/icons-material/Pets";
import PhoneOutlinedIcon from "@mui/icons-material/PhoneOutlined";
import PlaceOutlinedIcon from "@mui/icons-material/PlaceOutlined";
import VaccinesIcon from "@mui/icons-material/Vaccines";
import WhatsAppIcon from "@mui/icons-material/WhatsApp";
import type { PublicClinic, ServiceType } from "shared-types";
import { ClinicBrand } from "@/components/clinic/ClinicBrand";
import { ErrorState } from "@/components/common/ErrorState";
import { useClinic } from "@/hooks/useClinic";
import { formatAddress } from "@/lib/format";
import { formatCnpj, formatPhone } from "@/lib/masks";
import { WEEKDAY_NAMES, WEEKDAY_ORDER } from "@/lib/schedule";

const SERVICE_ICONS: Record<ServiceType, ReactNode> = {
  CONSULTA: <EventAvailableIcon fontSize="large" color="primary" />,
  VACINACAO: <VaccinesIcon fontSize="large" color="primary" />,
  BANHO: <PetsIcon fontSize="large" color="primary" />,
  TOSA: <ContentCutIcon fontSize="large" color="primary" />,
  OUTRO: <PetsIcon fontSize="large" color="primary" />,
};

export default function Home() {
  const clinic = useClinic();

  return (
    <Box className="min-h-screen">
      <AppBar position="static" color="transparent" elevation={0}>
        <Toolbar className="justify-between gap-2">
          <Box sx={{ color: "primary.main", minWidth: 0 }}>
            <ClinicBrand />
          </Box>
          <Box className="flex shrink-0 gap-1 sm:gap-2">
            <Button
              component={Link}
              href="/login"
              color="inherit"
              size="small"
              sx={{ whiteSpace: "nowrap" }}
            >
              Entrar
            </Button>
            <Button
              component={Link}
              href="/cadastro"
              variant="contained"
              size="small"
              sx={{ whiteSpace: "nowrap" }}
            >
              Cadastrar
            </Button>
          </Box>
        </Toolbar>
      </AppBar>

      {clinic.isPending && (
        <Box className="flex justify-center py-16">
          <CircularProgress />
        </Box>
      )}
      {clinic.isError && (
        <Container maxWidth="sm" className="py-16">
          <ErrorState message="Erro ao carregar a página." onRetry={() => clinic.refetch()} />
        </Container>
      )}
      {clinic.data && <Content clinic={clinic.data} />}
    </Box>
  );
}

function Content({ clinic }: { clinic: PublicClinic }) {
  const onPhoto = !!clinic.coverUrl;

  return (
    <>
      <Box
        sx={
          onPhoto
            ? {
                // Véu escuro para o texto continuar legível sobre qualquer foto.
                backgroundImage: `linear-gradient(rgba(0,0,0,.55), rgba(0,0,0,.55)), url("${clinic.coverUrl}")`,
                backgroundSize: "cover",
                backgroundPosition: "center",
                color: "common.white",
              }
            : undefined
        }
      >
        <Container maxWidth="md" className="flex flex-col items-center gap-4 py-16 text-center">
          <Typography
            variant="h3"
            component="h1"
            sx={{ fontWeight: 700, fontSize: { xs: "2.25rem", sm: "3rem" } }}
          >
            {clinic.tagline ?? clinic.name}
          </Typography>
          <Typography
            variant="h6"
            className="max-w-xl"
            sx={{ color: onPhoto ? "inherit" : "text.secondary" }}
          >
            Agende consultas, acompanhe o prontuário e a carteira de vacinação do seu pet num
            só lugar.
          </Typography>
          <Box className="flex flex-wrap justify-center gap-3 pt-2">
            <Button component={Link} href="/cadastro" variant="contained" size="large">
              Criar minha conta
            </Button>
            <Button
              component={Link}
              href="/login"
              variant="outlined"
              color={onPhoto ? "inherit" : "primary"}
              size="large"
            >
              Já sou cliente
            </Button>
          </Box>
        </Container>
      </Box>

      <Container maxWidth="md" className="flex flex-col gap-10 py-10">
        {clinic.services.length > 0 && (
          <Box component="section">
            <Heading>Nossos serviços</Heading>
            <Grid container spacing={2}>
              {clinic.services.map((service) => (
                <Grid key={service.id} size={{ xs: 12, sm: 6, md: 4 }}>
                  <Paper className="flex h-full flex-col items-start gap-2 p-4" variant="outlined">
                    {SERVICE_ICONS[service.type]}
                    <Typography variant="h6" component="h3">
                      {service.name}
                    </Typography>
                    {service.description && (
                      <Typography color="text.secondary">{service.description}</Typography>
                    )}
                  </Paper>
                </Grid>
              ))}
            </Grid>
          </Box>
        )}

        {clinic.about && (
          <Box component="section">
            <Heading>Sobre a clínica</Heading>
            <Typography sx={{ whiteSpace: "pre-line" }}>{clinic.about}</Typography>
          </Box>
        )}

        <Grid container spacing={3}>
          <Grid size={{ xs: 12, sm: 6 }} component="section">
            <Heading>Horário de funcionamento</Heading>
            <OpeningHours clinic={clinic} />
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }} component="section">
            <Heading>Onde estamos e contato</Heading>
            <Contacts clinic={clinic} />
          </Grid>
        </Grid>

        <Typography variant="body2" color="text.secondary" className="text-center">
          {clinic.name}
          {clinic.cnpj && ` · CNPJ ${formatCnpj(clinic.cnpj)}`}
        </Typography>
      </Container>
    </>
  );
}

function Heading({ children }: { children: ReactNode }) {
  return (
    <Typography variant="h5" component="h2" sx={{ mb: 2, fontWeight: 600 }}>
      {children}
    </Typography>
  );
}

function OpeningHours({ clinic }: { clinic: PublicClinic }) {
  return (
    <Box component="dl" sx={{ m: 0 }}>
      {WEEKDAY_ORDER.map((weekday) => {
        const day = clinic.openingHours.find((d) => d.weekday === weekday);
        let text = "Fechado";
        if (day?.open) {
          text =
            day.breakStart && day.breakEnd
              ? `${day.start}–${day.breakStart} e ${day.breakEnd}–${day.end}`
              : `${day.start}–${day.end}`;
        }
        return (
          <Box key={weekday} className="flex justify-between gap-3 py-0.5">
            <Typography component="dt">{WEEKDAY_NAMES[weekday]}</Typography>
            <Typography
              component="dd"
              color={day?.open ? "text.primary" : "text.secondary"}
              sx={{ m: 0 }}
            >
              {text}
            </Typography>
          </Box>
        );
      })}
    </Box>
  );
}

function Contacts({ clinic }: { clinic: PublicClinic }) {
  const address = formatAddress(clinic.address);
  const items: { icon: ReactNode; text: string; href: string }[] = [];

  if (address) {
    items.push({
      icon: <PlaceOutlinedIcon color="primary" />,
      text: address,
      href: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`,
    });
  }
  if (clinic.phone) {
    items.push({
      icon: <PhoneOutlinedIcon color="primary" />,
      text: formatPhone(clinic.phone),
      href: `tel:+55${clinic.phone}`,
    });
  }
  if (clinic.whatsapp) {
    items.push({
      icon: <WhatsAppIcon color="primary" />,
      text: formatPhone(clinic.whatsapp),
      href: `https://wa.me/55${clinic.whatsapp}`,
    });
  }
  if (clinic.email) {
    items.push({
      icon: <EmailOutlinedIcon color="primary" />,
      text: clinic.email,
      href: `mailto:${clinic.email}`,
    });
  }
  if (clinic.instagram) {
    items.push({
      icon: <InstagramIcon color="primary" />,
      text: `@${clinic.instagram}`,
      href: `https://instagram.com/${clinic.instagram}`,
    });
  }
  if (clinic.facebook) {
    items.push({
      icon: <FacebookIcon color="primary" />,
      text: clinic.facebook,
      href: `https://facebook.com/${clinic.facebook}`,
    });
  }

  if (items.length === 0) {
    return <Typography color="text.secondary">Contato ainda não informado.</Typography>;
  }

  return (
    <Box component="ul" className="flex flex-col gap-2" sx={{ listStyle: "none", m: 0, p: 0 }}>
      {items.map((item) => (
        <Box component="li" key={item.href} className="flex items-start gap-2">
          {item.icon}
          <MuiLink
            href={item.href}
            // Mapa e redes abrem em outra aba; telefone e e-mail chamam o aplicativo.
            {...(item.href.startsWith("http") && { target: "_blank", rel: "noopener noreferrer" })}
            color="inherit"
            underline="hover"
            sx={{ overflowWrap: "anywhere" }}
          >
            {item.text}
          </MuiLink>
        </Box>
      ))}
    </Box>
  );
}
