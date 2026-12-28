import { GUIAS_SEED_META } from "./_guias_seed_meta.js";

const SUPABASE_URL = "https://ghgetcznlrilgocwigmj.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_0ycztlhClHILzkaEml6gyw_rADY60GR";
const BASE_URL = "https://hotelesdevenezuela.com";
const HOME_TITLE = "Hoteles de Venezuela | Reservas sin intermediarios | Hoteles en Venezuela";
const DEFAULT_DESC = "Guía turística y directorio oficial de hoteles, posadas boutique, resorts y campamentos en Venezuela. Reserva directo con los anfitriones por WhatsApp sin intermediarios.";
const DEFAULT_OG_IMAGE = "https://ghgetcznlrilgocwigmj.supabase.co/storage/v1/object/public/establecimientos/destinos/salto-angel-hero-v2.jpg";

const STATIC_PUBLIC_ROUTES = new Set([
  "/",
  "/hoteles-en-venezuela",
  "/establecimientos",
  "/destinos",
  "/mapa",
  "/parques",
  "/zoologicos-acuarios-parques-tematicos",
  "/servicios-b2b",
  "/comparar",
  "/paquetes",
  "/links",
  "/blog",
  "/guia",
  "/sitios-turisticos",
  "/membresias",
  "/reportar-pago",
  "/privacidad",
  "/terminos",
  "/prestigio-2026",
  "/los-10-mejores-hoteles",
  "/50-fundadores",
  "/alianzas-para-agencias",
  "/quienes-somos",
  "/contactos",
  "/contrato",
  "/contrato-alianzas",
  "/viaje-ia",
  "/soporte"
]);

const PRIVATE_SPA_ROUTES = new Set([
  "/login",
  "/registro",
  "/perfil",
  "/perfil/kyc",
  "/panel-turista",
  "/mis-negocios",
  "/panel-propietario",
  "/owner-dashboard",
  "/andromeda",
  "/crm",
  "/centaurus",
  "/hdv-acceso-llc2027",
  "/pre-registro",
  "/registro-rapido",
  "/registro-negocio",
  "/legal/upload-resolution",
  "/upload-resolution"
]);

function isPrivateAppOrAdminRoute(cleanPath) {
  if (PRIVATE_SPA_ROUTES.has(cleanPath)) return true;
  if (
    cleanPath === "/admin" ||
    cleanPath.startsWith("/admin/") ||
    cleanPath.startsWith("/verificar-registro/") ||
    cleanPath.startsWith("/pre-registro/") ||
    cleanPath.startsWith("/perfil/") ||
    cleanPath.startsWith("/mis-negocios/") ||
    cleanPath.startsWith("/panel-propietario/") ||
    cleanPath.startsWith("/owner-dashboard/")
  ) {
    return true;
  }
  return false;
}

function clampDescription(text) {
  const clean = String(text || DEFAULT_DESC).replace(/\s+/g, " ").trim();
  if (clean.length <= 180) return clean;
  return clean.slice(0, 177).trimEnd() + "...";
}

const GENERIC_ESTABLISHMENT_SLUG_TOKENS = new Set([
  "hotel", "hoteles", "posada", "posadas", "resort", "resorts", "lodge", "campamento",
  "campamentos", "beach", "club", "suites", "suite", "boutique", "spa", "inn", "casa",
  "villa", "villas", "aparto", "apartamento", "del", "las", "los", "por", "para", "con",
  "the", "and", "by", "venezuela", "caracas", "margarita", "isla", "morrocoy", "tucacas",
  "chichiriviche", "canaima", "merida", "roques", "valencia", "maracaibo", "barquisimeto",
  "lecheria", "puerto", "cruz", "cumana", "mochima", "choroni", "higuerote", "colonia",
  "tovar", "chacao", "altamira", "castellana", "mercedes", "pampatar", "porlamar", "mar"
]);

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
  const titleBrandTokens = allTitleTokens.filter((t) => t.length >= 3 && !GENERIC_ESTABLISHMENT_SLUG_TOKENS.has(t));
  const slugBrandTokens = rawSlugTokens.filter((t) => t.length >= 3 && !GENERIC_ESTABLISHMENT_SLUG_TOKENS.has(t));
  if (slugBrandTokens.some((tok) => !allTitleTokens.includes(tok))) return titleSlug;
  if (titleBrandTokens.length > 0) {
    return titleBrandTokens.every((tok) => rawSlugTokens.includes(tok)) ? rawSlug : titleSlug;
  }
  const significantTitleTokens = allTitleTokens.filter((t) => t.length >= 3);
  return significantTitleTokens.length > 0 && significantTitleTokens.every((tok) => rawSlugTokens.includes(tok)) ? rawSlug : titleSlug;
}

