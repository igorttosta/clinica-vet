"use client";

import { useState, type ChangeEvent } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";
import ImageOutlinedIcon from "@mui/icons-material/ImageOutlined";
import type { ClinicImageKind } from "shared-types";
import { PHOTO_ACCEPT, prepareClinicImage } from "@/lib/image";

interface Props {
  kind: ClinicImageKind;
  label: string;
  help: string;
  url: string | null;
  busy?: boolean;
  onPick: (file: File) => void;
  onRemove: () => void;
}

// Escolhe o logo ou a foto, já reduzindo o arquivo antes de entregar.
export function ImagePicker({ kind, label, help, url, busy, onPick, onRemove }: Props) {
  const [error, setError] = useState<string | null>(null);
  const isLogo = kind === "logo";

  const handleChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.target;
    const file = input.files?.[0];
    input.value = ""; // permite escolher o mesmo arquivo de novo
    if (!file) return;
    setError(null);
    try {
      onPick(await prepareClinicImage(file, kind));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Não foi possível usar essa imagem.");
    }
  };

  return (
    <Box>
      <Typography variant="subtitle2" gutterBottom>
        {label}
      </Typography>
      <Box
        sx={{
          height: 120,
          width: isLogo ? 120 : "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          border: 1,
          borderColor: "divider",
          borderRadius: 2,
          overflow: "hidden",
          bgcolor: "background.paper",
        }}
      >
        {url ? (
          <Box
            component="img"
            src={url}
            alt={label}
            sx={{ width: "100%", height: "100%", objectFit: isLogo ? "contain" : "cover" }}
          />
        ) : (
          <ImageOutlinedIcon sx={{ fontSize: 40, color: "text.disabled" }} />
        )}
      </Box>

      <Box className="mt-2 flex flex-wrap gap-2">
        <Button component="label" variant="outlined" size="small" loading={busy}>
          {url ? "Trocar" : "Escolher imagem"}
          <input type="file" accept={PHOTO_ACCEPT} onChange={handleChange} hidden />
        </Button>
        {url && (
          <Button size="small" color="error" onClick={onRemove} disabled={busy}>
            Remover
          </Button>
        )}
      </Box>
      <Typography
        variant="caption"
        color={error ? "error" : "text.secondary"}
        component="p"
        sx={{ mt: 0.5 }}
      >
        {error ?? help}
      </Typography>
    </Box>
  );
}
