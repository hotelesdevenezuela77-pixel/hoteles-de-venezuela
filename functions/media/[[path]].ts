// =============================================================================
// CLOUDFLARE PAGES FUNCTION: GET /media/[[path]]
// Sirve públicamente objetos de Cloudflare R2 bajo `editorial-reports/...`
// con caché agresiva en borde (Cache API + max-age=31536000, immutable + ETag).
// Permite operar con cero configuración DNS adicional y migrar transparentemente
// a un subdominio propio (`R2_PUBLIC_BASE_URL` / `VITE_MEDIA_CDN_BASE_URL`).
// =============================================================================

interface R2ObjectBodyLike {
  body: ReadableStream;
  httpEtag?: string;
  size?: number;
  httpMetadata?: {
    contentType?: string;
    cacheControl?: string;
  };
}

interface R2BucketReadLike {
  get: (key: string) => Promise<R2ObjectBodyLike | null>;
}

interface MediaEnv {
  ASSETS_R2?: R2BucketReadLike;
  EDITORIAL_R2_BUCKET?: R2BucketReadLike;
  R2_BUCKET?: R2BucketReadLike;
}

const ALLOWED_PUBLIC_PREFIX = "editorial-reports/";

export async function onRequestGet(context: {
  request: Request;
  env: MediaEnv;
  params: { path?: string | string[] };
  waitUntil: (promise: Promise<unknown>) => void;
}): Promise<Response> {
  const { request, env, params, waitUntil } = context;

  const rawSegments = Array.isArray(params.path)
    ? params.path
    : typeof params.path === "string"
      ? [params.path]
      : [];

  const objectKey = rawSegments
    .map((seg) => decodeURIComponent(String(seg || "")))
    .join("/")
    .replace(/^\/+/, "");

  // Bloquear cualquier ruta fuera de `editorial-reports/` o con traversal `..`
  if (
    !objectKey ||
    objectKey.includes("..") ||
    !objectKey.startsWith(ALLOWED_PUBLIC_PREFIX)
  ) {
    return new Response("Not Found", {
      status: 404,
      headers: { "Cache-Control": "no-store" },
    });
  }

  // 1. Intentar respuesta directa desde Cloudflare Edge Cache
  const edgeCache = (caches as unknown as { default?: Cache })?.default;
  const cacheKey = new Request(request.url, { method: "GET" });
  if (edgeCache) {
    const cached = await edgeCache.match(cacheKey);
    if (cached) {
      return cached;
    }
  }

  const r2Bucket = env.ASSETS_R2 || env.EDITORIAL_R2_BUCKET || env.R2_BUCKET;
  if (!r2Bucket) {
    return new Response("Media storage binding unavailable", {
      status: 503,
      headers: { "Cache-Control": "no-store" },
    });
  }

  const object = await r2Bucket.get(objectKey);
  if (!object) {
    return new Response("Image not found", {
      status: 404,
      headers: { "Cache-Control": "public, max-age=60" },
    });
  }

  const etag = object.httpEtag || `"${objectKey}"`;
  const ifNoneMatch = request.headers.get("If-None-Match");
  if (ifNoneMatch && ifNoneMatch === etag) {
    return new Response(null, {
      status: 304,
      headers: {
        ETag: etag,
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  }

  const contentType =
    object.httpMetadata?.contentType ||
    (objectKey.endsWith(".webp")
      ? "image/webp"
      : objectKey.endsWith(".png")
        ? "image/png"
        : "image/jpeg");

  const headers = new Headers({
    "Content-Type": contentType,
    "Cache-Control": "public, max-age=31536000, immutable",
    ETag: etag,
    "X-Content-Type-Options": "nosniff",
    "Access-Control-Allow-Origin": "*",
  });

  if (typeof object.size === "number" && object.size >= 0) {
    headers.set("Content-Length", String(object.size));
  }

  const response = new Response(object.body, { status: 200, headers });

  if (edgeCache) {
    waitUntil(edgeCache.put(cacheKey, response.clone()));
  }

  return response;
}
