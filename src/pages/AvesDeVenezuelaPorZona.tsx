import React, { useMemo, useState } from "react";
import { Link } from "wouter";
import {
  ArrowRight,
  Binoculars,
  Bird,
  Building2,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Compass,
  Eye,
  Feather,
  MapPin,
  ShieldCheck,
  Sparkles,
  Sunrise,
  Trees,
} from "lucide-react";
import { SeoHead } from "@/components/seo/SeoHead";
import { ClusterAuthorityCtaBlock } from "@/components/seo/ClusterAuthorityCtaBlock";
import {
  AVES_CANONICAL_PATH,
  AVES_CANONICAL_URL,
  AVES_OG_IMAGE,
  AVES_SEO_DESCRIPTION,
  AVES_SEO_KEYWORDS,
  AVES_SEO_TITLE,
  BIRD_MACRO_REGIONS,
  VENEZUELA_BIRDS_BY_ZONE,
  type BirdMacroRegion,
} from "@/data/avesVenezuela";

const PUBLISHED_ISO_DATE = "2026-12-19";

export function AvesDeVenezuelaPorZona() {
  const [activeRegion, setActiveRegion] = useState<"Todas" | BirdMacroRegion>("Todas");

  const filteredBirds = useMemo(() => {
    if (activeRegion === "Todas") return VENEZUELA_BIRDS_BY_ZONE;
    return VENEZUELA_BIRDS_BY_ZONE.filter((bird) => bird.macroRegion === activeRegion);
  }, [activeRegion]);

  const regionCounts = useMemo(() => {
    const counts: Record<string, number> = { Todas: VENEZUELA_BIRDS_BY_ZONE.length };
    for (const region of BIRD_MACRO_REGIONS) {
      counts[region] = VENEZUELA_BIRDS_BY_ZONE.filter((b) => b.macroRegion === region).length;
    }
    return counts;
  }, []);

  const jsonLdSchemas = useMemo(() => {
    const articleSchema = {
      "@context": "https://schema.org",
      "@type": "Article",
      headline: "Aves de Venezuela por Zona: Guía de 10 Especies Emblemáticas",
      description: AVES_SEO_DESCRIPTION,
      image: [AVES_OG_IMAGE],
      inLanguage: "es-VE",
      datePublished: PUBLISHED_ISO_DATE,
      dateModified: PUBLISHED_ISO_DATE,
      author: {
        "@type": "Organization",
        name: "Hoteles de Venezuela",
        url: "https://hotelesdevenezuela.com/",
      },
      publisher: {
        "@type": "Organization",
        name: "Hoteles de Venezuela",
        url: "https://hotelesdevenezuela.com/",
        logo: {
          "@type": "ImageObject",
          url: "https://hotelesdevenezuela.com/images/logo-hdv.png",
        },
      },
      mainEntityOfPage: {
        "@type": "WebPage",
        "@id": AVES_CANONICAL_URL,
      },
      about: [
        "Aviturismo en Venezuela",
        "Aves de Venezuela",
        "Ecoturismo y Parques Nacionales de Venezuela",
      ],
    };

    const itemListSchema = {
      "@context": "https://schema.org",
      "@type": "ItemList",
      name: "10 Aves Emblemáticas de Venezuela por Zona",
      description:
        "Selección de 10 especies representativas de la avifauna venezolana con hábitat, identificación y destinos recomendados.",
      itemListOrder: "https://schema.org/ItemListOrderAscending",
      numberOfItems: VENEZUELA_BIRDS_BY_ZONE.length,
      itemListElement: VENEZUELA_BIRDS_BY_ZONE.map((bird) => ({
        "@type": "ListItem",
        position: bird.order,
        name: `${bird.commonName} (${bird.scientificName})`,
        url: `${AVES_CANONICAL_URL}#ave-${bird.slug}`,
        item: {
          "@type": "Thing",
          name: bird.commonName,
          alternateName: bird.scientificName,
          description: `${bird.regionDetail}. ${bird.habitatAndPark} Mejor época y hora: ${bird.bestTimeAndSeason}`,
          image: `https://hotelesdevenezuela.com${bird.imagePath}`,
          url: `${AVES_CANONICAL_URL}#ave-${bird.slug}`,
        },
      })),
    };

    const breadcrumbSchema = {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        {
          "@type": "ListItem",
          position: 1,
          name: "Inicio",
          item: "https://hotelesdevenezuela.com/",
        },
        {
          "@type": "ListItem",
          position: 2,
          name: "Ecoturismo",
          item: "https://hotelesdevenezuela.com/parques",
        },
        {
          "@type": "ListItem",
          position: 3,
          name: "Aves de Venezuela por Zona",
          item: AVES_CANONICAL_URL,
        },
      ],
    };

    return [articleSchema, itemListSchema, breadcrumbSchema];
  }, []);

  return (
    <div className="min-h-screen bg-white text-[#1e293b] font-sans">
      <SeoHead
        title={AVES_SEO_TITLE}
        description={AVES_SEO_DESCRIPTION}
        keywords={AVES_SEO_KEYWORDS}
        canonicalUrl={AVES_CANONICAL_URL}
        ogImage={AVES_OG_IMAGE}
        ogType="article"
        schemas={jsonLdSchemas}
      />

      {/* Cabecera Full-Bleed Corporativa con fusión blanca inferior */}
      <header className="relative w-full overflow-hidden bg-gradient-to-br from-[#0e011f] via-[#1a0533] to-[#0e011f] pt-14 pb-24 md:pt-20 md:pb-28">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 w-96 h-96 rounded-full opacity-25 blur-3xl"
          style={{ background: "radial-gradient(circle, #00C8D4 0%, transparent 70%)" }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-24 w-96 h-96 rounded-full opacity-25 blur-3xl"
          style={{ background: "radial-gradient(circle, #FF0096 0%, transparent 70%)" }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-white via-white/55 to-transparent"
        />

        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 text-center">
          {/* Breadcrumb rastreable */}
          <nav
            aria-label="Breadcrumb"
            className="inline-flex items-center flex-wrap justify-center gap-1.5 text-xs font-semibold text-slate-300 mb-6 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15 backdrop-blur-sm"
          >
            <Link href="/" className="hover:text-[#00C8D4] transition-colors">
              Inicio
            </Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            <Link href="/parques" className="hover:text-[#00C8D4] transition-colors">
              Ecoturismo
            </Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-white font-bold" aria-current="page">
              Aves de Venezuela por Zona
            </span>
          </nav>

          <p className="text-[11px] sm:text-xs font-extrabold uppercase tracking-[0.26em] text-[#00C8D4] mb-3">
            ECOTURISMO Y AVITURISMO EN VENEZUELA
          </p>

          <h1
            className="text-3xl sm:text-5xl md:text-[54px] font-bold text-white leading-tight max-w-4xl mx-auto"
            style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
          >
            Aves de Venezuela por Zona
          </h1>

          <p className="mt-4 text-sm sm:text-base md:text-lg text-slate-200 max-w-3xl mx-auto leading-relaxed font-medium">
            Con más de 1.400 especies registradas, Venezuela es uno de los países más
            megadiversos del planeta para el avistamiento de aves. Explora 10 aves
            emblemáticas por biorregión con su ficha de identificación, mejores horas de
            observación y posadas o campamentos cercanos con reserva directa{" "}
            <strong className="text-white font-bold">0% comisiones</strong>.
          </p>

          {/* Métricas rápidas */}
          <div className="mt-8 grid grid-cols-2 md:grid-cols-4 gap-3 max-w-3xl mx-auto">
            {[
              { icon: Bird, label: "Especies en guía", value: "10 Emblemáticas", bg: "#FF0096" },
              { icon: Compass, label: "Biorregiones", value: "5 Zonas Clave", bg: "#00C8D4" },
              { icon: Trees, label: "Áreas Protegidas", value: "8 Parques y Refugios", bg: "#9B00CC" },
              { icon: ShieldCheck, label: "Hospedaje Cercano", value: "0% Comisiones", bg: "#10b981" },
            ].map((stat) => {
              const Icon = stat.icon;
              return (
                <div
                  key={stat.label}
                  className="bg-white/95 backdrop-blur-md rounded-2xl p-3.5 border border-slate-200/80 shadow-md flex items-center gap-3 text-left"
                >
                  <span
                    className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 shadow-xs"
                    style={{ backgroundColor: stat.bg }}
                  >
                    <Icon className="w-4 h-4 text-white" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 truncate">
                      {stat.label}
                    </p>
                    <p className="text-xs sm:text-sm font-black text-[#0f172a] truncate">
                      {stat.value}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </header>

      {/* Contenido Principal */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 pb-16 -mt-4 relative z-10">
        {/* Panel de Filtro por Zona + Índice Rápido */}
        <section
          aria-label="Filtros por biorregión e índice de especies"
          className="bg-white rounded-3xl border border-slate-200 shadow-sm p-5 sm:p-6 mb-10"
        >
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-5 border-b border-slate-100">
            <div className="flex items-center gap-3">
              <span
                className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 shadow-xs"
                style={{ backgroundColor: "#00C8D4" }}
              >
                <MapPin className="w-5 h-5 text-white" />
              </span>
              <div>
                <h2
                  className="text-lg sm:text-xl font-bold text-[#0f172a]"
                  style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
                >
                  Explora por zona de Venezuela
                </h2>
                <p className="text-xs text-slate-500 font-medium">
                  Filtra las especies por región natural o salta directamente a su ficha técnica.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {(["Todas", ...BIRD_MACRO_REGIONS] as const).map((region) => {
                const isSelected = activeRegion === region;
                return (
                  <button
                    key={region}
                    type="button"
                    onClick={() => setActiveRegion(region)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-extrabold transition-all cursor-pointer border ${
                      isSelected
                        ? "bg-[#00C8D4] text-white border-[#00C8D4] shadow-sm"
                        : "bg-slate-50 text-slate-700 border-slate-200 hover:border-[#00C8D4]/60 hover:bg-cyan-50/40"
                    }`}
                  >
                    {region}{" "}
                    <span
                      className={`ml-1 px-1.5 py-0.5 rounded-full text-[10px] ${
                        isSelected
                          ? "bg-white/25 text-white"
                          : "bg-white text-slate-500 border border-slate-200"
                      }`}
                    >
                      {regionCounts[region]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Índice de anclas directas (rastreo SEO + navegación ágil) */}
          <div className="pt-4">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400 mb-2.5">
              Índice rápido de las 10 aves
            </p>
            <div className="flex flex-wrap gap-2">
              {VENEZUELA_BIRDS_BY_ZONE.map((bird) => (
                <a
                  key={bird.id}
                  href={`#ave-${bird.slug}`}
                  onClick={() => {
                    if (activeRegion !== "Todas" && activeRegion !== bird.macroRegion) {
                      setActiveRegion("Todas");
                    }
                  }}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-50 hover:bg-pink-50 border border-slate-200 hover:border-[#FF0096]/40 text-xs font-bold text-[#1e293b] hover:text-[#FF0096] transition-colors"
                >
                  <span className="text-[10px] font-black text-[#00C8D4] tabular-nums">
                    {String(bird.order).padStart(2, "0")}
                  </span>
                  <span>{bird.commonName}</span>
                </a>
              ))}
            </div>
          </div>
        </section>

        {/* Tarjetas Editoriales de las 10 Especies */}
        <section aria-label="Fichas técnicas de las 10 aves de Venezuela" className="space-y-8">
          {filteredBirds.map((bird) => (
            <article
              key={bird.id}
              id={`ave-${bird.slug}`}
              className="scroll-mt-24 bg-white rounded-3xl border border-slate-200/90 shadow-xs hover:shadow-md transition-shadow overflow-hidden"
            >
              <div className="grid grid-cols-1 lg:grid-cols-12">
                {/* Columna de imagen optimizada */}
                <div className="lg:col-span-5 relative bg-slate-50 border-b lg:border-b-0 lg:border-r border-slate-100 flex flex-col">
                  <div className="relative w-full aspect-[800/520] overflow-hidden bg-slate-100">
                    <img
                      src={bird.imagePath}
                      alt={bird.imageAlt}
                      width={800}
                      height={520}
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute top-3.5 left-3.5 flex items-center gap-2">
                      <span className="px-2.5 py-1 rounded-full text-[11px] font-black text-white bg-[#0e011f]/90 backdrop-blur-xs tabular-nums">
                        #{String(bird.order).padStart(2, "0")}
                      </span>
                      <span
                        className="px-2.5 py-1 rounded-full text-[11px] font-extrabold text-white shadow-xs"
                        style={{ backgroundColor: bird.accentHex }}
                      >
                        {bird.macroRegion}
                      </span>
                    </div>
                  </div>

                  {/* Estado de conservación + consejo de campo */}
                  <div className="p-5 flex-1 flex flex-col justify-between gap-4 bg-slate-50/70">
                    <div className="space-y-2.5">
                      <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-[11px] font-bold text-slate-700">
                        <ShieldCheck className="w-3.5 h-3.5 text-[#00C8D4] shrink-0" />
                        <span>Estado: {bird.conservationStatus}</span>
                      </div>

                      <div className="p-3.5 rounded-2xl bg-white border border-slate-200/90">
                        <p className="text-[10px] font-black uppercase tracking-wider text-[#9B00CC] flex items-center gap-1.5 mb-1">
                          <Binoculars className="w-3.5 h-3.5" />
                          Consejo de campo
                        </p>
                        <p className="text-xs text-slate-600 leading-relaxed font-medium">
                          {bird.fieldTip}
                        </p>
                      </div>
                    </div>

                    {/* Enlaces internos a destino y parque */}
                    <div className="flex flex-wrap gap-2 pt-1">
                      <Link
                        href={bird.links.destinationHref}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-cyan-50 border border-slate-200 hover:border-[#00C8D4] text-xs font-bold text-[#0f172a] transition-colors"
                      >
                        <Compass className="w-3.5 h-3.5 text-[#00C8D4]" />
                        <span>{bird.links.destinationLabel}</span>
                      </Link>
                      {bird.links.parkHref && bird.links.parkLabel && (
                        <Link
                          href={bird.links.parkHref}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-purple-50 border border-slate-200 hover:border-[#9B00CC]/50 text-xs font-bold text-[#0f172a] transition-colors"
                        >
                          <Trees className="w-3.5 h-3.5 text-[#9B00CC]" />
                          <span>{bird.links.parkLabel}</span>
                        </Link>
                      )}
                    </div>
                  </div>
                </div>

                {/* Columna de ficha técnica editorial */}
                <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-6">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 mb-2">
                      {bird.distinctionBadge && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-pink-50 border border-[#FF0096]/25 text-[11px] font-extrabold text-[#FF0096]">
                          <Sparkles className="w-3 h-3" />
                          {bird.distinctionBadge}
                        </span>
                      )}
                    </div>

                    <h2
                      className="text-2xl sm:text-3xl font-bold text-[#0f172a] leading-snug"
                      style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
                    >
                      {bird.commonName}
                    </h2>
                    <p className="text-sm sm:text-base italic font-medium text-slate-500 mt-0.5">
                      {bird.scientificName}
                    </p>

                    {/* Grid de ficha técnica */}
                    <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80">
                        <div className="flex items-center gap-2 mb-1.5">
                          <span
                            className="w-6 h-6 rounded-lg flex items-center justify-center shrink-0"
                            style={{ backgroundColor: "#00C8D4" }}
                          >
                            <MapPin className="w-3.5 h-3.5 text-white" />
                          </span>
                          <h3 className="text-[11px] font-black uppercase tracking-wider text-slate-600">
                            Zona / Región
                          </h3>
                        </div>
                        <p className="text-xs sm:text-sm font-semibold text-[#1e293b] leading-snug">
                          {bird.regionDetail}
                        </p>
                      </div>

                      <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80">
                        <div className="flex items-center gap-2 mb-1.5">
                          <span
                            className="w-6 h-6 rounded-lg flex items-center justify-center shrink-0"
                            style={{ backgroundColor: "#9B00CC" }}
                          >
                            <Sunrise className="w-3.5 h-3.5 text-white" />
                          </span>
                          <h3 className="text-[11px] font-black uppercase tracking-wider text-slate-600">
                            Mejor época y hora
                          </h3>
                        </div>
                        <p className="text-xs sm:text-sm font-medium text-[#1e293b] leading-snug">
                          {bird.bestTimeAndSeason}
                        </p>
                      </div>
                    </div>

                    {/* Hábitat y Parque Nacional */}
                    <div className="mt-4 p-4 rounded-2xl bg-slate-50/80 border border-slate-200/80">
                      <div className="flex items-center gap-2 mb-1.5">
                        <span
                          className="w-6 h-6 rounded-lg flex items-center justify-center shrink-0"
                          style={{ backgroundColor: "#10b981" }}
                        >
                          <Trees className="w-3.5 h-3.5 text-white" />
                        </span>
                        <h3 className="text-[11px] font-black uppercase tracking-wider text-slate-600">
                          Hábitat y Parque Nacional
                        </h3>
                      </div>
                      <p className="text-xs sm:text-sm text-[#1e293b] leading-relaxed font-medium">
                        {bird.habitatAndPark}
                      </p>
                    </div>

                    {/* Rasgos clave de identificación */}
                    <div className="mt-4">
                      <div className="flex items-center gap-2 mb-2.5">
                        <span
                          className="w-6 h-6 rounded-lg flex items-center justify-center shrink-0"
                          style={{ backgroundColor: "#FF0096" }}
                        >
                          <Eye className="w-3.5 h-3.5 text-white" />
                        </span>
                        <h3 className="text-xs font-black uppercase tracking-wider text-[#0f172a]">
                          Rasgos clave de identificación
                        </h3>
                      </div>
                      <ul className="space-y-2">
                        {bird.identificationTraits.map((trait, idx) => (
                          <li
                            key={idx}
                            className="flex items-start gap-2.5 text-xs sm:text-sm text-[#1e293b] leading-relaxed"
                          >
                            <CheckCircle2 className="w-4 h-4 text-[#00C8D4] shrink-0 mt-0.5" />
                            <span>{trait}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* CTA de alojamiento en la zona (enlazado interno B2C 0% comisiones) */}
                  <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div>
                      <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                        ¿Dónde hospedarte para avistarla?
                      </p>
                      <p className="text-xs font-semibold text-slate-600">
                        Reserva directo por WhatsApp con anfitriones de la zona · 0% comisiones
                      </p>
                    </div>
                    <Link
                      href={bird.links.lodgingHref}
                      className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-extrabold text-white shadow-sm hover:opacity-95 transition-opacity shrink-0"
                      style={{
                        background: "linear-gradient(135deg, #00C8D4 0%, #0284c7 100%)",
                      }}
                    >
                      <Building2 className="w-4 h-4" />
                      <span>{bird.links.lodgingLabel}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </section>

        {/* Guía rápida de aviturismo responsable */}
        <section
          aria-label="Recomendaciones de aviturismo responsable en Venezuela"
          className="mt-14 bg-slate-50 rounded-3xl border border-slate-200 p-6 sm:p-8"
        >
          <div className="max-w-3xl mb-6">
            <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#FF0096] mb-1.5">
              BUENAS PRÁCTICAS EN CAMPO
            </p>
            <h2
              className="text-2xl sm:text-3xl font-bold text-[#0f172a]"
              style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
            >
              Consejos para una ruta de aviturismo responsable
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[
              {
                icon: Calendar,
                bg: "#00C8D4",
                title: "Planifica según la estación",
                body: "De noviembre a abril (temporada seca) el acceso por tierra a Llanos, Andes y Gran Sabana es más estable y las aves acuáticas se concentran en lagunas y esteros.",
              },
              {
                icon: Binoculars,
                bg: "#FF0096",
                title: "Equipo ligero y colores neutros",
                body: "Lleva binoculares 8x42 o 10x42, ropa en tonos tierra u oliva, repelente biodegradable y evita el uso de flash fotográfico cerca de nidos o cavernas como El Guácharo.",
              },
              {
                icon: Feather,
                bg: "#9B00CC",
                title: "Guías locales y hospedaje directo",
                body: "Apoya a guías comunitarios y posadas verificadas de cada parque nacional reservando directamente sin comisiones de intermediarios.",
              },
            ].map((tip) => {
              const Icon = tip.icon;
              return (
                <div
                  key={tip.title}
                  className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs"
                >
                  <span
                    className="w-10 h-10 rounded-xl flex items-center justify-center mb-3.5 shadow-xs"
                    style={{ backgroundColor: tip.bg }}
                  >
                    <Icon className="w-5 h-5 text-white" />
                  </span>
                  <h3 className="text-sm font-black text-[#0f172a] mb-1.5">{tip.title}</h3>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    {tip.body}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Sección de Cierre CTA Corporativa Oficial (Gradiente Magenta -> Púrpura) */}
        <section
          aria-label="Reserva directa en destinos de aviturismo"
          className="mt-12 rounded-3xl p-7 sm:p-10 text-white shadow-xl relative overflow-hidden"
          style={{ background: "linear-gradient(135deg, #FF0096 0%, #9B00CC 100%)" }}
        >
          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
            <div className="max-w-2xl">
              <p className="text-[11px] font-extrabold uppercase tracking-[0.22em] text-white/85 mb-2">
                ORGANIZA TU EXPEDICIÓN DE AVITURISMO
              </p>
              <h2
                className="text-2xl sm:text-3xl font-bold text-white leading-tight"
                style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
              >
                Encuentra posadas, campamentos y eco-lodges en cada zona de Venezuela
              </h2>
              <p className="mt-2.5 text-sm sm:text-base text-white/90 leading-relaxed">
                Contacta directamente con los anfitriones por WhatsApp sin cargos ocultos ni
                comisiones de intermediación en Morrocoy, Mérida, Canaima, Apure, Caripe,
                Choroní e Isla de Margarita.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 shrink-0">
              <Link
                href="/establecimientos"
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-white text-[#FF0096] font-extrabold text-sm shadow-lg hover:bg-slate-50 transition-colors"
              >
                <Building2 className="w-4 h-4" />
                <span>Explorar Alojamientos</span>
              </Link>
              <Link
                href="/parques"
                className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-2xl bg-white/15 hover:bg-white/25 border border-white/30 text-white font-bold text-sm transition-colors"
              >
                <Trees className="w-4 h-4" />
                <span>Ver Parques Nacionales</span>
              </Link>
            </div>
          </div>
        </section>

        {/* Retorno limpio al pilar Home (/) dentro de la arquitectura Topic Cluster */}
        <div className="mt-10">
          <ClusterAuthorityCtaBlock
            slug={AVES_CANONICAL_PATH.replace(/^\/+/, "")}
            title="Aves de Venezuela por Zona"
            contentType="estatica"
            categoryLabel="Guía de Ecoturismo y Aviturismo"
            variant="light"
          />
        </div>
      </main>
    </div>
  );
}
