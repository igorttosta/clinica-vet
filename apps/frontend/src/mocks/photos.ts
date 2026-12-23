import { HttpResponse } from "msw";

// Regras de upload da foto do pet. O backend real deve repetir essas conferências:
// o navegador já recorta e reduz a imagem, mas o servidor nunca confia nisso.
export const PHOTO_ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp"];
export const PHOTO_MAX_BYTES = 5 * 1024 * 1024;

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

function badRequest(message: string) {
  return HttpResponse.json({ message }, { status: 400 });
}

// Lê o multipart (campo "photo"). No mock a imagem vira data URL e fica em memória;
// no backend real seria gravada em um armazenamento de arquivos e viraria uma URL.
export async function readPhotoUpload(
  request: Request
): Promise<{ dataUrl: string } | { error: Response }> {
  let file: FormDataEntryValue | null = null;
  try {
    file = (await request.formData()).get("photo");
  } catch {
    // corpo que não é multipart: cai na checagem abaixo
  }

  if (!(file instanceof Blob)) return { error: badRequest("Envie a foto no campo \"photo\".") };
  if (!PHOTO_ACCEPTED_TYPES.includes(file.type)) {
    return { error: badRequest("Formato não aceito. Use JPG, PNG ou WebP.") };
  }
  if (file.size > PHOTO_MAX_BYTES) {
    return { error: badRequest("A imagem deve ter no máximo 5 MB.") };
  }
  return { dataUrl: await blobToDataUrl(file) };
}
