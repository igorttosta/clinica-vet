import Box from "@mui/material/Box";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import type { DashboardMonth } from "shared-types";

// Laranja da marca escurecido: o tom do tema não tem contraste suficiente sobre branco.
const BAR_COLOR = "#D9661F";

// Uma série só: sem legenda, com o valor na ponta de cada barra.
export function ServiceBars({ items }: { items: DashboardMonth["byService"] }) {
  const max = Math.max(...items.map((item) => item.count));
  const total = items.reduce((sum, item) => sum + item.count, 0);

  return (
    <Box component="ul" sx={{ listStyle: "none", m: 0, p: 0 }}>
      {items.map((item) => {
        const share = Math.round((item.count / total) * 100);
        const detail = `${item.serviceName}: ${item.count} de ${total} atendimentos (${share}%)`;
        return (
          <Tooltip key={item.serviceId} title={detail} placement="top">
            <Box
              component="li"
              tabIndex={0}
              aria-label={detail}
              className="grid grid-cols-[6.5rem_minmax(0,1fr)] items-center gap-2 sm:grid-cols-[10rem_minmax(0,1fr)]"
              sx={{ "&:hover, &:focus-visible": { bgcolor: "action.hover" } }}
            >
              <Typography variant="body2" className="py-1.5">
                {item.serviceName}
              </Typography>
              <Box
                className="flex items-center gap-2 self-stretch"
                sx={{ borderLeft: 1, borderColor: "divider" }}
              >
                <Box
                  sx={{
                    // Sobra espaço para o número depois da maior barra.
                    width: `calc((100% - 3rem) * ${item.count / max})`,
                    height: 20,
                    bgcolor: BAR_COLOR,
                    borderRadius: "0 4px 4px 0",
                  }}
                />
                <Typography variant="body2">{item.count}</Typography>
              </Box>
            </Box>
          </Tooltip>
        );
      })}
    </Box>
  );
}
