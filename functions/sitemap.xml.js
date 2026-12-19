const SUPABASE_URL = "https://ghgetcznlrilgocwigmj.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_0ycztlhClHILzkaEml6gyw_rADY60GR";
const BASE_URL = "https://hotelesdevenezuela.com";

// 107 rutas semilla de guías informativas (/guia/:slug) sincronizadas con src/data/guiasSeed.ts (Lotes 1 a 5).
// Se fusionan con las expediciones publicadas en Supabase (`expedition_guides`) sin duplicados mediante `urlMap`.
const SEED_GUIA_LASTMOD = "2026-12-16";
const SEED_GUIA_SLUGS = [
  "hotel-jirahara-barquisimeto",
  "parque-zoologico-botanico-bararida-barquisimeto",
  "las-lomas-de-cubiro-lara",
  "aparto-posada-del-mar-tucacas-morrocoy",
  "barquisimeto-nueva-segovia",
  "monumento-nacional-flor-de-venezuela-barquisimeto",
  "posada-alto-viento-cubiro-lara",
  "cubiro-ruta-y-consejos",
  "posada-perla-negra-tucacas-morrocoy",
  "tucacas-morrocoy-guia-viajero",
  "hotel-tiffany-barquisimeto",
  "the-place-hotel-barquisimeto",
  "bosque-macuto-barquisimeto",
  "parque-acuatico-mundo-de-los-ninos-barquisimeto",
  "barquisimeto-parques-y-rutas",
  "posada-margot-tucacas-morrocoy",
  "sun-gold-restaurant-posada-tucacas-morrocoy",
  "restaurante-oleaje-tucacas-morrocoy",
  "monumento-manto-de-maria-barquisimeto",
  "ruta-barquisimeto-tucacas-morrocoy",
  "sanare-parque-nacional-yacambu-lara",
  "quibor-lara-guia-de-ruta",
  "chichiriviche-corredor-costero-falcon",
  "como-elegir-hotel-en-barquisimeto-por-zona",
  "escapadas-de-fin-de-semana-desde-barquisimeto",
  "cabudare-lara-guia-urbana",
  "parque-nacional-terepaima-lara",
  "el-tocuyo-lara-guia-historica",
  "carora-lara-zona-colonial",
  "cayos-de-morrocoy-planificacion-falcon",
  "hotel-tamanaco-caracas",
  "lidotel-caracas",
  "hotel-humboldt-caracas-avila",
  "caracas-zonas-y-consejos",
  "marriott-maracay-golf-resort",
  "choroni-puerto-colombia-aragua",
  "bahia-de-cata-aragua",
  "colonia-tovar-aragua-guia-de-montana",
  "valencia-carabobo-guia-de-zonas",
  "medanos-de-coro-falcon-guia",
  "merida-sierra-nevada-guia-de-viaje",
  "isla-de-margarita-nueva-esparta-guia",
  "maracaibo-zulia-guia-de-viaje",
  "puerto-la-cruz-lecheria-anzoategui-guia",
  "canaima-parque-nacional-bolivar-guia",
  "archipielago-los-roques-guia-de-viaje",
  "parque-nacional-mochima-sucre-anzoategui",
  "caripe-cueva-del-guacharo-monagas",
  "punto-fijo-peninsula-de-paraguana-falcon",
  "la-guaira-litoral-central-guia",
  "apure-llanos-venezolanos-guia",
  "gran-sabana-bolivar-guia-de-ruta",
  "puerto-cabello-carabobo-guia",
  "cumana-sucre-guia-de-viaje",
  "trujillo-monumento-a-la-paz-guia",
  "san-cristobal-tachira-guia-de-viaje",
  "barinas-piedemonte-y-llanos-guia",
  "ciudad-guayana-puerto-ordaz-bolivar-guia",
  "maturin-monagas-guia-de-viaje",
  "bocono-trujillo-guia-de-montana",
  "guanare-portuguesa-guia-de-viaje",
  "san-felipe-yaracuy-guia-de-viaje",
  "ciudad-bolivar-orinoco-guia-historica",
  "guarico-llanos-centrales-guia",
  "reservar-directo-sin-intermediarios-hoteles-de-venezuela",
  "tucupita-delta-del-orinoco-guia",
  "puerto-ayacucho-amazonas-guia-de-viaje",
  "higuerote-barlovento-miranda-guia",
  "san-carlos-cojedes-guia-de-ruta",
  "que-llevar-segun-clima-venezuela-guia",
  "paramo-de-mucubaji-santo-domingo-merida",
  "carupano-peninsula-de-paria-sucre",
  "isla-de-coche-nueva-esparta-guia",
  "acarigua-araure-portuguesa-guia",
  "valera-trujillo-guia-de-ruta",
  "adicora-peninsula-de-paraguana-falcon",
  "santa-ana-de-coro-casco-historico-falcon",
  "el-valle-del-espiritu-santo-pampatar-margarita",
  "barcelona-anzoategui-guia-de-viaje",
  "jaji-merida-pueblo-colonial-guia",
  "bailadores-valle-del-mocoties-merida",
  "galipan-avila-la-guaira-guia",
  "juan-griego-isla-de-margarita-guia",
  "tovar-merida-guia-de-viaje",
  "san-antonio-del-tachira-guia-de-viaje",
  "rio-caribe-peninsula-de-paria-sucre",
  "el-morro-lecheria-anzoategui-guia",
  "cabo-san-roman-paraguana-falcon",
  "el-junquito-ruta-de-montana-caracas",
  "san-juan-de-los-morros-guarico-guia",
  "apartaderos-collado-del-condor-merida",
  "playa-el-yaque-isla-de-margarita",
  "mucuchies-merida-guia-de-viaje",
  "playa-el-agua-isla-de-margarita",
  "los-teques-altos-mirandinos-guia",
  "playa-medina-peninsula-de-paria-sucre",
  "parque-nacional-la-restinga-margarita",
  "el-vigia-merida-guia-de-ruta",
  "playa-parguito-isla-de-margarita",
  "la-azulita-merida-guia-de-montana",
  "calabozo-guarico-guia-de-viaje",
  "el-morro-de-puerto-santo-sucre",
  "peninsula-de-araya-salinas-sucre",
  "el-hatillo-caracas-miranda-guia",
  "naiguata-camuri-chico-la-guaira",
  "upata-bolivar-ruta-gran-sabana",
  "guia-nacional-destinos-y-rutas-venezuela",
];