function escapeAttr(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function escapeHtmlText(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function buildRoutePrerenderHtml(seoData) {
  if (!seoData || !seoData.exists || !seoData.prerender) return null;
  const p = seoData.prerender;
  const heading = escapeHtmlText(p.h1 || seoData.title);
  const summary = escapeHtmlText(p.summary || seoData.description);
  const paragraphs = Array.isArray(p.paragraphs)
    ? p.paragraphs.filter(Boolean).slice(0, 4).map((txt) => `<p>${escapeHtmlText(txt)}</p>`).join("")
    : "";
  const items = Array.isArray(p.items) && p.items.length > 0
    ? `<ul>${p.items.slice(0, 12).map((it) => `<li>${escapeHtmlText(it)}</li>`).join("")}</ul>`
    : "";
  const links = Array.isArray(p.links) && p.links.length > 0
    ? `<nav aria-label="Enlaces relacionados">${p.links
        .slice(0, 8)
        .map((l) => `<a href="${escapeAttr(l.href)}">${escapeHtmlText(l.label)}</a>`)
        .join(" · ")}</nav>`
    : `<nav aria-label="Navegación principal"><a href="/">Inicio · Hoteles de Venezuela</a> · <a href="/hoteles-en-venezuela">Hoteles en Venezuela</a> · <a href="/destinos">Destinos</a> · <a href="/guia">Guía de Rutas</a></nav>`;

  return `<header>${links}</header><main><article><h1>${heading}</h1><p>${summary}</p>${paragraphs}${items}</article></main>`;
}

async function querySupabase(pathAndQuery, env) {
  try {
    const baseUrl = env?.VITE_SUPABASE_URL || SUPABASE_URL;
    const apiKey = env?.VITE_SUPABASE_ANON_KEY || SUPABASE_ANON_KEY;
    const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
    const timeoutId = controller ? setTimeout(() => controller.abort(), 4500) : null;
    try {
      const res = await fetch(`${baseUrl}/rest/v1/${pathAndQuery}`, {
        headers: {
          apikey: apiKey,
          Authorization: `Bearer ${apiKey}`,
          Accept: "application/json"
        },
        signal: controller ? controller.signal : undefined
      });
      if (!res.ok) return null;
      const rows = await res.json();
      return Array.isArray(rows) ? rows : null;
    } finally {
      if (timeoutId) clearTimeout(timeoutId);
    }
  } catch {
    return null;
  }
}

async function resolveRouteSeo(pathname, env) {
  const cleanPath = pathname === "/" ? "/" : pathname.replace(/\/+$/, "");

  if (cleanPath === "/") {
    return {
      exists: true,
      title: HOME_TITLE,
      description: clampDescription(DEFAULT_DESC),
      canonical: `${BASE_URL}/`,
      ogImage: DEFAULT_OG_IMAGE,
      ogType: "website",
      // index.html ya contiene el bloque @graph oficial (Organization, WebSite, WebPage, TravelAgency)
      schemas: []
    };
  }

  const estMatch = cleanPath.match(/^\/(establecimiento|app|hotel|posada|restaurante)\/([^/]+)$/);
  if (estMatch) {
    const routePrefix = estMatch[1];
    const slug = decodeURIComponent(estMatch[2]).replace(/[\u200B-\u200D\uFEFF]/g, "").trim();
    const slugNorm = slugifyGeoText(slug);

    // 1. Regla global de publicación pública: solo fichas habilitadas en Pre-Registro (hdv_sales_v13_state)
    //    y sin suspensión por morosidad devuelven 200 OK; las demás responden 404 + noindex para evitar Soft 404.
    const salesRows = await querySupabase(
      "site_settings?select=setting_value&setting_key=eq.hdv_sales_v13_state&limit=1",
      env
    );
    if (salesRows && salesRows.length > 0 && salesRows[0]?.setting_value) {
      try {
        const parsed = typeof salesRows[0].setting_value === "string"
          ? JSON.parse(salesRows[0].setting_value)
          : salesRows[0].setting_value;
        const receipts = Array.isArray(parsed?.receipts) ? parsed.receipts : [];
        const publicReceipts = receipts.filter((r) => {
          if (!r || !r.establishmentSlug || !r.establishmentTitle) return false;
          if (
            r.isSuspendedForDelinquency === true ||
            r.financialStatus === "moroso_suspendido" ||
            r.auditStatus === "SUSPENDIDA POR MOROSIDAD"
          ) {
            return false;
          }
          if (r.publishedDirectly === false || r.auditStatus === "PRE-REGISTRO AGENTE") return false;
          return true;
        });

        // Dos pasadas para evitar colisiones de slug heredado (ej. sabbia-by-ld-hoteles vs posada-la-ardilena):
        // Pasada 1: coincidencia exacta con el slug canónico derivado del título.
        let matchedReceipt = publicReceipts.find((r) => {
          const canon = resolveConsistentEstablishmentSlug(r.establishmentSlug, r.establishmentTitle);
          return canon === slugNorm;
        });
        // Pasada 2: solo si ningún recibo coincide canónicamente, buscar por slug guardado heredado.
        if (!matchedReceipt) {
          matchedReceipt = publicReceipts.find((r) => {
            const stored = slugifyGeoText(r.establishmentSlug);
            return stored === slugNorm;
          });
        }

        if (matchedReceipt) {
          const canonSlug = resolveConsistentEstablishmentSlug(matchedReceipt.establishmentSlug, matchedReceipt.establishmentTitle) || slugNorm;
          if (canonSlug === "hoteles-de-venezuela") {
            return { redirectTo: `${BASE_URL}/` };
          }
          // Redirección 301 de un solo salto si llega por slug heredado o prefijo alias (/hotel/, /posada/, /restaurante/)
          if (
            (canonSlug && slugNorm && canonSlug !== slugNorm) ||
            routePrefix === "hotel" ||
            routePrefix === "posada" ||
            routePrefix === "restaurante"
          ) {
            return { redirectTo: `${BASE_URL}/establecimiento/${canonSlug}` };
          }
          const locLabel = matchedReceipt.destination || matchedReceipt.state || "Venezuela";
          const rawImg = matchedReceipt.coverPhotoDataUrl || matchedReceipt.photoUrl || "";
          const imgUrl = typeof rawImg === "string" && /^https?:\/\//i.test(rawImg) ? rawImg : DEFAULT_OG_IMAGE;
          const title = `${matchedReceipt.establishmentTitle} en ${locLabel} | Hoteles de Venezuela`;
          const desc = clampDescription(
            matchedReceipt.shortDescription || matchedReceipt.description || `${matchedReceipt.establishmentTitle} en ${locLabel}. Reserva directa sin comisiones con Hoteles de Venezuela.`
          );
          const canonical = `${BASE_URL}/establecimiento/${canonSlug}`;
          const serviceItems = Array.isArray(matchedReceipt.keyServicePills)
            ? matchedReceipt.keyServicePills.filter(Boolean).slice(0, 9)
            : [];
          const isZooReceipt = /zoologic|acuario|parque\s*(acuatic|tematic)/i.test(
            `${matchedReceipt.categorySlug || ""} ${matchedReceipt.categoryName || ""}`
          );
          return {
            exists: true,
            title,
            description: desc,
            canonical,
            ogImage: imgUrl,
            ogType: isZooReceipt ? "place" : "hotel",
            prerender: {
              h1: matchedReceipt.establishmentTitle,
              summary: desc,
              paragraphs: [
                isZooReceipt
                  ? `${matchedReceipt.categoryName || "Zoológicos, Acuarios y Parques Temáticos"} en ${locLabel}, Venezuela. Guía de visita, destacados clave y hospedajes cercanos con 0% comisiones.`
                  : `${matchedReceipt.categoryName || "Alojamiento"} en ${locLabel}, Venezuela. Reserva directa con el establecimiento sin comisiones ni intermediarios.`,
                matchedReceipt.description && matchedReceipt.description !== desc ? String(matchedReceipt.description).slice(0, 420) : ""
              ].filter(Boolean),
              items: serviceItems,
              links: isZooReceipt
                ? [
                    { href: "/", label: "Inicio · Hoteles de Venezuela" },
                    { href: "/zoologicos-acuarios-parques-tematicos", label: "Zoológicos, Acuarios y Parques Temáticos" },
                    { href: "/hoteles-en-venezuela", label: "Hoteles en Venezuela" },
                    { href: "/destinos", label: "Destinos" }
                  ]
                : [
                    { href: "/", label: "Inicio · Hoteles de Venezuela" },
                    { href: "/hoteles-en-venezuela", label: "Hoteles en Venezuela" },
                    { href: "/establecimientos", label: "Catálogo de Establecimientos" },
                    { href: "/destinos", label: "Destinos" }
                  ]
            },
            schemas: [
              {
                "@context": "https://schema.org",
                "@type": isZooReceipt ? "TouristAttraction" : "LodgingBusiness",
                name: matchedReceipt.establishmentTitle,
                url: canonical,
                image: imgUrl,
                address: {
                  "@type": "PostalAddress",
                  addressLocality: matchedReceipt.destination || "",
                  addressRegion: matchedReceipt.state || "",
                  addressCountry: "VE"
                }
              },
              {
                "@context": "https://schema.org",
                "@type": "BreadcrumbList",
                itemListElement: [
                  { "@type": "ListItem", position: 1, name: "Inicio", item: `${BASE_URL}/` },
                  isZooReceipt
                    ? { "@type": "ListItem", position: 2, name: "Zoológicos, Acuarios y Parques Temáticos", item: `${BASE_URL}/zoologicos-acuarios-parques-tematicos` }
                    : { "@type": "ListItem", position: 2, name: "Hoteles en Venezuela", item: `${BASE_URL}/hoteles-en-venezuela` },
                  { "@type": "ListItem", position: 3, name: matchedReceipt.establishmentTitle, item: canonical }
                ]
              }
            ]
          };
        }

        // Excepción nativa: Zoológicos, Acuarios y Parques Temáticos aprobados (status = 'approved') son atractivos públicos
        // sin obligación de pre-registro comercial hotelero, teléfono obligatorio ni comisiones.
        const zooRows = await querySupabase(
          `establishments?select=*,categories(name,slug),destinations(name,slug,state),establishment_images(image_url,is_primary)&slug=eq.${encodeURIComponent(slug)}&status=eq.approved&limit=1`,
          env
        );
        if (zooRows && zooRows.length > 0) {
          const est = zooRows[0];
          const catSlug = String(est.categories?.slug || "").toLowerCase();
          const catName = String(est.categories?.name || "").toLowerCase();
          if (
            catSlug === "zoologicos-acuarios-parques-tematicos" ||
            catSlug === "zoologicos-y-acuarios" ||
            /zoologic|acuario|parque\s*(acuatic|tematic)/i.test(`${catSlug} ${catName}`)
          ) {
            const locLabel = est.destinations?.name || est.city || est.state || "Venezuela";
            const images = Array.isArray(est.establishment_images) ? est.establishment_images : [];
            const primaryImg = images.find((i) => i.is_primary)?.image_url || images[0]?.image_url || est.main_image || DEFAULT_OG_IMAGE;
            const rawMeta = (est.category_metadata && typeof est.category_metadata === "object") ? est.category_metadata : {};
            const meta = rawMeta.theme_park_zoo || rawMeta.zoo_aquarium || rawMeta;
            const highlights = Array.isArray(meta.destacados_clave || meta.fauna_destacada)
              ? (meta.destacados_clave || meta.fauna_destacada).filter(Boolean).slice(0, 10)
              : [];
            const subtipo = String(meta.subtipo || meta.tipo_recinto || "zoologico");
            const schemaType =
              subtipo === "parque_acuatico"
                ? "WaterPark"
                : subtipo === "parque_tematico_recreativo"
                  ? "AmusementPark"
                  : subtipo === "acuario_parque_marino" || subtipo === "acuario"
                    ? "Aquarium"
                    : subtipo === "centro_conservacion"
                      ? "TouristAttraction"
                      : "Zoo";
            const title = `${est.name} en ${locLabel} | Zoológicos, Acuarios y Parques Temáticos en Venezuela`;
            const desc = clampDescription(
              est.description || `${est.name} en ${locLabel}. Guía oficial con estado operativo, destacados clave, insignias familiares y hospedajes cercanos con 0% comisiones.`
            );
            const canonical = `${BASE_URL}/establecimiento/${slugNorm}`;
            return {
              exists: true,
              title,
              description: desc,
              canonical,
              ogImage: primaryImg,
              ogType: "place",
              prerender: {
                h1: est.name,
                summary: desc,
                paragraphs: [
                  `Zoológicos, Acuarios y Parques Temáticos en ${locLabel}, Venezuela. Consulta estado operativo, destacados clave y hoteles o posadas cercanos con trato directo y 0% comisiones.`,
                  (meta.enfoque_resumen || meta.enfoque_conservacion)
                    ? String(meta.enfoque_resumen || meta.enfoque_conservacion).slice(0, 320)
                    : ""
                ].filter(Boolean),
                items: highlights,
                links: [
                  { href: "/", label: "Inicio · Hoteles de Venezuela" },
                  { href: "/zoologicos-acuarios-parques-tematicos", label: "Zoológicos, Acuarios y Parques Temáticos" },
                  { href: "/hoteles-en-venezuela", label: "Hoteles en Venezuela" },
                  { href: "/destinos", label: "Destinos" }
                ]
              },
              schemas: [
                {
                  "@context": "https://schema.org",
                  "@type": schemaType,
                  name: est.name,
                  description: desc,
                  url: canonical,
                  image: primaryImg,
                  address: {
                    "@type": "PostalAddress",
                    streetAddress: est.address || "",
                    addressLocality: est.destinations?.name || est.city || "",
                    addressRegion: est.destinations?.state || est.state || "",
                    addressCountry: "VE"
                  }
                },
                {
                  "@context": "https://schema.org",
                  "@type": "BreadcrumbList",
                  itemListElement: [
                    { "@type": "ListItem", position: 1, name: "Inicio", item: `${BASE_URL}/` },
                    { "@type": "ListItem", position: 2, name: "Zoológicos, Acuarios y Parques Temáticos", item: `${BASE_URL}/zoologicos-acuarios-parques-tematicos` },
                    { "@type": "ListItem", position: 3, name: est.name, item: canonical }
                  ]
                }
              ]
            };
          }
        }

        // El inventario de pre-registro respondió correctamente y este slug NO está habilitado públicamente:
        // devolver 404 real para crawlers (el cliente React aún carga vistas previas para admins/propietarios).
        return { exists: false };
      } catch {
        // Solo si falló el parseo de site_settings, continuar al respaldo de establishments
      }
    }

    // Respaldo exclusivo ante fallo transitorio de consulta a site_settings
    if (salesRows === null) {
      const rows = await querySupabase(
        `establishments?select=*&slug=eq.${encodeURIComponent(slug)}&status=eq.approved&limit=1`,
        env
      );
      if (!rows || rows.length === 0) return { exists: false };
      const est = rows[0];
      const locLabel = est.city || est.state || est.destino || est.destination || "Venezuela";
      const imgUrl = est.main_image || est.image_url || est.cover_image || DEFAULT_OG_IMAGE;
      const title = `${est.name} en ${locLabel} | Hoteles de Venezuela`;
      const desc = clampDescription(
        est.short_description || est.description || `${est.name} en ${locLabel}. Reserva directa sin comisiones con Hoteles de Venezuela.`
      );
      const canonical = `${BASE_URL}/establecimiento/${slugNorm}`;
      return {
        exists: true,
        title,
        description: desc,
        canonical,
        ogImage: imgUrl,
        ogType: "hotel",
        schemas: [
          {
            "@context": "https://schema.org",
            "@type": "LodgingBusiness",
            name: est.name,
            url: canonical,
            image: imgUrl,
            address: {
              "@type": "PostalAddress",
              addressLocality: est.city || "",
              addressRegion: est.state || "",
              addressCountry: "VE"
            }
          },
          {
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "Inicio", item: `${BASE_URL}/` },
              { "@type": "ListItem", position: 2, name: "Hoteles en Venezuela", item: `${BASE_URL}/hoteles-en-venezuela` },
              { "@type": "ListItem", position: 3, name: est.name, item: canonical }
            ]
          }
        ]
      };
    }

    return { exists: false };
  }

  const destMatch = cleanPath.match(/^\/destinos?\/([^/]+)$/);
  if (destMatch) {
    const slug = decodeURIComponent(destMatch[1]).replace(/[\u200B-\u200D\uFEFF]/g, "").trim();
    if (slug === "multiestado") {
      return { redirectTo: `${BASE_URL}/destinos` };
    }
    let rows = await querySupabase(
      `destinations?select=*&slug=eq.${encodeURIComponent(slug)}&limit=1`,
      env
    );
    if (!rows || rows.length === 0) {
      const fuzzyRows = await querySupabase(
        `destinations?select=*&slug=like.${encodeURIComponent(slug)}*&limit=5`,
        env
      );
      if (fuzzyRows && fuzzyRows.length > 0) {
        rows = fuzzyRows.filter(
          (d) => String(d.slug || "").replace(/[\u200B-\u200D\uFEFF]/g, "").trim() === slug
        );
      }
    }
    if (!rows || rows.length === 0) return { exists: false };
    const dest = rows[0];
    const cleanDestName = String(dest.name || slug).replace(/[\u200B-\u200D\uFEFF]/g, "").trim();
    const destImg = dest.image_url || dest.main_image || DEFAULT_OG_IMAGE;
    const title = `Hoteles en ${cleanDestName} | Hoteles de Venezuela`;
    const desc = clampDescription(
      dest.description || `Descubre hoteles, posadas y alojamientos en ${cleanDestName} con trato directo sin intermediarios en Hoteles de Venezuela.`
    );
    const canonical = `${BASE_URL}/destinos/${slug}`;
    const destHighlights = dest.attractions
      ? String(dest.attractions).split(",").map((s) => s.trim()).filter(Boolean).slice(0, 8)
      : [];
    return {
      exists: true,
      title,
      description: desc,
      canonical,
      ogImage: destImg,
      ogType: "website",
      prerender: {
        h1: `Hoteles en ${cleanDestName}`,
        summary: desc,
        paragraphs: [
          dest.long_description ? String(dest.long_description).slice(0, 480) : "",
          dest.climate ? `Clima: ${dest.climate}` : "",
          dest.how_to_get_there ? `Cómo llegar: ${String(dest.how_to_get_there).slice(0, 260)}` : ""
        ].filter(Boolean),
        items: destHighlights,
        links: [
          { href: "/", label: "Inicio · Hoteles de Venezuela" },
          { href: "/destinos", label: "Todos los Destinos" },
          { href: "/establecimientos", label: `Alojamientos en ${cleanDestName}` },
          { href: "/hoteles-en-venezuela", label: "Hoteles en Venezuela" }
        ]
      },
      schemas: [
        {
          "@context": "https://schema.org",
          "@type": "TouristDestination",
          name: cleanDestName,
          description: desc,
          url: canonical,
          image: destImg
        },
        {
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Inicio", item: `${BASE_URL}/` },
            { "@type": "ListItem", position: 2, name: "Destinos", item: `${BASE_URL}/destinos` },
            { "@type": "ListItem", position: 3, name: cleanDestName, item: canonical }
          ]
        }
      ]
    };
  }

  const guideMatch = cleanPath.match(/^\/guia\/([^/]+)$/);
  if (guideMatch) {
    const slug = decodeURIComponent(guideMatch[1]).replace(/[\u200B-\u200D\uFEFF]/g, "").trim();
    const slugKey = slug.toLowerCase();
    const rows = await querySupabase(
      `expedition_guides?select=slug,title,one_line_summary,expedition_recorded_at,field_updated_at,updated_at,destination_slug,destination_name,state_name,distance_km,guide_data,route_data&slug=eq.${encodeURIComponent(slug)}&status=eq.published&limit=1`,
      env
    );
    if (!rows || rows.length === 0) {
      // Fallback canónico a las 107 fichas estructuradas de src/data/guiasSeed.ts (evita 404 falsos en Googlebot)
      const seedGuide = GUIAS_SEED_META[slugKey];
      if (!seedGuide) return { exists: false };

      const canonical = `${BASE_URL}/guia/${seedGuide.slug}`;
      const geoLabel = [seedGuide.ciudad, seedGuide.estado].filter(Boolean).join(", ");
      const title = `${seedGuide.titulo}${geoLabel ? ` (${geoLabel})` : ""} | Guía de Viaje · Hoteles de Venezuela`;
      const desc = clampDescription(
        seedGuide.extracto_corto ||
          `Guía práctica sobre ${seedGuide.titulo}${geoLabel ? ` en ${geoLabel}` : ""}: ubicación, acceso, servicios y alojamientos cercanos sin comisiones en Venezuela.`
      );
      const seedLinks = [
        { href: "/", label: "Inicio · Hoteles de Venezuela" },
        { href: "/guia", label: "Guía Práctica de Rutas y Destinos" },
        { href: "/hoteles-en-venezuela", label: "Hoteles en Venezuela" },
        { href: "/establecimientos", label: "Alojamientos 0% Comisiones" }
      ];
      if (seedGuide.destino_slug) {
        seedLinks.push({
          href: `/destinos/${seedGuide.destino_slug}`,
          label: `Destino ${seedGuide.destino || seedGuide.ciudad || seedGuide.destino_slug}`
        });
      }

      return {
        exists: true,
        title,
        description: desc,
        canonical,
        ogImage: DEFAULT_OG_IMAGE,
        ogType: "article",
        prerender: {
          h1: seedGuide.titulo,
          summary: desc,
          paragraphs: [
            geoLabel ? `${seedGuide.categoria} en ${geoLabel}, Venezuela.` : `${seedGuide.categoria} en Venezuela.`,
            seedGuide.enfoque_viajero || ""
          ].filter(Boolean),
          links: seedLinks
        },
        schemas: [
          {
            "@context": "https://schema.org",
            "@type": "Article",
            headline: seedGuide.titulo,
            description: desc,
            image: DEFAULT_OG_IMAGE,
            datePublished: seedGuide.updated_at || "2026-12-16",
            dateModified: seedGuide.updated_at || "2026-12-16",
            mainEntityOfPage: canonical,
            publisher: {
              "@type": "Organization",
              name: "Hoteles de Venezuela",
              url: `${BASE_URL}/`
            }
          },
          {
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "Inicio", item: `${BASE_URL}/` },
              { "@type": "ListItem", position: 2, name: "Guía de Rutas", item: `${BASE_URL}/guia` },
              { "@type": "ListItem", position: 3, name: seedGuide.titulo, item: canonical }
            ]
          }
        ]
      };
    }
    const guide = rows[0];
    const canonical = `${BASE_URL}/guia/${guide.slug}`;
    const title = `${guide.title} | Guía Práctica de Rutas · Hoteles de Venezuela`;
    const desc = clampDescription(
      guide.one_line_summary ||
        `Ficha práctica de ruta de campo: ${guide.title}. Vialidad, vehículo recomendado, paradas y logística en Venezuela.`
    );
    const gd = guide.guide_data && typeof guide.guide_data === "object" ? guide.guide_data : {};
    const rd = guide.route_data && typeof guide.route_data === "object" ? guide.route_data : {};
    const stops = Array.isArray(gd.stops_and_costs) ? gd.stops_and_costs : [];
    const pins = Array.isArray(rd.quick_pins) ? rd.quick_pins : [];
    const pinPhotoHttps =
      stops.find((s) => typeof s?.photo_url === "string" && /^https?:\/\//i.test(s.photo_url))?.photo_url ||
      pins.find((p) => typeof p?.photo_url === "string" && /^https?:\/\//i.test(p.photo_url))?.photo_url ||
      DEFAULT_OG_IMAGE;

    const prerenderParagraphs = [
      guide.expedition_recorded_at ? `Expedición registrada: ${guide.expedition_recorded_at}` : "",
      gd.road_access?.road_notes ? `Vialidad y acceso: ${gd.road_access.road_notes}` : "",
      gd.practical_warning ? `Advertencia práctica: ${gd.practical_warning}` : "",
      gd.field_comment ? String(gd.field_comment).slice(0, 320) : ""
    ].filter(Boolean);

    const prerenderItems = stops
      .map((s) => [s?.title, s?.detail, s?.cost_note].filter(Boolean).join(" — "))
      .filter(Boolean)
      .slice(0, 10);

    const guideLinks = [
      { href: "/", label: "Inicio · Hoteles de Venezuela" },
      { href: "/guia", label: "Guía Práctica de Rutas" },
      { href: "/hoteles-en-venezuela", label: "Hoteles en Venezuela" }
    ];
    if (guide.destination_slug) {
      guideLinks.push({
        href: `/destinos/${guide.destination_slug}`,
        label: `Destino ${guide.destination_name || guide.destination_slug}`
      });
    }

    return {
      exists: true,
      title,
      description: desc,
      canonical,
      ogImage: pinPhotoHttps,
      ogType: "article",
      prerender: {
        h1: guide.title,
        summary: desc,
        paragraphs: prerenderParagraphs,
        items: prerenderItems,
        links: guideLinks
      },
      schemas: [
        {
          "@context": "https://schema.org",
          "@type": "Article",
          headline: guide.title,
          description: desc,
          image: pinPhotoHttps,
          datePublished: guide.expedition_recorded_at,
          dateModified: guide.field_updated_at || guide.updated_at || guide.expedition_recorded_at,
          mainEntityOfPage: canonical,
          publisher: {
            "@type": "Organization",
            name: "Hoteles de Venezuela",
            url: `${BASE_URL}/`
          }
        },
        {
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Inicio", item: `${BASE_URL}/` },
            { "@type": "ListItem", position: 2, name: "Guía de Rutas", item: `${BASE_URL}/guia` },
            { "@type": "ListItem", position: 3, name: guide.title, item: canonical }
          ]
        }
      ]
    };
  }

  const blogMatch = cleanPath.match(/^\/blog\/([^/]+)$/);
  if (blogMatch) {
    const slug = decodeURIComponent(blogMatch[1]);
    const rows = await querySupabase(
      `blog_posts?select=*&slug=eq.${encodeURIComponent(slug)}&status=eq.published&limit=1`,
      env
    );
    if (!rows || rows.length === 0) return { exists: false };
    const post = rows[0];
    const postImg = post.cover_image || post.featured_image || post.image_url || DEFAULT_OG_IMAGE;
    const title = `${post.title} | Blog Hoteles de Venezuela`;
    const desc = clampDescription(
      post.meta_description || post.excerpt || `${post.title} — Guía y turismo en Venezuela con Hoteles de Venezuela.`
    );
    const canonical = `${BASE_URL}${cleanPath}`;
    const plainExcerpt = String(post.content || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 480);
    return {
      exists: true,
      title,
      description: desc,
      canonical,
      ogImage: postImg,
      ogType: "article",
      prerender: {
        h1: post.title,
        summary: desc,
        paragraphs: plainExcerpt ? [plainExcerpt] : [],
        links: [
          { href: "/", label: "Inicio · Hoteles de Venezuela" },
          { href: "/blog", label: "Blog de Viajes" },
          { href: "/hoteles-en-venezuela", label: "Hoteles en Venezuela" }
        ]
      },
      schemas: [
        {
          "@context": "https://schema.org",
          "@type": "Article",
          headline: post.title,
          description: desc,
          image: postImg,
          datePublished: post.published_at || post.created_at,
          dateModified: post.updated_at || post.published_at || post.created_at,
          mainEntityOfPage: canonical,
          publisher: {
            "@type": "Organization",
            name: "Hoteles de Venezuela",
            url: `${BASE_URL}/`
          }
        },
        {
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Inicio", item: `${BASE_URL}/` },
            { "@type": "ListItem", position: 2, name: "Blog", item: `${BASE_URL}/blog` },
            { "@type": "ListItem", position: 3, name: post.title, item: canonical }
          ]
        }
      ]
    };
  }

  const siteMatch = cleanPath.match(/^\/sitio\/([^/]+)$/);
  if (siteMatch) {
    const slug = decodeURIComponent(siteMatch[1]);
    const rows = await querySupabase(
      `tourist_sites?select=*&slug=eq.${encodeURIComponent(slug)}&is_active=eq.true&limit=1`,
      env
    );
    if (!rows || rows.length === 0) return { exists: false };
    const site = rows[0];
    const siteImg = site.image_url || site.main_image || DEFAULT_OG_IMAGE;
    const desc = clampDescription(site.short_description || site.description || `Conoce ${site.name} y alojamientos cercanos sin comisiones en Hoteles de Venezuela.`);
    const canonical = `${BASE_URL}${cleanPath}`;
    return {
      exists: true,
      title: `${site.name} | Sitios Turísticos de Venezuela`,
      description: desc,
      canonical,
      ogImage: siteImg,
      ogType: "website",
      prerender: {
        h1: site.name,
        summary: desc,
        paragraphs: site.long_description ? [String(site.long_description).slice(0, 480)] : [],
        links: [
          { href: "/", label: "Inicio · Hoteles de Venezuela" },
          { href: "/sitios-turisticos", label: "Sitios Turísticos" },
          { href: "/hoteles-en-venezuela", label: "Hoteles en Venezuela" }
        ]
      },
      schemas: [
        {
          "@context": "https://schema.org",
          "@type": "TouristAttraction",
          name: site.name,
          description: desc,
          image: siteImg,
          url: canonical
        },
        {
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Inicio", item: `${BASE_URL}/` },
            { "@type": "ListItem", position: 2, name: "Sitios Turísticos", item: `${BASE_URL}/sitios-turisticos` },
            { "@type": "ListItem", position: 3, name: site.name, item: canonical }
          ]
        }
      ]
    };
  }

  const parkMatch = cleanPath.match(/^\/parque\/([^/]+)$/);
  if (parkMatch) {
    const slug = decodeURIComponent(parkMatch[1]);
    const rows = await querySupabase(
      `national_parks?select=*&slug=eq.${encodeURIComponent(slug)}&limit=1`,
      env
    );
    if (!rows || rows.length === 0) return { exists: false };
    const park = rows[0];
    const parkImg = park.image_url || park.main_image || DEFAULT_OG_IMAGE;
    const desc = clampDescription(park.short_description || park.description || `Guía del Parque Nacional ${park.name} y hospedajes cercanos en Hoteles de Venezuela.`);
    const canonical = `${BASE_URL}${cleanPath}`;
    return {
      exists: true,
      title: `${park.name} | Parques Nacionales de Venezuela`,
      description: desc,
      canonical,
      ogImage: parkImg,
      ogType: "website",
      prerender: {
        h1: park.name,
        summary: desc,
        paragraphs: park.long_description ? [String(park.long_description).slice(0, 480)] : [],
        links: [
          { href: "/", label: "Inicio · Hoteles de Venezuela" },
          { href: "/parques", label: "Parques Nacionales" },
          { href: "/hoteles-en-venezuela", label: "Hoteles en Venezuela" }
        ]
      },
      schemas: [
        {
          "@context": "https://schema.org",
          "@type": "TouristAttraction",
          name: park.name,
          description: desc,
          image: parkImg,
          url: canonical
        },
        {
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Inicio", item: `${BASE_URL}/` },
            { "@type": "ListItem", position: 2, name: "Parques Nacionales", item: `${BASE_URL}/parques` },
            { "@type": "ListItem", position: 3, name: park.name, item: canonical }
          ]
        }
      ]
    };
  }

  // Reportajes editoriales Top-10 (`/ecoturismo/aves-de-venezuela-por-zona` y `/reportajes/:slug`)
  const reportMatch = cleanPath.match(/^\/reportajes\/([^/]+)$/);
  if (cleanPath === "/ecoturismo/aves-de-venezuela-por-zona" || reportMatch) {
    const queryPath = reportMatch
      ? `editorial_reports?select=slug,canonical_path,title,subtitle,seo_title,seo_description,og_image_url,breadcrumb_section_label,breadcrumb_section_href,items,published_at,updated_at&slug=eq.${encodeURIComponent(reportMatch[1].toLowerCase())}&status=eq.published&limit=1`
      : `editorial_reports?select=slug,canonical_path,title,subtitle,seo_title,seo_description,og_image_url,breadcrumb_section_label,breadcrumb_section_href,items,published_at,updated_at&canonical_path=eq.${encodeURIComponent(cleanPath)}&status=eq.published&limit=1`;

    const repRows = (await querySupabase(queryPath, env)) || [];
    const rep = repRows?.[0];

    if (rep) {
      const repCanonicalPath = `/${String(rep.canonical_path || cleanPath).replace(/^\/+|\/+$/g, "")}`;
      if (reportMatch && repCanonicalPath !== cleanPath) {
        return { exists: true, redirectTo: `${BASE_URL}${repCanonicalPath}` };
      }
      const canonical = `${BASE_URL}${repCanonicalPath}`;
      const title = rep.seo_title || `${rep.title} | Hoteles de Venezuela`;
      const desc = clampDescription(rep.seo_description || rep.subtitle || DEFAULT_DESC);
      const ogImage = rep.og_image_url || `${BASE_URL}/images/og-banner.jpg`;
      const items = Array.isArray(rep.items) ? rep.items : [];
      return {
        exists: true,
        title,
        description: desc,
        canonical,
        ogImage,
        ogType: "article",
        prerender: {
          h1: rep.title,
          summary: desc,
          paragraphs: [rep.subtitle || desc],
          links: [
            { href: "/", label: "Inicio · Hoteles de Venezuela" },
            { href: "/establecimientos", label: "Directorio de Alojamientos (0% Comisiones)" },
            { href: "/parques", label: "Parques Nacionales y Ecoturismo" }
          ]
        },
        schemas: [
          {
            "@context": "https://schema.org",
            "@type": "Article",
            headline: rep.title,
            description: desc,
            image: [ogImage],
            inLanguage: "es-VE",
            datePublished: String(rep.published_at || "2026-12-19").slice(0, 10),
            dateModified: String(rep.updated_at || "2026-12-19").slice(0, 10),
            mainEntityOfPage: { "@type": "WebPage", "@id": canonical }
          },
          {
            "@context": "https://schema.org",
            "@type": "ItemList",
            name: rep.title,
            numberOfItems: items.length,
            itemListElement: items.map((it, idx) => ({
              "@type": "ListItem",
              position: Number(it?.order) || idx + 1,
              name: it?.title || `Elemento #${idx + 1}`,
              url: `${canonical}#ave-${it?.slug || idx + 1}`
            }))
          },
          {
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "Inicio", item: `${BASE_URL}/` },
              {
                "@type": "ListItem",
                position: 2,
                name: rep.breadcrumb_section_label || "Reportajes",
                item: `${BASE_URL}${rep.breadcrumb_section_href || "/parques"}`
              },
              { "@type": "ListItem", position: 3, name: rep.title, item: canonical }
            ]
          }
        ]
      };
    }

    // Fallback garantizado 200 OK para el reportaje de 10 posadas exclusivas antes de ejecutar SQL
    if (cleanPath === "/reportajes/10-posadas-exclusivas-en-venezuela") {
      const canonical = `${BASE_URL}/reportajes/10-posadas-exclusivas-en-venezuela`;
      const posadasTitle =
        "10 posadas exclusivas en Venezuela: escapadas boutique, diseño y alta gastronomía";
      const posadasDesc = clampDescription(
        "Curaduría editorial de Hoteles de Venezuela con 10 posadas exclusivas y lodges boutique en Los Roques, Canaima, Morrocoy, Margarita, Mérida, Lara y El Hatillo. Diseño, alta gastronomía y trato directo 0 % comisiones."
      );
      return {
        exists: true,
        title: posadasTitle,
        description: posadasDesc,
        canonical,
        ogImage: `${BASE_URL}/images/og-banner.jpg`,
        ogType: "article",
        prerender: {
          h1: posadasTitle,
          summary: posadasDesc,
          paragraphs: [posadasDesc],
          links: [
            { href: "/", label: "Inicio · Hoteles de Venezuela" },
            { href: "/establecimientos", label: "Hoteles y Posadas (0% Comisiones)" },
            { href: "/destinos", label: "Explorar Destinos de Venezuela" }
          ]
        },
        schemas: [
          {
            "@context": "https://schema.org",
            "@type": "Article",
            headline: posadasTitle,
            description: posadasDesc,
            image: [`${BASE_URL}/images/og-banner.jpg`],
            inLanguage: "es-VE",
            mainEntityOfPage: { "@type": "WebPage", "@id": canonical }
          },
          {
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "Inicio", item: `${BASE_URL}/` },
              { "@type": "ListItem", position: 2, name: "Alojamientos", item: `${BASE_URL}/establecimientos` },
              { "@type": "ListItem", position: 3, name: "10 posadas exclusivas en Venezuela", item: canonical }
            ]
          }
        ]
      };
    }

    // Fallback garantizado 200 OK para el reportaje de fauna singular antes de ejecutar SQL
    if (cleanPath === "/reportajes/fauna-singular-de-venezuela") {
      const canonical = `${BASE_URL}/reportajes/fauna-singular-de-venezuela`;
      const faunaTitle =
        "10 Animales Singulares de Venezuela: Del Chigüire a los Tepuyes | Hoteles de Venezuela";
      const faunaDesc = clampDescription(
        "Descubre 10 animales singulares y autóctonos de Venezuela —chigüire (capibara), jaguar, manatí, tonina, caimán del Orinoco y fauna de los tepuyes— con hábitat, conservación y hospedaje directo 0% comisiones."
      );
      return {
        exists: true,
        title: faunaTitle,
        description: faunaDesc,
        canonical,
        ogImage: `${BASE_URL}/images/og-banner.jpg`,
        ogType: "article",
        prerender: {
          h1: "10 animales singulares de Venezuela: del chigüire (capibara) a la fauna de los tepuyes",
          summary: faunaDesc,
          paragraphs: [faunaDesc],
          links: [
            { href: "/", label: "Inicio · Hoteles de Venezuela" },
            { href: "/parques", label: "Parques Nacionales y Ecoturismo" },
            { href: "/establecimientos", label: "Hoteles y Posadas (0% Comisiones)" }
          ]
        },
        schemas: [
          {
            "@context": "https://schema.org",
            "@type": "Article",
            headline: "10 animales singulares de Venezuela: del chigüire (capibara) a la fauna de los tepuyes",
            description: faunaDesc,
            image: [`${BASE_URL}/images/og-banner.jpg`],
            inLanguage: "es-VE",
            mainEntityOfPage: { "@type": "WebPage", "@id": canonical }
          },
          {
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "Inicio", item: `${BASE_URL}/` },
              { "@type": "ListItem", position: 2, name: "Ecoturismo", item: `${BASE_URL}/parques` },
              { "@type": "ListItem", position: 3, name: "10 animales singulares de Venezuela", item: canonical }
            ]
          }
        ]
      };
    }

    // Fallback garantizado 200 OK para la guía canónica de aves antes de ejecutar SQL
    if (cleanPath === "/ecoturismo/aves-de-venezuela-por-zona") {
      const canonical = `${BASE_URL}/ecoturismo/aves-de-venezuela-por-zona`;
      const avesTitle =
        "Aves de Venezuela por Zona: Guía de 10 Especies y Aviturismo | Hoteles de Venezuela";
      const avesDesc = clampDescription(
        "Guía visual de 10 aves emblemáticas de Venezuela por región: hábitat, parques nacionales, rasgos de identificación, mejores horas de avistamiento y hoteles o posadas cercanas sin comisiones."
      );
      return {
        exists: true,
        title: avesTitle,
        description: avesDesc,
        canonical,
        ogImage: `${BASE_URL}/images/og-banner.jpg`,
        ogType: "article",
        prerender: {
          h1: "Aves de Venezuela por Zona",
          summary: avesDesc,
          paragraphs: [avesDesc],
          links: [
            { href: "/", label: "Inicio · Hoteles de Venezuela" },
            { href: "/parques", label: "Parques Nacionales y Ecoturismo" },
            { href: "/establecimientos", label: "Hoteles y Posadas (0% Comisiones)" }
          ]
        },
        schemas: [
          {
            "@context": "https://schema.org",
            "@type": "Article",
            headline: "Aves de Venezuela por Zona: Guía de 10 Especies Emblemáticas",
            description: avesDesc,
            image: [`${BASE_URL}/images/og-banner.jpg`],
            inLanguage: "es-VE",
            mainEntityOfPage: { "@type": "WebPage", "@id": canonical }
          },
          {
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "Inicio", item: `${BASE_URL}/` },
              { "@type": "ListItem", position: 2, name: "Ecoturismo", item: `${BASE_URL}/parques` },
              { "@type": "ListItem", position: 3, name: "Aves de Venezuela por Zona", item: canonical }
            ]
          }
        ]
      };
    }
  }

  if (STATIC_PUBLIC_ROUTES.has(cleanPath)) {
    const canonical = `${BASE_URL}${cleanPath}`;
    if (cleanPath === "/hoteles-en-venezuela") {
      const pillarTitle =
        "Guía de Alojamiento por Regiones Turísticas y Reservas Directas | Hoteles de Venezuela";
      const pillarDesc = clampDescription(
        "Guía regional de alojamiento turístico, posadas boutique, resorts de playa y campamentos con planta eléctrica 24/7 en Los Roques, Morrocoy, Margarita, Mérida y Canaima."
      );
      return {
        exists: true,
        title: pillarTitle,
        description: pillarDesc,
        canonical,
        ogImage: DEFAULT_OG_IMAGE,
        ogType: "website",
        prerender: {
          h1: "Guía de Alojamiento por Regiones Turísticas en Venezuela",
          summary: pillarDesc,
          paragraphs: [
            "Encuentra hoteles, posadas boutique, resorts de playa y campamentos verificados con trato directo por WhatsApp y 0% comisiones en Los Roques, Morrocoy, Isla de Margarita, Mérida, Canaima y Caracas."
          ],
          links: [
            { href: "/", label: "Inicio · Hoteles de Venezuela" },
            { href: "/establecimientos", label: "Directorio de Alojamientos" },
            { href: "/destinos", label: "Destinos de Venezuela" },
            { href: "/guia", label: "Guía Práctica de Rutas" }
          ]
        },
        schemas: [
          {
            "@context": "https://schema.org",
            "@type": "WebPage",
            name: pillarTitle,
            description: pillarDesc,
            url: canonical
          },
          {
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "Inicio", item: `${BASE_URL}/` },
              { "@type": "ListItem", position: 2, name: "Hoteles en Venezuela", item: canonical }
            ]
          }
        ]
      };
    }

    if (cleanPath === "/membresias") {
      const memTitle = "Membresías Anuales para Hoteles y Posadas | 0% Comisiones | Hoteles de Venezuela";
      const memDesc = clampDescription(
        "Captura reservas directas por WhatsApp con 0% comisiones, Aplicación Web Propia y posicionamiento en Google. Membresías Anuales desde $180/año (Esencial $180, Pro Cupo Fundador $390, Elite $790)."
      );
      return {
        exists: true,
        title: memTitle,
        description: memDesc,
        canonical,
        ogImage: DEFAULT_OG_IMAGE,
        ogType: "website",
        prerender: {
          h1: "Membresías Anuales para Hoteles y Posadas con 0% Comisiones",
          summary: memDesc,
          paragraphs: [
            "HDV Esencial ($180/año), HDV Pro · Cupo Fundador ($390/año con Aplicación Web Propia y Dashboard Ejecutivo) y HDV Elite · Corporativo ($790/año con dominio .com, destacado en portada y configuración de Meta Ads con pauta pagada directa a cargo del establecimiento)."
          ],
          links: [
            { href: "/", label: "Inicio · Hoteles de Venezuela" },
            { href: "/hoteles-en-venezuela", label: "Hoteles en Venezuela" },
            { href: "/50-fundadores", label: "Programa 50 Cupos Fundadores" },
            { href: "/establecimientos", label: "Catálogo de Alojamientos" }
          ]
        },
        schemas: [
          {
            "@context": "https://schema.org",
            "@type": "WebPage",
            name: memTitle,
            description: memDesc,
            url: canonical
          },
          {
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "Inicio", item: `${BASE_URL}/` },
              { "@type": "ListItem", position: 2, name: "Membresías", item: canonical }
            ]
          }
        ]
      };
    }

    if (cleanPath === "/zoologicos-acuarios-parques-tematicos") {
      const zooDirTitle = "Zoológicos, Acuarios y Parques Temáticos en Venezuela | Hoteles de Venezuela";
      const zooDirDesc = clampDescription(
        "Guía oficial de zoológicos, acuarios, parques acuáticos, parques recreativos y centros de conservación en Venezuela: estado operativo, destacados y dónde hospedarte cerca con 0% comisiones."
      );
      return {
        exists: true,
        title: zooDirTitle,
        description: zooDirDesc,
        canonical,
        ogImage: DEFAULT_OG_IMAGE,
        ogType: "website",
        prerender: {
          h1: "Zoológicos, Acuarios y Parques Temáticos en Venezuela",
          summary: zooDirDesc,
          paragraphs: [
            "Explora zoológicos, acuarios, parques acuáticos, parques recreativos y centros de conservación en Venezuela con estado operativo claro, insignias familiares y alojamientos cercanos con trato directo y 0% comisiones."
          ],
          links: [
            { href: "/", label: "Inicio · Hoteles de Venezuela" },
            { href: "/hoteles-en-venezuela", label: "Hoteles en Venezuela" },
            { href: "/establecimientos", label: "Directorio de Alojamientos" },
            { href: "/destinos", label: "Destinos" }
          ]
        },
        schemas: [
          {
            "@context": "https://schema.org",
            "@type": "CollectionPage",
            name: zooDirTitle,
            description: zooDirDesc,
            url: canonical
          },
          {
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "Inicio", item: `${BASE_URL}/` },
              { "@type": "ListItem", position: 2, name: "Zoológicos, Acuarios y Parques Temáticos", item: canonical }
            ]
          }
        ]
      };
    }

    if (cleanPath === "/contrato-alianzas") {
      const contratoAlianzasTitle = "Contrato de Alianza Comercial — Top 50 Fundadores / Prestigio 2027 | Hoteles de Venezuela";
      const contratoAlianzasDesc = clampDescription(
        "Marco contractual oficial de Alianza Comercial Colección Prestigio 2027 / Top 50 Fundadores de Hoteles de Venezuela: 0% comisiones en reservas directas, vigencia 2026-2027 y condiciones operativas."
      );
      return {
        exists: true,
        title: contratoAlianzasTitle,
        description: contratoAlianzasDesc,
        canonical,
        ogImage: DEFAULT_OG_IMAGE,
        ogType: "website",
        prerender: {
          h1: "Contrato de Alianza Comercial — Top 50 Fundadores / Prestigio 2027",
          summary: contratoAlianzasDesc,
          paragraphs: [
            "Documento contractual oficial de Hoteles de Venezuela (Webmasterpro Entertainment Corporation, C.A. RIF J-40505778-5 y Hoteles de Venezuela LLC) para establecimientos integrantes de la Colección Prestigio 2027 con 0% comisiones en trato directo."
          ],
          links: [
            { href: "/", label: "Inicio · Hoteles de Venezuela" },
            { href: "/contrato", label: "Contrato General de Servicios" },
            { href: "/50-fundadores", label: "Programa 50 Fundadores" },
            { href: "/membresias", label: "Membresías 0% Comisiones" }
          ]
        },
        schemas: [
          {
            "@context": "https://schema.org",
            "@type": "WebPage",
            name: contratoAlianzasTitle,
            description: contratoAlianzasDesc,
            url: canonical
          },
          {
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "Inicio", item: `${BASE_URL}/` },
              { "@type": "ListItem", position: 2, name: "Contrato de Alianzas", item: canonical }
            ]
          }
        ]
      };
    }

    if (cleanPath === "/guia") {
      const guiaTitle = "Guía Práctica de Rutas y Destinos de Campo | Hoteles de Venezuela";
      const guiaDesc = clampDescription(
        "Fichas cortas y prácticas levantadas en expediciones GPS reales por Venezuela: vialidad, vehículo recomendado, paradas, muelles y logística."
      );
      return {
        exists: true,
        title: guiaTitle,
        description: guiaDesc,
        canonical,
        ogImage: DEFAULT_OG_IMAGE,
        ogType: "website",
        prerender: {
          h1: "Guía Práctica de Rutas y Accesos en Venezuela",
          summary: guiaDesc,
          links: [
            { href: "/", label: "Inicio · Hoteles de Venezuela" },
            { href: "/hoteles-en-venezuela", label: "Hoteles en Venezuela" },
            { href: "/destinos", label: "Destinos" },
            { href: "/establecimientos", label: "Alojamientos" }
          ]
        },
        schemas: [
          {
            "@context": "https://schema.org",
            "@type": "CollectionPage",
            name: guiaTitle,
            description: guiaDesc,
            url: canonical
          },
          {
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "Inicio", item: `${BASE_URL}/` },
              { "@type": "ListItem", position: 2, name: "Guía Práctica de Rutas", item: canonical }
            ]
          }
        ]
      };
    }

    const routeDisplayName = cleanPath
      .replace(/^\//, "")
      .replace(/-/g, " ")
      .replace(/\b\w/g, (c) => c.toUpperCase());
    const title = `${routeDisplayName} | Hoteles de Venezuela`;
    const staticDesc = clampDescription(
      `${routeDisplayName} en Hoteles de Venezuela. Directorio oficial y guía turística de alojamientos en Venezuela con trato directo y 0% comisiones.`
    );
    return {
      exists: true,
      title,
      description: staticDesc,
      canonical,
      ogImage: DEFAULT_OG_IMAGE,
      ogType: "website",
      prerender: {
        h1: `${routeDisplayName} — Hoteles de Venezuela`,
        summary: staticDesc,
        paragraphs: [staticDesc],
        links: [
          { href: "/", label: "Inicio · Hoteles de Venezuela" },
          { href: "/hoteles-en-venezuela", label: "Hoteles en Venezuela" },
          { href: "/establecimientos", label: "Alojamientos Directos" },
          { href: "/guia", label: "Guía Práctica de Rutas" }
        ]
      },
      schemas: [
        {
          "@context": "https://schema.org",
          "@type": "WebPage",
          name: title,
          description: staticDesc,
          url: canonical
        },
        {
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Inicio", item: `${BASE_URL}/` },
            { "@type": "ListItem", position: 2, name: routeDisplayName, item: canonical }
          ]
        }
      ]
    };
  }

  const customSlug = cleanPath.replace(/^\//, "");
  if (customSlug && !customSlug.includes("/")) {
    const customRows = await querySupabase(
      `custom_pages?select=*&slug=eq.${encodeURIComponent(customSlug)}&is_published=eq.true&limit=1`,
      env
    );
    if (customRows && customRows.length > 0) {
      const page = customRows[0];
      const pageImg = page.featured_image || page.image_url || DEFAULT_OG_IMAGE;
      const pageCanonical = `${BASE_URL}${cleanPath}`;
      const pageDesc = clampDescription(
        page.meta_description ||
          `${page.title}. Guía turística y reservas directas 0% comisiones en Hoteles de Venezuela.`
      );
      return {
        exists: true,
        title: `${page.title} | Hoteles de Venezuela`,
        description: pageDesc,
        canonical: pageCanonical,
        ogImage: pageImg,
        ogType: "article",
        prerender: {
          h1: page.title,
          summary: pageDesc,
          paragraphs: [pageDesc],
          links: [
            { href: "/", label: "Inicio · Hoteles de Venezuela" },
            { href: "/hoteles-en-venezuela", label: "Hoteles en Venezuela" },
            { href: "/establecimientos", label: "Alojamientos 0% Comisiones" },
            { href: "/destinos", label: "Destinos de Venezuela" }
          ]
        },
        schemas: [
          {
            "@context": "https://schema.org",
            "@type": "Article",
            headline: page.title,
            description: pageDesc,
            image: pageImg,
            mainEntityOfPage: pageCanonical,
            publisher: {
              "@type": "Organization",
              name: "Hoteles de Venezuela",
              url: `${BASE_URL}/`
            }
          },
          {
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "Inicio", item: `${BASE_URL}/` },
              { "@type": "ListItem", position: 2, name: page.title, item: pageCanonical }
            ]
          }
        ]
      };
    }
  }

  return { exists: false };
}

