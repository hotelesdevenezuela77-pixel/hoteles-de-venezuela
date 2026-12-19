// =============================================================================
// CLOUDFLARE PAGES FUNCTION: POST /api/editorial-media-upload
// Subida segura de imágenes públicas de Reportajes Top-10 hacia Cloudflare R2.
//
// Seguridad:
//   - Valida JWT de Supabase y rol `admin` estricto o `marketing_seo`.
//   - Valida MIME permitido (image/webp, image/jpeg, image/png), magic bytes y
//     tamaño máximo (5 MB).
//   - Fuerza prefijo seguro `editorial-reports/{slug}/{itemSlug}-{ts}.{ext}`.
//   - Cero credenciales o tokens R2 expuestos al frontend (usa binding R2 nativo).
//
// Variables / Bindings en Cloudflare Pages:
//   - ASSETS_R2 (o EDITORIAL_R2_BUCKET)  -> R2 Bucket Binding
//   - R2_PUBLIC_BASE_URL (opcional)      -> Ej. https://media.hotelesdevenezuela.com
//   - SUPABASE_SERVICE_ROLE_KEY (opc.)   -> Para consulta de rol marketing_seo
// =============================================================================

import { verifyEditorialEditorRequest } from "../_lib/adminAccess";

const DEFAULT_SUPABASE_URL = "https://ghgetcznlrilgocwigmj.supabase.co";
const DEFAULT_SUPABASE_ANON_KEY = "sb_publishable_0ycztlhClHILzkaEml6gyw_rADY60GR";
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB

const ALLOWED_MIME_EXT: Record<string, string> = {
  "image/webp": "webp",
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/pjpeg": "jpg",
  "image/png": "png",
};

const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

interface R2BucketLike {
  put: (
    key: string,
    value: ArrayBuffer | ReadableStream | string | Blob,
    options?: {
      httpMetadata?: {
        contentType?: string;
        cacheControl?: string;
      };
      customMetadata?: Record<string, string>;
    }
  ) => Promise<unknown>;
}

interface UploadEnv {
  ASSETS_R2?: R2BucketLike;
  EDITORIAL_R2_BUCKET?: R2BucketLike;
  R2_BUCKET?: R2BucketLike;
  R2_PUBLIC_BASE_URL?: string;
  VITE_MEDIA_CDN_BASE_URL?: string;
  VITE_SUPABASE_URL?: string;
  SUPABASE_URL?: string;
  VITE_SUPABASE_ANON_KEY?: string;
  SUPABASE_ANON_KEY?: string;
  SUPABASE_SERVICE_ROLE_KEY?: string;
}

function jsonResponse(payload: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      ...CORS_HEADERS,
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

function sanitizeSlugSegment(raw: string, fallback: string): string {
  const clean = String(raw || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/-{2,}/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 72);
  return clean || fallback;
}

function detectImageMimeFromBytes(bytes: Uint8Array): string | null {
  if (bytes.length < 12) return null;
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47
  ) {
    return "image/png";
  }
  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "image/jpeg";
  }
  // WEBP: RIFF....WEBP
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return "image/webp";
  }
  return null;
}

export async function onRequestOptions(): Promise<Response> {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
}

export async function onRequestGet(): Promise<Response> {
  return jsonResponse(
    { ok: false, error: "Método no permitido. Usa POST multipart/form-data para subir imágenes a R2." },
    405
  );
}