function escapeXml(str) {
  return String(str || "")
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
  "/sitios",
  "/destinos/margarita",
  "/destino/margarita",
  "/destinos/multiestado",
  "/destino/multiestado",
  "/establecimiento/hoteles-de-venezuela",
  "/establecimiento/hoteles-de-venezuela-mms6ywba",
  "/establecimiento/hotel-la-pedregosa",
  "/establecimiento/i-e-m-q-f-emergencias-medicas-24-horas-mniccc52",
  "/los-10-mejores-parques-nacionales-de-venezuela-para-explorar-en-2025",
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

async function fetchSupabaseTable(tableAndQuery, env) {
  const url = `${env?.VITE_SUPABASE_URL || SUPABASE_URL}/rest/v1/${tableAndQuery}`;
  const key = env?.VITE_SUPABASE_ANON_KEY || SUPABASE_ANON_KEY;
  const res = await fetch(url, {
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      Accept: "application/json",
    },
  });
  if (!res.ok) {
    throw new Error(`Supabase error ${res.status} on ${tableAndQuery}`);
  }
  return res.json();
}

export async function buildDynamicSitemapXml(env) {
  const today = new Date().toISOString().split("T")[0];
  const urlMap = new Map();

  const addUrlEntry = (urlPath, priority, changefreq, lastmod) => {
    if (!urlPath || typeof urlPath !== "string") return;
    let cleanPath = urlPath.replace(/[\u200B-\u200D\uFEFF]/g, "").trim();
    if (!cleanPath) return;
    if (!cleanPath.startsWith("/")) cleanPath = `/${cleanPath}`;
    cleanPath = cleanPath.replace(/\/{2,}/g, "/");
    if (cleanPath.length > 1 && cleanPath.endsWith("/")) {
      cleanPath = cleanPath.replace(/\/+$/, "");
    }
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
      urlMap.set(cleanPath, {
        url: cleanPath,
        priority,
        changefreq,
        lastmod: nextLastMod,
      });
    } else {
      const existing = urlMap.get(cleanPath);
      if (nextLastMod > existing.lastmod) {
        existing.lastmod = nextLastMod;
      }
    }
  };

  // 1. HOME PRINCIPAL Y PILAR SEO (Prioridad 1.0)
  addUrlEntry("/", "1.0", "daily", today);
  addUrlEntry("/hoteles-en-venezuela", "1.0", "daily", today);

  // 2. DIRECTORIOS Y SECCIONES PRINCIPALES CANÓNICAS (Prioridad 0.9)
  const highPriorityDirectories = [
    { url: "/establecimientos", freq: "daily" },
    { url: "/destinos", freq: "daily" },
    { url: "/blog", freq: "daily" },
    { url: "/guia", freq: "weekly" },
    { url: "/sitios-turisticos", freq: "weekly" },
    { url: "/parques", freq: "weekly" },
    { url: "/zoologicos-acuarios-parques-tematicos", freq: "weekly" },
    { url: "/mapa", freq: "weekly" },
    { url: "/paquetes", freq: "weekly" },
    { url: "/prestigio-2026", freq: "weekly" },
    { url: "/los-10-mejores-hoteles", freq: "weekly" },
  ];
  for (const dir of highPriorityDirectories) {
    addUrlEntry(dir.url, "0.9", dir.freq, today);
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
    addUrlEntry(route.url, "0.8", route.freq, today);
  }

  // 4. PÁGINAS LEGALES Y ESTÁTICAS CANÓNICAS (Prioridad 0.5)
  const legalAndStaticRoutes = [
    { url: "/quienes-somos", freq: "monthly" },
    { url: "/soporte", freq: "monthly" },
    { url: "/reportar-pago", freq: "monthly" },
    { url: "/privacidad", freq: "monthly" },
    { url: "/terminos", freq: "monthly" },
    { url: "/links", freq: "monthly" },
  ];
  for (const route of legalAndStaticRoutes) {
    addUrlEntry(route.url, "0.5", route.freq, today);
  }

  // 3B. GUÍAS EDITORIALES CANÓNICAS SEMILLA (deduplicadas con `public.editorial_reports`)
  addUrlEntry("/ecoturismo/aves-de-venezuela-por-zona", "0.8", "monthly", today);
  addUrlEntry("/reportajes/fauna-singular-de-venezuela", "0.8", "monthly", today);

  // 5-12. CONSULTAS EN TIEMPO REAL A SUPABASE
  const [destRows, blogRows, siteRows, parkRows, customRows, salesSettingsRows, guideRows, zooRows, editorialReportRows] =
    await Promise.all([
      fetchSupabaseTable("destinations?select=slug,updated_at,created_at&order=id.asc", env),
      fetchSupabaseTable("blog_posts?select=slug,updated_at,published_at,created_at&status=eq.published&order=id.asc", env),
      fetchSupabaseTable("tourist_sites?select=slug,updated_at,created_at&is_active=eq.true&order=id.asc", env),
      fetchSupabaseTable("national_parks?select=slug,updated_at,created_at&order=id.asc", env),
      fetchSupabaseTable("custom_pages?select=slug,updated_at,created_at&is_published=eq.true&order=id.asc", env),
      fetchSupabaseTable("site_settings?select=setting_value&setting_key=eq.hdv_sales_v13_state", env).catch(() => []),
      fetchSupabaseTable("expedition_guides?select=slug,updated_at,field_updated_at,expedition_recorded_at&status=eq.published&order=expedition_recorded_at.desc", env).catch(() => []),
      fetchSupabaseTable("establishments?select=slug,status,updated_at,created_at,categories!inner(slug)&status=eq.approved&categories.slug=in.(zoologicos-acuarios-parques-tematicos,zoologicos-y-acuarios)&order=id.asc", env).catch(() => []),
      fetchSupabaseTable("editorial_reports?select=slug,canonical_path,sitemap_priority,sitemap_changefreq,updated_at,published_at,created_at&status=eq.published&order=updated_at.desc", env).catch(() => []),
    ]);

  for (const row of destRows || []) {
    if (row.slug) {
      addUrlEntry(`/destinos/${row.slug}`, "0.9", "weekly", formatLastMod(row, today));
    }
  }

  // 6. Regla global de publicación: incluir únicamente establecimientos habilitados en Pre-Registro
  //    (hdv_sales_v13_state) y sin morosidad, evitando Soft 404 en el sitemap.
  const preRegSlugs = new Set();
  const preRegNames = new Set();
  try {
    const rawSalesVal = salesSettingsRows?.[0]?.setting_value;
    if (rawSalesVal) {
      const parsed = typeof rawSalesVal === "string" ? JSON.parse(rawSalesVal) : rawSalesVal;
      const receipts = Array.isArray(parsed?.receipts) ? parsed.receipts : [];
      for (const r of receipts) {
        if (!isReceiptPubliclyListed(r)) continue;
        const safeSlug = resolveConsistentEstablishmentSlug(r.establishmentSlug, r.establishmentTitle);
        if (!safeSlug) continue;
        const normTitle = normalizeEstablishmentName(r.establishmentTitle);
        if (preRegSlugs.has(safeSlug) || (normTitle && preRegNames.has(normTitle))) {
          continue;
        }
        preRegSlugs.add(safeSlug);
        if (normTitle) preRegNames.add(normTitle);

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
        addUrlEntry(`/establecimiento/${safeSlug}`, "0.8", "weekly", receiptLastMod);
      }
    }
  } catch {
    // Continuar con el resto del sitemap si site_settings no responde
  }

  for (const row of zooRows || []) {
    if (row.slug && row.status === "approved") {
      const safeZooSlug = slugifyGeoText(row.slug);
      if (safeZooSlug) {
        addUrlEntry(`/establecimiento/${safeZooSlug}`, "0.8", "weekly", formatLastMod(row, today));
      }
    }
  }

  for (const row of blogRows || []) {
    if (row.slug) {
      addUrlEntry(`/blog/${row.slug}`, "0.8", "weekly", formatLastMod(row, today));
    }
  }

  for (const row of guideRows || []) {
    if (row.slug) {
      addUrlEntry(
        `/guia/${row.slug}`,
        "0.8",
        "weekly",
        formatLastMod(
          {
            updated_at: row.field_updated_at || row.updated_at || row.expedition_recorded_at,
          },
          today
        )
      );
    }
  }

  // Guías informativas semilla (107 rutas de Lotes 1 a 5): `addUrlEntry` evita duplicados
  // con `guideRows` de Supabase y conserva el `lastmod` más reciente.
  for (const seedSlug of SEED_GUIA_SLUGS) {
    if (seedSlug) {
      addUrlEntry(`/guia/${seedSlug}`, "0.8", "weekly", SEED_GUIA_LASTMOD);
    }
  }

  for (const row of siteRows || []) {
    if (row.slug) {
      addUrlEntry(`/sitio/${row.slug}`, "0.8", "weekly", formatLastMod(row, today));
    }
  }

  for (const row of parkRows || []) {
    if (row.slug) {
      addUrlEntry(`/parque/${row.slug}`, "0.8", "weekly", formatLastMod(row, today));
    }
  }

  for (const row of editorialReportRows || []) {
    const targetPath =
      (row.canonical_path && String(row.canonical_path).trim()) ||
      (row.slug ? `/reportajes/${String(row.slug).trim()}` : "");
    if (targetPath) {
      addUrlEntry(
        targetPath,
        String(row.sitemap_priority || "0.8"),
        String(row.sitemap_changefreq || "monthly"),
        formatLastMod(row, today)
      );
    }
  }

  for (const row of customRows || []) {
    if (row.slug) {
      const cleanCustom = row.slug.startsWith("/") ? row.slug : `/${row.slug}`;
      addUrlEntry(cleanCustom, "0.8", "weekly", formatLastMod(row, today));
    }
  }

  let xml = `<?xml version="1.0" encoding="UTF-8"?>\n`;
  xml += `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"\n`;
  xml += `        xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"\n`;
  xml += `        xsi:schemaLocation="http://www.sitemaps.org/schemas/sitemap/0.9 http://www.sitemaps.org/schemas/sitemap/0.9/sitemap.xsd">\n`;

  for (const entry of urlMap.values()) {
    const fullLoc = escapeXml(`${BASE_URL}${entry.url}`);
    xml += `  <url>\n`;
    xml += `    <loc>${fullLoc}</loc>\n`;
    xml += `    <lastmod>${entry.lastmod}</lastmod>\n`;
    xml += `    <changefreq>${entry.changefreq}</changefreq>\n`;
    xml += `    <priority>${entry.priority}</priority>\n`;
    xml += `  </url>\n`;
  }

  xml += `</urlset>\n`;
  return xml;
}

export async function onRequest(context) {
  try {
    const xml = await buildDynamicSitemapXml(context.env);
    return new Response(xml, {
      status: 200,
      headers: {
        "Content-Type": "application/xml; charset=utf-8",
        "Cache-Control": "public, max-age=60, s-maxage=60, stale-while-revalidate=300",
        "X-Sitemap-Mode": "supabase-realtime-edge",
      },
    });
  } catch (err) {
    // Si hubiera algún corte momentáneo de red con Supabase, servir el public/sitemap.xml estático
    if (context.env && context.env.ASSETS) {
      return context.env.ASSETS.fetch(context.request);
    }
    return new Response(`<!-- Error fallback: ${err?.message || "unknown"} -->`, {
      status: 500,
      headers: { "Content-Type": "application/xml; charset=utf-8" },
    });
  }
}

