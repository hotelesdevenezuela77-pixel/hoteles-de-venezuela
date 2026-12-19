// =============================================================================
// REPORTAJE TOP-10: 10 ANIMALES SINGULARES DE VENEZUELA
// URL Canónica: /reportajes/fauna-singular-de-venezuela
// Aclaración editorial: especies nativas/autóctonas de Venezuela y Sudamérica
// (no "exóticas" en sentido biológico), seleccionadas por su singularidad para
// el ecoturismo responsable. Claves R2 listas bajo editorial-reports/...
// =============================================================================

import type { EditorialReportRecord } from "@/types/editorialReport";

export const FAUNA_SINGULAR_SLUG = "fauna-singular-de-venezuela";
export const FAUNA_SINGULAR_CANONICAL_PATH = `/reportajes/${FAUNA_SINGULAR_SLUG}`;
export const FAUNA_SINGULAR_CANONICAL_URL = `https://hotelesdevenezuela.com${FAUNA_SINGULAR_CANONICAL_PATH}`;

export const FAUNA_SINGULAR_SEO_TITLE =
  "10 Animales Singulares de Venezuela: Del Chigüire a los Tepuyes | Hoteles de Venezuela";
export const FAUNA_SINGULAR_SEO_DESCRIPTION =
  "Descubre 10 animales singulares y autóctonos de Venezuela —chigüire (capibara), jaguar, manatí, tonina, caimán del Orinoco y fauna de los tepuyes— con hábitat, conservación y hospedaje directo 0% comisiones.";
export const FAUNA_SINGULAR_SEO_KEYWORDS =
  "animales singulares de venezuela, fauna autoctona de venezuela, chiguire capibara apure, jaguar venezuela, manati antillano, caiman del orinoco, tonina delfin rosado orinoco, oso hormiguero palmero, tortuga arrau, sapito rugoso del ilu tepuyes, pato de torrente merida, cotorra cabeciamarilla";

const R2_PREFIX = `editorial-reports/${FAUNA_SINGULAR_SLUG}`;

