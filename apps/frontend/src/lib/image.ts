// Preparo da foto do pet antes do envio: confere formato e tamanho, recorta no
// centro em quadrado e reduz. Como a imagem é redesenhada num canvas, os metadados
// da câmera (inclusive a localização GPS, quando a foto vem do celular) são descartados.

export const PHOTO_ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp"];
export const PHOTO_ACCEPT = PHOTO_ACCEPTED_TYPES.join(",");
export const PHOTO_MAX_BYTES = 5 * 1024 * 1024;
const OUTPUT_SIZE = 512;
const OUTPUT_QUALITY = 0.85;

// Confere formato e tamanho e abre a imagem já na orientação certa.
async function openImage(file: File): Promise<ImageBitmap> {
  if (!PHOTO_ACCEPTED_TYPES.includes(file.type)) {
    throw new Error("Use uma imagem JPG, PNG ou WebP.");
  }
  if (file.size > PHOTO_MAX_BYTES) {
    throw new Error("A imagem deve ter no máximo 5 MB.");
  }
  try {
    return await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new Error("Não foi possível ler essa imagem. Tente outro arquivo.");
  }
}

// Redesenha a imagem com o lado maior limitado. PNG mantém a transparência (logo);
// JPEG ganha fundo branco.
function drawScaled(bitmap: ImageBitmap, maxSide: number, type: "image/png" | "image/jpeg") {
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Não foi possível processar a imagem.");

  if (type === "image/jpeg") {
    context.fillStyle = "#fff";
    context.fillRect(0, 0, canvas.width, canvas.height);
  }
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return canvas;
}

function canvasToFile(canvas: HTMLCanvasElement, name: string, type: string): Promise<File> {
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) =>
        blob
          ? resolve(new File([blob], name, { type }))
          : reject(new Error("Não foi possível processar a imagem.")),
      type,
      OUTPUT_QUALITY
    )
  );
}

// Logo e foto da clínica: sem recorte, só reduzidos (e sem os metadados da câmera).
export async function prepareClinicImage(file: File, kind: "logo" | "cover"): Promise<File> {
  const bitmap = await openImage(file);
  try {
    return kind === "logo"
      ? await canvasToFile(drawScaled(bitmap, 512, "image/png"), "logo.png", "image/png")
      : await canvasToFile(drawScaled(bitmap, 1600, "image/jpeg"), "foto.jpg", "image/jpeg");
  } finally {
    bitmap.close();
  }
}

// Logo no PDF do histórico, que só entende PNG e JPEG.
export async function toPngImage(source: Blob, maxSide: number): Promise<string> {
  const bitmap = await createImageBitmap(source);
  try {
    return drawScaled(bitmap, maxSide, "image/png").toDataURL("image/png");
  } finally {
    bitmap.close();
  }
}

export async function preparePetPhoto(file: File): Promise<File> {
  const bitmap = await openImage(file);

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

// Converte uma imagem em JPEG já na orientação certa, reduzindo o lado maior. Usada no
// PDF do histórico, que não entende WebP nem a rotação gravada pela câmera.
export async function toJpegImage(
  source: Blob,
  maxSide: number
): Promise<{ dataUrl: string; width: number; height: number }> {
  const bitmap = await createImageBitmap(source, { imageOrientation: "from-image" });
  try {
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Não foi possível processar a imagem.");

    context.fillStyle = "#fff";
    context.fillRect(0, 0, width, height);
    context.drawImage(bitmap, 0, 0, width, height);
    return { dataUrl: canvas.toDataURL("image/jpeg", OUTPUT_QUALITY), width, height };
  } finally {
    bitmap.close();
  }
}
