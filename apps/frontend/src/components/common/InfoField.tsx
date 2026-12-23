import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";

// Par "rótulo pequeno + valor", usado em telas de visualização de dados.
export function InfoField({ label, value }: { label: string; value: string }) {
  return (
    <Box>
      <Typography variant="caption" color="text.secondary" component="div">
        {label}
      </Typography>
      <Typography>{value}</Typography>
    </Box>
  );
}
