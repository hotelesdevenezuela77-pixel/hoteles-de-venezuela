const SUPABASE_URL = "https://ghgetcznlrilgocwigmj.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_0ycztlhClHILzkaEml6gyw_rADY60GR";
const BASE_URL = "https://hotelesdevenezuela.com";
const HOME_TITLE = "Hoteles de Venezuela | Reservas sin intermediarios | Hoteles en Venezuela";
const DEFAULT_DESC = "Guía turística y directorio oficial de hoteles, posadas boutique, resorts y campamentos en Venezuela. Reserva directo con los anfitriones por WhatsApp sin intermediarios.";
const DEFAULT_OG_IMAGE = "https://ghgetcznlrilgocwigmj.supabase.co/storage/v1/object/public/establecimientos/destinos/salto-angel-hero-v2.jpg";

const STATIC_PUBLIC_ROUTES = new Set([
  "/",
  "/home-v2",
  "/home-v1",
  "/pre-registro",
  "/registro-rapido",
  "/registro-negocio",
  "/hoteles-en-venezuela",
  "/establecimientos",
  "/explorar",
  "/destinos",
  "/mapa",
  "/parques",
  "/servicios-b2b",
  "/comparar",
  "/paquetes",
  "/links",
  "/blog",
  "/sitios-turisticos",
  "/membresias",
  "/reportar-pago",
  "/privacidad",
  "/terminos",
  "/terminos-y-condiciones",
  "/condiciones",
  "/prestigio-2026",
  "/top-10-hoteles",
  "/los-10-mejores-hoteles",
  "/mejores-hoteles-venezuela",
  "/50-fundadores",
  "/fundadores",
  "/alianzas-para-agencias",
  "/agencias",
  "/sobre-nosotros",
  "/quienes-somos",
  "/nosotros",
  "/contactos",
  "/contrato",
  "/viaje-ia",
  "/asistente-ia",
  "/soporte",
  "/soporte-tecnico",
  "/contacto",
  "/legal/upload-resolution",
  "/upload-resolution",
  "/sitemap"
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
  "/hdv-acceso-llc2027"
]);

