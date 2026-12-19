// =============================================================================
// CATÁLOGO EDITORIAL SEO: AVES DE VENEZUELA POR ZONA (10 ESPECIES EMBLEMÁTICAS)
// Rutas internas 100% verificadas contra public/sitemap.xml (0 enlaces 404).
// Imágenes locales en public/images/aves/ listas para reemplazo directo por .webp.
// =============================================================================

export type BirdMacroRegion =
  | "Caribe y Costa"
  | "Llanos y Occidente"
  | "Andes"
  | "Guayana y Tepuyes"
  | "Cordillera y Oriente";

export interface BirdInternalLinks {
  destinationLabel: string;
  destinationHref: string;
  parkLabel?: string;
  parkHref?: string;
  lodgingLabel: string;
  lodgingHref: string;
}

export interface VenezuelaBirdSpecies {
  id: string;
  slug: string;
  order: number;
  commonName: string;
  scientificName: string;
  distinctionBadge?: string;
  macroRegion: BirdMacroRegion;
  regionDetail: string;
  habitatAndPark: string;
  conservationStatus: string;
  identificationTraits: string[];
  bestTimeAndSeason: string;
  fieldTip: string;
  imagePath: string;
  imageAlt: string;
  accentHex: string;
  links: BirdInternalLinks;
}

export const AVES_CANONICAL_PATH = "/ecoturismo/aves-de-venezuela-por-zona";
export const AVES_CANONICAL_URL = `https://hotelesdevenezuela.com${AVES_CANONICAL_PATH}`;
export const AVES_SEO_TITLE =
  "Aves de Venezuela por Zona: Guía de 10 Especies y Aviturismo | Hoteles de Venezuela";
export const AVES_SEO_DESCRIPTION =
  "Guía visual de 10 aves emblemáticas de Venezuela por región: hábitat, parques nacionales, rasgos de identificación, mejores horas de avistamiento y hoteles o posadas cercanas sin comisiones.";
export const AVES_SEO_KEYWORDS =
  "aves de venezuela, aves de venezuela por zona, aviturismo en venezuela, turpial venezolano, flamenco morrocoy, corocoro rojo apure, guacharo caripe, condor de los andes merida, gallito de las rocas canaima, cotorra margaritena, hoteles ecoturismo venezuela";
export const AVES_OG_IMAGE =
  "https://hotelesdevenezuela.com/images/og-banner.jpg";

export const BIRD_MACRO_REGIONS: BirdMacroRegion[] = [
  "Caribe y Costa",
  "Llanos y Occidente",
  "Andes",
  "Guayana y Tepuyes",
  "Cordillera y Oriente",
];

