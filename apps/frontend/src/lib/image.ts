// Preparo da foto do pet antes do envio: confere formato e tamanho, recorta no
// centro em quadrado e reduz. Como a imagem é redesenhada num canvas, os metadados
// da câmera (inclusive a localização GPS, quando a foto vem do celular) são descartados.

export const PHOTO_ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp"];
export const PHOTO_ACCEPT = PHOTO_ACCEPTED_TYPES.join(",");
export const PHOTO_MAX_BYTES = 5 * 1024 * 1024;
const OUTPUT_SIZE = 512;
const OUTPUT_QUALITY = 0.85;

export async function preparePetPhoto(file: File): Promise<File> {
  if (!PHOTO_ACCEPTED_TYPES.includes(file.type)) {
    throw new Error("Use uma imagem JPG, PNG ou WebP.");
  }
  if (file.size > PHOTO_MAX_BYTES) {
    throw new Error("A imagem deve ter no máximo 5 MB.");
  }

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new Error("Não foi possível ler essa imagem. Tente outro arquivo.");
  }

  try {
    const side = Math.min(bitmap.width, bitmap.height);
    const canvas = document.createElement("canvas");
    canvas.width = OUTPUT_SIZE;
    canvas.height = OUTPUT_SIZE;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Não foi possível processar a imagem.");

    // Fundo branco: PNG com transparência não pode virar preto no JPEG.
    context.fillStyle = "#fff";
    context.fillRect(0, 0, OUTPUT_SIZE, OUTPUT_SIZE);
    context.drawImage(
      bitmap,
      (bitmap.width - side) / 2,
      (bitmap.height - side) / 2,
      side,
      side,
      0,
      0,
      OUTPUT_SIZE,
      OUTPUT_SIZE
    );

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", OUTPUT_QUALITY)
    );
    if (!blob) throw new Error("Não foi possível processar a imagem.");
    return new File([blob], "foto.jpg", { type: "image/jpeg" });
  } finally {
    bitmap.close();
  }
}