export async function onRequest(context) {
  try {
    const { request, next, env } = context;
    const url = new URL(request.url);
    const isWwwHost = url.hostname === "www.hotelesdevenezuela.com";

    const pathname = url.pathname;
    const cleanHost = url.hostname.toLowerCase().replace(/^www\./, "").trim();
    const isMainPlatformHost =
      cleanHost === "hotelesdevenezuela.com" ||
      cleanHost === "hoteles-de-venezuela.pages.dev" ||
      cleanHost.endsWith(".hoteles-de-venezuela.pages.dev") ||
      cleanHost === "localhost" ||
      cleanHost === "127.0.0.1";

    // Si es un dominio propio de un cliente SaaS (ej. apartoposadadelmar.net),
    // servir la SPA directamente con 200 OK sin aplicar las reglas SEO de hotelesdevenezuela.com
    if (!isMainPlatformHost) {
      return next();
    }

    // Normalizar caracteres Unicode invisibles y barra final en un solo salto (incluyendo www -> apex)
    let decodedPath = pathname;
    try {
      decodedPath = decodeURIComponent(pathname);
    } catch {
      // mantener pathname original
    }
    const hasInvisibleChars = /[\u200B-\u200D\uFEFF]/.test(decodedPath);
    const sanitizedPath = hasInvisibleChars
      ? decodedPath.replace(/[\u200B-\u200D\uFEFF]/g, "")
      : pathname;
    const cleanPathname = sanitizedPath === "/" ? "/" : sanitizedPath.replace(/\/+$/, "") || "/";

    // Redirecciones 301 de sitemaps heredados (WordPress/Yoast/RankMath) evaluadas ANTES del bypass de extensiones .xml
    const LEGACY_SITEMAP_PATHS = new Set([
      "/sitemap_index.xml",
      "/sitemap-index.xml",
      "/wp-sitemap.xml",
      "/page-sitemap.xml",
      "/post-sitemap.xml",
      "/category-sitemap.xml"
    ]);
    if (LEGACY_SITEMAP_PATHS.has(cleanPathname.toLowerCase())) {
      return Response.redirect(`${BASE_URL}/sitemap.xml`, 301);
    }

    if (
      !isWwwHost &&
      (pathname.startsWith("/api/") ||
        pathname.startsWith("/media/") ||
        pathname.includes("webhook") ||
        pathname === "/sitemap.xml" ||
        /\.[a-zA-Z0-9]{2,6}$/.test(pathname))
    ) {
      return next();
    }

    // Rutas SPA privadas o de invitación con query params (ej. /pre-registro?folio=...&slug=...):
    // servir siempre index.html fresco sin caché obsoleta y marcar noindex, nofollow para buscadores.
    if (!isWwwHost && isPrivateAppOrAdminRoute(cleanPathname)) {
      const spaResponse = await next();
      const contentType = spaResponse.headers.get("Content-Type") || "";
      if (contentType.includes("text/html")) {
        const freshHeaders = new Headers(spaResponse.headers);
        freshHeaders.set("Cache-Control", "no-store, no-cache, must-revalidate");
        freshHeaders.set("Pragma", "no-cache");
        freshHeaders.set("Expires", "0");
        freshHeaders.set("X-Robots-Tag", "noindex, nofollow");
        const privateRewriter = new HTMLRewriter().on('meta[name="robots"]', {
          element(el) {
            el.setAttribute("content", "noindex, nofollow");
          }
        });
        return new Response(privateRewriter.transform(spaResponse).body, {
          status: spaResponse.status,
          statusText: spaResponse.statusText,
          headers: freshHeaders
        });
      }
      return spaResponse;
    }

    // Redirecciones 301 permanentes de un solo salto (evaluadas junto a www, caracteres invisibles y barra final)
    const LEGACY_REDIRECTS = {
      "/buscar": "/establecimientos",
      "/explorar": "/establecimientos",
      "/parques-nacionales": "/parques",
      "/aves-de-venezuela": "/ecoturismo/aves-de-venezuela-por-zona",
      "/zoologicos-y-acuarios": "/zoologicos-acuarios-parques-tematicos",
      "/alianza-prestigio-2027": "/contrato-alianzas",
      "/sitios": "/sitios-turisticos",
      "/destinos/margarita": "/destinos/isla-de-margarita",
      "/destino/margarita": "/destinos/isla-de-margarita",
      "/destinos/multiestado": "/destinos",
      "/destino/multiestado": "/destinos",
      "/destinos/gran-sabana": "/guia/gran-sabana-bolivar-guia-de-ruta",
      "/destino/gran-sabana": "/guia/gran-sabana-bolivar-guia-de-ruta",
      "/destinos/guarico": "/guia/guarico-llanos-centrales-guia",
      "/destino/guarico": "/guia/guarico-llanos-centrales-guia",
      "/destinos/san-cristobal": "/guia/san-cristobal-tachira-guia-de-viaje",
      "/destino/san-cristobal": "/guia/san-cristobal-tachira-guia-de-viaje",
      "/destinos/sucre": "/destinos/mochima",
      "/destino/sucre": "/destinos/mochima",
      "/hoteles": "/hoteles-en-venezuela",
      "/directorio": "/hoteles-en-venezuela",
      "/posadas": "/hoteles-en-venezuela",
      "/resorts": "/hoteles-en-venezuela",
      "/campamentos": "/hoteles-en-venezuela",
      "/hoteles-en-venezuela-2": "/hoteles-en-venezuela",
      "/top-10-hoteles": "/los-10-mejores-hoteles",
      "/mejores-hoteles-venezuela": "/los-10-mejores-hoteles",
      "/sobre-nosotros": "/quienes-somos",
      "/nosotros": "/quienes-somos",
      "/fundadores": "/50-fundadores",
      "/agencias": "/alianzas-para-agencias",
      "/terminos-y-condiciones": "/terminos",
      "/condiciones": "/terminos",
      "/asistente-ia": "/viaje-ia",
      "/soporte-tecnico": "/soporte",
      "/contacto": "/soporte",
      "/sitemap": "/sitemap.xml",
      "/home-v1": "/",
      "/home-v2": "/",
      "/blog/morrocoy-guia-definitiva-cayos": "/blog/guia-morrocoy-cayos-posadas-lanchas-tucacas-chichiriviche",
      "/blog/canaima-salto-angel-guia": "/blog/guia-canaima-salto-angel-campamentos-vuelos-curiaras",
      "/blog/los-roques-mejor-epoca-del-ano": "/blog/guia-los-roques-posadas-vuelos-cayos-presupuesto",
      "/sitio/salto-angel": "/sitio/salto-angel-new",
      "/sitio/cayo-sombrero": "/destinos/morrocoy",
      "/sitio/cayo-de-agua": "/destinos/los-roques",
      "/los-10-mejores-parques-nacionales-de-venezuela-para-explorar-en-2025": "/parques",
      "/establecimiento/apartoposada-del-mar": "/establecimiento/aparto-posada-del-mar",
      "/establecimiento/marriott-maracay-golf-resort-mmck1r8q": "/establecimiento/marriott-maracay-golf-resort",
      "/establecimiento/oleaje-beach-club": "/establecimiento/oleaje-tucacas",
      "/establecimiento/hotel-la-pedregosa": "/establecimiento/sabbia-by-ld-hoteles",
      "/establecimiento/hoteles-de-venezuela": "/",
      "/establecimiento/hoteles-de-venezuela-mms6ywba": "/"
    };

    let targetPathname = cleanPathname;
    if (LEGACY_REDIRECTS[targetPathname]) {
      targetPathname = LEGACY_REDIRECTS[targetPathname];
    } else {
      const legacyDestMatch = targetPathname.match(/^\/destino\/([^/]+)$/);
      if (legacyDestMatch) {
        const rawDest = legacyDestMatch[1];
        if (rawDest === "multiestado") {
          targetPathname = "/destinos";
        } else {
          const destSlug = rawDest === "margarita" ? "isla-de-margarita" : rawDest;
          targetPathname = `/destinos/${destSlug}`;
        }
      } else {
        const legacyParkMatch = targetPathname.match(/^\/parque\/parque-nacional-([^/]+)$/);
        if (legacyParkMatch) {
          targetPathname = `/parque/${legacyParkMatch[1]}`;
        }
      }
    }

    const hasTrailingSlash = pathname.length > 1 && pathname.endsWith("/");
    if (isWwwHost || hasInvisibleChars || hasTrailingSlash || targetPathname !== cleanPathname) {
      const redirectUrl = new URL(url.toString());
      if (isWwwHost) redirectUrl.hostname = "hotelesdevenezuela.com";
      redirectUrl.pathname = targetPathname;
      return Response.redirect(redirectUrl.toString(), 301);
    }

    const seoData = await resolveRouteSeo(cleanPathname, env);
    if (seoData?.redirectTo) {
      const targetUrl = new URL(seoData.redirectTo);
      if (url.search) targetUrl.search = url.search;
      return Response.redirect(targetUrl.toString(), 301);
    }

    const assetRequest = new Request(new URL("/index.html", url.origin).toString(), {
      method: "GET",
      headers: request.headers
    });

    const baseResponse = env?.ASSETS
      ? await env.ASSETS.fetch(assetRequest)
      : await next();

    const SEARCH_PARAM_KEYS = ["category", "categoria", "destination", "destino", "q", "search", "tipo", "zone", "zona"];
    const isParameterizedCatalogSearch =
      cleanPathname === "/establecimientos" &&
      SEARCH_PARAM_KEYS.some((k) => url.searchParams.has(k));
    const hasPrivateFolioOrTenantParam =
      url.searchParams.has("folio") ||
      url.searchParams.has("tenant") ||
      url.searchParams.has("tenant_id");
    const shouldNoindex = !seoData.exists || isParameterizedCatalogSearch || hasPrivateFolioOrTenantParam;

    const statusCode = seoData.exists ? 200 : 404;
    const canonicalHref = isParameterizedCatalogSearch
      ? `${BASE_URL}/establecimientos`
      : (seoData.exists && seoData.canonical)
        ? seoData.canonical
        : `${BASE_URL}${cleanPathname}`;
    const titleText = seoData.exists ? seoData.title : "404 — Página no encontrada | Hoteles de Venezuela";
    const descText = seoData.exists
      ? seoData.description
      : clampDescription("La página solicitada no existe. Explora hoteles en Venezuela sin intermediarios.");
    const ogImageUrl = seoData.ogImage || DEFAULT_OG_IMAGE;
    const ogImageType = ogImageUrl.toLowerCase().includes(".png")
      ? "image/png"
      : ogImageUrl.toLowerCase().includes(".webp")
        ? "image/webp"
        : "image/jpeg";
    const ogTypeVal = seoData.ogType || "website";

    const seen = {
      robots: false,
      ogType: false,
      ogTitle: false,
      ogDescription: false,
      ogUrl: false,
      ogImage: false,
      twitterTitle: false,
      twitterDescription: false,
      twitterUrl: false,
      twitterImage: false
    };

    const prerenderHtml = cleanPathname !== "/" ? buildRoutePrerenderHtml(seoData) : null;

    const rewriter = new HTMLRewriter()
      .on("#hdv-seo-prerender", {
        element(el) {
          if (prerenderHtml) {
            // Reemplaza únicamente el contenido interno conservando style="display: none;" intacto
            // para no alterar la hidratación visual de React.
            el.setInnerContent(prerenderHtml, { html: true });
          }
        }
      })
      .on("title", {
        element(el) {
          el.setInnerContent(titleText);
        }
      })
      .on('meta[name="description"]', {
        element(el) {
          el.setAttribute("content", descText);
        }
      })
      .on('link[rel="canonical"]', {
        element(el) {
          el.setAttribute("href", canonicalHref);
        }
      })
      .on('meta[name="robots"]', {
        element(el) {
          seen.robots = true;
          if (shouldNoindex) {
            el.setAttribute("content", "noindex, follow");
          }
        }
      })
      .on('meta[property="og:type"]', {
        element(el) {
          seen.ogType = true;
          el.setAttribute("content", ogTypeVal);
        }
      })
      .on('meta[property="og:title"]', {
        element(el) {
          seen.ogTitle = true;
          el.setAttribute("content", titleText);
        }
      })
      .on('meta[property="og:description"]', {
        element(el) {
          seen.ogDescription = true;
          el.setAttribute("content", descText);
        }
      })
      .on('meta[property="og:url"]', {
        element(el) {
          seen.ogUrl = true;
          el.setAttribute("content", canonicalHref);
        }
      })
      .on('meta[property="og:image"]', {
        element(el) {
          seen.ogImage = true;
          el.setAttribute("content", ogImageUrl);
        }
      })
      .on('meta[property="og:image:secure_url"]', {
        element(el) {
          el.setAttribute("content", ogImageUrl);
        }
      })
      .on('meta[property="og:image:type"]', {
        element(el) {
          el.setAttribute("content", ogImageType);
        }
      })
      .on('meta[name="twitter:title"]', {
        element(el) {
          seen.twitterTitle = true;
          el.setAttribute("content", titleText);
        }
      })
      .on('meta[name="twitter:description"]', {
        element(el) {
          seen.twitterDescription = true;
          el.setAttribute("content", descText);
        }
      })
      .on('meta[name="twitter:url"]', {
        element(el) {
          seen.twitterUrl = true;
          el.setAttribute("content", canonicalHref);
        }
      })
      .on('meta[name="twitter:image"]', {
        element(el) {
          seen.twitterImage = true;
          el.setAttribute("content", ogImageUrl);
        }
      })
      .on("head", {
        element(el) {
          el.onEndTag((endTag) => {
            const extra = [];
            if (shouldNoindex && !seen.robots) {
              extra.push('<meta name="robots" content="noindex, follow" />');
            }
            if (!seen.ogType) {
              extra.push(`<meta property="og:type" content="${escapeAttr(ogTypeVal)}" />`);
            }
            if (!seen.ogTitle) {
              extra.push(`<meta property="og:title" content="${escapeAttr(titleText)}" />`);
            }
            if (!seen.ogDescription) {
              extra.push(`<meta property="og:description" content="${escapeAttr(descText)}" />`);
            }
            if (!seen.ogUrl) {
              extra.push(`<meta property="og:url" content="${escapeAttr(canonicalHref)}" />`);
            }
            if (!seen.ogImage) {
              extra.push(`<meta property="og:image" content="${escapeAttr(ogImageUrl)}" />`);
            }
            if (!seen.twitterTitle) {
              extra.push(`<meta name="twitter:title" content="${escapeAttr(titleText)}" />`);
            }
            if (!seen.twitterDescription) {
              extra.push(`<meta name="twitter:description" content="${escapeAttr(descText)}" />`);
            }
            if (!seen.twitterUrl) {
              extra.push(`<meta name="twitter:url" content="${escapeAttr(canonicalHref)}" />`);
            }
            if (!seen.twitterImage) {
              extra.push(`<meta name="twitter:image" content="${escapeAttr(ogImageUrl)}" />`);
            }
            if (seoData.exists && Array.isArray(seoData.schemas) && seoData.schemas.length > 0) {
              extra.push(`<script type="application/ld+json">${JSON.stringify(seoData.schemas)}</script>`);
            }
            if (extra.length > 0) {
              endTag.before(extra.join("\n    ") + "\n  ", { html: true });
            }
          });
        }
      });

    const headers = new Headers(baseResponse.headers);
    headers.set("Content-Type", "text/html; charset=utf-8");
    headers.set("Cache-Control", "no-store, no-cache, must-revalidate");
    if (shouldNoindex) {
      headers.set("X-Robots-Tag", "noindex, follow");
    }

    return new Response(rewriter.transform(baseResponse).body, {
      status: statusCode,
      headers
    });
  } catch {
    return context.next();
  }
}

