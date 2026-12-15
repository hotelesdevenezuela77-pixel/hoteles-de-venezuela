/**
 * Formatea fechas de reportajes/blog de forma segura en español (Venezuela),
 * evitando valores nulos, 0, o timestamps inválidos que rendericen
 * "31 de diciembre de 1969" o "1 de enero de 1970".
 */
export function parseSafeBlogDate(
  ...candidates: Array<string | number | Date | null | undefined>
): Date | null {
  for (const raw of candidates) {
    if (raw === null || raw === undefined) continue;
    if (typeof raw === "number") {
      if (!Number.isFinite(raw) || raw <= 0) continue;
    }
    if (typeof raw === "string") {
      const trimmed = raw.trim();
      if (!trimmed || trimmed === "0" || trimmed.toLowerCase() === "null" || trimmed.toLowerCase() === "undefined") {
        continue;
      }
    }
    const parsed = raw instanceof Date ? raw : new Date(raw);
    if (Number.isNaN(parsed.getTime())) continue;
    if (parsed.getUTCFullYear() < 2000) continue;
    return parsed;
  }
  return null;
}

export function formatSafeBlogDate(
  ...candidates: Array<string | number | Date | null | undefined>
): string | null {
  const valid = parseSafeBlogDate(...candidates);
  if (!valid) return null;
  return valid.toLocaleDateString("es-VE", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

export function getSafeBlogIsoDate(
  ...candidates: Array<string | number | Date | null | undefined>
): string | undefined {
  const valid = parseSafeBlogDate(...candidates);
  return valid ? valid.toISOString() : undefined;
}