export function buildFaunaSingularSeedReportRecord(): EditorialReportRecord {
  return {
    slug: FAUNA_SINGULAR_SLUG,
    canonical_path: FAUNA_SINGULAR_CANONICAL_PATH,
    status: "published",
    category_kicker: "ECOTURISMO Y BIODIVERSIDAD AUTÓCTONA DE VENEZUELA",
    breadcrumb_section_label: "Ecoturismo",
    breadcrumb_section_href: "/parques",
    title: "10 animales singulares de Venezuela: del chigüire (capibara) a la fauna de los tepuyes",
    subtitle:
      "Aclaración editorial: especies emblemáticas como el chigüire (capibara), el jaguar, la tonina o el manatí son fauna nativa y autóctona de Venezuela y Sudamérica —no especies exóticas en sentido biológico—. Esta guía reúne 10 animales singulares de enorme valor para el ecoturismo responsable, desde los esteros llaneros hasta las cumbres milenarias de los tepuyes, con enlaces directos a posadas y campamentos 0% comisiones.",
    seo_title: FAUNA_SINGULAR_SEO_TITLE,
    seo_description: FAUNA_SINGULAR_SEO_DESCRIPTION,
    seo_keywords: FAUNA_SINGULAR_SEO_KEYWORDS,
    og_image_url: "https://hotelesdevenezuela.com/images/og-banner.jpg",
    hero_metrics: [
      { icon: "sparkles", label: "Fauna Autóctona", value: "10 Especies Singulares", bg: "#FF0096" },
      { icon: "compass", label: "Biorregiones", value: "5 Regiones Clave", bg: "#00C8D4" },
      { icon: "trees", label: "Conservación", value: "Llanos a Tepuyes", bg: "#9B00CC" },
      { icon: "shield", label: "Hospedaje Cercano", value: "0% Comisiones", bg: "#10b981" },
    ],
    filter_title: "Explora la fauna singular por biorregión",
    filter_subtitle:
      "Filtra por región natural de Venezuela o salta directamente a la ficha técnica de cada especie.",
    filter_groups: [
      "Llanos",
      "Ríos y Orinoco",
      "Guayana y Tepuyes",
      "Andes",
      "Caribe y Humedales",
    ],
    items: [
      {
        id: "chiguire-capibara",
        slug: "chiguire-capibara",
        order: 1,
        title: "Chigüire / Capibara",
        subtitle: "Hydrochoerus hydrochaeris",
        badge: "Roedor Más Grande del Mundo · Especie Nativa",
        filter_group: "Llanos",
        location_label: "Apure, Barinas, Guárico, Cojedes y Portuguesa",
        habitat_or_context:
          "Esteros inundables, lagunas, caños y sabanas húmedas de los Llanos venezolanos, siempre cerca de cuerpos de agua permanentes.",
        status_badge: "Preocupación Menor (LC) · Fauna Autóctona",
        highlights: [
          "Es el roedor viviente más grande del planeta (puede superar 50–65 kg) y vive en grupos familiares muy sociables.",
          "Excelente nadador con membranas interdigitales parciales que le permiten sumergirse hasta varios minutos para refrescarse o evadir depredadores.",
          "Especie 100% nativa de Sudamérica y símbolo vivo de los safaris fotográficos responsables en los hatos de Apure.",
        ],
        best_time_label:
          "Temporada seca (enero a abril), cuando las manadas se agrupan alrededor de lagunas y caños; actividad pico de 6:30 a. m. a 9:30 a. m. y 4:30 p. m. a 6:15 p. m.",
        field_tip:
          "Obsérvalos a distancia prudente desde vehículos o embarcaciones guiadas en hatos llaneros; evita alimentarlos para no alterar su comportamiento natural.",
        image_key: `${R2_PREFIX}/chiguire-capibara.webp`,
        image_url: null,
        fallback_image_path: "/images/fauna/chiguire-capibara.svg",
        image_alt:
          "Chigüire o capibara (Hydrochoerus hydrochaeris) — fauna autóctona en los esteros de los Llanos de Apure, Venezuela",
        accent_hex: "#d97706",
        links: {
          primary_label: "Explorar destino Apure y Llanos",
          primary_href: "/destinos/apure",
          secondary_label: "Guía de viaje de Apure",
          secondary_href: "/guia/apure-llanos-venezolanos-guia",
          lodging_label: "Hatos y posadas en Apure (0% comisiones)",
          lodging_href: "/establecimientos?destination=apure",
        },
      },
      {
        id: "jaguar-venezuela",
        slug: "jaguar-venezuela",
        order: 2,
        title: "Jaguar / Yaguar",
        subtitle: "Panthera onca",
        badge: "Felino Más Grande de América",
        filter_group: "Guayana y Tepuyes",
        location_label: "Bolívar, Amazonas, Llanos de Apure y Sierra de Perijá",
        habitat_or_context:
          "Selvas húmedas del Escudo Guayanés (entorno del Parque Nacional Canaima), bosques de galería llaneros y corredores boscosos conservados.",
        status_badge: "Casi Amenazado (NT) · Vulnerable en Venezuela",
        highlights: [
          "Posee la mordida proporcionalmente más potente entre los grandes felinos y destaca por su afinidad natural con ríos y caños.",
          "Pelaje ocre dorado cubierto de rosetas negras con puntos internos oscuros; existen también individuos melánicos ('pantera negra').",
          "Especie paraguas fundamental: proteger el territorio del jaguar garantiza la salud de todo el ecosistema forestal y fluvial.",
        ],
        best_time_label:
          "Estación seca (enero a abril) en recorridos especializados por selvas y riberas; mayor actividad crepuscular y nocturna.",
        field_tip:
          "El avistamiento requiere paciencia y guías locales certificados; con frecuencia se estudian huellas, marcas en árboles y registros de cámaras trampa.",
        image_key: `${R2_PREFIX}/jaguar-venezuela.webp`,
        image_url: null,
        fallback_image_path: "/images/fauna/jaguar-venezuela.svg",
        image_alt:
          "Jaguar o yaguar (Panthera onca) — felino emblemático de selvas de Guayana y Llanos de Venezuela",
        accent_hex: "#b45309",
        links: {
          primary_label: "Explorar Canaima y Guayana",
          primary_href: "/destinos/canaima",
          secondary_label: "Parque Nacional Canaima",
          secondary_href: "/parque/canaima",
          lodging_label: "Campamentos y eco-lodges en Canaima",
          lodging_href: "/establecimientos?destination=canaima",
        },
      },
      {
        id: "manati-antillano",
        slug: "manati-antillano",
        order: 3,
        title: "Manatí antillano",
        subtitle: "Trichechus manatus",
        badge: "Mamífero Acuático Herbívoro Protegido",
        filter_group: "Caribe y Humedales",
        location_label: "Delta del Orinoco, Lago de Maracaibo y costas de manglar",
        habitat_or_context:
          "Caños tranquilos de aguas cálidas, estuarios, ciénagas del Catatumbo y sistemas de manglar con abundante vegetación acuática.",
        status_badge: "En Peligro Crítico (CR) en Venezuela",
        highlights: [
          "Mamífero acuático dócil y 100% herbívoro que puede medir más de 3 metros y se desplaza pausadamente con su cola en forma de espátula.",
          "Sale discretamente a respirar a la superficie mostrando apenas los orificios nasales cada pocos minutos.",
          "Desempeña un rol vital manteniendo limpios los canales y praderas de pastos marinos y plantas flotantes.",
        ],
        best_time_label:
          "Mañanas tranquilas (6:30 a. m. a 9:00 a. m.) con aguas calmas y mínima navegación a motor en ciénagas y estuarios.",
        field_tip:
          "Si navegas en zonas de presencia de manatíes, exige baja velocidad en las embarcaciones y cero persecución para proteger a las crías.",
        image_key: `${R2_PREFIX}/manati-antillano.webp`,
        image_url: null,
        fallback_image_path: "/images/fauna/manati-antillano.svg",
        image_alt:
          "Manatí antillano (Trichechus manatus) — mamífero acuático protegido en ciénagas del Catatumbo y Delta del Orinoco, Venezuela",
        accent_hex: "#0284c7",
        links: {
          primary_label: "Explorar destino Maracaibo y Zulia",
          primary_href: "/destinos/maracaibo",
          secondary_label: "Parque Nacional Ciénagas del Catatumbo",
          secondary_href: "/parque/cienagas-del-catatumbo",
          lodging_label: "Hoteles y posadas en Maracaibo (0% comisiones)",
          lodging_href: "/establecimientos?destination=maracaibo",
        },
      },
      {
        id: "caiman-del-orinoco",
        slug: "caiman-del-orinoco",
        order: 4,
        title: "Caimán del Orinoco",
        subtitle: "Crocodylus intermedius",
        badge: "Endémico de la Cuenca del Orinoco",
        filter_group: "Llanos",
        location_label: "Ríos de Apure, Cojedes, Guárico, Barinas y Amazonas",
        habitat_or_context:
          "Ríos caudalosos con playas arenosas de la cuenca del Orinoco y proyectos de cría y reintroducción en los Llanos venezolanos.",
        status_badge: "En Peligro Crítico (CR) · Prioridad Mundial",
        highlights: [
          "Uno de los cocodrilos más grandes del continente y el más amenazado de América, exclusivo de la cuenca del Orinoco.",
          "Se distingue por su hocico relativamente estrecho y alargado, adaptado a una dieta rica en peces de río.",
          "Venezuela alberga históricos centros de conservación y liberación que han evitado su extinción definitiva.",
        ],
        best_time_label:
          "Estación seca (enero a abril), cuando baja el nivel de los ríos y reposa tomando sol sobre bancos de arena entre 9:00 a. m. y 12:00 m.",
        field_tip:
          "Visita únicamente refugios y hatos con programas científicos avalados de conservación del Caimán del Orinoco.",
        image_key: `${R2_PREFIX}/caiman-del-orinoco.webp`,
        image_url: null,
        fallback_image_path: "/images/fauna/caiman-del-orinoco.svg",
        image_alt:
          "Caimán del Orinoco (Crocodylus intermedius) — reptil endémico en peligro crítico en los Llanos y cuenca del Orinoco, Venezuela",
        accent_hex: "#15803d",
        links: {
          primary_label: "Explorar destino Apure",
          primary_href: "/destinos/apure",
          secondary_label: "Guía de los Llanos de Apure",
          secondary_href: "/guia/apure-llanos-venezolanos-guia",
          lodging_label: "Campamentos y hatos en Apure",
          lodging_href: "/establecimientos?destination=apure",
        },
      },
      {
        id: "tonina-orinoco",
        slug: "tonina-orinoco",
        order: 5,
        title: "Tonina / Delfín rosado del Orinoco",
        subtitle: "Inia geoffrensis",
        badge: "Delfín de Agua Dulce Emblemático",
        filter_group: "Ríos y Orinoco",
        location_label: "Ríos Apure, Orinoco, Arauca, Casiquiare y Amazonas",
        habitat_or_context:
          "Confluencias de ríos, lagunas fluviales y selvas inundables de los Llanos del sur y el estado Amazonas.",
        status_badge: "En Peligro (EN) · Especie Bandera Fluvial",
        highlights: [
          "Presenta una coloración gris rosada a rosado intenso en adultos y un cuello flexible único entre delfines gracias a vértebras cervicales no fusionadas.",
          "Utiliza un sofisticado sistema de ecolocalización para cazar peces en aguas turbias y entre raíces sumergidas.",
          "Suele emerger suavemente en remansos fluviales y acompañar con curiosidad las curiaras a remo.",
        ],
        best_time_label:
          "Todo el año; entre enero y mayo se concentran en canales principales y remansos profundos; mejor luz entre 7:00 a. m. y 10:00 a. m.",
        field_tip:
          "Elige recorridos fluviales con motor apagado o a remo al detectar toninas; el silencio aumenta el tiempo de observación respetuosa.",
        image_key: `${R2_PREFIX}/tonina-orinoco.webp`,
        image_url: null,
        fallback_image_path: "/images/fauna/tonina-orinoco.svg",
        image_alt:
          "Tonina o delfín rosado del Orinoco (Inia geoffrensis) — mamífero fluvial de Apure y Amazonas, Venezuela",
        accent_hex: "#FF0096",
        links: {
          primary_label: "Explorar destino Apure",
          primary_href: "/destinos/apure",
          secondary_label: "Guía de Puerto Ayacucho y Amazonas",
          secondary_href: "/guia/puerto-ayacucho-amazonas-guia-de-viaje",
          lodging_label: "Posadas y eco-campamentos en Apure",
          lodging_href: "/establecimientos?destination=apure",
        },
      },
      {
        id: "oso-hormiguero",
        slug: "oso-hormiguero",
        order: 6,
        title: "Oso hormiguero / Palmero",
        subtitle: "Myrmecophaga tridactyla / Tamandua tetradactyla",
        badge: "Especialista sin Dientes de la Sabana",
        filter_group: "Llanos",
        location_label: "Llanos de Apure y Barinas, Guayana, Lara y Falcón",
        habitat_or_context:
          "Sabanas arboladas, morichales, bosques de galería (oso palmero gigante) y bosques secos o montanos (oso melero o tamandúa).",
        status_badge: "Vulnerable (VU — M. tridactyla)",
        highlights: [
          "El oso palmero gigante luce una franja diagonal negra bordeada de blanco en el flanco y una majestuosa cola en forma de abanico que usa como cobija al dormir.",
          "Carece de dientes; captura miles de hormigas y termitas al día con una lengua pegajosa de hasta 60 cm de longitud.",
          "Camina apoyando los nudillos para proteger sus largas garras delanteras, esenciales para abrir termiteros y defenderse.",
        ],
        best_time_label:
          "Estación seca (diciembre a abril) en sabanas abiertas al amanecer (6:00 a. m. a 8:30 a. m.) y al atardecer (4:30 p. m. a 6:30 p. m.).",
        field_tip:
          "Búscalo cruzando sabanas con termiteros en Apure o en árboles de bosques secos de Lara; nunca te acerques a pie si se siente acorralado.",
        image_key: `${R2_PREFIX}/oso-hormiguero.webp`,
        image_url: null,
        fallback_image_path: "/images/fauna/oso-hormiguero.svg",
        image_alt:
          "Oso hormiguero o palmero (Myrmecophaga tridactyla) — fauna autóctona de las sabanas y bosques de Venezuela",
        accent_hex: "#78716c",
        links: {
          primary_label: "Explorar Llanos de Apure",
          primary_href: "/destinos/apure",
          secondary_label: "Explorar Lara y Barquisimeto",
          secondary_href: "/destinos/barquisimeto",
          lodging_label: "Hatos y posadas en Apure (trato directo)",
          lodging_href: "/establecimientos?destination=apure",
        },
      },
      {
        id: "tortuga-arrau",
        slug: "tortuga-arrau",
        order: 7,
        title: "Tortuga arrau",
        subtitle: "Podocnemis expansa",
        badge: "Tortuga Fluvial Más Grande de Sudamérica",
        filter_group: "Ríos y Orinoco",
        location_label: "Orinoco Medio (Apure, Bolívar y Amazonas)",
        habitat_or_context:
          "Bancos de arena extensos y aguas dulces del Refugio de Fauna Silvestre Tortuga Arrau en el río Orinoco Medio.",
        status_badge: "En Peligro Crítico (CR) en Venezuela",
        highlights: [
          "Las hembras adultas alcanzan cerca de un metro de caparazón y protagonizan arribadas sincronizadas de anidación nocturna en playas arenosas.",
          "Su liberación anual de tortuguillos en el Orinoco es uno de los esfuerzos comunitarios de conservación más emblemáticos del país.",
          "Especie clave para la dispersión de semillas y el equilibrio ecológico de las riberas fluviales.",
        ],
        best_time_label:
          "Febrero a abril (época de aguas bajas del Orinoco para anidación y posterior eclosión en mayo, siempre bajo acceso regulado).",
        field_tip:
          "Respeta estrictamente las zonas de exclusión del Refugio de Fauna Silvestre y apoya iniciativas comunitarias de resguardo de nidadas.",
        image_key: `${R2_PREFIX}/tortuga-arrau.webp`,
        image_url: null,
        fallback_image_path: "/images/fauna/tortuga-arrau.svg",
        image_alt:
          "Tortuga arrau (Podocnemis expansa) — tortuga fluvial gigante del río Orinoco Medio, Venezuela",
        accent_hex: "#0f766e",
        links: {
          primary_label: "Guía de Ciudad Bolívar y el Orinoco",
          primary_href: "/guia/ciudad-bolivar-orinoco-guia-historica",
          secondary_label: "Explorar destino Apure",
          secondary_href: "/destinos/apure",
          lodging_label: "Alojamientos y campamentos en Apure",
          lodging_href: "/establecimientos?destination=apure",
        },
      },
      {
        id: "sapito-rugoso-ilu",
        slug: "sapito-rugoso-ilu",
        order: 8,
        title: "Sapito rugoso del Ilú",
        subtitle: "Oreophrynella vasquezi",
        badge: "Endemismo Relicto de los Tepuyes",
        filter_group: "Guayana y Tepuyes",
        location_label: "Ilú-Tepui · Gran Sabana / Parque Nacional Canaima (Bolívar)",
        habitat_or_context:
          "Cumbres de arenisca precámbrica, turberas de altura y grietas húmedas del macizo Ilú-Tramen en el Escudo Guayanés.",
        status_badge: "Microendémico de Tepuy · Hábitat Ultra-Frágil",
        highlights: [
          "Pertenece al linaje arcaico de los sapitos tepuyanos (Oreophrynella), evolucionados en aislamiento durante millones de años sobre mesetas de más de 2.400 m s. n. m.",
          "En lugar de saltar como las ranas comunes, camina lentamente sujetándose a rocas y plantas con sus dedos prensiles.",
          "Ante una amenaza puede replegarse y rodar como una pequeña piedra oscura entre la vegetación de la cumbre.",
        ],
        best_time_label:
          "Expediciones científicas o de trekking autorizado en estación seca (enero a abril) en la Gran Sabana y alrededores de Canaima.",
        field_tip:
          "Los ecosistemas de cumbre tepuyana son extremadamente frágiles: no los manipules, no salgas de senderos autorizados y contrata operadores Pemón certificados.",
        image_key: `${R2_PREFIX}/sapito-rugoso-ilu.webp`,
        image_url: null,
        fallback_image_path: "/images/fauna/sapito-rugoso-ilu.svg",
        image_alt:
          "Sapito rugoso del Ilú (Oreophrynella vasquezi) — anfibio endémico de los tepuyes en Parque Nacional Canaima, Venezuela",
        accent_hex: "#9B00CC",
        links: {
          primary_label: "Explorar Canaima y Gran Sabana",
          primary_href: "/destinos/canaima",
          secondary_label: "Parque Nacional Canaima",
          secondary_href: "/parque/canaima",
          lodging_label: "Campamentos y lodges en Canaima (0% comisiones)",
          lodging_href: "/establecimientos?destination=canaima",
        },
      },
      {
        id: "pato-de-torrente",
        slug: "pato-de-torrente",
        order: 9,
        title: "Pato de torrente",
        subtitle: "Merganetta armata",
        badge: "Acróbata de los Ríos Andinos",
        filter_group: "Andes",
        location_label: "Mérida, Trujillo y Táchira (Cordillera de los Andes)",
        habitat_or_context:
          "Ríos fríos, rápidos espumosos y quebradas rocosas de alta montaña en el Parque Nacional Sierra Nevada y valles andinos.",
        status_badge: "Preocupación Menor (LC) · Sensible a Contaminación",
        highlights: [
          "A diferencia de otros patos, vive y se alimenta en corrientes turbulentas de aguas heladas nadando contracorriente con agilidad asombrosa.",
          "Marcado dimorfismo sexual: el macho luce cabeza blanca con bandas negras nítidas y pico rojo coral; la hembra exhibe pecho canela cálido.",
          "Su presencia es un bioindicador natural de ríos andinos limpios y bien oxigenados.",
        ],
        best_time_label:
          "Todo el año (mejor visibilidad en época seca andina de noviembre a marzo), especialmente entre 6:30 a. m. y 9:30 a. m. posado sobre rocas en medio del cauce.",
        field_tip:
          "Explora las riberas de ríos de montaña en Mérida (zona de Santo Domingo y Sierra Nevada) con binoculares 8x42 sin bajar al lecho rocoso.",
        image_key: `${R2_PREFIX}/pato-de-torrente.webp`,
        image_url: null,
        fallback_image_path: "/images/fauna/pato-de-torrente.svg",
        image_alt:
          "Pato de torrente (Merganetta armata) — ave acuática de ríos rápidos en Parque Nacional Sierra Nevada, Mérida, Venezuela",
        accent_hex: "#00C8D4",
        links: {
          primary_label: "Guía de viaje de Mérida y Los Andes",
          primary_href: "/destinos/merida",
          secondary_label: "Parque Nacional Sierra Nevada",
          secondary_href: "/parque/sierra-nevada",
          lodging_label: "Posadas y cabañas en Mérida (trato directo)",
          lodging_href: "/establecimientos?destination=merida",
        },
      },
      {
        id: "cotorra-cabeciamarilla",
        slug: "cotorra-cabeciamarilla",
        order: 10,
        title: "Cotorra cabeciamarilla",
        subtitle: "Amazona barbadensis",
        badge: "Joya Xerófila del Caribe Venezolano",
        filter_group: "Caribe y Humedales",
        location_label: "Isla de Margarita (Macanao), Falcón, Lara y La Blanquilla",
        habitat_or_context:
          "Bosques secos espinosos, cardonales costeros y entorno del Parque Nacional Laguna de la Restinga y Península de Macanao.",
        status_badge: "Vulnerable (VU) · Programas Activos de Conservación",
        highlights: [
          "Plumaje verde vibrante con corona, rostro y hombros amarillo intenso, frente blanca y destellos rojos y azules en las alas.",
          "Adaptada a ecosistemas áridos costeros donde nidifica en cavidades de árboles secos y cardones antiguos.",
          "Los programas de ecoguardas en Macanao son un caso de éxito reconocido internacionalmente en recuperación de poblaciones silvestres.",
        ],
        best_time_label:
          "Todo el año; vuelos más activos hacia zonas de alimentación entre 6:00 a. m. y 8:00 a. m., y al regreso de 4:30 p. m. a 6:00 p. m.",
        field_tip:
          "Jamás compres aves silvestres como mascotas; disfruta su vuelo libre en Margarita y Falcón apoyando iniciativas de ecoturismo local.",
        image_key: `${R2_PREFIX}/cotorra-cabeciamarilla.webp`,
        image_url: null,
        fallback_image_path: "/images/fauna/cotorra-cabeciamarilla.svg",
        image_alt:
          "Cotorra cabeciamarilla (Amazona barbadensis) — fauna silvestre protegida en Isla de Margarita y zonas áridas de Venezuela",
        accent_hex: "#10b981",
        links: {
          primary_label: "Explorar Isla de Margarita",
          primary_href: "/destinos/isla-de-margarita",
          secondary_label: "Parque Nacional Laguna de la Restinga",
          secondary_href: "/parque/laguna-de-la-restinga",
          lodging_label: "Hoteles y posadas en Isla de Margarita",
          lodging_href: "/establecimientos?destination=isla-de-margarita",
        },
      },
    ],
    tips_section: {
      kicker: "ECOTURISMO DE FAUNA RESPONSABLE",
      title: "Claves para observar fauna autóctona sin alterar su hábitat",
      items: [
        {
          icon: "shield",
          bg: "#00C8D4",
          title: "Observación a distancia y cero alimentación",
          body: "Mantén distancia prudente con teleobjetivo o binoculares y nunca ofrezcas comida a chigüires, toninas o aves; así proteges su salud y evitas riesgos.",
        },
        {
          icon: "calendar",
          bg: "#FF0096",
          title: "Temporada seca (enero a abril)",
          body: "En los Llanos, Orinoco y Gran Sabana la temporada seca concentra la fauna en cuerpos de agua y mejora la logística terrestre y fluvial.",
        },
        {
          icon: "compass",
          bg: "#9B00CC",
          title: "Guías locales y hospedaje directo",
          body: "Reserva directamente con hatos, eco-lodges y posadas verificadas de cada región con 0% comisiones para que el 100% de tu aporte impulse la conservación local.",
        },
      ],
    },
    cta_section: {
      kicker: "PLANIFICA TU RUTA DE BIODIVERSIDAD",
      title: "Hospédate cerca de los Llanos, el Orinoco, los Andes y los Tepuyes",
      body: "Contacta directo por WhatsApp con hatos, campamentos y posadas verificadas en Apure, Canaima, Mérida, Maracaibo e Isla de Margarita — 0% comisiones de intermediación.",
      primary_label: "Explorar Alojamientos",
      primary_href: "/establecimientos",
      secondary_label: "Ver Guía de Aves por Zona",
      secondary_href: "/ecoturismo/aves-de-venezuela-por-zona",
    },
    sitemap_priority: "0.8",
    sitemap_changefreq: "monthly",
    published_at: "2026-12-19T00:00:00.000Z",
    updated_at: "2026-12-19T00:00:00.000Z",
  };
}
