import Paper from "@mui/material/Paper";
import Typography from "@mui/material/Typography";

interface Props {
  label: string;
  value: number | undefined; // undefined enquanto carrega
  hint?: string;
}

export function StatTile({ label, value, hint }: Props) {
  return (
    <Paper variant="outlined" className="p-3">
      <Typography variant="body2" color="text.secondary">
        {label}
      </Typography>
      <Typography component="p" sx={{ fontSize: "1.75rem", fontWeight: 600, lineHeight: 1.3 }}>
        {value ?? "–"}
      </Typography>
      {hint && (
        <Typography variant="caption" color="text.secondary" component="p">
          {hint}
        </Typography>
      )}
    </Paper>
  );
}
