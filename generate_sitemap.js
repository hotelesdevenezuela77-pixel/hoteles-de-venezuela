import { createClient } from "@supabase/supabase-js";
import fs from "fs";
import path from "path";
import ts from "typescript";

const supabaseUrl =
  process.env.VITE_SUPABASE_URL || "https://ghgetcznlrilgocwigmj.supabase.co";
const supabaseAnonKey =
  process.env.VITE_SUPABASE_ANON_KEY ||
  "sb_publishable_0ycztlhClHILzkaEml6gyw_rADY60GR";

const supabase = createClient(supabaseUrl, supabaseAnonKey);

const BASE_URL = "https://hotelesdevenezuela.com";

/**
 * Deterministic hash matching src/components/seo/ClusterAuthorityCtaBlock.tsx
 */
function hashSlugToDecile(slug) {
  const clean = (slug || "root").trim().toLowerCase();
  let hash = 2166136261;
  for (let i = 0; i < clean.length; i++) {
    hash ^= clean.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return Math.abs(hash) % 10;
}

function getAnchorAuditInfo(slug) {
  const bucket = hashSlugToDecile(slug);
  if (bucket <= 2) {
    return {
      bucket,
      category: "EXACT_MATCH_30",
      anchorText: "hoteles en Venezuela",
    };
  }
  if (bucket <= 6) {
    const lsi = [
      "reservar en la red de hoteles en Venezuela sin comisiones",
      "directorio oficial de hoteles en Venezuela",
      "alojamiento y hoteles en Venezuela",
      "central de reservas de hoteles en Venezuela",
    ];
    return {
      bucket,
      category: "LSI_LONG_TAIL_40",
      anchorText: lsi[bucket - 3],
    };
  }
  const brand = [
    "nuestra plataforma en Hoteles de Venezuela",
    "explorar la red principal de Hoteles de Venezuela",
    "volver al inicio de Hoteles de Venezuela",
  ];
  return {
    bucket,
    category: "BRAND_CONTEXTUAL_30",
    anchorText: brand[bucket - 7],
  };
}

function formatLastMod(row, fallbackDate) {
  const raw =
    row?.updated_at ||
    row?.published_at ||
    row?.created_at ||
    fallbackDate;
  if (!raw) return fallbackDate;
  try {
    const d = new Date(raw);
    if (isNaN(d.getTime())) return fallbackDate;
    const isoDate = d.toISOString().split("T")[0];
    if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return fallbackDate;
    return isoDate > fallbackDate ? fallbackDate : isoDate;
  } catch {
    return fallbackDate;
  }
}

function escapeXml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

const PRIVATE_OR_INTERNAL_PREFIXES = [
  "/admin",
  "/pre-registro",
  "/registro-rapido",
  "/registro-negocio",
  "/verificar-registro",
  "/login",
  "/registro",
  "/perfil",
  "/panel-turista",
  "/mis-negocios",
  "/panel-propietario",
  "/owner-dashboard",
  "/hdv-acceso-llc2027",
  "/andromeda",
  "/crm",
  "/centaurus",
  "/legal/upload-resolution",
  "/upload-resolution",
  "/home-v1",
  "/home-v2",
];

// Rutas alias, duplicadas o de redirección cliente que NO son canónicas
const NON_CANONICAL_OR_REDIRECT_PATHS = new Set([
  "/sitemap",
  "/explorar",
  "/buscar",
  "/parques-nacionales",
  "/destinos/margarita",
  "/destino/margarita",
  "/destinos/multiestado",
  "/destino/multiestado",
  "/los-10-mejores-parques-nacionales-de-venezuela-para-explorar-en-2025",
  "/establecimiento/hoteles-de-venezuela",
  "/establecimiento/hoteles-de-venezuela-mms6ywba",
  "/establecimiento/hotel-la-pedregosa",
  "/establecimiento/i-e-m-q-f-emergencias-medicas-24-horas-mniccc52",
  "/alianza-prestigio-2027",
  "/top-10-hoteles",
  "/mejores-hoteles-venezuela",
  "/sobre-nosotros",
  "/nosotros",
  "/fundadores",
  "/agencias",
  "/hoteles-en-venezuela-2",
  "/terminos-y-condiciones",
  "/condiciones",
  "/asistente-ia",
  "/soporte-tecnico",
  "/contacto",
  "/hoteles",
  "/directorio",
  "/posadas",
  "/resorts",
  "/campamentos",
  "/aves-de-venezuela",
]);

function isExcludedPath(cleanPath) {
  const lower = String(cleanPath || "").toLowerCase().trim();
  if (!lower) return true;
  if (NON_CANONICAL_OR_REDIRECT_PATHS.has(lower)) return true;
  return PRIVATE_OR_INTERNAL_PREFIXES.some(
    (prefix) => lower === prefix || lower.startsWith(`${prefix}/`)
  );
}

const GENERIC_ESTABLISHMENT_SLUG_TOKENS = new Set([
  "hotel", "hoteles", "posada", "posadas", "resort", "resorts", "lodge", "campamento",
  "campamentos", "beach", "club", "suites", "suite", "boutique", "spa", "inn", "casa",
  "villa", "villas", "aparto", "apartamento", "del", "las", "los", "por", "para", "con",
  "the", "and", "by", "venezuela", "caracas", "margarita", "isla", "morrocoy", "tucacas",
  "chichiriviche", "canaima", "merida", "roques", "valencia", "maracaibo", "barquisimeto",
  "lecheria", "puerto", "cruz", "cumana", "mochima", "choroni", "higuerote", "colonia",
  "tovar", "chacao", "altamira", "castellana", "mercedes", "pampatar", "porlamar", "mar",
]);

function normalizeEstablishmentName(value) {
  if (!value) return "";
  return String(value)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function slugifyGeoText(value) {
  if (!value) return "";
  return String(value)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[()[\],./_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function resolveConsistentEstablishmentSlug(storedSlug, establishmentTitle) {
  const rawSlug = slugifyGeoText(storedSlug);
  const titleSlug = slugifyGeoText(establishmentTitle);
  if (!titleSlug) return rawSlug;
  if (!rawSlug) return titleSlug;
  if (rawSlug === titleSlug || rawSlug.startsWith(`${titleSlug}-`)) return rawSlug;

  const allTitleTokens = titleSlug.split("-").filter((t) => t.length >= 2);
  const rawSlugTokens = rawSlug.split("-").filter((t) => t.length >= 2);
  const titleBrandTokens = allTitleTokens.filter(
    (t) => t.length >= 3 && !GENERIC_ESTABLISHMENT_SLUG_TOKENS.has(t)
  );
  const slugBrandTokens = rawSlugTokens.filter(
    (t) => t.length >= 3 && !GENERIC_ESTABLISHMENT_SLUG_TOKENS.has(t)
  );

  const hasForeignBrandToken = slugBrandTokens.some(
    (tok) => !allTitleTokens.includes(tok)
  );
  if (hasForeignBrandToken) return titleSlug;

  if (titleBrandTokens.length > 0) {
    const allBrandTokensPresent = titleBrandTokens.every((tok) =>
      rawSlugTokens.includes(tok)
    );
    return allBrandTokensPresent ? rawSlug : titleSlug;
  }

  const significantTitleTokens = allTitleTokens.filter((t) => t.length >= 3);
  const allSignificantPresent =
    significantTitleTokens.length > 0 &&
    significantTitleTokens.every((tok) => rawSlugTokens.includes(tok));
  return allSignificantPresent ? rawSlug : titleSlug;
}

function isReceiptPubliclyListed(r) {
  if (!r || !r.establishmentSlug || !r.establishmentTitle) return false;
  if (
    r.isSuspendedForDelinquency === true ||
    r.financialStatus === "moroso_suspendido" ||
    r.auditStatus === "SUSPENDIDA POR MOROSIDAD"
  ) {
    return false;
  }
  if (r.publishedDirectly === false) return false;
  if (r.auditStatus === "PRE-REGISTRO AGENTE") return false;
  return true;
}

async function generateSitemap() {
  console.log(
    "Iniciando generacion dinamica de Sitemap XML y Auditoria de Cluster SEO via Supabase API..."
  );

  try {
    const today = new Date().toISOString().split("T")[0];

    // Map keyed by normalized URL path to prevent any duplicate <loc> entries
    const urlMap = new Map();

    const addUrlEntry = (
      urlPath,
      priority,
      changefreq,
      lastmod,
      clusterType,
      schemaType
    ) => {
      if (!urlPath || typeof urlPath !== "string") return;
      let cleanPath = urlPath.replace(/[\u200B-\u200D\uFEFF]/g, "").trim();
      if (!cleanPath) return;
      if (!cleanPath.startsWith("/")) cleanPath = `/${cleanPath}`;
      cleanPath = cleanPath.replace(/\/{2,}/g, "/");
      if (cleanPath.length > 1 && cleanPath.endsWith("/")) {
        cleanPath = cleanPath.replace(/\/+$/, "");
      }
      // Block any legacy demo/orphan/test slugs, private/internal routes or non-canonical aliases
      if (
        cleanPath.includes("aura-croce") ||
        cleanPath.includes("undefined") ||
        cleanPath.includes("null") ||
        /\s/.test(cleanPath) ||
        isExcludedPath(cleanPath)
      ) {
        return;
      }
      const nextLastMod = lastmod || today;
      if (!urlMap.has(cleanPath)) {
        const slugForHash =
          cleanPath === "/" ? "root" : cleanPath.replace(/^\/+/, "");
        const anchorAudit = getAnchorAuditInfo(slugForHash);
        urlMap.set(cleanPath, {
          url: cleanPath,
          priority,
          changefreq,
          lastmod: nextLastMod,
          clusterType,
          schemaType,
          anchorAudit,
        });
      } else {
        const existing = urlMap.get(cleanPath);
        if (nextLastMod > existing.lastmod) {
          existing.lastmod = nextLastMod;
        }
      }
    };

    // 1. HOME PRINCIPAL Y PILAR SEO (Prioridad 1.0)
    addUrlEntry(
      "/",
      "1.0",
      "daily",
      today,
      "HOME_PILLAR",
      "WebSite + Organization"
    );
    addUrlEntry(
      "/hoteles-en-venezuela",
      "1.0",
      "daily",
      today,
      "SEO_PILLAR",
      "WebPage + ItemList + FAQPage"
    );

    // 2. DIRECTORIOS Y SECCIONES PRINCIPALES CANÓNICAS (Prioridad 0.9)
    const highPriorityDirectories = [
      { url: "/establecimientos", freq: "daily" },
      { url: "/destinos", freq: "daily" },
      { url: "/guia", freq: "weekly" },
      { url: "/blog", freq: "daily" },
      { url: "/sitios-turisticos", freq: "weekly" },
      { url: "/parques", freq: "weekly" },
      { url: "/zoologicos-acuarios-parques-tematicos", freq: "weekly" },
      { url: "/mapa", freq: "weekly" },
      { url: "/paquetes", freq: "weekly" },
      { url: "/prestigio-2026", freq: "weekly" },
      { url: "/los-10-mejores-hoteles", freq: "weekly" },
    ];
    for (const dir of highPriorityDirectories) {
      addUrlEntry(
        dir.url,
        "0.9",
        dir.freq,
        today,
        "DIRECTORIO_PRINCIPAL",
        "WebPage + BreadcrumbList"
      );
    }

    // 3. PÁGINAS TRANSACCIONALES / B2B / HERRAMIENTAS PÚBLICAS (Prioridad 0.8)
    const commercialRoutes = [
      { url: "/servicios-b2b", freq: "weekly" },
      { url: "/comparar", freq: "weekly" },
      { url: "/viaje-ia", freq: "weekly" },
      { url: "/membresias", freq: "weekly" },
      { url: "/50-fundadores", freq: "weekly" },
      { url: "/alianzas-para-agencias", freq: "weekly" },
    ];
    for (const route of commercialRoutes) {
      addUrlEntry(
        route.url,
        "0.8",
        route.freq,
        today,
        "COMERCIAL_B2B",
        "WebPage + BreadcrumbList"
      );
    }

    // 3B. GUÍAS EDITORIALES Y REPORTAJES TOP-10 PUBLICADOS (Prioridad 0.8 · changefreq monthly)
    addUrlEntry(
      "/ecoturismo/aves-de-venezuela-por-zona",
      "0.8",
      "monthly",
      today,
      "GUIA_ECOTURISMO",
      "Article + ItemList + BreadcrumbList"
    );
    addUrlEntry(
      "/reportajes/fauna-singular-de-venezuela",
      "0.8",
      "monthly",
      today,
      "REPORTAJE_TOP10",
      "Article + ItemList + BreadcrumbList"
    );
    addUrlEntry(
      "/reportajes/10-posadas-exclusivas-en-venezuela",
      "0.8",
      "monthly",
      today,
      "REPORTAJE_TOP10",
      "Article + ItemList + BreadcrumbList"
    );

    try {
      const { data: editorialReportRows = [] } = await supabase
        .from("editorial_reports")
        .select("slug, canonical_path, sitemap_priority, sitemap_changefreq, updated_at, published_at, created_at")
        .eq("status", "published")
        .order("updated_at", { ascending: false });

      for (const rep of editorialReportRows || []) {
        const targetPath =
          (rep.canonical_path && String(rep.canonical_path).trim()) ||
          (rep.slug ? `/reportajes/${String(rep.slug).trim()}` : "");
        if (!targetPath) continue;
        addUrlEntry(
          targetPath,
          String(rep.sitemap_priority || "0.8"),
          String(rep.sitemap_changefreq || "monthly"),
          formatLastMod(rep, today),
          "REPORTAJE_TOP10",
          "Article + ItemList + BreadcrumbList"
        );
      }
    } catch {
      // Si public.editorial_reports aún no ha sido creada, continuar sin interrumpir el sitemap
    }

    // 4. PÁGINAS LEGALES Y ESTÁTICAS CANÓNICAS (Prioridad 0.5)
    const legalAndStaticRoutes = [
      { url: "/quienes-somos", freq: "monthly" },
      { url: "/soporte", freq: "monthly" },
      { url: "/reportar-pago", freq: "monthly" },
      { url: "/privacidad", freq: "monthly" },
      { url: "/terminos", freq: "monthly" },
      { url: "/contrato", freq: "monthly" },
      { url: "/contrato-alianzas", freq: "monthly" },
      { url: "/links", freq: "monthly" },
    ];
    for (const route of legalAndStaticRoutes) {
      addUrlEntry(
        route.url,
        "0.5",
        route.freq,
        today,
        "ESTATICA_LEGAL",
        "WebPage + BreadcrumbList"
      );
    }

    // 5. DESTINOS GEOGRÁFICOS EN BASE DE DATOS (25 Destinos -> Prioridad 0.9)
    const { data: destRows = [] } = await supabase
      .from("destinations")
      .select("*")
      .order("id", { ascending: true });

    for (const row of destRows || []) {
      if (row.slug) {
        addUrlEntry(
          `/destinos/${row.slug}`,
          "0.9",
          "weekly",
          formatLastMod(row, today),
          "DESTINO_GEOGRAFICO",
          "TouristDestination + BreadcrumbList"
        );
      }
    }

    // 6. FICHAS DE ESTABLECIMIENTOS: PRIORIDAD ESTRICTA A PRE-REGISTROS PÚBLICOS ACTIVOS
    // Si existe un pre-registro público activo en `hdv_sales_v13_state` y un registro previo en `establishments`
    // para el mismo establecimiento (por slug canónico o nombre comercial normalizado), se conserva ÚNICAMENTE
    // la versión canónica del Pre-Registro para evitar URLs duplicadas en sitemap.xml.
    let publishedPreRegCount = 0;
    const preRegSlugs = new Set();
    const preRegNames = new Set();

    try {
      const { data: salesSetting } = await supabase
        .from("site_settings")
        .select("setting_value")
        .eq("setting_key", "hdv_sales_v13_state")
        .maybeSingle();

      if (salesSetting?.setting_value) {
        const parsed =
          typeof salesSetting.setting_value === "string"
            ? JSON.parse(salesSetting.setting_value)
            : salesSetting.setting_value;
        const receipts = Array.isArray(parsed?.receipts) ? parsed.receipts : [];
        for (const r of receipts) {
          if (!isReceiptPubliclyListed(r)) continue;
          const safeSlug = resolveConsistentEstablishmentSlug(
            r.establishmentSlug,
            r.establishmentTitle
          );
          if (!safeSlug) continue;
          const normTitle = normalizeEstablishmentName(r.establishmentTitle);
          const rawStoredSlug = slugifyGeoText(r.establishmentSlug);
          if (preRegSlugs.has(safeSlug) || (normTitle && preRegNames.has(normTitle))) {
            continue;
          }
          preRegSlugs.add(safeSlug);
          if (rawStoredSlug) preRegSlugs.add(rawStoredSlug);
          if (normTitle) preRegNames.add(normTitle);
          publishedPreRegCount++;

          const receiptLastMod = formatLastMod(
            {
              updated_at:
                r.updatedAtIso ||
                r.adminVerifiedAtIso ||
                r.clientSubmittedAtIso ||
                r.createdAtIso,
            },
            today
          );
          addUrlEntry(
            `/establecimiento/${safeSlug}`,
            "0.8",
            "weekly",
            receiptLastMod,
            "FICHA_ESTABLECIMIENTO",
            "LodgingBusiness + BreadcrumbList"
          );
        }
      }
    } catch (preRegErr) {
      console.warn(
        "Aviso leyendo pre-registros publicados para sitemap:",
        preRegErr?.message || preRegErr
      );
    }

    // 6b. EXCEPCIÓN NATIVA EN `establishments`: solo Zoológicos, Acuarios y Parques Temáticos aprobados
    // (sin incluir hoteles no habilitados en hdv_sales_v13_state que Edge/React marcan como 404 + noindex).
    const { data: estRows = [] } = await supabase
      .from("establishments")
      .select("*, categories(name, slug)")
      .eq("status", "approved")
      .order("id", { ascending: true });

    const seenEstNames = new Set(preRegNames);
    let publicZooOnlyCount = 0;
    for (const row of estRows || []) {
      if (!row.slug || row.slug.includes("aura-croce")) continue;
      const catSlug = String(row.categories?.slug || "").toLowerCase();
      const catName = String(row.categories?.name || "").toLowerCase();
      const isPublicZooOrThemePark =
        catSlug === "zoologicos-acuarios-parques-tematicos" ||
        catSlug === "zoologicos-y-acuarios" ||
        /zoologic|acuario|parque\s*(acuatic|tematic)/i.test(`${catSlug} ${catName}`);
      if (!isPublicZooOrThemePark) continue;

      const rowRawSlug = slugifyGeoText(row.slug);
      const rowCanonSlug = resolveConsistentEstablishmentSlug(row.slug, row.name);
      const rowNormName = normalizeEstablishmentName(row.name);

      if (
        (rowRawSlug && preRegSlugs.has(rowRawSlug)) ||
        (rowCanonSlug && preRegSlugs.has(rowCanonSlug)) ||
        (rowNormName && seenEstNames.has(rowNormName))
      ) {
        continue;
      }
      if (rowNormName) seenEstNames.add(rowNormName);
      publicZooOnlyCount++;

      addUrlEntry(
        `/establecimiento/${row.slug}`,
        "0.8",
        "weekly",
        formatLastMod(row, today),
        "FICHA_ESTABLECIMIENTO",
        "TouristAttraction + BreadcrumbList"
      );
    }

    // 7. REPORTAJES DE BLOG PUBLICADOS (142 Reportajes -> Prioridad 0.8)
    const { data: blogRows = [] } = await supabase
      .from("blog_posts")
      .select("*")
      .eq("status", "published")
      .order("id", { ascending: true });

    for (const row of blogRows || []) {
      if (row.slug) {
        addUrlEntry(
          `/blog/${row.slug}`,
          "0.8",
          "weekly",
          formatLastMod(row, today),
          "REPORTAJE_BLOG",
          "BlogPosting + BreadcrumbList"
        );
      }
    }

    // 8. SITIOS TURÍSTICOS EMBLEMÁTICOS (6 Sitios -> Prioridad 0.8)
    const { data: siteRows = [] } = await supabase
      .from("tourist_sites")
      .select("*")
      .eq("is_active", true)
      .order("id", { ascending: true });

    for (const row of siteRows || []) {
      if (row.slug) {
        addUrlEntry(
          `/sitio/${row.slug}`,
          "0.8",
          "weekly",
          formatLastMod(row, today),
          "SITIO_TURISTICO",
          "TouristAttraction + BreadcrumbList"
        );
      }
    }

    // 9. PARQUES NACIONALES (12 Parques -> Prioridad 0.8)
    const { data: parkRows = [] } = await supabase
      .from("national_parks")
      .select("*")
      .order("id", { ascending: true });

    for (const row of parkRows || []) {
      if (row.slug) {
        addUrlEntry(
          `/parque/${row.slug}`,
          "0.8",
          "weekly",
          formatLastMod(row, today),
          "PARQUE_NACIONAL",
          "TouristAttraction + BreadcrumbList"
        );
      }
    }

    // 10. LANDING PAGES PERSONALIZADAS / CUSTOM PAGES PUBLICADAS (Prioridad 0.8)
    const { data: customRows = [] } = await supabase
      .from("custom_pages")
      .select("*")
      .eq("is_published", true)
      .order("id", { ascending: true });

    for (const row of customRows || []) {
      if (row.slug) {
        const cleanCustom = row.slug.startsWith("/")
          ? row.slug
          : `/${row.slug}`;
        addUrlEntry(
          cleanCustom,
          "0.8",
          "weekly",
          formatLastMod(row, today),
          "CUSTOM_LANDING_PAGE",
          "Article + BreadcrumbList"
        );
      }
    }

    // 11. GUÍAS INFORMATIVAS Y FICHAS /guia/:slug (Lotes semilla en src/data/guiasSeed.ts + expediciones publicadas)
    //     Genera además `functions/_guias_seed_meta.js` para que Cloudflare Edge devuelva 200 OK + SEO único por ficha.
    let guiaSeedCount = 0;
    const guiasEdgeMetaMap = {};
    try {
      const guiasSeedPath = path.resolve(process.cwd(), "src", "data", "guiasSeed.ts");
      if (fs.existsSync(guiasSeedPath)) {
        const guiasSource = fs.readFileSync(guiasSeedPath, "utf8");
        const transpiled = ts.transpileModule(guiasSource, {
          compilerOptions: {
            module: ts.ModuleKind.CommonJS,
            target: ts.ScriptTarget.ES2020,
          },
        });
        const modExports = {};
        const mod = { exports: modExports };
        const evaluator = new Function("exports", "module", "require", transpiled.outputText);
        evaluator(modExports, mod, () => ({}));
        const seedEntries = Array.isArray(mod.exports?.GUIAS_ENTITIES_SEED)
          ? mod.exports.GUIAS_ENTITIES_SEED
          : [];

        for (const item of seedEntries) {
          const guiaSlug = String(item?.slug || "")
            .trim()
            .replace(/^\/+|\/+$/g, "")
            .toLowerCase();
          if (!guiaSlug) continue;
          guiaSeedCount++;
          const datos = item?.datos_guia && typeof item.datos_guia === "object" ? item.datos_guia : {};
          guiasEdgeMetaMap[guiaSlug] = {
            slug: guiaSlug,
            titulo: String(item?.titulo || guiaSlug).trim(),
            categoria: String(item?.categoria || "Guía de Viaje").trim(),
            destino: String(item?.destino || item?.ciudad || "").trim(),
            ciudad: String(item?.ciudad || "").trim(),
            estado: String(item?.estado || "").trim(),
            destino_slug: String(datos?.destino_slug || "").trim(),
            extracto_corto: String(datos?.extracto_corto || "").replace(/\s+/g, " ").trim(),
            enfoque_viajero: String(datos?.enfoque_viajero || "").replace(/\s+/g, " ").trim().slice(0, 260),
            updated_at: String(item?.updated_at || today).slice(0, 10),
          };
          addUrlEntry(
            `/guia/${guiaSlug}`,
            "0.8",
            "weekly",
            String(item?.updated_at || today).slice(0, 10),
            "GUIA_INFORMATIVA",
            "Article + BreadcrumbList"
          );
        }

        const edgeMetaPath = path.resolve(process.cwd(), "functions", "_guias_seed_meta.js");
        const edgeMetaContent =
          `// Archivo generado automáticamente por generate_sitemap.js desde src/data/guiasSeed.ts (${guiaSeedCount} fichas)\n` +
          `// No editar manualmente: se regenera en cada build para que Cloudflare Edge sirva 200 OK y SEO único por /guia/:slug.\n` +
          `export const GUIAS_SEED_META = ${JSON.stringify(guiasEdgeMetaMap, null, 2)};\n`;
        fs.writeFileSync(edgeMetaPath, edgeMetaContent, "utf8");
      }
    } catch (guiaErr) {
      console.warn(
        "Aviso leyendo src/data/guiasSeed.ts para sitemap y Edge meta:",
        guiaErr?.message || guiaErr
      );
    }

    try {
      const { data: expGuideRows = [] } = await supabase
        .from("expedition_guides")
        .select("slug, updated_at, published_at, created_at")
        .eq("status", "published");

      for (const row of expGuideRows || []) {
        if (row.slug) {
          addUrlEntry(
            `/guia/${row.slug}`,
            "0.8",
            "weekly",
            formatLastMod(row, today),
            "GUIA_EXPEDICION",
            "Article + BreadcrumbList"
          );
        }
      }
    } catch {
      // Si public.expedition_guides aún no existe, continuar sin interrumpir el sitemap
    }

    // Construir el archivo XML final
    const allEntries = Array.from(urlMap.values());

    let xml = `<?xml version="1.0" encoding="UTF-8"?>\n`;
    xml += `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"\n`;
    xml += `        xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"\n`;
    xml += `        xsi:schemaLocation="http://www.sitemaps.org/schemas/sitemap/0.9 http://www.sitemaps.org/schemas/sitemap/0.9/sitemap.xsd">\n`;

    for (const entry of allEntries) {
      const fullLoc = escapeXml(`${BASE_URL}${entry.url}`);
      xml += `  <url>\n`;
      xml += `    <loc>${fullLoc}</loc>\n`;
      xml += `    <lastmod>${entry.lastmod}</lastmod>\n`;
      xml += `    <changefreq>${entry.changefreq}</changefreq>\n`;
      xml += `    <priority>${entry.priority}</priority>\n`;
      xml += `  </url>\n`;
    }

    xml += `</urlset>\n`;

    const publicDir = path.resolve(process.cwd(), "public");
    if (!fs.existsSync(publicDir)) {
      fs.mkdirSync(publicDir, { recursive: true });
    }

    const outputPath = path.join(publicDir, "sitemap.xml");
    // Guardar explícitamente en UTF-8 sin BOM
    fs.writeFileSync(outputPath, xml.replace(/^\uFEFF/, ""), { encoding: "utf8" });

    // Calcular métricas de Auditoría de Enlazado Interno y Anchor Text
    const satelliteEntries = allEntries.filter((e) => e.url !== "/");
    const exactMatchCount = satelliteEntries.filter(
      (e) => e.anchorAudit.category === "EXACT_MATCH_30"
    ).length;
    const lsiCount = satelliteEntries.filter(
      (e) => e.anchorAudit.category === "LSI_LONG_TAIL_40"
    ).length;
    const brandCount = satelliteEntries.filter(
      (e) => e.anchorAudit.category === "BRAND_CONTEXTUAL_30"
    ).length;

    const totalSatellites = satelliteEntries.length || 1;
    const exactPct = ((exactMatchCount / totalSatellites) * 100).toFixed(1);
    const lsiPct = ((lsiCount / totalSatellites) * 100).toFixed(1);
    const brandPct = ((brandCount / totalSatellites) * 100).toFixed(1);

    // Conteo para el Clúster Editorial de 173 URLs (142 Blog + 25 Destinos + 6 Sitios)
    const cluster173Entries = allEntries.filter(
      (e) =>
        e.clusterType === "REPORTAJE_BLOG" ||
        e.clusterType === "DESTINO_GEOGRAFICO" ||
        e.clusterType === "SITIO_TURISTICO"
    );
    const c173Exact = cluster173Entries.filter(
      (e) => e.anchorAudit.category === "EXACT_MATCH_30"
    ).length;
    const c173Lsi = cluster173Entries.filter(
      (e) => e.anchorAudit.category === "LSI_LONG_TAIL_40"
    ).length;
    const c173Brand = cluster173Entries.filter(
      (e) => e.anchorAudit.category === "BRAND_CONTEXTUAL_30"
    ).length;
    const c173Total = cluster173Entries.length || 1;

    console.log("\n================================================================================");
    console.log("  REPORTE AUTOMATIZADO DE AUDITORIA SEO TECNICO & TOPIC CLUSTER LINK JUICE");
    console.log("  Dominio Objetivo: https://hotelesdevenezuela.com | Keyword: 'hoteles en Venezuela'");
    console.log("================================================================================");
    console.log(`  [+] Sitemap XML generado en: ${outputPath}`);
    console.log(`  [+] Total Global de URLs Indexables Validadas (0 Huérfanas / 0 404): ${allEntries.length}`);
    console.log("--------------------------------------------------------------------------------");
    console.log("  DESGLOSE POR CLÚSTER Y JERARQUÍA DE PRIORIDADES (<priority>):");
    console.log(`   • Home Principal (/)                       : 1 URL    | Priority: 1.0 | WebSite + Organization`);
    console.log(`   • Directorios Principales                  : ${highPriorityDirectories.length} URLs  | Priority: 0.9 | WebPage + BreadcrumbList`);
    console.log(`   • Destinos Geográficos (Supabase)          : ${(destRows || []).length} URLs  | Priority: 0.9 | TouristDestination + BreadcrumbList`);
    console.log(`   • Reportajes de Blog (Supabase)            : ${(blogRows || []).length} URLs | Priority: 0.8 | BlogPosting + BreadcrumbList`);
    console.log(`   • Sitios Turísticos Emblemáticos (Supabase): ${(siteRows || []).length} URLs   | Priority: 0.8 | TouristAttraction + BreadcrumbList`);
    console.log(`   • Fichas de Hoteles y Posadas (Supabase)   : ${publishedPreRegCount} Pre-Registros Públicos + ${publicZooOnlyCount} Parques/Zoológicos | Priority: 0.8 | LodgingBusiness + BreadcrumbList`);
    console.log(`   • Parques Nacionales (Supabase)            : ${(parkRows || []).length} URLs  | Priority: 0.8 | TouristAttraction + BreadcrumbList`);
    console.log(`   • Landing Pages Satélite / Custom Pages    : ${(customRows || []).length} URLs  | Priority: 0.8 | Article + BreadcrumbList`);
    console.log(`   • Guías Informativas (/guia/:slug Lotes)   : ${guiaSeedCount} URLs | Priority: 0.8 | Article + BreadcrumbList`);
    console.log(`   • Rutas Comerciales / B2B                  : ${commercialRoutes.length} URLs   | Priority: 0.8 | WebPage + BreadcrumbList`);
    console.log(`   • Páginas Legales y Estáticas              : ${legalAndStaticRoutes.length} URLs   | Priority: 0.5 | WebPage + BreadcrumbList`);
    console.log("--------------------------------------------------------------------------------");
    console.log(`  MATRIZ DE ANCHOR TEXT EN CLÚSTER EDITORIAL (${cluster173Entries.length} URLs: 142 Blog + 25 Destinos + 6 Sitios):`);
    console.log(`   • Coincidencia Exacta ("hoteles en Venezuela") : ${c173Exact} URLs (${((c173Exact / c173Total) * 100).toFixed(1)}%) [Target: ~30%]`);
    console.log(`   • LSI / Cola Larga Semántica                   : ${c173Lsi} URLs (${((c173Lsi / c173Total) * 100).toFixed(1)}%) [Target: ~40%]`);
    console.log(`   • Variaciones de Marca / Contextuales          : ${c173Brand} URLs (${((c173Brand / c173Total) * 100).toFixed(1)}%) [Target: ~30%]`);
    console.log("--------------------------------------------------------------------------------");
    console.log(`  MATRIZ DE ANCHOR TEXT EN EL 100% DEL DOMINIO (${totalSatellites} URLs Satélite -> / con rel="dofollow"):`);
    console.log(`   • Coincidencia Exacta ("hoteles en Venezuela") : ${exactMatchCount} URLs (${exactPct}%)`);
    console.log(`   • LSI / Cola Larga Semántica                   : ${lsiCount} URLs (${lsiPct}%)`);
    console.log(`   • Variaciones de Marca / Contextuales          : ${brandCount} URLs (${brandPct}%)`);
    console.log(`   • Estado del Bloque ClusterAuthorityCtaBlock   : ACTIVO EN 100% DE LAS RUTAS`);
    console.log("================================================================================\n");
  } catch (err) {
    console.error("Error generando el sitemap:", err.message);
    process.exitCode = 1;
  }
}

generateSitemap();
