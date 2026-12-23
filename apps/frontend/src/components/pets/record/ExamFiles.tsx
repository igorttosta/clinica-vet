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
import {
  EXAM_FILE_MAX_BYTES,
  EXAM_FILE_MAX_COUNT,
  type ExamFile,
  type PetExam,
} from "shared-types";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { useExamAction } from "@/hooks/useClinical";
import { examsApi } from "@/lib/api/clinical";
import { EXAM_FILE_ACCEPT, examFileError, formatFileSize } from "@/lib/clinical";
import { formatDateTime } from "@/lib/format";

interface Props {
  exam: PetExam;
  petId: string;
  canEdit: boolean; // anexar e remover
}

// Laudos do exame: abrir, baixar e (quem registra) anexar e remover.
export function ExamFiles({ exam, petId, canEdit }: Props) {
  const action = useExamAction(petId);
  const inputRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busyFileId, setBusyFileId] = useState<string | null>(null);
  const [removing, setRemoving] = useState<ExamFile | null>(null);

  const canAttach = canEdit && exam.status !== "CANCELADO";
  const full = exam.files.length >= EXAM_FILE_MAX_COUNT;

  const handleSelect = (list: FileList | null) => {
    const picked = Array.from(list ?? []);
    if (inputRef.current) inputRef.current.value = ""; // permite escolher o mesmo arquivo de novo
    if (picked.length === 0) return;

    if (exam.files.length + picked.length > EXAM_FILE_MAX_COUNT) {
      setMessage(`Cada exame aceita até ${EXAM_FILE_MAX_COUNT} arquivos.`);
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
    action.reset();
    action.mutate({ type: "upload", id: exam.id, files: picked });
  };

  // O laudo exige a sessão, então é buscado com o token e aberto a partir da memória.
  const fetchFile = async (file: ExamFile, mode: "open" | "download") => {
    // A aba abre já no clique: depois de uma espera o navegador bloquearia o pop-up.
    const tab = mode === "open" ? window.open("", "_blank") : null;
    setMessage(null);
    setBusyFileId(file.id);
    try {
      const blob = await examsApi.downloadFile(exam.id, file.id);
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

  const errorMessage = message ?? action.error?.message ?? null;

  return (
    <Box className="flex flex-col gap-1">
      <Box className="flex flex-wrap items-center justify-between gap-2">
        <Typography variant="caption" color="text.secondary">
          Arquivos ({exam.files.length})
        </Typography>
        {canAttach && (
          <>
            <input
              ref={inputRef}
              type="file"
              hidden
              multiple
              accept={EXAM_FILE_ACCEPT}
              data-testid={`exam-file-input-${exam.id}`}
              onChange={(event) => handleSelect(event.target.files)}
            />
            <Button
              size="small"
              startIcon={<AttachFileIcon />}
              loading={action.isPending && action.variables?.type === "upload"}
              disabled={full}
              onClick={() => inputRef.current?.click()}
            >
              Anexar arquivo
            </Button>
          </>
        )}
      </Box>

      {exam.files.length === 0 && (
        <Typography variant="body2" color="text.secondary">
          Nenhum arquivo anexado.
        </Typography>
      )}

      {exam.files.map((file) => (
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
          {canEdit && (
            <IconButton
              size="small"
              aria-label={`Remover ${file.originalName}`}
              onClick={() => {
                action.reset();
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
            action.reset();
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
            <strong>{removing?.originalName}</strong> será apagado do exame. Essa ação não pode ser
            desfeita.
          </>
        }
        confirmLabel="Remover"
        destructive
        isPending={action.isPending}
        errorMessage={removing ? action.error?.message : null}
        onConfirm={() =>
          removing &&
          action.mutate(
            { type: "removeFile", id: exam.id, fileId: removing.id },
            { onSuccess: () => setRemoving(null) }
          )
        }
        onClose={() => {
          action.reset();
          setRemoving(null);
        }}
      />
    </Box>
  );
}