function isPrivateAppOrAdminRoute(cleanPath) {
  if (PRIVATE_SPA_ROUTES.has(cleanPath)) return true;
  if (
    cleanPath === "/admin" ||
    cleanPath.startsWith("/admin/") ||
    cleanPath.startsWith("/verificar-registro/") ||
    cleanPath.startsWith("/pre-registro") ||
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

async function querySupabase(pathAndQuery, env) {
  try {
    const baseUrl = env?.VITE_SUPABASE_URL || SUPABASE_URL;
    const apiKey = env?.VITE_SUPABASE_ANON_KEY || SUPABASE_ANON_KEY;
    const res = await fetch(`${baseUrl}/rest/v1/${pathAndQuery}`, {
      headers: {
        apikey: apiKey,
        Authorization: `Bearer ${apiKey}`,
        Accept: "application/json"
      }
    });
    if (!res.ok) return null;
    const rows = await res.json();
    return Array.isArray(rows) ? rows : null;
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
      schemas: [
        {
          "@context": "https://schema.org",
          "@type": "WebSite",
          name: "Hoteles de Venezuela",
          url: `${BASE_URL}/`
        },
        {
          "@context": "https://schema.org",
          "@type": "Organization",
          name: "Hoteles de Venezuela",
          url: `${BASE_URL}/`
        }
      ]
    };
  }

  const estMatch = cleanPath.match(/^\/(?:establecimiento|app|hotel|posada|restaurante)\/([^/]+)$/);
  if (estMatch) {
    const slug = decodeURIComponent(estMatch[1]);
    const slugNorm = slugifyGeoText(slug);

    // 1. Prioridad a Pre-Registros públicos activos (hdv_sales_v13_state) para garantizar 200 OK y SEO exacto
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
        const matchedReceipt = receipts.find((r) => {
          if (!r || !r.establishmentSlug || !r.establishmentTitle) return false;
          if (r.publishedDirectly === false || r.auditStatus === "PRE-REGISTRO AGENTE") return false;
          const canon = resolveConsistentEstablishmentSlug(r.establishmentSlug, r.establishmentTitle);
          const stored = slugifyGeoText(r.establishmentSlug);
          return canon === slugNorm || stored === slugNorm;
        });
        if (matchedReceipt) {
          const canonSlug = resolveConsistentEstablishmentSlug(matchedReceipt.establishmentSlug, matchedReceipt.establishmentTitle) || slugNorm;
          if (canonSlug && slugNorm && canonSlug !== slugNorm) {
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
                  { "@type": "ListItem", position: 2, name: "Hoteles en Venezuela", item: `${BASE_URL}/hoteles-en-venezuela` },
                  { "@type": "ListItem", position: 3, name: matchedReceipt.establishmentTitle, item: canonical }
                ]
              }
            ]
          };
        }
      } catch {
        // Continuar con consulta estándar a establishments
      }
    }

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
    const canonical = `${BASE_URL}${cleanPath}`;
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

  const destMatch = cleanPath.match(/^\/destinos?\/([^/]+)$/);
  if (destMatch) {
    const slug = decodeURIComponent(destMatch[1]).replace(/[\u200B-\u200D\uFEFF]/g, "").trim();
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
    const destImg = dest.image_url || dest.main_image || DEFAULT_OG_IMAGE;
    const title = `Hoteles en ${dest.name} | Hoteles de Venezuela`;
    const desc = clampDescription(
      dest.description || `Descubre hoteles, posadas y alojamientos en ${dest.name} con trato directo sin intermediarios en Hoteles de Venezuela.`
    );
    const canonical = `${BASE_URL}${cleanPath}`;
    return {
      exists: true,
      title,
      description: desc,
      canonical,
      ogImage: destImg,
      ogType: "website",
      schemas: [
        {
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Inicio", item: `${BASE_URL}/` },
            { "@type": "ListItem", position: 2, name: "Destinos", item: `${BASE_URL}/destinos` },
            { "@type": "ListItem", position: 3, name: dest.name, item: canonical }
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
    const postImg = post.cover_image || post.image_url || DEFAULT_OG_IMAGE;
    const title = `${post.title} | Blog Hoteles de Venezuela`;
    const desc = clampDescription(
      post.meta_description || post.excerpt || `${post.title} — Guía y turismo en Venezuela con Hoteles de Venezuela.`
    );
    return {
      exists: true,
      title,
      description: desc,
      canonical: `${BASE_URL}${cleanPath}`,
      ogImage: postImg,
      ogType: "article",
      schemas: []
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
    return {
      exists: true,
      title: `${site.name} | Sitios Turísticos de Venezuela`,
      description: clampDescription(site.description || `Conoce ${site.name} y alojamientos cercanos sin comisiones en Hoteles de Venezuela.`),
      canonical: `${BASE_URL}${cleanPath}`,
      ogImage: siteImg,
      ogType: "website",
      schemas: []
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
    return {
      exists: true,
      title: `${park.name} | Parques Nacionales de Venezuela`,
      description: clampDescription(park.description || `Guía del Parque Nacional ${park.name} y hospedajes cercanos en Hoteles de Venezuela.`),
      canonical: `${BASE_URL}${cleanPath}`,
      ogImage: parkImg,
      ogType: "website",
      schemas: []
    };
  }

  if (STATIC_PUBLIC_ROUTES.has(cleanPath)) {
    const title = cleanPath === "/hoteles-en-venezuela"
      ? "Hoteles en Venezuela | Directorio Oficial sin Intermediarios"
      : `${cleanPath.replace(/^\//, "").replace(/-/g, " ").replace(/\b\w/g, c => c.toUpperCase())} | Hoteles de Venezuela`;
    return {
      exists: true,
      title,
      description: clampDescription(DEFAULT_DESC),
      canonical: `${BASE_URL}${cleanPath}`,
      ogImage: DEFAULT_OG_IMAGE,
      ogType: "website",
      schemas: []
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
      return {
        exists: true,
        title: `${page.title} | Hoteles de Venezuela`,
        description: clampDescription(page.meta_description || DEFAULT_DESC),
        canonical: `${BASE_URL}${cleanPath}`,
        ogImage: pageImg,
        ogType: "website",
        schemas: []
      };
    }
  }

  return { exists: false };
}

export async function onRequest(context) {
  try {
    const { request, next, env } = context;
    const url = new URL(request.url);

    if (url.hostname === "www.hotelesdevenezuela.com") {
      url.hostname = "hotelesdevenezuela.com";
      return Response.redirect(url.toString(), 301);
    }

    const pathname = url.pathname;
    const cleanPathname = pathname === "/" ? "/" : pathname.replace(/\/+$/, "");
    const cleanHost = url.hostname.toLowerCase().replace(/^www\./, "").trim();
    const isMainPlatformHost =
      cleanHost === "hotelesdevenezuela.com" ||
      cleanHost === "hoteles-de-venezuela.pages.dev" ||
      cleanHost === "localhost" ||
      cleanHost === "127.0.0.1";

    // Si es un dominio propio de un cliente SaaS (ej. apartoposadadelmar.net),
    // servir la SPA directamente con 200 OK sin aplicar las reglas SEO de hotelesdevenezuela.com
    if (!isMainPlatformHost) {
      return next();
    }

    if (
      pathname.startsWith("/api/") ||
      pathname.includes("webhook") ||
      isPrivateAppOrAdminRoute(cleanPathname) ||
      pathname === "/sitemap.xml" ||
      /\.[a-zA-Z0-9]{2,6}$/.test(pathname)
    ) {
      return next();
    }

    // Limpiar caracteres Unicode invisibles en URL (ej. /destinos/maturin%E2%80%8B -> /destinos/maturin)
    let decodedPath = pathname;
    try { decodedPath = decodeURIComponent(pathname); } catch {}
    if (/[\u200B-\u200D\uFEFF]/.test(decodedPath)) {
      const sanitized = decodedPath.replace(/[\u200B-\u200D\uFEFF]/g, "").replace(/\/+$/, "") || "/";
      url.pathname = sanitized;
      return Response.redirect(url.toString(), 301);
    }

    // Redirecciones 301 de un solo salto (evaluadas antes del recorte de barra final para evitar cadenas 301 -> 301)
    const LEGACY_REDIRECTS = {
      "/buscar": "/establecimientos",
      "/parques-nacionales": "/parques",
      "/destinos/margarita": "/destinos/isla-de-margarita",
      "/destino/margarita": "/destinos/isla-de-margarita",
      "/establecimiento/hoteles-de-venezuela": "/establecimiento/hoteles-de-venezuela-mms6ywba",
      "/establecimiento/apartoposada-del-mar": "/establecimiento/aparto-posada-del-mar",
      "/establecimiento/hotel-la-pedregosa": "/establecimiento/sabbia-by-ld-hoteles",
      "/hoteles": "/hoteles-en-venezuela",
      "/directorio": "/hoteles-en-venezuela",
      "/posadas": "/hoteles-en-venezuela",
      "/resorts": "/hoteles-en-venezuela",
      "/campamentos": "/hoteles-en-venezuela"
    };
    if (LEGACY_REDIRECTS[cleanPathname]) {
      url.pathname = LEGACY_REDIRECTS[cleanPathname];
      return Response.redirect(url.toString(), 301);
    }

    const legacyDestMatch = cleanPathname.match(/^\/destino\/([^/]+)$/);
    if (legacyDestMatch) {
      const destSlug = legacyDestMatch[1] === "margarita" ? "isla-de-margarita" : legacyDestMatch[1];
      url.pathname = `/destinos/${destSlug}`;
      return Response.redirect(url.toString(), 301);
    }

    if (pathname.length > 1 && pathname.endsWith("/")) {
      url.pathname = cleanPathname;
      return Response.redirect(url.toString(), 301);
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
      (cleanPathname === "/establecimientos" || cleanPathname === "/explorar") &&
      SEARCH_PARAM_KEYS.some((k) => url.searchParams.has(k));
    const shouldNoindex = !seoData.exists || isParameterizedCatalogSearch;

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

    const rewriter = new HTMLRewriter()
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
    if (isParameterizedCatalogSearch) {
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

