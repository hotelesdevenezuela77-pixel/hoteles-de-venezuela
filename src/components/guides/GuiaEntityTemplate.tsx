import { useMemo } from "react";
import { Link } from "wouter";
import {
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  Building2,
  CheckCircle2,
  ChevronRight,
  Compass,
  ExternalLink,
  Globe,
  Info,
  Landmark,
  Lightbulb,
  Mail,
  MapPin,
  MessageCircle,
  Navigation,
  Phone,
  Route,
  ShieldCheck,
  Users,
} from "lucide-react";
import { SeoHead } from "@/components/seo/SeoHead";
import {
  buildInstagramHref,
  buildWhatsAppHref,
  cleanGuiaStringList,
  cleanGuiaText,
  normalizeExternalUrl,
  normalizeNotasOperativas,
  resolveReportajeHref,
  type GuiaEntity,
  type GuiaSitioCercano,
} from "@/types/guiaEntity";

export interface GuiaEntityTemplateProps {
  guia: GuiaEntity;
}

export function GuiaEntityTemplate({ guia }: GuiaEntityTemplateProps) {
  const datos = guia.datos_guia || {};

  const titulo = cleanGuiaText(guia.titulo) || "Guía Informativa";
  const categoria = cleanGuiaText(guia.categoria);
  const destino = cleanGuiaText(guia.destino) || cleanGuiaText(datos.zona?.destino);
  const ciudad = cleanGuiaText(guia.ciudad);
  const sector = cleanGuiaText(guia.sector) || cleanGuiaText(datos.zona?.sector);
  const estado = cleanGuiaText(guia.estado);

  const locationParts = useMemo(() => {
    const parts: string[] = [];
    const seen = new Set<string>();
    for (const raw of [destino, ciudad, sector, estado]) {
      const val = cleanGuiaText(raw);
      if (!val) continue;
      const key = val.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        parts.push(val);
      }
    }
    return parts;
  }, [destino, ciudad, sector, estado]);

  const hasCoordinates =
    typeof guia.latitud === "number" &&
    Number.isFinite(guia.latitud) &&
    guia.latitud >= -90 &&
    guia.latitud <= 90 &&
    typeof guia.longitud === "number" &&
    Number.isFinite(guia.longitud) &&
    guia.longitud >= -180 &&
    guia.longitud <= 180 &&
    !(guia.latitud === 0 && guia.longitud === 0);

  const coordinatesLabel =
    cleanGuiaText(guia.coordenadas_texto) ||
    (hasCoordinates
      ? `${guia.latitud!.toFixed(4)}, ${guia.longitud!.toFixed(4)}`
      : null);

  const mapsHref = hasCoordinates
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
        `${guia.latitud},${guia.longitud}`
      )}`
    : null;

  const mapEmbedSrc = hasCoordinates
    ? `https://maps.google.com/maps?q=${guia.latitud},${guia.longitud}&z=15&output=embed`
    : null;

  const mapDirectionsHref = hasCoordinates
    ? `https://www.google.com/maps/dir/?api=1&destination=${guia.latitud},${guia.longitud}`
    : null;

  const extractoCorto = cleanGuiaText(datos.extracto_corto);
  const enfoqueViajero = cleanGuiaText(datos.enfoque_viajero);
  const serviciosConfirmados = cleanGuiaStringList(datos.servicios_confirmados);

  // Bloque de contacto directo (solo campos presentes)
  const contacto = datos.contacto_directo || null;
  const whatsappRaw = cleanGuiaText(contacto?.whatsapp);
  const whatsappHref = whatsappRaw ? buildWhatsAppHref(whatsappRaw) : null;
  const telefonoRaw = cleanGuiaText(contacto?.telefono);
  const telefonoHref = telefonoRaw ? `tel:${telefonoRaw.replace(/[^0-9+]/g, "")}` : null;
  const correoRaw = cleanGuiaText(contacto?.correo);
  const webRaw = cleanGuiaText(contacto?.web);
  const webHref = webRaw ? normalizeExternalUrl(webRaw) : null;
  const instagramInfo = contacto?.instagram ? buildInstagramHref(contacto.instagram) : null;

  const hasContactoDirecto = Boolean(
    whatsappHref || telefonoHref || correoRaw || webHref || instagramInfo
  );

  // Bloque 2: Acceso y logística práctica
  const direccionReferencia = cleanGuiaText(datos.direccion_referencia);
  const comoLlegar = cleanGuiaText(datos.como_llegar);
  const notasOperativas = normalizeNotasOperativas(datos.notas_operativas);
  const hasAccesoLogistica = Boolean(
    direccionReferencia || comoLlegar || notasOperativas.length > 0 || hasCoordinates
  );

  // Bloque 3: Contexto de zona, sitio cercano y reportaje/consejos
  const zonaDestino = cleanGuiaText(datos.zona?.destino) || destino;
  const zonaSector = cleanGuiaText(datos.zona?.sector) || sector;
  const resumenEntorno = cleanGuiaText(datos.zona?.resumen_entorno);
  const hasZonaEntorno = Boolean(resumenEntorno || zonaDestino || zonaSector);

  const sitiosCercanos = useMemo<GuiaSitioCercano[]>(() => {
    const items: GuiaSitioCercano[] = [];
    const seen = new Set<string>();
    const addSitio = (s?: GuiaSitioCercano | null) => {
      if (!s) return;
      const nombre = cleanGuiaText(s.nombre);
      if (!nombre) return;
      const key = nombre.toLowerCase();
      if (seen.has(key)) return;
      seen.add(key);
      items.push({ nombre, relacion: cleanGuiaText(s.relacion) });
    };
    addSitio(datos.sitio_cercano);
    if (Array.isArray(datos.sitios_cercanos)) {
      datos.sitios_cercanos.forEach(addSitio);
    }
    return items;
  }, [datos.sitio_cercano, datos.sitios_cercanos]);

  const consejosPracticos = cleanGuiaStringList(datos.consejos_practicos);
  const reportajeTitulo = cleanGuiaText(datos.reportaje_relacionado?.titulo);
  const reportajeResolved = datos.reportaje_relacionado?.slug_o_url
    ? resolveReportajeHref(datos.reportaje_relacionado.slug_o_url)
    : null;
  const hasReportaje = Boolean(reportajeTitulo && reportajeResolved);
  const hasReportajeYConsejos = Boolean(consejosPracticos.length > 0 || hasReportaje);
  const hasContextoSection = Boolean(
    hasZonaEntorno || sitiosCercanos.length > 0 || hasReportajeYConsejos
  );

  // Bloque 4: Enlazado interno al cierre
  const destinoSlug = cleanGuiaText(datos.destino_slug);
  const directoryHref = destinoSlug
    ? `/establecimientos?destination=${encodeURIComponent(destinoSlug)}`
    : "/establecimientos";
  const destinoPageHref = destinoSlug ? `/destinos/${encodeURIComponent(destinoSlug)}` : "/destinos";
  const guiaRelacionadaSlug = cleanGuiaText(datos.guia_relacionada_slug);
  const guiaRelacionadaHref = guiaRelacionadaSlug
    ? `/guia/${encodeURIComponent(guiaRelacionadaSlug)}`
    : "/guia";
  const guiaRelacionadaLabel =
    cleanGuiaText(datos.guia_relacionada_titulo) ||
    (guiaRelacionadaSlug ? "Ver guía relacionada" : "Explorar más guías de Venezuela");

  const enlacesSugeridos = useMemo(() => {
    if (!Array.isArray(datos.enlaces_sugeridos)) return [];
    return datos.enlaces_sugeridos
      .map((item) => {
        const label = cleanGuiaText(item?.titulo);
        const rawUrl = cleanGuiaText(item?.url);
        if (!label || !rawUrl) return null;
        const isExternal = /^https?:\/\//i.test(rawUrl);
        return {
          titulo: label,
          url: rawUrl,
          isExternal,
          descripcion: cleanGuiaText(item?.descripcion),
        };
      })
      .filter((item): item is NonNullable<typeof item> => Boolean(item));
  }, [datos.enlaces_sugeridos]);

  // Metadatos SEO exclusivos de /guia/:slug (sin tocar nunca el <title> del Home)
  const canonicalUrl = `https://hotelesdevenezuela.com/guia/${guia.slug}`;
  const seoTitle = [titulo, destino ? `Guía de ${destino}` : "Guía Práctica", "Hoteles de Venezuela"]
    .filter(Boolean)
    .join(" | ");
  const seoDescription =
    extractoCorto ||
    `Guía informativa y logística práctica sobre ${titulo}${destino ? ` en ${destino}` : ""}, con contacto directo y sin intermediarios en Hoteles de Venezuela.`;

  const seoSchemas = useMemo(() => {
    const placeOrGuide: Record<string, unknown> = {
      "@context": "https://schema.org",
      "@type": "Article",
      headline: titulo,
      description: seoDescription,
      url: canonicalUrl,
      inLanguage: "es-VE",
      publisher: {
        "@type": "Organization",
        name: "Hoteles de Venezuela LLC",
        url: "https://hotelesdevenezuela.com/",
      },
    };
    if (guia.updated_at) {
      placeOrGuide.dateModified = guia.updated_at;
    }

    const breadcrumb: Record<string, unknown> = {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Inicio", item: "https://hotelesdevenezuela.com/" },
        { "@type": "ListItem", position: 2, name: "Guía", item: "https://hotelesdevenezuela.com/guia" },
        { "@type": "ListItem", position: 3, name: titulo, item: canonicalUrl },
      ],
    };

    return [placeOrGuide, breadcrumb];
  }, [titulo, seoDescription, canonicalUrl, guia.updated_at]);

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#1e293b] pb-24 font-sans">
      <SeoHead
        title={seoTitle}
        description={seoDescription}
        canonicalUrl={canonicalUrl}
        schemas={seoSchemas}
      />

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 space-y-6">
        {/* Navegación superior / Breadcrumb */}
        <nav
          aria-label="Ruta de navegación"
          className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500"
        >
          <div className="flex flex-wrap items-center gap-1.5 min-w-0">
            <Link href="/" className="hover:text-[#00C8D4] font-semibold transition-colors">
              Inicio
            </Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <Link href="/guia" className="hover:text-[#00C8D4] font-semibold transition-colors">
              Guía
            </Link>
            {destino && (
              <>
                <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <Link
                  href={destinoPageHref}
                  className="hover:text-[#00C8D4] font-semibold transition-colors truncate"
                >
                  {destino}
                </Link>
              </>
            )}
          </div>

          <Link
            href="/guia"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#00C8D4] hover:underline shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Volver a Guías</span>
          </Link>
        </nav>

        {/* 1. CABECERA Y FICHA PRINCIPAL */}
        <header className="bg-white rounded-3xl border border-slate-200/80 shadow-sm overflow-hidden">
          <div
            className="h-1.5 w-full"
            style={{ background: "linear-gradient(90deg, #00C8D4 0%, #9B00CC 55%, #FF0096 100%)" }}
          />
          <div className="p-6 sm:p-8 space-y-6">
            {/* Metadatos superiores: categoría, ubicación y coordenadas */}
            <div className="flex flex-wrap items-center gap-2">
              {categoria && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#00C8D4] text-white text-[11px] font-bold tracking-wide">
                  <Building2 className="w-3.5 h-3.5 text-white shrink-0" />
                  <span>{categoria}</span>
                </span>
              )}

              {locationParts.length > 0 && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 text-[#1e293b] text-[11px] font-semibold border border-slate-200/80">
                  <MapPin className="w-3.5 h-3.5 text-[#FF0096] shrink-0" />
                  <span>{locationParts.join(" · ")}</span>
                </span>
              )}

              {coordinatesLabel &&
                (mapsHref ? (
                  <a
                    href={mapsHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-50 hover:bg-[#00C8D4]/10 text-slate-600 hover:text-[#0f172a] text-[11px] font-semibold border border-slate-200/80 transition-colors"
                    title="Abrir ubicación de referencia en Google Maps"
                  >
                    <Navigation className="w-3 h-3 text-[#9B00CC] shrink-0" />
                    <span>{coordinatesLabel}</span>
                    <ExternalLink className="w-3 h-3 text-slate-400 shrink-0" />
                  </a>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-50 text-slate-600 text-[11px] font-semibold border border-slate-200/80">
                    <Navigation className="w-3 h-3 text-[#9B00CC] shrink-0" />
                    <span>{coordinatesLabel}</span>
                  </span>
                ))}
            </div>

            {/* Título principal y extracto corto */}
            <div className="space-y-3">
              <h1
                className="text-2xl sm:text-3xl lg:text-4xl font-bold text-[#0f172a] leading-tight"
                style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
              >
                {titulo}
              </h1>

              {extractoCorto && (
                <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-3xl">
                  {extractoCorto}
                </p>
              )}
            </div>

            {/* Enfoque del viajero */}
            {enfoqueViajero && (
              <div className="rounded-2xl bg-[#F8FAFC] border border-slate-200/80 p-4 sm:p-5 flex items-start gap-3.5">
                <div className="w-9 h-9 rounded-xl bg-[#9B00CC] flex items-center justify-center shrink-0">
                  <Users className="w-4.5 h-4.5 text-white" />
                </div>
                <div className="min-w-0 space-y-1">
                  <h2 className="text-xs font-extrabold uppercase tracking-wider text-[#9B00CC] font-sans">
                    Enfoque para el viajero
                  </h2>
                  <p className="text-sm text-[#1e293b] leading-relaxed">{enfoqueViajero}</p>
                </div>
              </div>
            )}

            {/* Etiquetas de servicios confirmados */}
            {serviciosConfirmados.length > 0 && (
              <div className="space-y-2.5">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 block">
                  Servicios y facilidades confirmadas
                </span>
                <div className="flex flex-wrap gap-2">
                  {serviciosConfirmados.map((servicio) => (
                    <span
                      key={servicio}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200/90 text-xs font-semibold text-[#1e293b]"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#00C8D4] shrink-0" />
                      <span>{servicio}</span>
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Contacto directo (trato directo, sin intermediarios) */}
            {hasContactoDirecto && (
              <div className="pt-5 border-t border-slate-100 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-[#FF0096] flex items-center justify-center shrink-0">
                      <ShieldCheck className="w-4 h-4 text-white" />
                    </div>
                    <div>
                      <h2
                        className="text-base font-bold text-[#0f172a] leading-tight"
                        style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
                      >
                        Contacto directo
                      </h2>
                      <p className="text-[11px] text-slate-500 font-medium">
                        Trato directo con el establecimiento · Sin intermediarios ni comisiones
                      </p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {whatsappHref && whatsappRaw && (
                    <a
                      href={whatsappHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-3 p-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white transition-colors shadow-xs"
                    >
                      <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                        <MessageCircle className="w-4.5 h-4.5 text-white" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <span className="block text-[10px] font-bold uppercase tracking-wider text-white/85">
                          WhatsApp directo
                        </span>
                        <span className="block text-xs font-extrabold text-white truncate">
                          {whatsappRaw}
                        </span>
                      </div>
                      <ArrowUpRight className="w-4 h-4 text-white/80 shrink-0" />
                    </a>
                  )}

                  {telefonoHref && telefonoRaw && (
                    <a
                      href={telefonoHref}
                      className="flex items-center gap-3 p-3 rounded-2xl bg-[#F8FAFC] hover:bg-slate-100 border border-slate-200/90 transition-colors"
                    >
                      <div className="w-9 h-9 rounded-xl bg-[#00C8D4] flex items-center justify-center shrink-0">
                        <Phone className="w-4 h-4 text-white" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">
                          Teléfono
                        </span>
                        <span className="block text-xs font-bold text-[#0f172a] truncate">
                          {telefonoRaw}
                        </span>
                      </div>
                    </a>
                  )}

                  {correoRaw && (
                    <a
                      href={`mailto:${correoRaw}`}
                      className="flex items-center gap-3 p-3 rounded-2xl bg-[#F8FAFC] hover:bg-slate-100 border border-slate-200/90 transition-colors"
                    >
                      <div className="w-9 h-9 rounded-xl bg-[#9B00CC] flex items-center justify-center shrink-0">
                        <Mail className="w-4 h-4 text-white" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">
                          Correo electrónico
                        </span>
                        <span className="block text-xs font-bold text-[#0f172a] truncate">
                          {correoRaw}
                        </span>
                      </div>
                    </a>
                  )}

                  {webHref && webRaw && (
                    <a
                      href={webHref}
                      target={webHref.startsWith("/") ? undefined : "_blank"}
                      rel={webHref.startsWith("/") ? undefined : "noopener noreferrer"}
                      className="flex items-center gap-3 p-3 rounded-2xl bg-[#F8FAFC] hover:bg-slate-100 border border-slate-200/90 transition-colors"
                    >
                      <div className="w-9 h-9 rounded-xl bg-[#0e011f] flex items-center justify-center shrink-0">
                        <Globe className="w-4 h-4 text-white" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">
                          Sitio web / Ficha
                        </span>
                        <span className="block text-xs font-bold text-[#0f172a] truncate">
                          {webRaw.replace(/^https?:\/\//i, "")}
                        </span>
                      </div>
                      <ExternalLink className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    </a>
                  )}

                  {instagramInfo && (
                    <a
                      href={instagramInfo.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-3 p-3 rounded-2xl bg-[#F8FAFC] hover:bg-slate-100 border border-slate-200/90 transition-colors"
                    >
                      <div className="w-9 h-9 rounded-xl bg-[#FF0096] flex items-center justify-center shrink-0">
                        <svg
                          className="w-4 h-4 fill-none stroke-current stroke-2 text-white"
                          viewBox="0 0 24 24"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                        >
                          <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
                          <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                          <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
                        </svg>
                      </div>
                      <div className="min-w-0 flex-1">
                        <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">
                          Instagram
                        </span>
                        <span className="block text-xs font-bold text-[#0f172a] truncate">
                          {instagramInfo.label}
                        </span>
                      </div>
                      <ExternalLink className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    </a>
                  )}
                </div>
              </div>
            )}
          </div>
        </header>

        {/* 2. ACCESO Y LOGÍSTICA PRÁCTICA */}
        {hasAccesoLogistica && (
          <section className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-6 sm:p-8 space-y-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#00C8D4] flex items-center justify-center shrink-0">
                <Route className="w-5 h-5 text-white" />
              </div>
              <div>
                <h2
                  className="text-lg sm:text-xl font-bold text-[#0f172a]"
                  style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
                >
                  Acceso y logística práctica
                </h2>
                <p className="text-xs text-slate-500">
                  Referencias útiles para planificar tu llegada y estadía
                </p>
              </div>
            </div>

            {(direccionReferencia || comoLlegar) && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {direccionReferencia && (
                  <div
                    className={`rounded-2xl bg-[#F8FAFC] border border-slate-200/80 p-4 sm:p-5 space-y-1.5 ${
                      !comoLlegar ? "md:col-span-2" : ""
                    }`}
                  >
                    <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#0f172a]">
                      <MapPin className="w-3.5 h-3.5 text-[#FF0096] shrink-0" />
                      <span>Dirección de referencia</span>
                    </div>
                    <p className="text-sm text-slate-600 leading-relaxed">{direccionReferencia}</p>
                  </div>
                )}

                {comoLlegar && (
                  <div
                    className={`rounded-2xl bg-[#F8FAFC] border border-slate-200/80 p-4 sm:p-5 space-y-1.5 ${
                      !direccionReferencia ? "md:col-span-2" : ""
                    }`}
                  >
                    <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#0f172a]">
                      <Navigation className="w-3.5 h-3.5 text-[#00C8D4] shrink-0" />
                      <span>Cómo llegar</span>
                    </div>
                    <p className="text-sm text-slate-600 leading-relaxed">{comoLlegar}</p>
                  </div>
                )}
              </div>
            )}

            {/* Mapa de ubicación de referencia (patrón reutilizado de EstablecimientoDetalle) */}
            {hasCoordinates && mapEmbedSrc && mapDirectionsHref && (
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#0f172a]">
                    <MapPin className="w-3.5 h-3.5 text-[#00C8D4] shrink-0" />
                    <span>Mapa de ubicación en la zona</span>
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
                <div className="rounded-2xl overflow-hidden border border-slate-200 h-60 sm:h-72 shadow-xs relative bg-slate-100">
                  <iframe
                    title={`Ubicación de ${titulo}`}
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
            )}

            {notasOperativas.length > 0 && (
              <div className="rounded-2xl bg-[#F8FAFC] border border-slate-200/80 p-4 sm:p-5 space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#0f172a]">
                  <Info className="w-3.5 h-3.5 text-[#9B00CC] shrink-0" />
                  <span>Notas operativas</span>
                </div>
                <ul className="space-y-2 text-sm text-slate-600 leading-relaxed">
                  {notasOperativas.map((nota, idx) => (
                    <li key={idx} className="flex items-start gap-2.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#00C8D4] mt-2 shrink-0" />
                      <span>{nota}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        )}

        {/* 3. CONTEXTO DE LA ZONA, SITIO CERCANO Y REPORTAJE / CONSEJOS */}
        {hasContextoSection && (
          <section className="space-y-6">
            {(hasZonaEntorno || sitiosCercanos.length > 0) && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                {/* Zona / Entorno */}
                {hasZonaEntorno && (
                  <div
                    className={`bg-white rounded-3xl border border-slate-200/80 shadow-sm p-6 sm:p-7 space-y-3 ${
                      sitiosCercanos.length > 0 ? "lg:col-span-7" : "lg:col-span-12"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-[#9B00CC] flex items-center justify-center shrink-0">
                        <Compass className="w-5 h-5 text-white" />
                      </div>
                      <div className="min-w-0">
                        <h2
                          className="text-lg font-bold text-[#0f172a]"
                          style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
                        >
                          Zona y entorno
                        </h2>
                        {(zonaDestino || zonaSector) && (
                          <p className="text-xs font-semibold text-[#9B00CC] truncate">
                            {[zonaDestino, zonaSector].filter(Boolean).join(" · ")}
                          </p>
                        )}
                      </div>
                    </div>

                    {resumenEntorno && (
                      <p className="text-sm text-slate-600 leading-relaxed">{resumenEntorno}</p>
                    )}
                  </div>
                )}

                {/* Sitio cercano */}
                {sitiosCercanos.length > 0 && (
                  <div
                    className={`bg-white rounded-3xl border border-slate-200/80 shadow-sm p-6 sm:p-7 space-y-3.5 ${
                      hasZonaEntorno ? "lg:col-span-5" : "lg:col-span-12"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-[#FF0096] flex items-center justify-center shrink-0">
                        <Landmark className="w-5 h-5 text-white" />
                      </div>
                      <div>
                        <h2
                          className="text-lg font-bold text-[#0f172a]"
                          style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
                        >
                          {sitiosCercanos.length > 1 ? "Sitios cercanos" : "Sitio cercano"}
                        </h2>
                        <p className="text-xs text-slate-500">Referencia de interés en la zona</p>
                      </div>
                    </div>

                    <div className="space-y-3">
                      {sitiosCercanos.map((sitio) => (
                        <div
                          key={sitio.nombre}
                          className="rounded-2xl bg-[#F8FAFC] border border-slate-200/80 p-4 space-y-1"
                        >
                          <h3 className="text-sm font-bold text-[#0f172a] font-sans">
                            {sitio.nombre}
                          </h3>
                          {sitio.relacion && (
                            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                              {sitio.relacion}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Reportaje y consejos prácticos */}
            {hasReportajeYConsejos && (
              <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-6 sm:p-8 space-y-5">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#0e011f] flex items-center justify-center shrink-0">
                    <Lightbulb className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <h2
                      className="text-lg sm:text-xl font-bold text-[#0f172a]"
                      style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
                    >
                      Reportaje y consejos prácticos
                    </h2>
                    <p className="text-xs text-slate-500">
                      Recomendaciones editoriales para aprovechar tu visita
                    </p>
                  </div>
                </div>

                {consejosPracticos.length > 0 && (
                  <ul className="space-y-2.5 text-sm text-slate-600 leading-relaxed">
                    {consejosPracticos.map((consejo, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-3 rounded-2xl bg-[#F8FAFC] border border-slate-200/70 p-3.5"
                      >
                        <span className="w-5 h-5 rounded-lg bg-[#00C8D4] text-white text-[10px] font-black flex items-center justify-center shrink-0 mt-0.5">
                          {idx + 1}
                        </span>
                        <span>{consejo}</span>
                      </li>
                    ))}
                  </ul>
                )}

                {hasReportaje && reportajeTitulo && reportajeResolved && (
                  <div className="pt-1">
                    {reportajeResolved.isExternal ? (
                      <a
                        href={reportajeResolved.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl p-4 sm:p-5 border border-slate-200/90 bg-gradient-to-r from-[#0e011f] to-[#1a0533] text-white hover:opacity-95 transition-opacity"
                      >
                        <div className="flex items-start gap-3.5 min-w-0">
                          <div className="w-10 h-10 rounded-xl bg-[#FF0096] flex items-center justify-center shrink-0">
                            <BookOpen className="w-5 h-5 text-white" />
                          </div>
                          <div className="min-w-0">
                            <span className="block text-[10px] font-extrabold uppercase tracking-widest text-[#00C8D4]">
                              Reportaje relacionado
                            </span>
                            <span className="block text-sm sm:text-base font-bold text-white mt-0.5">
                              {reportajeTitulo}
                            </span>
                          </div>
                        </div>
                        <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white text-[#0f172a] text-xs font-extrabold shrink-0 self-start sm:self-center">
                          <span>Leer lectura</span>
                          <ExternalLink className="w-3.5 h-3.5 text-[#FF0096]" />
                        </span>
                      </a>
                    ) : (
                      <Link
                        href={reportajeResolved.href}
                        className="group flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl p-4 sm:p-5 border border-slate-200/90 bg-gradient-to-r from-[#0e011f] to-[#1a0533] text-white hover:opacity-95 transition-opacity"
                      >
                        <div className="flex items-start gap-3.5 min-w-0">
                          <div className="w-10 h-10 rounded-xl bg-[#FF0096] flex items-center justify-center shrink-0">
                            <BookOpen className="w-5 h-5 text-white" />
                          </div>
                          <div className="min-w-0">
                            <span className="block text-[10px] font-extrabold uppercase tracking-widest text-[#00C8D4]">
                              Reportaje relacionado
                            </span>
                            <span className="block text-sm sm:text-base font-bold text-white mt-0.5">
                              {reportajeTitulo}
                            </span>
                          </div>
                        </div>
                        <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white text-[#0f172a] text-xs font-extrabold shrink-0 self-start sm:self-center">
                          <span>Ver reportaje</span>
                          <ChevronRight className="w-3.5 h-3.5 text-[#FF0096] group-hover:translate-x-0.5 transition-transform" />
                        </span>
                      </Link>
                    )}
                  </div>
                )}
              </div>
            )}
          </section>
        )}

        {/* 4. ENLAZADO INTERNO AL CIERRE */}
        <footer className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-6 sm:p-7 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2
                className="text-base sm:text-lg font-bold text-[#0f172a]"
                style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
              >
                Continúa explorando Venezuela
              </h2>
              <p className="text-xs text-slate-500">
                Navega por alojamientos verificados, destinos y guías conectadas
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <Link
              href={directoryHref}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#00C8D4] hover:opacity-95 text-white text-xs font-bold transition-opacity"
            >
              <Building2 className="w-4 h-4 text-white" />
              <span>
                {destino ? `Explorar alojamientos en ${destino}` : "Explorar establecimientos"}
              </span>
            </Link>

            <Link
              href={destinoPageHref}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#F8FAFC] hover:bg-slate-100 text-[#0f172a] border border-slate-200/90 text-xs font-bold transition-colors"
            >
              <MapPin className="w-4 h-4 text-[#FF0096]" />
              <span>{destino ? `Destino: ${destino}` : "Ver todos los destinos"}</span>
            </Link>

            <Link
              href={guiaRelacionadaHref}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#F8FAFC] hover:bg-slate-100 text-[#0f172a] border border-slate-200/90 text-xs font-bold transition-colors"
            >
              <Compass className="w-4 h-4 text-[#9B00CC]" />
              <span>{guiaRelacionadaLabel}</span>
            </Link>
          </div>

          {enlacesSugeridos.length > 0 && (
            <div className="pt-3 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {enlacesSugeridos.map((linkItem) =>
                linkItem.isExternal ? (
                  <a
                    key={`${linkItem.titulo}-${linkItem.url}`}
                    href={linkItem.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group rounded-2xl bg-[#F8FAFC] hover:bg-slate-100/80 border border-slate-200/80 p-3.5 transition-colors flex flex-col justify-between gap-1.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-xs font-bold text-[#0f172a] group-hover:text-[#00C8D4] transition-colors">
                        {linkItem.titulo}
                      </span>
                      <ExternalLink className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                    </div>
                    {linkItem.descripcion && (
                      <p className="text-[11px] text-slate-500 leading-relaxed">
                        {linkItem.descripcion}
                      </p>
                    )}
                  </a>
                ) : (
                  <Link
                    key={`${linkItem.titulo}-${linkItem.url}`}
                    href={linkItem.url}
                    className="group rounded-2xl bg-[#F8FAFC] hover:bg-slate-100/80 border border-slate-200/80 p-3.5 transition-colors flex flex-col justify-between gap-1.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-xs font-bold text-[#0f172a] group-hover:text-[#00C8D4] transition-colors">
                        {linkItem.titulo}
                      </span>
                      <ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#00C8D4] shrink-0 mt-0.5 transition-colors" />
                    </div>
                    {linkItem.descripcion && (
                      <p className="text-[11px] text-slate-500 leading-relaxed">
                        {linkItem.descripcion}
                      </p>
                    )}
                  </Link>
                )
              )}
            </div>
          )}
        </footer>
      </div>
    </div>
  );
}