export const VENEZUELA_BIRDS_BY_ZONE: VenezuelaBirdSpecies[] = [
  {
    id: "turpial-venezolano",
    slug: "turpial-venezolano",
    order: 1,
    commonName: "Turpial Venezolano",
    scientificName: "Icterus icterus",
    distinctionBadge: "Ave Nacional de Venezuela",
    macroRegion: "Llanos y Occidente",
    regionDetail: "Lara, Falcón, Zulia y Llanos Centrales",
    habitatAndPark:
      "Bosques xerófilos, cardonales, espinares áridos y bordes del Parque Nacional Médanos de Coro y valles secos de Lara.",
    conservationStatus: "Preocupación Menor (LC)",
    identificationTraits: [
      "Plumaje amarillo-anaranjado intenso en cuerpo y hombros que contrasta con cabeza, garganta y cola negro azabache.",
      "Anillo ocular azul celeste muy visible alrededor de un iris amarillo brillante.",
      "Franja blanca marcada en las alas y canto melodioso de notas fuertes que resuena al amanecer.",
    ],
    bestTimeAndSeason:
      "Todo el año; mayor actividad vocal y visual entre 6:00 a. m. y 9:00 a. m., especialmente en estación seca (diciembre a abril).",
    fieldTip:
      "Búscalo posado en lo alto de cardones, cujíes o tunas en flor en zonas secas de Lara y Falcón; suele anunciarse primero con su silbido claro.",
    imagePath: "/images/aves/turpial-venezolano.svg",
    imageAlt:
      "Turpial Venezolano (Icterus icterus) — ave nacional en zonas xerófilas de Lara, Falcón y Llanos de Venezuela",
    accentHex: "#f59e0b",
    links: {
      destinationLabel: "Explorar destino Barquisimeto y Lara",
      destinationHref: "/destinos/barquisimeto",
      parkLabel: "Parque Nacional Médanos de Coro",
      parkHref: "/parque/medanos-de-coro",
      lodgingLabel: "Hoteles y posadas en Barquisimeto (0% comisiones)",
      lodgingHref: "/establecimientos?destination=barquisimeto",
    },
  },
  {
    id: "flamenco-del-caribe",
    slug: "flamenco-del-caribe",
    order: 2,
    commonName: "Flamenco del Caribe",
    scientificName: "Phoenicopterus ruber",
    distinctionBadge: "Ícono de Manglares y Albuferas",
    macroRegion: "Caribe y Costa",
    regionDetail: "Falcón (Morrocoy, Cuare) y Nueva Esparta",
    habitatAndPark:
      "Lagunas salobres, salinas costeras y manglares del Parque Nacional Morrocoy y el Refugio de Fauna Silvestre Cuare.",
    conservationStatus: "Preocupación Menor (LC) · Protegido localmente",
    identificationTraits: [
      "Plumaje rosado salmón a carmesí intenso producto de los carotenoides de su dieta de microcrustáceos.",
      "Cuello largo y sinuoso en forma de S con patas zancudas muy esbeltas.",
      "Pico curvado hacia abajo de punta negra, especializado en filtrar agua salobre boca abajo.",
    ],
    bestTimeAndSeason:
      "Todo el año, con grandes concentraciones entre enero y mayo; las horas doradas de 6:30 a. m. a 8:30 a. m. y 4:30 p. m. a 6:00 p. m. ofrecen luz ideal.",
    fieldTip:
      "Mantén distancia prudente y usa binoculares o teleobjetivo desde los miradores de Chichiriviche y Cuare para no espantar las bandadas.",
    imagePath: "/images/aves/flamenco-del-caribe.svg",
    imageAlt:
      "Flamenco del Caribe (Phoenicopterus ruber) — avistamiento en manglares y lagunas de Morrocoy, Venezuela",
    accentHex: "#FF0096",
    links: {
      destinationLabel: "Guía del destino Morrocoy",
      destinationHref: "/destinos/morrocoy",
      parkLabel: "Parque Nacional Morrocoy",
      parkHref: "/parque/morrocoy",
      lodgingLabel: "Posadas y hoteles en Morrocoy y Tucacas",
      lodgingHref: "/establecimientos?destination=morrocoy",
    },
  },
  {
    id: "corocoro-rojo",
    slug: "corocoro-rojo",
    order: 3,
    commonName: "Corocoro Rojo",
    scientificName: "Eudocimus ruber",
    distinctionBadge: "Espectáculo Escarlata del Llano",
    macroRegion: "Llanos y Occidente",
    regionDetail: "Apure, Barinas, Guárico y Costa de Falcón",
    habitatAndPark:
      "Esteros inundables, caños, sabanas húmedas de los Llanos de Apure y manglares costeros del Parque Nacional Morrocoy.",
    conservationStatus: "Preocupación Menor (LC)",
    identificationTraits: [
      "Plumaje rojo escarlata encendido prácticamente uniforme en adultos, con puntas alares negras visibles en vuelo.",
      "Pico largo, delgado y decididamente curvado hacia abajo para sondear fango y aguas someras.",
      "Vuela en formaciones sincronizadas en V o en bandadas masivas al atardecer hacia sus dormideros.",
    ],
    bestTimeAndSeason:
      "Temporada seca (enero a abril) para concentraciones en lagunas residuales del Llano; atardeceres (5:00 p. m. a 6:15 p. m.) en su regreso a los árboles dormidero.",
    fieldTip:
      "En los hatos llaneros de Apure puedes combinar paseos en curiara con observación del vuelo masivo de corocoros y garzas al ocaso.",
    imagePath: "/images/aves/corocoro-rojo.svg",
    imageAlt:
      "Corocoro Rojo (Eudocimus ruber) — humedales y esteros de los Llanos de Apure y Morrocoy, Venezuela",
    accentHex: "#e11d48",
    links: {
      destinationLabel: "Descubrir destino Apure y Llanos",
      destinationHref: "/destinos/apure",
      parkLabel: "Parque Nacional Morrocoy",
      parkHref: "/parque/morrocoy",
      lodgingLabel: "Hatos, posadas y campamentos en Apure",
      lodgingHref: "/establecimientos?destination=apure",
    },
  },
  {
    id: "guacharo",
    slug: "guacharo",
    order: 4,
    commonName: "Guácharo",
    scientificName: "Steatornis caripensis",
    distinctionBadge: "Única Ave Frugívora Nocturna",
    macroRegion: "Cordillera y Oriente",
    regionDetail: "Monagas (Caripe) y Macizo del Turimiquire",
    habitatAndPark:
      "Cavernas profundas y bosques húmedos montanos del Parque Nacional El Guácharo (Cueva del Guácharo, Caripe).",
    conservationStatus: "Preocupación Menor (LC) · Especie Emblemática",
    identificationTraits: [
      "Plumaje pardo rojizo salpicado de motas blancas en forma de diamante sobre alas y nuca.",
      "Ojos adaptados a la penumbra y bigotes sensoriales alrededor de un pico ganchudo frugívoro.",
      "Navega en total oscuridad dentro de la caverna mediante ecolocalización audible de chasquidos y graznidos.",
    ],
    bestTimeAndSeason:
      "Todo el año; la salida masiva al atardecer ocurre puntualmente entre 6:15 p. m. y 7:00 p. m. desde la boca principal de la Cueva del Guácharo.",
    fieldTip:
      "Prohibido usar flash dentro de la cueva; lleva abrigo ligero para la salida nocturna en Caripe y disfruta el espectáculo sonoro desde el mirador autorizado.",
    imagePath: "/images/aves/guacharo-caripe.svg",
    imageAlt:
      "Guácharo (Steatornis caripensis) — avistamiento nocturno en Parque Nacional El Guácharo, Caripe, Venezuela",
    accentHex: "#9B00CC",
    links: {
      destinationLabel: "Guía del destino Caripe",
      destinationHref: "/destinos/caripe",
      parkLabel: "Parque Nacional El Guácharo",
      parkHref: "/parque/cueva-del-guacharo",
      lodgingLabel: "Posadas y hoteles de montaña en Caripe",
      lodgingHref: "/establecimientos?destination=caripe",
    },
  },
  {
    id: "condor-de-los-andes",
    slug: "condor-de-los-andes",
    order: 5,
    commonName: "Cóndor de los Andes",
    scientificName: "Vultur gryphus",
    distinctionBadge: "En Peligro Crítico en Venezuela",
    macroRegion: "Andes",
    regionDetail: "Mérida, Trujillo y Sierra de Perijá",
    habitatAndPark:
      "Páramos de alta montaña, riscos rocosos y corredores térmicos del Parque Nacional Sierra Nevada y Sierra de La Culata.",
    conservationStatus: "En Peligro Crítico (CR) a nivel nacional",
    identificationTraits: [
      "Una de las aves voladoras de mayor envergadura del planeta (hasta 3 metros de punta a punta de las alas).",
      "Plumaje negro con amplio collar blanco algodonoso en la base del cuello y grandes parches blancos en la cara superior de las alas.",
      "Cabeza desnuda; el macho luce una cresta carnosa prominente sobre la frente y planea aprovechando corrientes térmicas.",
    ],
    bestTimeAndSeason:
      "Estación seca andina (noviembre a marzo) con cielos despejados; mejor visibilidad entre 9:30 a. m. y 1:00 p. m. cuando se activan las corrientes térmicas.",
    fieldTip:
      "Visita estaciones de conservación y miradores de páramo en Mérida (zona de Mifafí y Sierra Nevada) con guías certificados en ecoturismo andino.",
    imagePath: "/images/aves/condor-de-los-andes.svg",
    imageAlt:
      "Cóndor de los Andes (Vultur gryphus) — planeo sobre páramos del Parque Nacional Sierra Nevada en Mérida, Venezuela",
    accentHex: "#0284c7",
    links: {
      destinationLabel: "Guía de viaje de Mérida y Los Andes",
      destinationHref: "/destinos/merida",
      parkLabel: "Parque Nacional Sierra Nevada",
      parkHref: "/parque/sierra-nevada",
      lodgingLabel: "Cabañas y posadas en Mérida sin intermediarios",
      lodgingHref: "/establecimientos?destination=merida",
    },
  },
  {
    id: "gallito-de-las-rocas-guayanes",
    slug: "gallito-de-las-rocas-guayanes",
    order: 6,
    commonName: "Gallito de las Rocas Guayanés",
    scientificName: "Rupicola rupicola",
    distinctionBadge: "Joya del Escudo Guayanés",
    macroRegion: "Guayana y Tepuyes",
    regionDetail: "Bolívar (Gran Sabana, Canaima) y Amazonas",
    habitatAndPark:
      "Selvas húmedas de piedemonte, quebradas rocosas y laderas sombreadas cercanas a los tepuyes del Parque Nacional Canaima.",
    conservationStatus: "Preocupación Menor (LC)",
    identificationTraits: [
      "Macho adulto de color naranja mandarina fosforescente inconfundible en la penumbra del sotobosque.",
      "Cresta semicircular aplanada en forma de abanico que cubre casi por completo el pico.",
      "Famoso por sus arenas de cortejo ('leks') donde varios machos despliegan danzas sobre el suelo del bosque.",
    ],
    bestTimeAndSeason:
      "De enero a abril (temporada principal de cortejo); las primeras horas de la mañana (6:00 a. m. a 8:30 a. m.) son clave en senderos guiados.",
    fieldTip:
      "Recorre los bosques de galería de la Gran Sabana y Canaima con guías indígenas Pemón, quienes conocen los sectores activos sin perturbar la nidificación.",
    imagePath: "/images/aves/gallito-de-las-rocas.svg",
    imageAlt:
      "Gallito de las Rocas Guayanés (Rupicola rupicola) — bosques húmedos del Parque Nacional Canaima, Venezuela",
    accentHex: "#ea580c",
    links: {
      destinationLabel: "Explorar Canaima y Gran Sabana",
      destinationHref: "/destinos/canaima",
      parkLabel: "Parque Nacional Canaima",
      parkHref: "/parque/canaima",
      lodgingLabel: "Campamentos y eco-lodges en Canaima",
      lodgingHref: "/establecimientos?destination=canaima",
    },
  },
  {
    id: "guacamaya-azul-y-amarilla",
    slug: "guacamaya-azul-y-amarilla",
    order: 7,
    commonName: "Guacamaya Azul y Amarilla",
    scientificName: "Ara ararauna",
    distinctionBadge: "Vuelo Diario en el Valle de Caracas",
    macroRegion: "Cordillera y Oriente",
    regionDetail: "Caracas (El Ávila), Guayana, Delta y Llanos",
    habitatAndPark:
      "Selvas de galería, morichales de Guayana y corredores arbóreos urbanos del Valle de Caracas y Parque Nacional Waraira Repano (El Ávila).",
    conservationStatus: "Preocupación Menor (LC) · Monitoreo Urbano",
    identificationTraits: [
      "Dorso y alas de azul turquesa brillante con pecho y vientre amarillo dorado intenso.",
      "Rostro blanco desnudo surcado por finas líneas de plumas negras y frente verde esmeralda.",
      "Cola muy larga y puntiaguda; suele volar en parejas fieles emitiendo vocalizaciones potentes.",
    ],
    bestTimeAndSeason:
      "Todo el año; en Caracas los vuelos más fotografiados ocurren entre 6:30 a. m. y 8:30 a. m., y nuevamente entre 4:00 p. m. y 5:30 p. m.",
    fieldTip:
      "Obsérvalas libremente en su paso por las laderas del Waraira Repano y parques arbolados del este de Caracas sin alterar su dieta natural.",
    imagePath: "/images/aves/guacamaya-azul-amarilla.svg",
    imageAlt:
      "Guacamaya Azul y Amarilla (Ara ararauna) — vuelo sobre El Ávila y selvas de Venezuela",
    accentHex: "#00C8D4",
    links: {
      destinationLabel: "Descubrir destino Gran Caracas",
      destinationHref: "/destinos/caracas",
      parkLabel: "Parque Nacional Waraira Repano (El Ávila)",
      parkHref: "/parque/el-avila",
      lodgingLabel: "Hoteles en Caracas con reserva directa",
      lodgingHref: "/establecimientos?destination=caracas",
    },
  },
  {
    id: "cotorra-margaritena",
    slug: "cotorra-margaritena",
    order: 8,
    commonName: "Cotorra Margariteña",
    scientificName: "Amazona barbadensis",
    distinctionBadge: "Ave Regional de Nueva Esparta",
    macroRegion: "Caribe y Costa",
    regionDetail: "Isla de Margarita (Macanao), La Blanquilla y Falcón",
    habitatAndPark:
      "Bosques secos xerófilos de la Península de Macanao, alrededores del Parque Nacional Laguna de la Restinga y zonas áridas costeras.",
    conservationStatus: "Vulnerable (VU) · En Peligro en Margarita",
    identificationTraits: [
      "Plumaje predominantemente verde brillante con corona, mejillas y hombros amarillo intenso.",
      "Frente blanca característica, plumas de vuelo con destellos azules y parche rojo en el ala.",
      "Vuelo rápido de aleteo corto en parejas o grupos familiares ruidosos entre cardonales.",
    ],
    bestTimeAndSeason:
      "Todo el año, con mayor actividad cerca de zonas de alimentación entre 6:00 a. m. y 8:00 a. m. y al caer la tarde (4:30 p. m. a 6:00 p. m.).",
    fieldTip:
      "Apoya el turismo responsable en la Península de Macanao y Laguna de la Restinga; la especie depende de proyectos locales de protección de nidos.",
    imagePath: "/images/aves/cotorra-margaritena.svg",
    imageAlt:
      "Cotorra Margariteña (Amazona barbadensis) — avistamiento en Isla de Margarita y Laguna de la Restinga, Venezuela",
    accentHex: "#10b981",
    links: {
      destinationLabel: "Guía de Isla de Margarita",
      destinationHref: "/destinos/isla-de-margarita",
      parkLabel: "Parque Nacional Laguna de la Restinga",
      parkHref: "/parque/laguna-de-la-restinga",
      lodgingLabel: "Hoteles y posadas en Isla de Margarita",
      lodgingHref: "/establecimientos?destination=isla-de-margarita",
    },
  },
  {
    id: "aguila-arpia",
    slug: "aguila-arpia",
    order: 9,
    commonName: "Águila Arpía",
    scientificName: "Harpia harpyja",
    distinctionBadge: "Rapaz Más Poderosa de América",
    macroRegion: "Guayana y Tepuyes",
    regionDetail: "Bolívar (Imataca, Canaima), Amazonas y Cordillera",
    habitatAndPark:
      "Dosel de selvas húmedas primarias del Escudo Guayanés y corredores boscosos conservados como el Parque Nacional Canaima y Henri Pittier.",
    conservationStatus: "Vulnerable (VU) · Indicador de Selva Sana",
    identificationTraits: [
      "Doble cresta eréctil gris pizarra que despliega cuando está alerta, enmarcando un rostro discoidal.",
      "Dorso negro pizarra, amplia banda pectoral negra y vientre blanco con patas musculosas barradas.",
      "Garras extraordinariamente grandes adaptadas para cazar mamíferos arborícolas en el dosel.",
    ],
    bestTimeAndSeason:
      "Estación seca en Guayana (enero a abril) facilita el acceso por senderos; observación más probable entre 7:00 a. m. y 10:30 a. m. en árboles emergentes.",
    fieldTip:
      "Por su carácter esquivo, planifica expediciones de varios días con guías especializados en conservación de rapaces en Bolívar o el corredor de Henri Pittier.",
    imagePath: "/images/aves/aguila-arpia.svg",
    imageAlt:
      "Águila Arpía (Harpia harpyja) — rapaz emblemática de selvas húmedas de Guayana y Henri Pittier, Venezuela",
    accentHex: "#475569",
    links: {
      destinationLabel: "Explorar destino Choroní y Costa",
      destinationHref: "/destinos/choroni",
      parkLabel: "Parque Nacional Henri Pittier",
      parkHref: "/parque/henri-pittier",
      lodgingLabel: "Posadas boutique en Choroní (trato directo)",
      lodgingHref: "/establecimientos?destination=choroni",
    },
  },
  {
    id: "pajaro-campanero",
    slug: "pajaro-campanero",
    order: 10,
    commonName: "Pájaro Campanero",
    scientificName: "Procnias averano",
    distinctionBadge: "El Canto Metálico del Bosque Nublado",
    macroRegion: "Cordillera y Oriente",
    regionDetail: "Aragua (Henri Pittier), Colonia Tovar y Oriente",
    habitatAndPark:
      "Bosques nublados y selvas montanas húmedas del Parque Nacional Henri Pittier (Paso Portachuelo / Rancho Grande) y Colonia Tovar.",
    conservationStatus: "Preocupación Menor (LC)",
    identificationTraits: [
      "Macho de cuerpo blanco grisáceo, cabeza pardo chocolate, alas negras y llamativa 'barba' de carúnculas negras colgantes bajo la garganta.",
      "Hembra verde oliva con pecho estriado de amarillo que se camufla entre el follaje alto.",
      "Emite un golpe sonoro metálico agudo ('bok!') semejante a un martillo golpeando un yunque, audible a cientos de metros.",
    ],
    bestTimeAndSeason:
      "Abril a septiembre (pico reproductivo y de canto); escucha su llamado inconfundible entre 6:30 a. m. y 10:00 a. m. en el dosel nublado.",
    fieldTip:
      "El Paso Portachuelo en Henri Pittier y los bosques altos cerca de la Colonia Tovar permiten escucharlo primero y luego ubicarlo en ramas expuestas con binoculares 8x42.",
    imagePath: "/images/aves/pajaro-campanero.svg",
    imageAlt:
      "Pájaro Campanero (Procnias averano) — bosques nublados de Henri Pittier y Colonia Tovar, Venezuela",
    accentHex: "#0f766e",
    links: {
      destinationLabel: "Explorar destino Colonia Tovar",
      destinationHref: "/destinos/colonia-tovar",
      parkLabel: "Parque Nacional Henri Pittier",
      parkHref: "/parque/henri-pittier",
      lodgingLabel: "Posadas y cabañas en Colonia Tovar",
      lodgingHref: "/establecimientos?destination=colonia-tovar",
    },
  },
];
