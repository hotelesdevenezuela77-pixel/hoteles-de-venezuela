import { GUIAS_ENTITIES_SEED } from "@/data/guiasSeed";
import {
  cleanGuiaStringList,
  cleanGuiaText,
  type DatosGuiaJSONB,
  type GuiaContactoDirecto,
  type GuiaEnlaceSugerido,
  type GuiaEntity,
  type GuiaReportajeRelacionado,
  type GuiaSitioCercano,
  type GuiaZonaEntorno,
} from "@/types/guiaEntity";

function normalizeSlugKey(slug: string): string {
  return slug.trim().toLowerCase().replace(/^\/+|\/+$/g, "");
}

function normalizeContactoDirecto(raw?: GuiaContactoDirecto | null): GuiaContactoDirecto | null {
  if (!raw || typeof raw !== "object") return null;
  const normalized: GuiaContactoDirecto = {
    whatsapp: cleanGuiaText(raw.whatsapp),
    telefono: cleanGuiaText(raw.telefono),
    correo: cleanGuiaText(raw.correo),
    web: cleanGuiaText(raw.web),
    instagram: cleanGuiaText(raw.instagram),
  };
  const hasAny = Object.values(normalized).some(Boolean);
  return hasAny ? normalized : null;
}

function normalizeZona(raw?: GuiaZonaEntorno | null): GuiaZonaEntorno | null {
  if (!raw || typeof raw !== "object") return null;
  const normalized: GuiaZonaEntorno = {
    destino: cleanGuiaText(raw.destino),
    sector: cleanGuiaText(raw.sector),
    resumen_entorno: cleanGuiaText(raw.resumen_entorno),
  };
  const hasAny = Object.values(normalized).some(Boolean);
  return hasAny ? normalized : null;
}

function normalizeSitioCercano(raw?: GuiaSitioCercano | null): GuiaSitioCercano | null {
  if (!raw || typeof raw !== "object") return null;
  const nombre = cleanGuiaText(raw.nombre);
  if (!nombre) return null;
  return {
    nombre,
    relacion: cleanGuiaText(raw.relacion),
  };
}

function normalizeReportaje(raw?: GuiaReportajeRelacionado | null): GuiaReportajeRelacionado | null {
  if (!raw || typeof raw !== "object") return null;
  const titulo = cleanGuiaText(raw.titulo);
  const slug_o_url = cleanGuiaText(raw.slug_o_url);
  if (!titulo || !slug_o_url) return null;
  return { titulo, slug_o_url };
}

function normalizeEnlacesSugeridos(raw?: GuiaEnlaceSugerido[] | null): GuiaEnlaceSugerido[] {
  if (!Array.isArray(raw)) return [];
  const list: GuiaEnlaceSugerido[] = [];
  const seen = new Set<string>();
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const titulo = cleanGuiaText(item.titulo);
    const url = cleanGuiaText(item.url);
    if (!titulo || !url) continue;
    const key = `${titulo.toLowerCase()}|${url.toLowerCase()}`;
    if (seen.has(key)) continue;
    seen.add(key);
    list.push({
      titulo,
      url,
      descripcion: cleanGuiaText(item.descripcion),
    });
  }
  return list;
}

/**
 * Normaliza un registro crudo (desde semilla local o desde Supabase JSONB `datos_guia`)
 * garantizando tipos estrictos y evitando valores "undefined" o bloques vacíos.
 */
