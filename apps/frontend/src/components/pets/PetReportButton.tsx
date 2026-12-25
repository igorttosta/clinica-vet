"use client";

import { useState } from "react";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Snackbar from "@mui/material/Snackbar";
import PictureAsPdfIcon from "@mui/icons-material/PictureAsPdf";
import { ApiError } from "@/lib/api/base";

interface Message {
  severity: "error" | "warning";
  text: string;
}

function saveFile(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  // Dá tempo de o navegador começar o download antes de liberar a memória.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

// Baixa o histórico de saúde do pet em PDF, para o tutor levar a outro veterinário.
export function PetReportButton({ petId }: { petId: string }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<Message | null>(null);

  const generate = async () => {
    setBusy(true);
    setMessage(null);
    try {
      const { buildHealthReport } = await import("@/lib/report/buildHealthReport");
      const report = await buildHealthReport(petId);
      saveFile(report.blob, report.fileName);

      const warnings = [
        report.missingFileCount > 0 &&
          `Laudos que não puderam ser incluídos: ${report.missingFileCount}.`,
        report.withheldExamCount > 0 &&
          `Exames ainda não liberados ao tutor ficaram de fora: ${report.withheldExamCount}.`,
      ].filter(Boolean);
      if (warnings.length > 0) setMessage({ severity: "warning", text: warnings.join(" ") });
    } catch (error) {
      setMessage({
        severity: "error",
        text: error instanceof ApiError ? error.message : "Não foi possível gerar o PDF. Tente de novo.",
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Button
        variant="outlined"
        startIcon={<PictureAsPdfIcon />}
        loading={busy}
        loadingPosition="start"
        onClick={generate}
      >
        Baixar histórico (PDF)
      </Button>
      <Snackbar
        open={!!message}
        onClose={(_, reason) => reason !== "clickaway" && setMessage(null)}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      >
        <Alert severity={message?.severity} onClose={() => setMessage(null)} variant="filled">
          {message?.text}
        </Alert>
      </Snackbar>
    </>
  );
}
