// =============================================================================
// REPORTAJE TOP-10: 10 POSADAS EXCLUSIVAS EN VENEZUELA
// URL Canónica: /reportajes/10-posadas-exclusivas-en-venezuela
// Curaduría 100 % propia de Hoteles de Venezuela (trato directo, 0 % comisiones).
// Claves R2 reservadas bajo editorial-reports/10-posadas-exclusivas-en-venezuela/
// =============================================================================

import type { EditorialReportRecord } from "@/types/editorialReport";

export const POSADAS_EXCLUSIVAS_SLUG = "10-posadas-exclusivas-en-venezuela";
export const POSADAS_EXCLUSIVAS_CANONICAL_PATH = `/reportajes/${POSADAS_EXCLUSIVAS_SLUG}`;
export const POSADAS_EXCLUSIVAS_CANONICAL_URL = `https://hotelesdevenezuela.com${POSADAS_EXCLUSIVAS_CANONICAL_PATH}`;

export const POSADAS_EXCLUSIVAS_SEO_TITLE =
  "10 posadas exclusivas en Venezuela: escapadas boutique, diseño y alta gastronomía";
export const POSADAS_EXCLUSIVAS_SEO_DESCRIPTION =
  "Curaduría editorial de Hoteles de Venezuela con 10 posadas exclusivas y lodges boutique en Los Roques, Canaima, Morrocoy, Margarita, Mérida, Lara y El Hatillo. Diseño, alta gastronomía y trato directo 0 % comisiones.";
export const POSADAS_EXCLUSIVAS_SEO_KEYWORDS =
  "posadas exclusivas en venezuela, posadas boutique venezuela, hoteles boutique venezuela, posada acquamarina los roques, sabbia by ld hoteles, macanao lodge los roques, waku lodge canaima, posada la ardilena morrocoy, maloka hotel boutique margarita, posada casa sol merida, alto viento cubiro, posada el encanto sanare, posada casa luna el hatillo";

const R2_PREFIX = `editorial-reports/${POSADAS_EXCLUSIVAS_SLUG}`;