export function normalizeGuiaEntity(raw: Partial<GuiaEntity> | null | undefined): GuiaEntity | null {
  if (!raw || typeof raw !== "object") return null;
  const slug = cleanGuiaText(raw.slug);
  const titulo = cleanGuiaText(raw.titulo);
  if (!slug || !titulo) return null;

  const rawDatos: Partial<DatosGuiaJSONB> =
    raw.datos_guia && typeof raw.datos_guia === "object" ? raw.datos_guia : {};

  const sitiosCercanosList: GuiaSitioCercano[] = Array.isArray(rawDatos.sitios_cercanos)
    ? rawDatos.sitios_cercanos
        .map((s) => normalizeSitioCercano(s))
        .filter((s): s is GuiaSitioCercano => Boolean(s))
    : [];

  const datos_guia: DatosGuiaJSONB = {
    extracto_corto: cleanGuiaText(rawDatos.extracto_corto),
    enfoque_viajero: cleanGuiaText(rawDatos.enfoque_viajero),
    servicios_confirmados: cleanGuiaStringList(rawDatos.servicios_confirmados),
    contacto_directo: normalizeContactoDirecto(rawDatos.contacto_directo),
    direccion_referencia: cleanGuiaText(rawDatos.direccion_referencia),
    como_llegar: cleanGuiaText(rawDatos.como_llegar),
    notas_operativas: Array.isArray(rawDatos.notas_operativas)
      ? cleanGuiaStringList(rawDatos.notas_operativas)
      : cleanGuiaText(rawDatos.notas_operativas),
    zona: normalizeZona(rawDatos.zona),
    sitio_cercano: normalizeSitioCercano(rawDatos.sitio_cercano),
    sitios_cercanos: sitiosCercanosList,
    consejos_practicos: cleanGuiaStringList(rawDatos.consejos_practicos),
    reportaje_relacionado: normalizeReportaje(rawDatos.reportaje_relacionado),
    enlaces_sugeridos: normalizeEnlacesSugeridos(rawDatos.enlaces_sugeridos),
    destino_slug: cleanGuiaText(rawDatos.destino_slug),
    guia_relacionada_slug: cleanGuiaText(rawDatos.guia_relacionada_slug),
    guia_relacionada_titulo: cleanGuiaText(rawDatos.guia_relacionada_titulo),
  };

  return {
    id: raw.id,
    slug: normalizeSlugKey(slug),
    titulo,
    categoria: cleanGuiaText(raw.categoria),
    destino: cleanGuiaText(raw.destino),
    ciudad: cleanGuiaText(raw.ciudad),
    sector: cleanGuiaText(raw.sector),
    estado: cleanGuiaText(raw.estado),
    latitud: typeof raw.latitud === "number" && Number.isFinite(raw.latitud) ? raw.latitud : null,
    longitud: typeof raw.longitud === "number" && Number.isFinite(raw.longitud) ? raw.longitud : null,
    coordenadas_texto: cleanGuiaText(raw.coordenadas_texto),
    status: cleanGuiaText(raw.status) || "published",
    updated_at: cleanGuiaText(raw.updated_at),
    datos_guia,
  };
}

export function getGuiaEntityFromSeed(slug: string): GuiaEntity | null {
  const target = normalizeSlugKey(slug);
  if (!target) return null;
  const found = GUIAS_ENTITIES_SEED.find((item) => normalizeSlugKey(item.slug) === target);
  return found ? normalizeGuiaEntity(found) : null;
}

export function getAllSeedGuiaEntities(): GuiaEntity[] {
  return GUIAS_ENTITIES_SEED.map((item) => normalizeGuiaEntity(item)).filter(
    (item): item is GuiaEntity => Boolean(item)
  );
}

function slugifyToken(value?: string | null): string {
  if (!value) return "";
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * Busca una ficha de guía coincidente para un establecimiento (por slug exacto
 * o por `slug-destino`, ej. `hotel-jirahara` + `barquisimeto` -> `hotel-jirahara-barquisimeto`).
 */
export function findMatchingGuiaEntityForEstablishment(
  slug: string,
  destinationSlug?: string | null,
  destinationName?: string | null
): GuiaEntity | null {
  const cleanSlug = normalizeSlugKey(slug);
  if (!cleanSlug) return null;

  const exact = getGuiaEntityFromSeed(cleanSlug);
  if (exact) return exact;

  const destTokens = Array.from(
    new Set([slugifyToken(destinationSlug), slugifyToken(destinationName)].filter(Boolean))
  );

  for (const destToken of destTokens) {
    const combined = getGuiaEntityFromSeed(`${cleanSlug}-${destToken}`);
    if (combined) return combined;
  }

  for (const raw of GUIAS_ENTITIES_SEED) {
    const gSlug = normalizeSlugKey(raw.slug);
    if (!gSlug.startsWith(`${cleanSlug}-`)) continue;
    const gDestTokens = [
      slugifyToken(raw.destino),
      slugifyToken(raw.ciudad),
      slugifyToken(raw.datos_guia?.destino_slug),
    ].filter(Boolean);
    if (destTokens.length === 0 || destTokens.some((t) => gDestTokens.includes(t))) {
      return normalizeGuiaEntity(raw);
    }
  }

  return null;
}

/**
 * Resuelve una guía estructurada por slug.
 * Prioriza el catálogo local de lotes cargados (`GUIAS_ENTITIES_SEED`) y queda preparado
 * para inyectar/enriquecer desde registros JSONB (`datos_guia`) sin generar 404 en consola.
 */
export async function fetchGuiaEntityBySlug(slug: string): Promise<GuiaEntity | null> {
  const fromSeed = getGuiaEntityFromSeed(slug);
  if (fromSeed) return fromSeed;
  return null;
}
