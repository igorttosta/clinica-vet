import type { ReactNode } from "react";
import NextLink from "next/link";
import Avatar from "@mui/material/Avatar";
import Box from "@mui/material/Box";
import MuiLink from "@mui/material/Link";
import Paper from "@mui/material/Paper";
import Typography from "@mui/material/Typography";
import { getInitials } from "@/lib/format";

interface Props {
  title: string;
  href?: string; // quando informado, o título vira link para a página de detalhe
  subtitle?: string;
  badges?: ReactNode;
  details?: { label: string; value: ReactNode }[];
  actions?: ReactNode;
}

// Card padrão das listagens em grade (pessoas e afins).
export function EntityCard({ title, href, subtitle, badges, details, actions }: Props) {
  return (
    <Paper variant="outlined" className="flex h-full flex-col gap-3 p-4">
      <Box className="flex items-center gap-3">
        <Avatar sx={{ bgcolor: "primary.main" }}>{getInitials(title)}</Avatar>
        <Box className="min-w-0">
          <Typography variant="subtitle1" noWrap sx={{ fontWeight: 600 }}>
            {href ? (
              <MuiLink component={NextLink} href={href} color="inherit" underline="hover">
                {title}
              </MuiLink>
            ) : (
              title
            )}
          </Typography>
          {subtitle && (
            <Typography variant="body2" color="text.secondary" noWrap>
              {subtitle}
            </Typography>
          )}
        </Box>
      </Box>

      {badges && <Box className="flex flex-wrap items-center gap-1">{badges}</Box>}

      {details && details.length > 0 && (
        <Box className="mt-auto flex flex-col gap-0.5">
          {details.map((detail) => (
            <Typography key={detail.label} variant="body2" color="text.secondary">
              {detail.label}:{" "}
              <Box component="span" sx={{ color: "text.primary" }}>
                {detail.value}
              </Box>
            </Typography>
          ))}
        </Box>
      )}

      {actions && <Box className="flex flex-wrap items-center gap-1">{actions}</Box>}
    </Paper>
  );
}