export async function onRequestPost(context: {
  request: Request;
  env: UploadEnv;
}): Promise<Response> {
  const { request, env } = context;

  const supabaseUrl = (env.SUPABASE_URL || env.VITE_SUPABASE_URL || DEFAULT_SUPABASE_URL).replace(/\/+$/, "");
  const anonKey = env.SUPABASE_ANON_KEY || env.VITE_SUPABASE_ANON_KEY || DEFAULT_SUPABASE_ANON_KEY;
  const serviceRoleKey = env.SUPABASE_SERVICE_ROLE_KEY;

  const authCheck = await verifyEditorialEditorRequest(
    request.headers.get("Authorization"),
    supabaseUrl,
    anonKey,
    serviceRoleKey
  );

  if (!authCheck.editor) {
    return jsonResponse(
      { ok: false, error: authCheck.error || "No autorizado para subir archivos editoriales." },
      authCheck.status || 403
    );
  }

  const r2Bucket = env.ASSETS_R2 || env.EDITORIAL_R2_BUCKET || env.R2_BUCKET;
  if (!r2Bucket) {
    return jsonResponse(
      {
        ok: false,
        error:
          "Binding R2 no configurado en Cloudflare Pages. Vincula el bucket R2 como ASSETS_R2 en Settings → Functions → R2 Bucket Bindings.",
        missing_binding: "ASSETS_R2",
      },
      503
    );
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return jsonResponse(
      { ok: false, error: "Solicitud inválida: se requiere multipart/form-data con el campo file." },
      400
    );
  }

  const fileEntry = formData.get("file");
  if (!fileEntry || typeof fileEntry === "string") {
    return jsonResponse({ ok: false, error: "Debes adjuntar una imagen en el campo 'file'." }, 400);
  }

  const file = fileEntry as File;
  if (file.size <= 0) {
    return jsonResponse({ ok: false, error: "El archivo de imagen está vacío." }, 400);
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return jsonResponse(
      {
        ok: false,
        error: `La imagen supera el máximo permitido de ${Math.round(MAX_UPLOAD_BYTES / (1024 * 1024))} MB.`,
      },
      413
    );
  }

  const buffer = await file.arrayBuffer();
  const detectedMime = detectImageMimeFromBytes(new Uint8Array(buffer));

  // Validación autoritativa por magic bytes reales (acepta .webp convertido o .jpg/.png directo sin falsos 415 de MIME de Windows)
  if (!detectedMime || !ALLOWED_MIME_EXT[detectedMime]) {
    return jsonResponse(
      {
        ok: false,
        error: `Formato de archivo no permitido (MIME declarado: ${file.type || "desconocido"}). Solo se aceptan imágenes reales WebP, JPG o PNG.`,
      },
      415
    );
  }

  const reportSlug = sanitizeSlugSegment(String(formData.get("report_slug") || ""), "general");
  const itemSlug = sanitizeSlugSegment(String(formData.get("item_slug") || ""), "imagen");
  const ext = ALLOWED_MIME_EXT[detectedMime];
  const stamp = Date.now().toString(36);
  const imageKey = `editorial-reports/${reportSlug}/${itemSlug}-${stamp}.${ext}`;

  try {
    await r2Bucket.put(imageKey, buffer, {
      httpMetadata: {
        contentType: detectedMime,
        cacheControl: "public, max-age=31536000, immutable",
      },
      customMetadata: {
        uploadedBy: authCheck.editor.email,
        editorRole: authCheck.editor.role,
        reportSlug,
        itemSlug,
      },
    });
  } catch (err: any) {
    return jsonResponse(
      {
        ok: false,
        error: `Error escribiendo objeto en Cloudflare R2: ${String(err?.message || err)}`,
      },
      502
    );
  }

  const publicBaseRaw = String(
    env.R2_PUBLIC_BASE_URL || env.VITE_MEDIA_CDN_BASE_URL || ""
  )
    .trim()
    .replace(/\/+$/, "");

  const requestOrigin = new URL(request.url).origin;
  const imageUrl = publicBaseRaw
    ? `${publicBaseRaw}/${imageKey}`
    : `${requestOrigin}/media/${imageKey}`;

  return jsonResponse(
    {
      ok: true,
      image_key: imageKey,
      image_url: imageUrl,
      content_type: detectedMime,
      size_bytes: file.size,
      storage_mode: publicBaseRaw ? "r2_custom_cdn" : "r2_edge_proxy",
    },
    200
  );
}
