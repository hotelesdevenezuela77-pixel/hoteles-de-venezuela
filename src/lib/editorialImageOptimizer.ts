// =============================================================================
// OPTIMIZADOR DE IMÁGENES EN CLIENTE (CONVERSIÓN A .WEBP SIN LIBRERÍAS EXTERNAS)
// Redimensiona imágenes grandes a máximo 1200px de ancho manteniendo proporción
// y las codifica en WebP (q=0.84) antes de subirlas a Cloudflare R2.
// =============================================================================

export interface OptimizedImageResult {
  file: File;
  width: number;
  height: number;
  originalBytes: number;
  optimizedBytes: number;
  convertedToWebp: boolean;
}

const MAX_TARGET_WIDTH = 1200;
const WEBP_QUALITY = 0.84;

function loadImageElement(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("No se pudo decodificar la imagen seleccionada."));
    };
    img.src = objectUrl;
  });
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality: number
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mimeType, quality);
  });
}

export async function optimizeEditorialImageToWebp(
  inputFile: File,
  targetSlug = "imagen"
): Promise<OptimizedImageResult> {
  const originalBytes = inputFile.size;
  const safeBaseName =
    String(targetSlug || "imagen")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, "-")
      .replace(/^-+|-+$/g, "") || "imagen";

  if (typeof document === "undefined") {
    return {
      file: inputFile,
      width: 800,
      height: 520,
      originalBytes,
      optimizedBytes: originalBytes,
      convertedToWebp: inputFile.type === "image/webp",
    };
  }

  try {
    const img = await loadImageElement(inputFile);
    const srcW = img.naturalWidth || 800;
    const srcH = img.naturalHeight || 520;
    const scale = srcW > MAX_TARGET_WIDTH ? MAX_TARGET_WIDTH / srcW : 1;
    const targetW = Math.max(1, Math.round(srcW * scale));
    const targetH = Math.max(1, Math.round(srcH * scale));

    const canvas = document.createElement("canvas");
    canvas.width = targetW;
    canvas.height = targetH;

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      return {
        file: inputFile,
        width: srcW,
        height: srcH,
        originalBytes,
        optimizedBytes: originalBytes,
        convertedToWebp: inputFile.type === "image/webp",
      };
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, 0, 0, targetW, targetH);

    const webpBlob = await canvasToBlob(canvas, "image/webp", WEBP_QUALITY);
    if (webpBlob && webpBlob.type === "image/webp" && webpBlob.size > 0) {
      // Si el original ya era WebP y era más liviano que el re-encode, conservar original
      if (inputFile.type === "image/webp" && scale === 1 && inputFile.size <= webpBlob.size) {
        return {
          file: inputFile,
          width: srcW,
          height: srcH,
          originalBytes,
          optimizedBytes: inputFile.size,
          convertedToWebp: true,
        };
      }

      const webpFile = new File([webpBlob], `${safeBaseName}.webp`, {
        type: "image/webp",
      });
      return {
        file: webpFile,
        width: targetW,
        height: targetH,
        originalBytes,
        optimizedBytes: webpFile.size,
        convertedToWebp: true,
      };
    }

    return {
      file: inputFile,
      width: srcW,
      height: srcH,
      originalBytes,
      optimizedBytes: originalBytes,
      convertedToWebp: false,
    };
  } catch {
    return {
      file: inputFile,
      width: 800,
      height: 520,
      originalBytes,
      optimizedBytes: originalBytes,
      convertedToWebp: false,
    };
  }
}
