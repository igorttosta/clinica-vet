import type { ReactNode } from "react";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";

export function PageHeader({ title, actions }: { title: string; actions?: ReactNode }) {
  return (
    <Box className="mb-4 flex flex-wrap items-center justify-between gap-2">
      <Typography
        variant="h4"
        component="h1"
        sx={{ fontSize: { xs: "1.5rem", sm: "2.125rem" } }}
      >
        {title}
      </Typography>
      {actions}
    </Box>
  );
}