export function buildPosadasExclusivasSeedReportRecord(): EditorialReportRecord {
  return {
    slug: POSADAS_EXCLUSIVAS_SLUG,
    canonical_path: POSADAS_EXCLUSIVAS_CANONICAL_PATH,
    status: "published",
    category_kicker: "CURADURÍA PROPIA · HOSPITALIDAD BOUTIQUE EN VENEZUELA",
    breadcrumb_section_label: "Alojamientos",
    breadcrumb_section_href: "/establecimientos",
    title: POSADAS_EXCLUSIVAS_SEO_TITLE,
    subtitle:
      "Selección independiente y 100 % propia de Hoteles de Venezuela dedicada a viajeros que valoran la arquitectura con identidad, el servicio personalizado y la cocina de autor. Desde cayos turquesa en Los Roques y la laguna de Canaima hasta cumbres andinas, lomas de Lara y el casco de El Hatillo, todas con enfoque de contacto directo y 0 % comisiones.",
    seo_title: POSADAS_EXCLUSIVAS_SEO_TITLE,
    seo_description: POSADAS_EXCLUSIVAS_SEO_DESCRIPTION,
    seo_keywords: POSADAS_EXCLUSIVAS_SEO_KEYWORDS,
    og_image_url: "https://hotelesdevenezuela.com/images/og-banner.jpg",
    hero_metrics: [
      { icon: "star", label: "Selección HDV", value: "10 Posadas Boutique", bg: "#FF0096" },
      { icon: "compass", label: "Destinos", value: "7 Regiones Clave", bg: "#00C8D4" },
      { icon: "sparkles", label: "Experiencia", value: "Diseño y Gastronomía", bg: "#9B00CC" },
      { icon: "shield", label: "Reserva Directa", value: "0% Comisiones", bg: "#10b981" },
    ],
    filter_title: "Explora las 10 posadas exclusivas por región",
    filter_subtitle:
      "Filtra por paisaje y clima de Venezuela o salta directamente a la ficha editorial de cada propiedad.",
    filter_groups: [
      "Caribe e Islas",
      "Guayana y Tepuyes",
      "Costa Caribeña",
      "Andes",
      "Montaña y Valle",
    ],
    items: [
      {
        id: "posada-acquamarina-los-roques",
        slug: "posada-acquamarina-los-roques",
        order: 1,
        title: "Posada Acquamarina",
        subtitle: "Los Roques (Gran Roque) · Estilo Mediterráneo Caribeño",
        badge: "Islas y Alta Hospitalidad · Gran Roque",
        filter_group: "Caribe e Islas",
        location_label: "Gran Roque, Archipiélago Los Roques · Caribe Insular",
        habitat_or_context:
          "Refugio boutique a pasos de la costa arenosa de Gran Roque, concebido para escapadas de pareja y viajeros que buscan calma, estética luminosa y atención detallada en el Parque Nacional Archipiélago Los Roques.",
        status_badge: "Hospitalidad Boutique · Isla y Gastronomía",
        highlights: [
          "Habitaciones frescas de inspiración mediterránea con textiles claros, terrazas íntimas y descanso silencioso tras el regreso de los cayos.",
          "Cocina de inspiración ítalo-caribeña centrada en pesca fresca del día, pastas artesanales y cenas pausadas bajo la brisa marina.",
          "Logística cuidada para excursiones diarias a cayos cercanos y lejanos con servicio de playa, cavas y sombrillas listas desde la mañana.",
        ],
        best_time_label:
          "Todo el año; entre febrero y agosto predominan aguas especialmente serenas y visibilidad cristalina para snorkel y navegación entre cayos.",
        field_tip:
          "Coordina con anticipación tus vuelos desde Maiquetía y consulta directamente con la posada los planes de pensión completa y paseos náuticos incluidos.",
        image_key: `${R2_PREFIX}/posada-acquamarina-los-roques.webp`,
        image_url: null,
        fallback_image_path: "/images/placeholder-hdv.svg",
        image_alt:
          "Posada Acquamarina en Gran Roque, Archipiélago Los Roques — escapada boutique y gastronomía caribeña en Venezuela",
        accent_hex: "#00C8D4",
        links: {
          primary_label: "Explorar destino Los Roques",
          primary_href: "/destinos/los-roques",
          secondary_label: "Parque Nacional Los Roques",
          secondary_href: "/parque/los-roques",
          lodging_label: "Alojamientos en Los Roques (0% comisiones)",
          lodging_href: "/establecimientos?destination=los-roques",
        },
      },
      {
        id: "sabbia-by-ld-hoteles-los-roques",
        slug: "sabbia-by-ld-hoteles-los-roques",
        order: 2,
        title: "Sabbia by LD Hoteles",
        subtitle: "Los Roques (Gran Roque) · Diseño Contemporáneo frente al Mar",
        badge: "Diseño Contemporáneo · Gran Roque",
        filter_group: "Caribe e Islas",
        location_label: "Gran Roque, Archipiélago Los Roques · Caribe Insular",
        habitat_or_context:
          "Propuesta boutique de líneas limpias, materiales orgánicos y estética contemporánea en Gran Roque, pensada para estadías donde el confort de alto estándar se integra con el ritmo relajado del archipiélago.",
        status_badge: "Diseño Contemporáneo · Experiencia VIP",
        highlights: [
          "Suites de estética minimalista costera con iluminación cálida, baños modernos y detalles concebidos para viajeros exigentes.",
          "Experiencia gastronómica refinada con desayunos a la carta, almuerzos ligeros preparados para llevar al cayo y cenas de autor al caer la tarde.",
          "Atención personalizada desde la recepción en pista hasta la organización privada de paseos a Cayo de Agua, Crasquí o Francisquí.",
        ],
        best_time_label:
          "De diciembre a septiembre para combinar días soleados con brisas constantes; temporada ideal también para amantes del kitesurf entre enero y abril.",
        field_tip:
          "Pregunta por las habitaciones con vista abierta o áreas lounge y confirma el peso permitido de equipaje para vuelos ligeros al archipiélago.",
        image_key: `${R2_PREFIX}/sabbia-by-ld-hoteles-los-roques.webp`,
        image_url: null,
        fallback_image_path: "/images/placeholder-hdv.svg",
        image_alt:
          "Sabbia by LD Hoteles en Gran Roque, Los Roques — diseño boutique contemporáneo y escapada de lujo en el Caribe venezolano",
        accent_hex: "#0284c7",
        links: {
          primary_label: "Explorar destino Los Roques",
          primary_href: "/destinos/los-roques",
          secondary_label: "Guía de viaje de Los Roques",
          secondary_href: "/guia/archipielago-los-roques-guia-de-viaje",
          lodging_label: "Ver hospedaje en Los Roques (trato directo)",
          lodging_href: "/establecimientos?destination=los-roques",
        },
      },
      {
        id: "posada-macanao-lodge-los-roques",
        slug: "posada-macanao-lodge-los-roques",
        order: 3,
        title: "Posada Macanao Lodge",
        subtitle: "Los Roques (Gran Roque) · Clásico Icónico de Alta Gastronomía",
        badge: "Ícono Gastronómico · Gran Roque",
        filter_group: "Caribe e Islas",
        location_label: "Gran Roque, Archipiélago Los Roques · Caribe Insular",
        habitat_or_context:
          "Referencia histórica de la hospitalidad boutique en Gran Roque, reconocida por su ambiente cálido, patios interiores arbolados y una reputación gastronómica consolidada a lo largo de décadas.",
        status_badge: "Alta Gastronomía · Clásico de Los Roques",
        highlights: [
          "Arquitectura isleña de encanto clásico con habitaciones amplias, frescas y cuidadosamente decoradas en tonos naturales.",
          "Mesa celebrada por su cocina marina de precisión, ingredientes frescos del archipiélago y veladas íntimas a la luz de las velas.",
          "Tradición de excelencia en hospitalidad (propiedad históricamente vinculada a estándares de calidad como el Circuito de la Excelencia).",
        ],
        best_time_label:
          "Todo el año; los meses de abril a julio ofrecen menor afluencia y un ambiente especialmente tranquilo en las playas del archipiélago.",
        field_tip:
          "Reserva con margen si planeas fechas festivas o luna de miel, y solicita recomendaciones de cayos menos concurridos para disfrutar mañanas casi privadas.",
        image_key: `${R2_PREFIX}/posada-macanao-lodge-los-roques.webp`,
        image_url: null,
        fallback_image_path: "/images/placeholder-hdv.svg",
        image_alt:
          "Posada Macanao Lodge en Gran Roque, Los Roques — posada boutique clásica y alta gastronomía insular en Venezuela",
        accent_hex: "#0891b2",
        links: {
          primary_label: "Explorar destino Los Roques",
          primary_href: "/destinos/los-roques",
          secondary_label: "Parque Nacional Los Roques",
          secondary_href: "/parque/los-roques",
          lodging_label: "Posadas en Los Roques (0% comisiones)",
          lodging_href: "/establecimientos?destination=los-roques",
        },
      },
      {
        id: "waku-lodge-canaima",
        slug: "waku-lodge-canaima",
        order: 4,
        title: "Wakü Lodge",
        subtitle: "Canaima (Bolívar) · Eco-Lodge de Lujo frente a la Laguna",
        badge: "Lujo Sostenible · Escudo Guayanés",
        filter_group: "Guayana y Tepuyes",
        location_label: "Laguna de Canaima, Estado Bolívar · Guayana y Tepuyes",
        habitat_or_context:
          "Lodge emblemático a orillas de la laguna de Canaima, con vista frontal a los saltos Ucaima, Golondrina, Wadaima y Hacha, combinando arquitectura orgánica en madera y piedra con expediciones hacia el Salto Ángel.",
        status_badge: "Eco-Lodge de Lujo · Aventura y Confort",
        highlights: [
          "Habitaciones confortables integradas al jardín selvático con terrazas privadas, hamacas y sonido constante de las cascadas de la laguna.",
          "Gastronomía contemporánea con guiños a sabores amazónicos y guayaneses, servida en espacios abiertos mirando hacia los tepuyes.",
          "Operación propia y segura de excursiones guiadas en curiara hacia Salto Sapo, Pozo Azul y la travesía fluvial al Salto Ángel.",
        ],
        best_time_label:
          "De junio a noviembre para navegar el río Churún hasta el Salto Ángel con máximo caudal; de diciembre a mayo para cielos despejados, playas rosadas y sobrevuelos panorámicos.",
        field_tip:
          "Incluye bolsas impermeables para tus cámaras y calzado de secado rápido; confirma directamente los itinerarios de 3 días / 2 noches o 4 días / 3 noches.",
        image_key: `${R2_PREFIX}/waku-lodge-canaima.webp`,
        image_url: null,
        fallback_image_path: "/images/placeholder-hdv.svg",
        image_alt:
          "Wakü Lodge a orillas de la Laguna de Canaima, Bolívar — eco-lodge exclusivo frente a los saltos y tepuyes de Venezuela",
        accent_hex: "#059669",
        links: {
          primary_label: "Explorar destino Canaima",
          primary_href: "/destinos/canaima",
          secondary_label: "Parque Nacional Canaima",
          secondary_href: "/parque/canaima",
          lodging_label: "Campamentos y lodges en Canaima (0% comisiones)",
          lodging_href: "/establecimientos?destination=canaima",
        },
      },
      {
        id: "posada-la-ardilena-morrocoy",
        slug: "posada-la-ardilena-morrocoy",
        order: 5,
        title: "Posada La Ardileña",
        subtitle: "Morrocoy / Falcón · Oasis Tropical de Encanto y Descanso",
        badge: "Refugio Costero · Morrocoy",
        filter_group: "Costa Caribeña",
        location_label: "Corredor Morrocoy, Estado Falcón · Costa Caribeña",
        habitat_or_context:
          "Posada boutique rodeada de exuberantes jardines tropicales y piscina serena en la zona de Morrocoy, diseñada para combinar mañanas en cayos de agua turquesa con tardes de descanso íntimo y cocina cuidada.",
        status_badge: "Jardín Tropical · Escapada a Cayos",
        highlights: [
          "Espacios luminosos de estilo caribeño chic, corredores frescos, churuatas y piscina enmarcada por palmeras y vegetación nativa.",
          "Cocina fresca con acento costero falconiano, desayunos abundantes y cenas diseñadas para prolongar la sobremesa sin prisas.",
          "Base privilegiada y tranquila para organizar salidas en lancha hacia Cayo Sombrero, Playuela, Cayo Muerto o Cayo Sal, con respaldo de calidad reconocido en el sector (incluida trayectoria en el Circuito de la Excelencia).",
        ],
        best_time_label:
          "De enero a septiembre para días soleados y mar calmo; ideal entre semana o en puentes largos planificados con reserva previa.",
        field_tip:
          "Aprovecha la primera hora de la mañana (8:00 a. m.) para zarpar hacia los cayos de Morrocoy con menos oleaje y mejor luz para fotografía.",
        image_key: `${R2_PREFIX}/posada-la-ardilena-morrocoy.webp`,
        image_url: null,
        fallback_image_path: "/images/placeholder-hdv.svg",
        image_alt:
          "Posada La Ardileña en Morrocoy, estado Falcón — posada boutique con jardines tropicales cerca de los cayos de Venezuela",
        accent_hex: "#00C8D4",
        links: {
          primary_label: "Explorar destino Morrocoy",
          primary_href: "/destinos/morrocoy",
          secondary_label: "Parque Nacional Morrocoy",
          secondary_href: "/parque/morrocoy",
          lodging_label: "Posadas en Morrocoy (0% comisiones)",
          lodging_href: "/establecimientos?destination=morrocoy",
        },
      },
      {
        id: "maloka-hotel-boutique-spa-margarita",
        slug: "maloka-hotel-boutique-spa-margarita",
        order: 6,
        title: "Maloka Hotel Boutique & Spa",
        subtitle: "Isla de Margarita (Playa Guacuco) · Bienestar, Spa y Diseño Tropical",
        badge: "Boutique & Spa · Playa Guacuco",
        filter_group: "Caribe e Islas",
        location_label: "Playa Guacuco, Isla de Margarita (Nueva Esparta) · Caribe Insular",
        habitat_or_context:
          "Hotel boutique de atmósfera serena en las cercanías de Playa Guacuco, al noreste de Margarita, enfocado en bienestar integral, diseño contemporáneo en piedra y madera y experiencias de spa lejos del bullicio urbano.",
        status_badge: "Bienestar y Spa · Hotel Boutique",
        highlights: [
          "Suites amplias con arquitectura de inspiración natural, terrazas privadas, piscina rodeada de jardines y ambiente de desconexión total.",
          "Circuito de spa, terapias corporales y rituales de relajación ideales para escapadas románticas o retiros de descanso.",
          "Propuesta culinaria que fusiona productos insulares margariteños con técnica contemporánea y carta cuidada de coctelería.",
        ],
        best_time_label:
          "Todo el año gracias al clima cálido de Nueva Esparta; de enero a mayo y de septiembre a noviembre se disfruta Margarita con ritmo más pausado.",
        field_tip:
          "Agenda tus sesiones de spa al confirmar la estadía y combina Playa Guacuco con una visita vespertina al casco histórico de Pampatar o La Asunción.",
        image_key: `${R2_PREFIX}/maloka-hotel-boutique-spa-margarita.webp`,
        image_url: null,
        fallback_image_path: "/images/placeholder-hdv.svg",
        image_alt:
          "Maloka Hotel Boutique & Spa en Playa Guacuco, Isla de Margarita — escapada de bienestar, diseño y gastronomía en Nueva Esparta",
        accent_hex: "#FF0096",
        links: {
          primary_label: "Explorar Isla de Margarita",
          primary_href: "/destinos/isla-de-margarita",
          secondary_label: "Guía de Isla de Margarita",
          secondary_href: "/guia/isla-de-margarita-nueva-esparta-guia",
          lodging_label: "Hoteles y posadas en Margarita (0% comisiones)",
          lodging_href: "/establecimientos?destination=isla-de-margarita",
        },
      },
      {
        id: "posada-casa-sol-merida",
        slug: "posada-casa-sol-merida",
        order: 7,
        title: "Posada Casa Sol",
        subtitle: "Mérida · Casa Colonial Andina con Encanto y Calidez",
        badge: "Patrimonio y Montaña · Andes",
        filter_group: "Andes",
        location_label: "Ciudad de Mérida, Estado Mérida · Cordillera de los Andes",
        habitat_or_context:
          "Casona colonial restaurada con exquisito gusto en Mérida, donde patios floridos, corredores de madera, chimeneas y detalles artesanales andinos crean un refugio acogedor frente a la Sierra Nevada.",
        status_badge: "Arquitectura Colonial · Encanto Andino",
        highlights: [
          "Patios interiores llenos de luz y vegetación de altura que invitan a leer, tomar café recién colado de los Andes y descansar del viaje.",
          "Habitaciones con identidad propia, ropa de cama cálida y detalles de carpintería tradicional adaptados al confort moderno.",
          "Desayunos andinos caseros y ubicación estratégica para explorar el centro histórico, el sistema teleférico Mukumbarí y rutas hacia el páramo (con trayectoria reconocida en estándares como el Circuito de la Excelencia).",
        ],
        best_time_label:
          "De noviembre a abril (temporada seca andina) para cielos despejados sobre el Pico Bolívar; clima fresco y agradable durante todo el año.",
        field_tip:
          "Lleva abrigo ligero para las noches merideñas y combina tu estadía en la ciudad con una excursión de día completo hacia Mucuchíes y la Laguna de Mucubají.",
        image_key: `${R2_PREFIX}/posada-casa-sol-merida.webp`,
        image_url: null,
        fallback_image_path: "/images/placeholder-hdv.svg",
        image_alt:
          "Posada Casa Sol en Mérida, Venezuela — casona colonial boutique y hospitalidad andina frente a la Sierra Nevada",
        accent_hex: "#9B00CC",
        links: {
          primary_label: "Explorar destino Mérida",
          primary_href: "/destinos/merida",
          secondary_label: "Guía de Mérida y Sierra Nevada",
          secondary_href: "/guia/merida-sierra-nevada-guia-de-viaje",
          lodging_label: "Posadas en Mérida (0% comisiones)",
          lodging_href: "/establecimientos?destination=merida",
        },
      },
      {
        id: "alto-viento-cubiro-lara",
        slug: "alto-viento-cubiro-lara",
        order: 8,
        title: "Alto Viento",
        subtitle: "Cubiro (Lara) · Arquitectura de Montaña y Mirador sobre las Lomas",
        badge: "Vistas Panorámicas · Lomas de Cubiro",
        filter_group: "Montaña y Valle",
        location_label: "Cubiro, Municipio Jiménez, Estado Lara · Sierra de Altura",
        habitat_or_context:
          "Posada boutique enclavada en las colinas frescas de Cubiro, con vistas despejadas a las lomas verdes y a la neblina matutina, ideal para desconexión en pareja, descanso familiar y escapadas de fin de semana desde el centroccidente.",
        status_badge: "Mirador de Montaña · Clima Fresco",
        highlights: [
          "Cabañas y suites de líneas cálidas en madera, piedra y ventanales panorámicos diseñados para contemplar el paisaje y los atardeceres larenses.",
          "Ambiente silencioso de montaña con clima fresco de altura (alrededor de 16 °C a 22 °C) y jardines cuidados al detalle.",
          "Cocina hogareña elevada con productos frescos de la sierra larense, ideal para desayunos pausados frente a la neblina.",
        ],
        best_time_label:
          "Todo el año; entre noviembre y febrero el clima es especialmente fresco y los amaneceres sobre Las Lomas ofrecen visibilidad nítida.",
        field_tip:
          "Sube desde Barquisimeto o Quíbor con luz de día para disfrutar las curvas panorámicas y reserva con tiempo si viajas en fin de semana.",
        image_key: `${R2_PREFIX}/alto-viento-cubiro-lara.webp`,
        image_url: null,
        fallback_image_path: "/images/placeholder-hdv.svg",
        image_alt:
          "Posada Alto Viento en Cubiro, estado Lara — escapada boutique de montaña con vistas a Las Lomas en Venezuela",
        accent_hex: "#10b981",
        links: {
          primary_label: "Explorar destino Cubiro",
          primary_href: "/destinos/cubiro",
          secondary_label: "Ficha guía Alto Viento Cubiro",
          secondary_href: "/guia/posada-alto-viento-cubiro-lara",
          lodging_label: "Alojamientos en Cubiro (0% comisiones)",
          lodging_href: "/establecimientos?destination=cubiro",
        },
      },
      {
        id: "posada-el-encanto-sanare-lara",
        slug: "posada-el-encanto-sanare-lara",
        order: 9,
        title: "Posada El Encanto",
        subtitle: "Sanare (Lara) · Jardines de Neblina, Café y Tradición de Altura",
        badge: "Cultura Cafetalera · Sanare",
        filter_group: "Montaña y Valle",
        location_label: "Sanare, Municipio Andrés Eloy Blanco, Estado Lara · Sierra de Yacambú",
        habitat_or_context:
          "Refugio de montaña en el corazón cafetalero de Sanare, rodeado de flores de clima frío, aire puro y cercanía al Parque Nacional Yacambú, pensado para quienes buscan hospitalidad cercana y tranquilidad auténtica.",
        status_badge: "Montaña y Café · Entorno Yacambú",
        highlights: [
          "Arquitectura de montaña con amplios corredores, jardines floridos y rincones tranquilos para disfrutar el clima templado de Sanare.",
          "Gastronomía regional cuidada con café de altura de la zona, pan artesanal y platos caseros elaborados con ingredientes locales.",
          "Punto de partida ideal para recorrer el pueblo de Sanare, la Fumarola de Sanare y los senderos de bosque nublado hacia el Parque Nacional Yacambú.",
        ],
        best_time_label:
          "Todo el año; diciembre y enero destacan por el clima frío y las tradiciones culturales locales, mientras mayo a octubre realzan el verdor del bosque nublado.",
        field_tip:
          "Incluye un suéter abrigado para las noches y combina tu paso por Sanare con una visita a productores de café artesanal y miradores hacia Yacambú.",
        image_key: `${R2_PREFIX}/posada-el-encanto-sanare-lara.webp`,
        image_url: null,
        fallback_image_path: "/images/placeholder-hdv.svg",
        image_alt:
          "Posada El Encanto en Sanare, estado Lara — posada boutique de montaña, café de altura y descanso cerca del Parque Nacional Yacambú",
        accent_hex: "#0d9488",
        links: {
          primary_label: "Explorar destino Sanare",
          primary_href: "/destinos/sanare",
          secondary_label: "Guía Sanare y Yacambú",
          secondary_href: "/guia/sanare-parque-nacional-yacambu-lara",
          lodging_label: "Posadas en Sanare (0% comisiones)",
          lodging_href: "/establecimientos?destination=sanare",
        },
      },
      {
        id: "posada-casa-luna-caracas-el-hatillo",
        slug: "posada-casa-luna-caracas-el-hatillo",
        order: 10,
        title: "Posada Casa Luna Caracas",
        subtitle: "El Hatillo (Miranda) · Retiro Boutique Colonial a Minutos de la Ciudad",
        badge: "Encanto Colonial · El Hatillo",
        filter_group: "Montaña y Valle",
        location_label: "El Hatillo, Estado Miranda · Sureste de la Gran Caracas",
        habitat_or_context:
          "Posada boutique de inspiración colonial y detalles artísticos en el entorno verde de El Hatillo, diseñada para viajeros de negocios que buscan calma, celebraciones íntimas o escapadas de fin de semana sin salir del área metropolitana.",
        status_badge: "Escapada Urbana · Diseño y Calma",
        highlights: [
          "Habitaciones decoradas individualmente con piezas artesanales, patios acogedores y terrazas rodeadas de vegetación fresca de montaña.",
          "Atmósfera íntima y silenciosa con atención cercana, desayunos elaborados al momento y espacios ideales para descansar o trabajar con serenidad.",
          "Cercanía inmediata al circuito gastronómico, galerías y plazas tradicionales del casco histórico de El Hatillo.",
        ],
        best_time_label:
          "Todo el año; los fines de semana combinan perfectamente la calma de la posada con la oferta culinaria y cultural del pueblo de El Hatillo.",
        field_tip:
          "Si viajas a Caracas por agenda ejecutiva o cultural, planifica tus traslados fuera de horas pico y reserva una cena a pie en el casco histórico hatillano.",
        image_key: `${R2_PREFIX}/posada-casa-luna-caracas-el-hatillo.webp`,
        image_url: null,
        fallback_image_path: "/images/placeholder-hdv.svg",
        image_alt:
          "Posada Casa Luna Caracas en El Hatillo, estado Miranda — posada boutique colonial y descanso exclusivo en el sureste de Caracas",
        accent_hex: "#7c3aed",
        links: {
          primary_label: "Explorar destino Caracas",
          primary_href: "/destinos/caracas",
          secondary_label: "Guía de El Hatillo y Miranda",
          secondary_href: "/guia/el-hatillo-caracas-miranda-guia",
          lodging_label: "Alojamientos en Caracas y Miranda (0% comisiones)",
          lodging_href: "/establecimientos?destination=caracas",
        },
      },
    ],
    tips_section: {
      kicker: "GUÍA DE RESERVA DIRECTA · HOTELES DE VENEZUELA",
      title: "Cómo aprovechar al máximo una escapada boutique en Venezuela",
      items: [
        {
          icon: "shield",
          bg: "#00C8D4",
          title: "Trato directo y 0 % comisiones",
          body: "Al contactar directamente a cada posada obtienes tarifas transparentes, aclaración inmediata de planes de comidas, traslados en lancha o vuelos internos y atención sin recargos de intermediación.",
        },
        {
          icon: "calendar",
          bg: "#FF0096",
          title: "Reserva con antelación en propiedades íntimas",
          body: "Las posadas exclusivas suelen contar con entre 5 y 20 habitaciones. Confirmar con varias semanas de anticipación asegura tu categoría de suite preferida, especialmente en Los Roques, Canaima y puentes festivos.",
        },
        {
          icon: "sparkles",
          bg: "#9B00CC",
          title: "Combina clima, logística y gastronomía local",
          body: "Consulta antes de viajar qué incluye tu tarifa (desayuno, cenas de autor, paseos a cayos o excursiones guiadas) y qué equipaje ligero recomiendan según el destino de isla, selva o montaña.",
        },
      ],
    },
    cta_section: {
      kicker: "DIRECTORIO OFICIAL · CONTACTO DIRECTO",
      title: "Reserva directo en posadas boutique y hoteles verificados de Venezuela",
      body: "Explora fichas completas con ubicación, servicios reales y comunicación directa por WhatsApp con los anfitriones en Los Roques, Canaima, Morrocoy, Margarita, Mérida, Lara y Caracas, siempre con 0 % comisiones.",
      primary_label: "Explorar Alojamientos",
      primary_href: "/establecimientos",
      secondary_label: "Ver Todos los Destinos",
      secondary_href: "/destinos",
    },
    sitemap_priority: "0.8",
    sitemap_changefreq: "monthly",
    published_at: "2026-12-19T00:00:00.000Z",
    updated_at: "2026-12-19T00:00:00.000Z",
  };
}
