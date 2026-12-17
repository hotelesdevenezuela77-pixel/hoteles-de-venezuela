import { ExternalLink, MapPin, Navigation } from "lucide-react";

export interface ValidCoordinates {
  lat: number;
  lng: number;
}

/**
 * Valida y normaliza un par de coordenadas (number o string numérico).
 * Devuelve null si faltan, no son finitas, están fuera de rango o son (0, 0).
 */
export function parseValidCoordinates(
  latRaw: number | string | null | undefined,
  lngRaw: number | string | null | undefined
): ValidCoordinates | null {
  if (latRaw === null || latRaw === undefined || lngRaw === null || lngRaw === undefined) {
    return null;
  }
  const latStr = typeof latRaw === "string" ? latRaw.trim() : String(latRaw);
  const lngStr = typeof lngRaw === "string" ? lngRaw.trim() : String(lngRaw);
  if (!latStr || !lngStr) return null;

  const lat = Number(latStr);
  const lng = Number(lngStr);

  if (
    !Number.isFinite(lat) ||
    !Number.isFinite(lng) ||
    lat < -90 ||
    lat > 90 ||
    lng < -180 ||
    lng > 180 ||
    (lat === 0 && lng === 0)
  ) {
    return null;
  }

  return { lat, lng };
}

/**
 * Extrae coordenadas válidas desde cualquier objeto de establecimiento o guía,
 * aceptando `latitude`/`longitude`, `latitud`/`longitud`, `lat`/`lng`, `lat`/`lon`
 * y sub-objetos `coordinates`, `location` o `gps`.
 */
export function extractCoordinatesFromObject(source: unknown): ValidCoordinates | null {
  if (!source || typeof source !== "object") return null;
  const obj = source as Record<string, any>;

  const directPairs: Array<[unknown, unknown]> = [
    [obj.latitude, obj.longitude],
    [obj.latitud, obj.longitud],
    [obj.lat, obj.lng],
    [obj.lat, obj.lon],
  ];

  for (const [latRaw, lngRaw] of directPairs) {
    const parsed = parseValidCoordinates(latRaw as any, lngRaw as any);
    if (parsed) return parsed;
  }

  for (const nestedKey of ["coordinates", "location", "gps"]) {
    const nested = obj[nestedKey];
    if (nested && typeof nested === "object") {
      const nestedCoords = extractCoordinatesFromObject(nested);
      if (nestedCoords) return nestedCoords;
    }
  }

  return null;
}

/**
 * Recorre múltiples fuentes en orden de prioridad y devuelve el primer par de coordenadas válidas.
 */
export function resolveFirstValidCoordinates(...sources: unknown[]): ValidCoordinates | null {
  for (const src of sources) {
    const coords = extractCoordinatesFromObject(src);
    if (coords) return coords;
  }
  return null;
}

export interface LocationMapBlockProps {
  title: string;
  latitud?: number | string | null;
  longitud?: number | string | null;
  headingLabel?: string;
  heightClassName?: string;
  className?: string;
}

/**
 * Bloque reutilizable de mapa de ubicación embebido con botón de Ruta GPS.
 * Se oculta limpiamente (retorna null) si no existen coordenadas válidas.
 */
export function LocationMapBlock({
  title,
  latitud,
  longitud,
  headingLabel = "Mapa de ubicación en la zona",
  heightClassName = "h-60 sm:h-72",
  className = "",
}: LocationMapBlockProps) {
  const coords = parseValidCoordinates(latitud, longitud);
  if (!coords) return null;

  const mapEmbedSrc = `https://maps.google.com/maps?q=${coords.lat},${coords.lng}&z=15&output=embed`;
  const mapDirectionsHref = `https://www.google.com/maps/dir/?api=1&destination=${coords.lat},${coords.lng}`;

  return (
    <div className={`space-y-2.5 ${className}`.trim()}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#0f172a]">
          <MapPin className="w-3.5 h-3.5 text-[#00C8D4] shrink-0" />
          <span>{headingLabel}</span>
        </div>
        <a
          href={mapDirectionsHref}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-bold transition-colors"
        >
          <Navigation className="w-3.5 h-3.5 text-[#00C8D4]" />
          <span>¿Cómo llegar? (Ruta GPS)</span>
          <ExternalLink className="w-3 h-3 text-slate-400" />
        </a>
      </div>
      <div
        className={`rounded-2xl overflow-hidden border border-slate-200 shadow-xs relative bg-slate-100 ${heightClassName}`}
      >
        <iframe
          title={`Ubicación de ${title}`}
          width="100%"
          height="100%"
          style={{ border: 0 }}
          loading="lazy"
          allowFullScreen
          referrerPolicy="no-referrer-when-downgrade"
          src={mapEmbedSrc}
        />
      </div>
    </div>
  );
}
