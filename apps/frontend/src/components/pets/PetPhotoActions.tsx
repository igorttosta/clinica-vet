"use client";

import { useRef, useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";
import DeleteOutlinedIcon from "@mui/icons-material/DeleteOutlined";
import PhotoCameraIcon from "@mui/icons-material/PhotoCamera";
import { PHOTO_ACCEPT, preparePetPhoto } from "@/lib/image";

interface Props {
  hasPhoto: boolean;
  // Envio em andamento do lado de quem usa (o recorte da imagem é controlado aqui).
  busy?: boolean;
  // Recebe a foto já recortada e reduzida. Se rejeitar, a mensagem aparece abaixo dos botões.
  onSelect: (file: File) => void | Promise<unknown>;
  onRemove: () => void | Promise<unknown>;
  // Avisa quando o recorte da imagem começa/termina, para quem usa não salvar no meio.
  onProcessingChange?: (processing: boolean) => void;
}

// Botões "Adicionar/Trocar foto" e "Remover foto". Não sabe para onde a foto vai:
// no formulário da clínica ela só fica guardada até "Salvar"; no cartão do tutor é enviada na hora.
export function PetPhotoActions({
  hasPhoto,
  busy = false,
  onSelect,
  onRemove,
  onProcessingChange,
}: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const disabled = busy || processing;

  const run = async (action: () => void | Promise<unknown>) => {
    setError(null);
    try {
      await action();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível concluir a ação.");
    }
  };

  const handleFile = async (file: File) => {
    setProcessing(true);
    onProcessingChange?.(true);
    await run(async () => onSelect(await preparePetPhoto(file)));
    setProcessing(false);
    onProcessingChange?.(false);
  };

  return (
    <Box>
      <Box className="flex flex-wrap gap-1">
        <Button
          size="small"
          startIcon={<PhotoCameraIcon />}
          disabled={disabled}
          onClick={() => inputRef.current?.click()}
        >
          {hasPhoto ? "Trocar foto" : "Adicionar foto"}
        </Button>
        {hasPhoto && (
          <Button
            size="small"
            color="error"
            startIcon={<DeleteOutlinedIcon />}
            disabled={disabled}
            onClick={() => run(onRemove)}
          >
            Remover foto
          </Button>
        )}
      </Box>

      <input
        ref={inputRef}
        type="file"
        accept={PHOTO_ACCEPT}
        hidden
        data-testid="pet-photo-input"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = ""; // permite escolher o mesmo arquivo de novo
          if (file) handleFile(file);
        }}
      />

      {error && (
        <Typography variant="caption" color="error" role="alert" component="p" sx={{ mt: 0.5 }}>
          {error}
        </Typography>
      )}
    </Box>
  );
}
