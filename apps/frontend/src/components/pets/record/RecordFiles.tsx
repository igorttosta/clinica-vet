"use client";

import { useRef, useState } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import Typography from "@mui/material/Typography";
import AttachFileIcon from "@mui/icons-material/AttachFile";
import DeleteOutlinedIcon from "@mui/icons-material/DeleteOutlined";
import DownloadIcon from "@mui/icons-material/Download";
import ImageOutlinedIcon from "@mui/icons-material/ImageOutlined";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import PictureAsPdfIcon from "@mui/icons-material/PictureAsPdf";
import { EXAM_FILE_MAX_BYTES, type RecordFile } from "shared-types";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { EXAM_FILE_ACCEPT, examFileError, formatFileSize } from "@/lib/clinical";
import { formatDateTime } from "@/lib/format";

interface Props {
  files: RecordFile[];
  title: string;
  attachLabel: string;
  emptyText: string;
  maxCount: number;
  limitMessage: string;
  removedFrom: string; // ex.: "do exame" (texto da confirmação de remoção)
  inputTestId: string;
  canAttach: boolean;
  canRemove: boolean;
  isUploading: boolean;
  isRemoving: boolean;
  actionError?: string | null; // erro do último envio ou remoção
  onResetAction: () => void;
  onUpload: (files: File[]) => void;
  onRemove: (fileId: string, onDone: () => void) => void;
  download: (fileId: string) => Promise<Blob>;
}

// Anexos de um registro do prontuário: abrir, baixar e (quem pode) anexar e remover.
export function RecordFiles({
  files,
  title,
  attachLabel,
  emptyText,
  maxCount,
  limitMessage,
  removedFrom,
  inputTestId,
  canAttach,
  canRemove,
  isUploading,
  isRemoving,
  actionError,
  onResetAction,
  onUpload,
  onRemove,
  download,
}: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busyFileId, setBusyFileId] = useState<string | null>(null);
  const [removing, setRemoving] = useState<RecordFile | null>(null);

  const handleSelect = (list: FileList | null) => {
    const picked = Array.from(list ?? []);
    if (inputRef.current) inputRef.current.value = ""; // permite escolher o mesmo arquivo de novo
    if (picked.length === 0) return;

    if (files.length + picked.length > maxCount) {
      setMessage(limitMessage);
      return;
    }
    for (const file of picked) {
      const error = examFileError(file, EXAM_FILE_MAX_BYTES);
      if (error) {
        setMessage(`${file.name}: ${error}`);
        return;
      }
    }

    setMessage(null);
    onResetAction();
    onUpload(picked);
  };

  // O arquivo exige a sessão, então é buscado com o token e aberto a partir da memória.
  const fetchFile = async (file: RecordFile, mode: "open" | "download") => {
    // A aba abre já no clique: depois de uma espera o navegador bloquearia o pop-up.
    const tab = mode === "open" ? window.open("", "_blank") : null;
    setMessage(null);
    setBusyFileId(file.id);
    try {
      const blob = await download(file.id);
      const url = URL.createObjectURL(blob);
      if (tab) {
        tab.location.href = url;
      } else {
        const link = document.createElement("a");
        link.href = url;
        link.download = file.originalName;
        document.body.append(link);
        link.click();
        link.remove();
      }
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (error) {
      tab?.close();
      setMessage(error instanceof Error ? error.message : "Não foi possível abrir o arquivo.");
    } finally {
      setBusyFileId(null);
    }
  };

  const errorMessage = message ?? actionError ?? null;

  return (
    <Box className="flex flex-col gap-1">
      <Box className="flex flex-wrap items-center justify-between gap-2">
        <Typography variant="caption" color="text.secondary">
          {title} ({files.length})
        </Typography>
        {canAttach && (
          <>
            <input
              ref={inputRef}
              type="file"
              hidden
              multiple
              accept={EXAM_FILE_ACCEPT}
              data-testid={inputTestId}
              onChange={(event) => handleSelect(event.target.files)}
            />
            <Button
              size="small"
              startIcon={<AttachFileIcon />}
              loading={isUploading}
              disabled={files.length >= maxCount}
              onClick={() => inputRef.current?.click()}
            >
              {attachLabel}
            </Button>
          </>
        )}
      </Box>

      {files.length === 0 && (
        <Typography variant="body2" color="text.secondary">
          {emptyText}
        </Typography>
      )}

      {files.map((file) => (
        <Box key={file.id} className="flex items-center gap-2">
          {file.mimeType === "application/pdf" ? (
            <PictureAsPdfIcon fontSize="small" color="action" />
          ) : (
            <ImageOutlinedIcon fontSize="small" color="action" />
          )}
          <Box className="min-w-0 flex-1">
            <Typography variant="body2" noWrap title={file.originalName}>
              {file.originalName}
            </Typography>
            <Typography variant="caption" color="text.secondary" noWrap component="div">
              {formatFileSize(file.sizeBytes)} · {formatDateTime(file.uploadedAt)}
            </Typography>
          </Box>
          <IconButton
            size="small"
            aria-label={`Abrir ${file.originalName}`}
            disabled={busyFileId === file.id}
            onClick={() => fetchFile(file, "open")}
          >
            <OpenInNewIcon fontSize="small" />
          </IconButton>
          <IconButton
            size="small"
            aria-label={`Baixar ${file.originalName}`}
            disabled={busyFileId === file.id}
            onClick={() => fetchFile(file, "download")}
          >
            <DownloadIcon fontSize="small" />
          </IconButton>
          {canRemove && (
            <IconButton
              size="small"
              aria-label={`Remover ${file.originalName}`}
              onClick={() => {
                onResetAction();
                setRemoving(file);
              }}
            >
              <DeleteOutlinedIcon fontSize="small" />
            </IconButton>
          )}
        </Box>
      ))}

      {errorMessage && (
        <Alert
          severity="error"
          onClose={() => {
            setMessage(null);
            onResetAction();
          }}
        >
          {errorMessage}
        </Alert>
      )}

      <ConfirmDialog
        open={!!removing}
        title="Remover o arquivo?"
        description={
          <>
            <strong>{removing?.originalName}</strong> será apagado {removedFrom}. Essa ação não
            pode ser desfeita.
          </>
        }
        confirmLabel="Remover"
        destructive
        isPending={isRemoving}
        errorMessage={removing ? actionError : null}
        onConfirm={() => removing && onRemove(removing.id, () => setRemoving(null))}
        onClose={() => {
          onResetAction();
          setRemoving(null);
        }}
      />
    </Box>
  );
}
