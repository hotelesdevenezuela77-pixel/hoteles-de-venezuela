import type { GuiaEntity } from "@/types/guiaEntity";

/**
 * Registro semilla de fichas informativas y de guía para /guia/:slug.
 * Lote 1 completo (20 fichas: 01 a 20), preparado para crecer por lotes de 20 en 20
 * o sincronizarse con registros JSONB (`datos_guia`) en Supabase.
 */
export const GUIAS_ENTITIES_SEED: GuiaEntity[] = [
  // Ficha 01
  {
    id: "guia-seed-001",
    slug: "hotel-jirahara-barquisimeto",
    titulo: "Hotel Jirahara Barquisimeto",
    categoria: "Hotel de Ciudad y Convenciones",
    destino: "Barquisimeto",
    ciudad: "Barquisimeto",
    sector: "Urb. Nueva Segovia · Este de Barquisimeto",
    estado: "Lara",
    latitud: 10.0725,
    longitud: -69.2861,
    coordenadas_texto: "10.0725° N, 69.2861° O",
    status: "published",
    updated_at: "2026-12-16T00:00:00Z",
    datos_guia: {
      extracto_corto:
        "Hotel clásico de gran formato ubicado en el Este de Barquisimeto, reconocido por su ubicación estratégica frente a la zona comercial y empresarial de Nueva Segovia, ideal para viajes corporativos, eventos y estadías familiares en el estado Lara.",
      enfoque_viajero:
        "Viajeros de negocios, asistentes a congresos y familias que buscan hospedaje amplio en el Este de la ciudad con acceso rápido a restaurantes, centros comerciales y vías principales hacia Cabudare y el centro histórico.",
      servicios_confirmados: [
        "Recepción 24 horas",
        "Piscina al aire libre",
        "Salones para eventos y convenciones",
        "Estacionamiento privado",
        "Restaurante y áreas sociales",
        "Wi-Fi en áreas comunes y habitaciones",
        "Planta eléctrica de respaldo",
      ],
      contacto_directo: {
        whatsapp: "+58 414-5039208",
        telefono: "+58 (251) 710-6110",
        correo: "reservas@jiraharahotel.com.ve",
        web: "https://jiraharahotel.com.ve",
        instagram: "@jiraharahotel",
      },
      direccion_referencia:
        "Carrera 5 con Calle 6, Urbanización Nueva Segovia, Este de Barquisimeto, Estado Lara (a pocos minutos de la Av. Lara y la Av. Venezuela).",
      como_llegar:
        "Desde el Aeropuerto Internacional Jacinto Lara (BRM) se accede en aproximadamente 20 a 25 minutos en vehículo tomando la Av. Florencio Jiménez hacia el Este y conectando con la Av. Venezuela o la Av. Lara hasta Nueva Segovia. Si vienes por carretera desde Valencia o Caracas por la Autopista Centroccidental Cimarrón Andresote, sigue el acceso Este hacia Barquisimeto (Av. Lara) y desvía hacia la Urbanización Nueva Segovia.",
      notas_operativas: [
        "Confirma horarios vigentes de check-in, check-out y requisitos de garantía directamente con el departamento de reservas antes de tu llegada.",
        "En fechas de alta demanda en Lara (como la procesión de la Divina Pastora en enero o ferias regionales), conviene asegurar la estadía con antelación.",
        "Consulta directamente la disponibilidad de salones, estacionamiento para vehículos grandes y métodos de pago aceptados en recepción.",
      ],
      zona: {
        destino: "Barquisimeto",
        sector: "Nueva Segovia / Zona Este",
        resumen_entorno:
          "El Este de Barquisimeto concentra la mayor oferta gastronómica, cafés, centros comerciales, clínicas y sedes corporativas de la ciudad. Es un sector de fácil desplazamiento vehicular, bien iluminado y con conexión directa hacia la Av. Lara, la Av. Los Leones y la salida hacia Cabudare y los pueblos de montaña del estado Lara.",
      },
      sitio_cercano: {
        nombre: "Monumento Nacional Flor de Venezuela",
        relacion:
          "Ubicado a pocos minutos en vehículo por el Este de la ciudad; es uno de los íconos arquitectónicos y culturales más visitados de Barquisimeto, ideal para recorrer al final de la tarde tras la jornada laboral o familiar.",
      },
      consejos_practicos: [
        "Barquisimeto es conocida como la Ciudad de los Crepúsculos: planifica una salida entre las 5:30 p.m. y las 6:30 p.m. hacia el Este o el Monumento Manto de María para disfrutar el atardecer.",
        "Si combinas tu estadía urbana con naturaleza, desde el Este puedes organizar escapadas de un día hacia Cubiro, Sanare o el Parque Nacional Yacambú (clima de montaña).",
        "Verifica directamente por canal oficial del establecimiento si requieres traslado desde el Aeropuerto Jacinto Lara o factura fiscal corporativa.",
      ],
      reportaje_relacionado: {
        titulo: "Guía práctica de Barquisimeto y rutas de montaña en el estado Lara",
        slug_o_url: "/destinos/barquisimeto",
      },
      enlaces_sugeridos: [
        {
          titulo: "Hoteles y posadas en Barquisimeto",
          url: "/establecimientos?destination=barquisimeto",
          descripcion: "Explora más alojamientos con trato directo y 0% comisiones en el estado Lara.",
        },
        {
          titulo: "Guía regional de hoteles en Venezuela",
          url: "/hoteles-en-venezuela",
          descripcion: "Consulta alojamientos por destino, región turística y categoría.",
        },
        {
          titulo: "Escapadas de montaña: Cubiro y Sanare",
          url: "/destinos/cubiro",
          descripcion: "Conoce opciones cercanas de clima fresco a menos de hora y media de Barquisimeto.",
        },
      ],
      destino_slug: "barquisimeto",
      guia_relacionada_slug: "",
      guia_relacionada_titulo: "Ver todas las guías prácticas de Venezuela",
    },
  },

  // Ficha 02
  {
    id: "guia-seed-002",
    slug: "parque-zoologico-botanico-bararida-barquisimeto",
    titulo: "Parque Zoológico y Botánico Bararida en Barquisimeto",
    categoria: "Parque y atractivo natural",
    destino: "Barquisimeto",
    ciudad: "Barquisimeto",
    sector: "Avenida Ribereña / Norte-Centro",
    estado: "Lara",
    latitud: 10.0825,
    longitud: -69.3422,
    coordenadas_texto: "10.0825° N, 69.3422° O",
    status: "borrador",
    updated_at: "2026-12-16T00:00:00Z",
    datos_guia: {
      extracto_corto:
        "Uno de los espacios naturales y recreativos más representativos de Barquisimeto, con áreas verdes, colecciones de fauna y flora y zonas de paseo familiar en el norte de la ciudad.",
      enfoque_viajero:
        "Familias, recorridos diurnos, turismo de naturaleza urbano y visitas escolares o recreativas",
      servicios_confirmados: [
        "Áreas verdes y senderos",
        "Exhibición de fauna y flora",
        "Espacio recreativo familiar",
      ],
      contacto_directo: {
        whatsapp: "",
        telefono: "",
        correo: "",
        web: "",
        instagram: "",
      },
      direccion_referencia: "Avenida Ribereña, Barquisimeto, estado Lara",
      como_llegar:
        "Accesible en vehículo particular o transporte público desde los principales corredores viales de Barquisimeto hacia el sector norte/ribereño.",
      notas_operativas:
        "Verificar horarios vigentes de taquilla, días de apertura y recomendaciones de vestimenta fresca y protección solar antes de ir.",
      zona: {
        destino: "Barquisimeto",
        sector: "Avenida Ribereña",
        resumen_entorno:
          "Conectado a ejes viales clave de Barquisimeto, funciona como pulmón verde y punto de referencia tradicional para planes de día en la ciudad.",
      },
      sitio_cercano: {
        nombre: "Avenida Ribereña y corredores centrales de Barquisimeto",
        relacion:
          "Facilita el enlace rápido con zonas hoteleras, comerciales y gastronómicas de la ciudad.",
      },
      reportaje_relacionado: {
        titulo: "Qué ver y hacer en Barquisimeto en un fin de semana",
        slug_o_url: "/guia/barquisimeto-parques-y-rutas",
      },
      enlaces_sugeridos: [
        {
          titulo: "Qué ver y hacer en Barquisimeto: parques y rutas",
          url: "/guia/barquisimeto-parques-y-rutas",
        },
        {
          titulo: "Hotel Jirahara Barquisimeto",
          url: "/guia/hotel-jirahara-barquisimeto",
        },
      ],
      destino_slug: "barquisimeto",
    },
  },

  // Ficha 03
  {
    id: "guia-seed-003",
    slug: "las-lomas-de-cubiro-lara",
    titulo: "Las Lomas de Cubiro en Lara",
    categoria: "Destino / Ruta de montaña",
    destino: "Cubiro",
    ciudad: "Cubiro",
    sector: "Las Lomas de Cubiro",
    estado: "Lara",
    latitud: 9.7945,
    longitud: -69.5831,
    coordenadas_texto: "9.7945° N, 69.5831° O",
    status: "borrador",
    updated_at: "2026-12-16T00:00:00Z",
    datos_guia: {
      extracto_corto:
        "Corredor de altura y clima fresco en el municipio Jiménez del estado Lara, reconocido por sus lomas, neblina, paisajes agrícolas y posadas ideales para desconectar de la ciudad.",
      enfoque_viajero:
        "Escapadas de fin de semana, clima de montaña, parejas, familias y rutas fotográficas o gastronómicas",
      servicios_confirmados: [
        "Clima de montaña",
        "Miradores y paisajes naturales",
        "Oferta de posadas y gastronomía local",
      ],
      contacto_directo: {
        whatsapp: "",
        telefono: "",
        correo: "",
        web: "",
        instagram: "",
      },
      direccion_referencia:
        "Las Lomas de Cubiro, vía Cubiro, municipio Jiménez, estado Lara",
      como_llegar:
        "Se accede desde Barquisimeto / Quíbor tomando la carretera hacia Cubiro y continuando hacia el sector Las Lomas.",
      notas_operativas:
        "Llevar abrigo ligero para la tarde y noche, revisar estado de la vía y confirmar con anticipación disponibilidad de hospedaje y alimentación.",
      zona: {
        destino: "Cubiro",
        sector: "Las Lomas de Cubiro",
        resumen_entorno:
          "Entorno rural y de montaña con ritmo pausado, vistas amplias y ambiente fresco que contrasta con el calor del valle o la ciudad.",
      },
      sitio_cercano: {
        nombre: "Pueblo de Cubiro y posadas del sector",
        relacion:
          "Completa el recorrido con comida casera, productos locales y opciones de descanso en altura.",
      },
      reportaje_relacionado: {
        titulo: "Guía práctica para subir a Cubiro y Las Lomas desde Lara",
        slug_o_url: "/guia/cubiro-ruta-y-consejos",
      },
      enlaces_sugeridos: [
        {
          titulo: "Cómo ir a Cubiro y Las Lomas desde Lara: consejos prácticos",
          url: "/guia/cubiro-ruta-y-consejos",
        },
        {
          titulo: "Explorar alojamientos en Venezuela",
          url: "/establecimientos",
        },
      ],
      destino_slug: "cubiro",
    },
  },

  // Ficha 04
  {
    id: "guia-seed-004",
    slug: "aparto-posada-del-mar-tucacas-morrocoy",
    titulo: "Aparto Posada del Mar en Tucacas (Morrocoy)",
    categoria: "Posada / Apartahotel",
    destino: "Tucacas / Morrocoy",
    ciudad: "Tucacas",
    sector: "Tucacas / Eje Morrocoy",
    estado: "Falcón",
    latitud: 10.7935,
    longitud: -68.3218,
    coordenadas_texto: "10.7935° N, 68.3218° O",
    status: "borrador",
    updated_at: "2026-12-16T00:00:00Z",
    datos_guia: {
      extracto_corto:
        "Opción de hospedaje en Tucacas, puerta de entrada al Parque Nacional Morrocoy, pensada para quienes buscan base cómoda en la costa falconiana y conexión con cayos y playas.",
      enfoque_viajero:
        "Viajeros de playa, familias, grupos y escapadas hacia el Parque Nacional Morrocoy",
      servicios_confirmados: [
        "Hospedaje en Tucacas",
        "Base cercana a rutas hacia Morrocoy",
        "Trato directo",
      ],
      contacto_directo: {
        whatsapp: "+58 414-4815321",
        telefono: "+58 414-4815321",
        correo: "",
        web: "https://apartoposadadelmar.net",
        instagram: "",
      },
      direccion_referencia: "Tucacas, municipio Silva, estado Falcón",
      como_llegar:
        "Ubicada en Tucacas, sobre el corredor costero hacia el Parque Nacional Morrocoy, con acceso directo desde las vías principales hacia el litoral.",
      notas_operativas:
        "Coordinar con antelación horarios de llegada, traslados a embarcaderos o cayos y condiciones vigentes de la unidad.",
      zona: {
        destino: "Tucacas / Morrocoy",
        sector: "Tucacas",
        resumen_entorno:
          "Tucacas es el punto logístico clave para moverse entre servicios costeros, restaurantes y el acceso marítimo o terrestre hacia los cayos de Morrocoy.",
      },
      sitio_cercano: {
        nombre: "Parque Nacional Morrocoy y embarcaderos de Tucacas",
        relacion:
          "Permite organizar jornadas de playa y paseos en lancha con facilidad desde la zona.",
      },
      reportaje_relacionado: {
        titulo: "Consejos clave para organizar tu estadía en Tucacas y Morrocoy",
        slug_o_url: "/guia/tucacas-morrocoy-guia-viajero",
      },
      enlaces_sugeridos: [
        {
          titulo: "Guía práctica para viajar a Tucacas y Morrocoy",
          url: "/guia/tucacas-morrocoy-guia-viajero",
        },
        {
          titulo: "Explorar alojamientos en Venezuela",
          url: "/establecimientos",
        },
      ],
      destino_slug: "morrocoy",
    },
  },

  // Ficha 05
  {
    id: "guia-seed-005",
    slug: "barquisimeto-nueva-segovia",
    titulo: "Nueva Segovia en Barquisimeto: Guía de Zona y Consejos",
    categoria: "Guía de zona y reportaje",
    destino: "Barquisimeto",
    ciudad: "Barquisimeto",
    sector: "Urbanización Nueva Segovia y eje este",
    estado: "Lara",
    latitud: 10.062,
    longitud: -69.291,
    coordenadas_texto: "10.0620° N, 69.2910° O",
    status: "borrador",
    updated_at: "2026-12-16T00:00:00Z",
    datos_guia: {
      extracto_corto:
        "Panorama práctico de Nueva Segovia y el este de Barquisimeto: cómo moverse, qué tipo de servicios y alojamientos concentra el sector y cómo enlazarlo con el resto de la ciudad.",
      enfoque_viajero:
        "Viajeros que eligen hospedaje céntrico/este o buscan entender la distribución de zonas en Barquisimeto",
      servicios_confirmados: [
        "Guía de movilidad y sectores",
        "Referencia de hospedajes y servicios",
        "Consejos prácticos de estancia",
      ],
      contacto_directo: {
        whatsapp: "",
        telefono: "",
        correo: "",
        web: "",
        instagram: "",
      },
      direccion_referencia:
        "Urbanización Nueva Segovia, Barquisimeto, estado Lara",
      como_llegar:
        "Eje urbano bien conectado con avenidas principales de Barquisimeto y salidas hacia rutas del estado Lara.",
      notas_operativas:
        "Planificar desplazamientos considerando horas pico urbanas y confirmar disponibilidad directa con el establecimiento elegido.",
      zona: {
        destino: "Barquisimeto",
        sector: "Nueva Segovia",
        resumen_entorno:
          "Combina comercio, opciones gastronómicas y oferta hotelera con fácil acceso a puntos emblemáticos de la capital larense.",
      },
      sitio_cercano: {
        nombre: "Hotel Jirahara y corredores comerciales de Nueva Segovia",
        relacion:
          "Sirven como referencia clara de ubicación y servicios en el sector.",
      },
      reportaje_relacionado: {
        titulo: "Qué ver y hacer en Barquisimeto en un fin de semana",
        slug_o_url: "/guia/barquisimeto-parques-y-rutas",
      },
      enlaces_sugeridos: [
        {
          titulo: "Hotel Jirahara Barquisimeto",
          url: "/guia/hotel-jirahara-barquisimeto",
        },
        {
          titulo: "Qué ver y hacer en Barquisimeto: parques y rutas",
          url: "/guia/barquisimeto-parques-y-rutas",
        },
      ],
      destino_slug: "barquisimeto",
    },
  },

  // Ficha 06
  {
    id: "guia-seed-006",
    slug: "monumento-nacional-flor-de-venezuela-barquisimeto",
    titulo: "Monumento Nacional Flor de Venezuela en Barquisimeto",
    categoria: "Sitio icónico y cultural",
    destino: "Barquisimeto",
    ciudad: "Barquisimeto",
    sector: "Avenida Venezuela / Este",
    estado: "Lara",
    latitud: 10.0728,
    longitud: -69.2994,
    coordenadas_texto: "10.0728° N, 69.2994° O",
    status: "borrador",
    updated_at: "2026-12-16T00:00:00Z",
    datos_guia: {
      extracto_corto:
        "Obra arquitectónica emblemática de Barquisimeto inspirada en la flor nacional y los tepuyes, convertida en referencia cultural y de paseo al final de la tarde en la ciudad.",
      enfoque_viajero:
        "Visitantes por primera vez, fotografía arquitectónica, paseos de tarde y rutas urbanas en Barquisimeto",
      servicios_confirmados: [
        "Ícono arquitectónico y cultural",
        "Espacio exterior para recorridos y fotos",
        "Conexión directa con el este de la ciudad",
      ],
      contacto_directo: {
        whatsapp: "",
        telefono: "",
        correo: "",
        web: "",
        instagram: "",
      },
      direccion_referencia:
        "Avenida Venezuela con Avenida Hernán Garmendia, Barquisimeto, estado Lara",
      como_llegar:
        "Ubicado sobre el corredor de la Avenida Venezuela, con acceso rápido desde el centro, Nueva Segovia y el este de Barquisimeto.",
      notas_operativas:
        "Revisar previamente horarios y condiciones de acceso al recinto si deseas entrar a áreas internas o visitas guiadas; el entorno exterior es ideal al caer la tarde.",
      zona: {
        destino: "Barquisimeto",
        sector: "Avenida Venezuela / Este",
        resumen_entorno:
          "Tramo urbano dinámico y bien conectado que enlaza zonas residenciales, comerciales y vías rápidas de Barquisimeto.",
      },
      sitio_cercano: {
        nombre: "Urbanización Nueva Segovia y eje de la Avenida Lara",
        relacion:
          "Ofrecen cercanía inmediata a opciones de hospedaje, cafés y restaurantes para completar el paseo.",
      },
      reportaje_relacionado: {
        titulo: "Guía práctica de Barquisimeto y rutas de montaña en el estado Lara",
        slug_o_url: "/guia/barquisimeto-nueva-segovia",
      },
      enlaces_sugeridos: [
        {
          titulo: "Hotel Jirahara Barquisimeto",
          url: "/guia/hotel-jirahara-barquisimeto",
        },
        {
          titulo: "Nueva Segovia en Barquisimeto: guía de zona y consejos",
          url: "/guia/barquisimeto-nueva-segovia",
        },
      ],
      destino_slug: "barquisimeto",
    },
  },

  // Ficha 07
  {
    id: "guia-seed-007",
    slug: "posada-alto-viento-cubiro-lara",
    titulo: "Posada Alto Viento en Cubiro (Las Lomas), Lara",
    categoria: "Posada de montaña",
    destino: "Cubiro",
    ciudad: "Cubiro",
    sector: "Las Lomas de Cubiro",
    estado: "Lara",
    latitud: 9.7962,
    longitud: -69.5845,
    coordenadas_texto: "9.7962° N, 69.5845° O",
    status: "borrador",
    updated_at: "2026-12-16T00:00:00Z",
    datos_guia: {
      extracto_corto:
        "Alternativa de descanso en altura en el sector Las Lomas de Cubiro, pensada para quienes buscan aire fresco, tranquilidad y contacto con el entorno rural del estado Lara.",
      enfoque_viajero:
        "Parejas, familias y viajeros que buscan descanso de fin de semana en clima fresco de montaña",
      servicios_confirmados: [
        "Entorno de montaña y clima fresco",
        "Atención directa de hospedaje",
        "Ambiente tranquilo alejado del ruido urbano",
      ],
      contacto_directo: {
        whatsapp: "",
        telefono: "",
        correo: "",
        web: "",
        instagram: "",
      },
      direccion_referencia:
        "Sector Las Lomas de Cubiro, municipio Jiménez, estado Lara",
      como_llegar:
        "Se llega por carretera desde Barquisimeto / Quíbor hacia Cubiro y siguiendo el ascenso hacia Las Lomas.",
      notas_operativas:
        "Confirmar directamente disponibilidad, rutas de acceso actualizadas y recomendaciones de abrigo según la época del año.",
      zona: {
        destino: "Cubiro",
        sector: "Las Lomas de Cubiro",
        resumen_entorno:
          "Zona alta de paisaje serrano, neblina ocasional y ritmo pausado, ideal para desconectar de la rutina urbana.",
      },
      sitio_cercano: {
        nombre: "Las Lomas de Cubiro y casco de Cubiro",
        relacion:
          "Permiten combinar el descanso en posada con miradores, caminatas y cocina local de la zona.",
      },
      reportaje_relacionado: {
        titulo: "Guía práctica para subir a Cubiro y Las Lomas desde Lara",
        slug_o_url: "/guia/cubiro-ruta-y-consejos",
      },
      enlaces_sugeridos: [
        {
          titulo: "Las Lomas de Cubiro en Lara",
          url: "/guia/las-lomas-de-cubiro-lara",
        },
        {
          titulo: "Cómo ir a Cubiro y Las Lomas desde Lara: consejos prácticos",
          url: "/guia/cubiro-ruta-y-consejos",
        },
      ],
      destino_slug: "cubiro",
    },
  },

  // Ficha 08
  {
    id: "guia-seed-008",
    slug: "cubiro-ruta-y-consejos",
    titulo: "Cómo ir a Cubiro y Las Lomas desde Lara: Consejos Prácticos",
    categoria: "Guía de ruta y consejos",
    destino: "Cubiro",
    ciudad: "Cubiro",
    sector: "Corredor Quíbor — Cubiro — Las Lomas",
    estado: "Lara",
    latitud: 9.7938,
    longitud: -69.5812,
    coordenadas_texto: "9.7938° N, 69.5812° O",
    status: "borrador",
    updated_at: "2026-12-16T00:00:00Z",
    datos_guia: {
      extracto_corto:
        "Recomendaciones prácticas de traslado, clima, equipaje y planificación para viajar desde Barquisimeto hacia Cubiro y Las Lomas en el estado Lara.",
      enfoque_viajero:
        "Conductores, familias y viajeros que planifican escapadas de uno o varios días a la montaña larense",
      servicios_confirmados: [
        "Consejos de carretera y clima",
        "Orientación de estancia en altura",
        "Conexión con atractivos de Cubiro",
      ],
      contacto_directo: {
        whatsapp: "",
        telefono: "",
        correo: "",
        web: "",
        instagram: "",
      },
      direccion_referencia:
        "Ruta desde Barquisimeto / Quíbor hacia Cubiro y Las Lomas, municipio Jiménez, Lara",
      como_llegar:
        "Conviene salir con luz diurna, llevar el vehículo en buen estado mecánico y revisar niveles y combustible antes de iniciar el ascenso.",
      notas_operativas:
        "La temperatura baja notablemente al caer la tarde y puede presentarse neblina; empaca abrigo y coordina reservas con antelación.",
      zona: {
        destino: "Cubiro",
        sector: "Las Lomas de Cubiro",
        resumen_entorno:
          "Destino de montaña tradicional del estado Lara donde el paisaje y la calma son el principal atractivo.",
      },
      sitio_cercano: {
        nombre: "Las Lomas de Cubiro",
        relacion:
          "Punto clave de miradores y aire fresco para complementar el recorrido por la zona.",
      },
      reportaje_relacionado: {
        titulo: "Las Lomas de Cubiro en Lara: cómo llegar y qué saber",
        slug_o_url: "/guia/las-lomas-de-cubiro-lara",
      },
      enlaces_sugeridos: [
        {
          titulo: "Las Lomas de Cubiro en Lara",
          url: "/guia/las-lomas-de-cubiro-lara",
        },
        {
          titulo: "Posada Alto Viento en Cubiro (Las Lomas)",
          url: "/guia/posada-alto-viento-cubiro-lara",
        },
      ],
      destino_slug: "cubiro",
    },
  },

  // Ficha 09
  {
    id: "guia-seed-009",
    slug: "posada-perla-negra-tucacas-morrocoy",
    titulo: "Posada Perla Negra en Tucacas (Morrocoy)",
    categoria: "Posada",
    destino: "Tucacas / Morrocoy",
    ciudad: "Tucacas",
    sector: "Tucacas / Cerca de Plaza El Ancla",
    estado: "Falcón",
    latitud: 10.7918,
    longitud: -68.3245,
    coordenadas_texto: "10.7918° N, 68.3245° O",
    status: "borrador",
    updated_at: "2026-12-16T00:00:00Z",
    datos_guia: {
      extracto_corto:
        "Alojamiento en Tucacas, en el entorno del eje costero hacia Morrocoy, práctico como punto de partida para disfrutar de la playa, la gastronomía local y los paseos hacia los cayos.",
      enfoque_viajero:
        "Viajeros de costa, parejas y familias que visitan Tucacas y el Parque Nacional Morrocoy",
      servicios_confirmados: [
        "Hospedaje en Tucacas",
        "Ubicación práctica en el eje costero",
        "Atención directa",
      ],
      contacto_directo: {
        whatsapp: "",
        telefono: "",
        correo: "",
        web: "",
        instagram: "",
      },
      direccion_referencia:
        "Tucacas, sector cercano a Plaza El Ancla, municipio Silva, estado Falcón",
      como_llegar:
        "Ubicada en Tucacas, con acceso sencillo desde las vías de entrada al pueblo y conexión hacia los puntos de embarque a Morrocoy.",
      notas_operativas:
        "Confirmar directamente horarios de entrada/salida, condiciones de la habitación y coordinación de traslados en la zona.",
      zona: {
        destino: "Tucacas / Morrocoy",
        sector: "Tucacas",
        resumen_entorno:
          "Tucacas concentra servicios esenciales, comercios y acceso rápido al litoral y a las rutas hacia los cayos de Morrocoy.",
      },
      sitio_cercano: {
        nombre: "Plaza El Ancla y zona costera de Tucacas",
        relacion:
          "Facilita ubicar comercios, restaurantes y puntos de salida hacia las playas de la zona.",
      },
      reportaje_relacionado: {
        titulo: "Consejos clave para organizar tu estadía en Tucacas y Morrocoy",
        slug_o_url: "/guia/tucacas-morrocoy-guia-viajero",
      },
      enlaces_sugeridos: [
        {
          titulo: "Aparto Posada del Mar en Tucacas (Morrocoy)",
          url: "/guia/aparto-posada-del-mar-tucacas-morrocoy",
        },
        {
          titulo: "Guía práctica para viajar a Tucacas y Morrocoy",
          url: "/guia/tucacas-morrocoy-guia-viajero",
        },
      ],
      destino_slug: "morrocoy",
    },
  },

  // Ficha 10
  {
    id: "guia-seed-010",
    slug: "tucacas-morrocoy-guia-viajero",
    titulo: "Guía Práctica para Viajar a Tucacas y Morrocoy",
    categoria: "Guía de destino y consejos",
    destino: "Tucacas / Morrocoy",
    ciudad: "Tucacas",
    sector: "Tucacas y Parque Nacional Morrocoy",
    estado: "Falcón",
    latitud: 10.794,
    longitud: -68.32,
    coordenadas_texto: "10.7940° N, 68.3200° O",
    status: "borrador",
    updated_at: "2026-12-16T00:00:00Z",
    datos_guia: {
      extracto_corto:
        "Claves prácticas para organizar una escapada a Tucacas y Morrocoy: cómo moverse entre el pueblo y los cayos, qué prever para el sol y cómo coordinar estadías directas.",
      enfoque_viajero:
        "Viajeros que planifican días de playa, lancha o descanso costero en el estado Falcón",
      servicios_confirmados: [
        "Consejos prácticos de playa y movilidad",
        "Orientación sobre base en Tucacas",
        "Conexión con alojamientos de la zona",
      ],
      contacto_directo: {
        whatsapp: "",
        telefono: "",
        correo: "",
        web: "",
        instagram: "",
      },
      direccion_referencia:
        "Tucacas y corredor del Parque Nacional Morrocoy, estado Falcón",
      como_llegar:
        "Tucacas funciona como puerta de entrada principal por carretera hacia el eje de Morrocoy y los puntos de embarque.",
      notas_operativas:
        "Llevar protección solar, hidratación y efectivo o medios de pago acordados previamente, y verificar horarios de embarque y retorno con anticipación.",
      zona: {
        destino: "Tucacas / Morrocoy",
        sector: "Tucacas",
        resumen_entorno:
          "Destino costero de alta rotación en fines de semana y temporadas, donde planificar con tiempo marca la diferencia en traslados y alojamiento.",
      },
      sitio_cercano: {
        nombre: "Parque Nacional Morrocoy",
        relacion:
          "Principal atractivo natural del corredor para jornadas de mar y playa.",
      },
      reportaje_relacionado: {
        titulo: "Aparto Posada del Mar en Tucacas (Morrocoy)",
        slug_o_url: "/guia/aparto-posada-del-mar-tucacas-morrocoy",
      },
      enlaces_sugeridos: [
        {
          titulo: "Aparto Posada del Mar en Tucacas (Morrocoy)",
          url: "/guia/aparto-posada-del-mar-tucacas-morrocoy",
        },
        {
          titulo: "Posada Perla Negra en Tucacas (Morrocoy)",
          url: "/guia/posada-perla-negra-tucacas-morrocoy",
        },
      ],
      destino_slug: "morrocoy",
    },
  },

  // Ficha 11
  {
    id: "guia-seed-011",
    slug: "hotel-tiffany-barquisimeto",
    titulo: "Hotel Tiffany en Barquisimeto",
    categoria: "Hotel",
    destino: "Barquisimeto",
    ciudad: "Barquisimeto",
    sector: "Avenida Lara / Este de Barquisimeto",
    estado: "Lara",
    latitud: 10.0685,
    longitud: -69.2898,
    coordenadas_texto: "10.0685° N, 69.2898° O",
    status: "borrador",
    updated_at: "2026-12-16T00:00:00Z",
    datos_guia: {
      extracto_corto:
        "Hotel de perfil ejecutivo y urbano ubicado en el este de Barquisimeto, práctico para viajes de negocios, estadías cortas y movilidad rápida por el corredor comercial de la ciudad.",
      enfoque_viajero:
        "Viajeros corporativos, parejas y visitantes que priorizan ubicación estratégica en el este de Barquisimeto",
      servicios_confirmados: [
        "Perfil ejecutivo y urbano",
        "Acceso ágil a avenidas principales",
        "Base cercana a centros comerciales y restaurantes",
      ],
      contacto_directo: {
        whatsapp: "",
        telefono: "",
        correo: "",
        web: "",
        instagram: "",
      },
      direccion_referencia:
        "Avenida Lara / Sector Este, Barquisimeto, estado Lara",
      como_llegar:
        "Ubicado sobre el corredor del este de Barquisimeto, con conexión directa hacia la Av. Lara, la Av. Venezuela y zonas comerciales.",
      notas_operativas:
        "Confirmar directamente con recepción horarios vigentes de check-in/check-out, estacionamiento y métodos de pago aceptados.",
      zona: {
        destino: "Barquisimeto",
        sector: "Zona Este / Avenida Lara",
        resumen_entorno:
          "Eje dinámico con comercios, clínicas, restaurantes y fácil salida tanto al centro de Barquisimeto como a las rutas hacia Cabudare y la autopista.",
      },
      sitio_cercano: {
        nombre: "Urbanización Nueva Segovia y eje comercial del Este",
        relacion:
          "Permite resolver gastronomía, diligencias y encuentros de negocios a pocos minutos en vehículo.",
      },
      reportaje_relacionado: {
        titulo: "Nueva Segovia en Barquisimeto: guía de zona y consejos",
        slug_o_url: "/guia/barquisimeto-nueva-segovia",
      },
      enlaces_sugeridos: [
        {
          titulo: "Nueva Segovia en Barquisimeto: guía de zona y consejos",
          url: "/guia/barquisimeto-nueva-segovia",
        },
        {
          titulo: "Hotel Jirahara Barquisimeto",
          url: "/guia/hotel-jirahara-barquisimeto",
        },
      ],
      destino_slug: "barquisimeto",
    },
  },

  // Ficha 12
  {
    id: "guia-seed-012",
    slug: "the-place-hotel-barquisimeto",
    titulo: "The Place Hotel en Barquisimeto",
    categoria: "Hotel",
    destino: "Barquisimeto",
    ciudad: "Barquisimeto",
    sector: "Este de Barquisimeto",
    estado: "Lara",
    latitud: 10.0668,
    longitud: -69.2865,
    coordenadas_texto: "10.0668° N, 69.2865° O",
    status: "borrador",
    updated_at: "2026-12-16T00:00:00Z",
    datos_guia: {
      extracto_corto:
        "Opción de alojamiento moderno en el este de Barquisimeto, orientada a quienes buscan comodidad contemporánea, descanso y conexión directa con la oferta gastronómica y comercial de la ciudad.",
      enfoque_viajero:
        "Viajeros de negocios, parejas y escapadas urbanas que buscan un hotel moderno en el este de la ciudad",
      servicios_confirmados: [
        "Concepto de hospedaje moderno",
        "Ubicación en el este de Barquisimeto",
        "Entorno comercial y gastronómico cercano",
      ],
      contacto_directo: {
        whatsapp: "",
        telefono: "",
        correo: "",
        web: "",
        instagram: "",
      },
      direccion_referencia: "Sector Este, Barquisimeto, estado Lara",
      como_llegar:
        "Fácil acceso vehicular desde la Av. Lara y la Av. Venezuela, evitando el tráfico denso del casco central.",
      notas_operativas:
        "Verificar directamente con el hotel disponibilidad de habitaciones, políticas de reserva y servicios operativos vigentes antes de tu llegada.",
      zona: {
        destino: "Barquisimeto",
        sector: "Este de Barquisimeto",
        resumen_entorno:
          "Zona con ritmo activo durante el día y buena oferta de cafés, restaurantes y servicios para el viajero urbano.",
      },
      sitio_cercano: {
        nombre: "Monumento Nacional Flor de Venezuela",
        relacion:
          "Atractivo cultural de fácil acceso para sumar una parada fotográfica al final de la tarde.",
      },
      reportaje_relacionado: {
        titulo: "Monumento Nacional Flor de Venezuela en Barquisimeto",
        slug_o_url: "/guia/monumento-nacional-flor-de-venezuela-barquisimeto",
      },
      enlaces_sugeridos: [
        {
          titulo: "Nueva Segovia en Barquisimeto: guía de zona y consejos",
          url: "/guia/barquisimeto-nueva-segovia",
        },
        {
          titulo: "Monumento Nacional Flor de Venezuela en Barquisimeto",
          url: "/guia/monumento-nacional-flor-de-venezuela-barquisimeto",
        },
      ],
      destino_slug: "barquisimeto",
    },
  },

  // Ficha 13
  {
    id: "guia-seed-013",
    slug: "bosque-macuto-barquisimeto",
    titulo: "Bosque Macuto en Barquisimeto",
    categoria: "Parque y área natural",
    destino: "Barquisimeto",
    ciudad: "Barquisimeto",
    sector: "Vía Río Claro / Sur de Barquisimeto",
    estado: "Lara",
    latitud: 10.0381,
    longitud: -69.3335,
    coordenadas_texto: "10.0381° N, 69.3335° O",
    status: "borrador",
    updated_at: "2026-12-16T00:00:00Z",
    datos_guia: {
      extracto_corto:
        "Pulmón verde y reserva ecológica en el sur de Barquisimeto, valorado por su vegetación, senderos y ambiente fresco para caminatas y desconexión al aire libre sin salir lejos de la ciudad.",
      enfoque_viajero:
        "Amantes de la naturaleza, caminantes, familias y quienes buscan un plan tranquilo al aire libre",
      servicios_confirmados: [
        "Áreas verdes y caminerías",
        "Ambiente natural y fresco",
        "Espacio para paseos diurnos",
      ],
      contacto_directo: {
        whatsapp: "",
        telefono: "",
        correo: "",
        web: "",
        instagram: "",
      },
      direccion_referencia:
        "Sector Macuto, vía Río Claro, Barquisimeto, estado Lara",
      como_llegar:
        "Se accede desde Barquisimeto tomando la salida hacia el sur por la vía a Río Claro.",
      notas_operativas:
        "Llevar agua, calzado cómodo y repelente; consultar previamente horarios de acceso y condiciones del recorrido.",
      zona: {
        destino: "Barquisimeto",
        sector: "Macuto / Vía Río Claro",
        resumen_entorno:
          "Transición natural entre el área urbana de Barquisimeto y el entorno verde hacia el sur del municipio Iribarren.",
      },
      sitio_cercano: {
        nombre: "Corredor recreativo y parques de Barquisimeto",
        relacion:
          "Complementa el itinerario diurno junto con otras paradas verdes de la ciudad como el Parque Bararida.",
      },
      reportaje_relacionado: {
        titulo: "Qué ver y hacer en Barquisimeto en un fin de semana",
        slug_o_url: "/guia/barquisimeto-parques-y-rutas",
      },
      enlaces_sugeridos: [
        {
          titulo: "Parque Zoológico y Botánico Bararida en Barquisimeto",
          url: "/guia/parque-zoologico-botanico-bararida-barquisimeto",
        },
        {
          titulo: "Qué ver y hacer en Barquisimeto: parques y rutas",
          url: "/guia/barquisimeto-parques-y-rutas",
        },
      ],
      destino_slug: "barquisimeto",
    },
  },

  // Ficha 14
  {
    id: "guia-seed-014",
    slug: "parque-acuatico-mundo-de-los-ninos-barquisimeto",
    titulo: "Parque Acuático Mundo de los Niños en Barquisimeto",
    categoria: "Parque acuático y recreación",
    destino: "Barquisimeto",
    ciudad: "Barquisimeto",
    sector: "Avenida Libertador / Barquisimeto",
    estado: "Lara",
    latitud: 10.0702,
    longitud: -69.3365,
    coordenadas_texto: "10.0702° N, 69.3365° O",
    status: "borrador",
    updated_at: "2026-12-16T00:00:00Z",
    datos_guia: {
      extracto_corto:
        "Espacio recreativo familiar en Barquisimeto enfocado en actividades de agua, esparcimiento y planes de día para niños y grupos familiares.",
      enfoque_viajero:
        "Familias con niños, grupos recreativos y viajeros que buscan planes diurnos en Barquisimeto",
      servicios_confirmados: [
        "Atracciones y áreas recreativas familiares",
        "Plan de día completo",
        "Ubicación urbana accesible",
      ],
      contacto_directo: {
        whatsapp: "",
        telefono: "",
        correo: "",
        web: "",
        instagram: "",
      },
      direccion_referencia: "Barquisimeto, estado Lara",
      como_llegar:
        "Accesible desde las principales avenidas de la ciudad en vehículo particular o transporte urbano.",
      notas_operativas:
        "Confirmar directamente días de apertura, horarios de taquilla, tarifas vigentes y normas de vestimenta para áreas acuáticas antes de asistir.",
      zona: {
        destino: "Barquisimeto",
        sector: "Eje urbano central-norte",
        resumen_entorno:
          "Ubicación práctica dentro de la ciudad que permite combinar la jornada recreativa con almuerzo o regreso cómodo al hotel.",
      },
      sitio_cercano: {
        nombre: "Parque Zoológico y Botánico Bararida",
        relacion:
          "Otro punto clásico para armar un fin de semana familiar en Barquisimeto.",
      },
      reportaje_relacionado: {
        titulo: "Qué ver y hacer en Barquisimeto en un fin de semana",
        slug_o_url: "/guia/barquisimeto-parques-y-rutas",
      },
      enlaces_sugeridos: [
        {
          titulo: "Parque Zoológico y Botánico Bararida en Barquisimeto",
          url: "/guia/parque-zoologico-botanico-bararida-barquisimeto",
        },
        {
          titulo: "Qué ver y hacer en Barquisimeto: parques y rutas",
          url: "/guia/barquisimeto-parques-y-rutas",
        },
      ],
      destino_slug: "barquisimeto",
    },
  },

  // Ficha 15
  {
    id: "guia-seed-015",
    slug: "barquisimeto-parques-y-rutas",
    titulo: "Qué Ver y Hacer en Barquisimeto: Parques y Rutas",
    categoria: "Guía de destino y reportaje",
    destino: "Barquisimeto",
    ciudad: "Barquisimeto",
    sector: "Barquisimeto — Área metropolitana",
    estado: "Lara",
    latitud: 10.0678,
    longitud: -69.3474,
    coordenadas_texto: "10.0678° N, 69.3474° O",
    status: "borrador",
    updated_at: "2026-12-16T00:00:00Z",
    datos_guia: {
      extracto_corto:
        "Resumen práctico para organizar un fin de semana en Barquisimeto combinando parques, íconos culturales, atardeceres larenses y escapadas cercanas de montaña.",
      enfoque_viajero:
        "Familias, viajeros de fin de semana y visitantes que quieren aprovechar al máximo Barquisimeto y sus alrededores",
      servicios_confirmados: [
        "Itinerario sugerido por zonas",
        "Enlaces a parques y atractivos",
        "Consejos de clima y horarios",
      ],
      contacto_directo: {
        whatsapp: "",
        telefono: "",
        correo: "",
        web: "",
        instagram: "",
      },
      direccion_referencia: "Área metropolitana de Barquisimeto, estado Lara",
      como_llegar:
        "Barquisimeto cuenta con conexión carretera desde el centro y occidente del país, además del Aeropuerto Internacional Jacinto Lara.",
      notas_operativas:
        "Aprovecha las mañanas para parques y recorridos al aire libre, y el final de la tarde (5:30 p.m. a 6:30 p.m.) para miradores y paseos urbanos.",
      zona: {
        destino: "Barquisimeto",
        sector: "Corredor urbano y alrededores",
        resumen_entorno:
          "Combina servicios de gran ciudad con acceso cercano a reservas naturales y pueblos de montaña como Cubiro.",
      },
      sitio_cercano: {
        nombre: "Parque Zoológico y Botánico Bararida y Flor de Venezuela",
        relacion:
          "Dos de las paradas más representativas para armar una ruta de 1 o 2 días.",
      },
      reportaje_relacionado: {
        titulo: "Nueva Segovia en Barquisimeto: guía de zona y consejos",
        slug_o_url: "/guia/barquisimeto-nueva-segovia",
      },
      enlaces_sugeridos: [
        {
          titulo: "Parque Zoológico y Botánico Bararida en Barquisimeto",
          url: "/guia/parque-zoologico-botanico-bararida-barquisimeto",
        },
        {
          titulo: "Bosque Macuto en Barquisimeto",
          url: "/guia/bosque-macuto-barquisimeto",
        },
        {
          titulo: "Monumento Nacional Flor de Venezuela en Barquisimeto",
          url: "/guia/monumento-nacional-flor-de-venezuela-barquisimeto",
        },
        {
          titulo: "Las Lomas de Cubiro en Lara",
          url: "/guia/las-lomas-de-cubiro-lara",
        },
      ],
      destino_slug: "barquisimeto",
    },
  },

  // Ficha 16
  {
    id: "guia-seed-016",
    slug: "posada-margot-tucacas-morrocoy",
    titulo: "Posada Margot en Tucacas (Morrocoy)",
    categoria: "Posada",
    destino: "Tucacas / Morrocoy",
    ciudad: "Tucacas",
    sector: "Tucacas / Eje Morrocoy",
    estado: "Falcón",
    latitud: 10.7931,
    longitud: -68.3228,
    coordenadas_texto: "10.7931° N, 68.3228° O",
    status: "borrador",
    updated_at: "2026-12-16T00:00:00Z",
    datos_guia: {
      extracto_corto:
        "Posada en el corredor de Tucacas y Morrocoy con ambiente cercano y propuesta pensada para quienes desean combinar descanso en la costa falconiana con acceso a playas y cayos.",
      enfoque_viajero:
        "Parejas, familias y viajeros que buscan trato cercano y base práctica en Tucacas para visitar Morrocoy",
      servicios_confirmados: [
        "Hospedaje en Tucacas",
        "Atención directa",
        "Proximidad a rutas hacia Morrocoy",
      ],
      contacto_directo: {
        whatsapp: "",
        telefono: "",
        correo: "",
        web: "",
        instagram: "",
      },
      direccion_referencia: "Tucacas, municipio Silva, estado Falcón",
      como_llegar:
        "Ubicada en Tucacas, con acceso por carretera hacia el corredor turístico del Parque Nacional Morrocoy.",
      notas_operativas:
        "Confirmar directamente disponibilidad, horarios de check-in/check-out y coordinación de salidas hacia los cayos.",
      zona: {
        destino: "Tucacas / Morrocoy",
        sector: "Tucacas",
        resumen_entorno:
          "Punto estratégico del litoral falconiano que reúne servicios, gastronomía y conexión con los embarcaderos de Morrocoy.",
      },
      sitio_cercano: {
        nombre: "Parque Nacional Morrocoy",
        relacion:
          "Permite organizar jornadas de playa y paseos en lancha desde Tucacas.",
      },
      reportaje_relacionado: {
        titulo: "Guía práctica para viajar a Tucacas y Morrocoy",
        slug_o_url: "/guia/tucacas-morrocoy-guia-viajero",
      },
      enlaces_sugeridos: [
        {
          titulo: "Guía práctica para viajar a Tucacas y Morrocoy",
          url: "/guia/tucacas-morrocoy-guia-viajero",
        },
        {
          titulo: "Aparto Posada del Mar en Tucacas (Morrocoy)",
          url: "/guia/aparto-posada-del-mar-tucacas-morrocoy",
        },
      ],
      destino_slug: "morrocoy",
    },
  },

  // Ficha 17
  {
    id: "guia-seed-017",
    slug: "sun-gold-restaurant-posada-tucacas-morrocoy",
    titulo: "Sun Gold Restaurant & Posada en Tucacas (Morrocoy)",
    categoria: "Posada y restaurante",
    destino: "Tucacas / Morrocoy",
    ciudad: "Tucacas",
    sector: "Tucacas / Eje Morrocoy",
    estado: "Falcón",
    latitud: 10.7924,
    longitud: -68.3212,
    coordenadas_texto: "10.7924° N, 68.3212° O",
    status: "borrador",
    updated_at: "2026-12-16T00:00:00Z",
    datos_guia: {
      extracto_corto:
        "Alternativa que integra hospedaje y oferta gastronómica en Tucacas, práctica para viajeros que buscan comodidad en el mismo lugar tras regresar de un día de playa en Morrocoy.",
      enfoque_viajero:
        "Viajeros de playa, grupos y familias que valoran tener hospedaje y comida en el mismo entorno costero",
      servicios_confirmados: [
        "Hospedaje en Tucacas",
        "Restaurante en el establecimiento",
        "Acceso al corredor Morrocoy",
      ],
      contacto_directo: {
        whatsapp: "",
        telefono: "",
        correo: "",
        web: "",
        instagram: "",
      },
      direccion_referencia: "Tucacas, municipio Silva, estado Falcón",
      como_llegar:
        "Se accede por la carretera principal hacia Tucacas, punto de enlace habitual para quienes visitan el Parque Nacional Morrocoy.",
      notas_operativas:
        "Verificar directamente horarios de cocina, disponibilidad de habitaciones y condiciones de reserva antes de viajar.",
      zona: {
        destino: "Tucacas / Morrocoy",
        sector: "Tucacas",
        resumen_entorno:
          "Zona con movimiento constante los fines de semana y fácil acceso a embarcaderos, comercios y playas del litoral.",
      },
      sitio_cercano: {
        nombre: "Plaza El Ancla y corredor gastronómico de Tucacas",
        relacion:
          "Amplía las opciones de paseo y servicios cerca del alojamiento.",
      },
      reportaje_relacionado: {
        titulo: "Guía práctica para viajar a Tucacas y Morrocoy",
        slug_o_url: "/guia/tucacas-morrocoy-guia-viajero",
      },
      enlaces_sugeridos: [
        {
          titulo: "Guía práctica para viajar a Tucacas y Morrocoy",
          url: "/guia/tucacas-morrocoy-guia-viajero",
        },
        {
          titulo: "Posada Perla Negra en Tucacas (Morrocoy)",
          url: "/guia/posada-perla-negra-tucacas-morrocoy",
        },
      ],
      destino_slug: "morrocoy",
    },
  },

  // Ficha 18
  {
    id: "guia-seed-018",
    slug: "restaurante-oleaje-tucacas-morrocoy",
    titulo: "Restaurante Oleaje en Tucacas (Morrocoy)",
    categoria: "Restaurante",
    destino: "Tucacas / Morrocoy",
    ciudad: "Tucacas",
    sector: "Tucacas / Eje Morrocoy",
    estado: "Falcón",
    latitud: 10.7951,
    longitud: -68.3198,
    coordenadas_texto: "10.7951° N, 68.3198° O",
    status: "borrador",
    updated_at: "2026-12-16T00:00:00Z",
    datos_guia: {
      extracto_corto:
        "Parada gastronómica de ambiente playero en Tucacas, ideal para cerrar la jornada después de visitar los cayos de Morrocoy o disfrutar una comida en la costa falconiana.",
      enfoque_viajero:
        "Parejas, familias y visitantes de día que buscan opciones gastronómicas en Tucacas y Morrocoy",
      servicios_confirmados: [
        "Restaurante de ambiente costero",
        "Ubicación en Tucacas",
        "Ideal para paradas al regreso de playa",
      ],
      contacto_directo: {
        whatsapp: "",
        telefono: "",
        correo: "",
        web: "https://oleajerestaurantbeach.club",
        instagram: "",
      },
      direccion_referencia: "Tucacas, municipio Silva, estado Falcón",
      como_llegar:
        "Fácil acceso dentro del casco y eje costero de Tucacas, en la ruta habitual desde y hacia los embarcaderos de Morrocoy.",
      notas_operativas:
        "Consultar horarios de apertura, menú del día y si se recomienda reservar mesa en fines de semana o temporadas altas.",
      zona: {
        destino: "Tucacas / Morrocoy",
        sector: "Tucacas",
        resumen_entorno:
          "Ambiente relajado junto al corredor marítimo donde se concentra buena parte de la vida gastronómica local.",
      },
      sitio_cercano: {
        nombre: "Parque Nacional Morrocoy",
        relacion:
          "Combina de forma natural una mañana de playa con un almuerzo o cena en Tucacas.",
      },
      reportaje_relacionado: {
        titulo: "Guía práctica para viajar a Tucacas y Morrocoy",
        slug_o_url: "/guia/tucacas-morrocoy-guia-viajero",
      },
      enlaces_sugeridos: [
        {
          titulo: "Guía práctica para viajar a Tucacas y Morrocoy",
          url: "/guia/tucacas-morrocoy-guia-viajero",
        },
        {
          titulo: "Aparto Posada del Mar en Tucacas (Morrocoy)",
          url: "/guia/aparto-posada-del-mar-tucacas-morrocoy",
        },
      ],
      destino_slug: "morrocoy",
    },
  },

  // Ficha 19
  {
    id: "guia-seed-019",
    slug: "monumento-manto-de-maria-barquisimeto",
    titulo: "Monumento Manto de María en Barquisimeto",
    categoria: "Sitio icónico y mirador",
    destino: "Barquisimeto",
    ciudad: "Barquisimeto",
    sector: "Veragacha / Este de Barquisimeto",
    estado: "Lara",
    latitud: 10.0912,
    longitud: -69.2588,
    coordenadas_texto: "10.0912° N, 69.2588° O",
    status: "borrador",
    updated_at: "2026-12-16T00:00:00Z",
    datos_guia: {
      extracto_corto:
        "Monumento monumental dedicado a la Divina Pastora en el sector Veragacha, al este de Barquisimeto, reconocido como mirador panorámico de la ciudad y de sus atardeceres.",
      enfoque_viajero:
        "Visitantes culturales, fotografía panorámica, familias y viajeros interesados en íconos de Lara",
      servicios_confirmados: [
        "Monumento y mirador panorámico",
        "Vistas hacia Barquisimeto y el valle",
        "Parada emblemática al atardecer",
      ],
      contacto_directo: {
        whatsapp: "",
        telefono: "",
        correo: "",
        web: "",
        instagram: "",
      },
      direccion_referencia:
        "Sector Veragacha, este de Barquisimeto, estado Lara",
      como_llegar:
        "Se accede desde el este de Barquisimeto siguiendo la vialidad hacia el sector Veragacha; conviene ir en vehículo particular o traslado coordinado.",
      notas_operativas:
        "Llevar agua y protección solar si vas en horas de tarde; los atardeceres entre 5:30 p.m. y 6:30 p.m. suelen ser el momento más valorado para fotos.",
      zona: {
        destino: "Barquisimeto",
        sector: "Veragacha / Este",
        resumen_entorno:
          "Elevación cercana a la ciudad que ofrece perspectiva amplia del tejido urbano y del paisaje crepuscular larense.",
      },
      sitio_cercano: {
        nombre: "Eje Este de Barquisimeto y Nueva Segovia",
        relacion:
          "Permite regresar con rapidez a zonas de hoteles, cafés y restaurantes tras el recorrido.",
      },
      reportaje_relacionado: {
        titulo: "Qué ver y hacer en Barquisimeto: parques y rutas",
        slug_o_url: "/guia/barquisimeto-parques-y-rutas",
      },
      enlaces_sugeridos: [
        {
          titulo: "Qué ver y hacer en Barquisimeto: parques y rutas",
          url: "/guia/barquisimeto-parques-y-rutas",
        },
        {
          titulo: "Monumento Nacional Flor de Venezuela en Barquisimeto",
          url: "/guia/monumento-nacional-flor-de-venezuela-barquisimeto",
        },
      ],
      destino_slug: "barquisimeto",
    },
  },

  // Ficha 20
  {
    id: "guia-seed-020",
    slug: "ruta-barquisimeto-tucacas-morrocoy",
    titulo: "Ruta Barquisimeto a Tucacas y Morrocoy: Guía Práctica",
    categoria: "Guía de ruta y consejos",
    destino: "Barquisimeto y Tucacas / Morrocoy",
    ciudad: "Barquisimeto — Tucacas",
    sector: "Corredor Centroccidente — Costa",
    estado: "Lara / Falcón",
    latitud: 10.43,
    longitud: -68.8,
    coordenadas_texto: "10.4300° N, 68.8000° O",
    status: "borrador",
    updated_at: "2026-12-16T00:00:00Z",
    datos_guia: {
      extracto_corto:
        "Orientación práctica para enlazar en un mismo viaje el corredor urbano y de montaña de Barquisimeto (Lara) con la costa y los cayos de Tucacas y Morrocoy (Falcón).",
      enfoque_viajero:
        "Viajeros por carretera que combinan ciudad, montaña y playa en un itinerario de varios días",
      servicios_confirmados: [
        "Orientación de ruta carretera",
        "Sugerencia de paradas clave",
        "Enlace entre alojamientos de Lara y Falcón",
      ],
      contacto_directo: {
        whatsapp: "",
        telefono: "",
        correo: "",
        web: "",
        instagram: "",
      },
      direccion_referencia:
        "Corredor vial entre Barquisimeto (Lara) y Tucacas / Morrocoy (Falcón)",
      como_llegar:
        "Planificar la salida con luz diurna, revisar estado del vehículo y confirmar previamente combustible y condiciones de la vía.",
      notas_operativas:
        "Al combinar dos climas distintos (ciudad/montaña y costa), conviene llevar ropa fresca, protección solar, hidratación y reservas directas confirmadas en cada destino.",
      zona: {
        destino: "Barquisimeto y Tucacas / Morrocoy",
        sector: "Corredor Lara — Falcón",
        resumen_entorno:
          "Permite unir dos de los ejes turísticos más visitados del centroccidente: la capital larense y sus montañas con la puerta de entrada al Parque Nacional Morrocoy.",
      },
      sitio_cercano: {
        nombre: "Barquisimeto (Nueva Segovia / Cubiro) y Tucacas (Morrocoy)",
        relacion:
          "Puntos extremos del recorrido que funcionan como base de hospedaje y servicios.",
      },
      reportaje_relacionado: {
        titulo: "Guía práctica para viajar a Tucacas y Morrocoy",
        slug_o_url: "/guia/tucacas-morrocoy-guia-viajero",
      },
      enlaces_sugeridos: [
        {
          titulo: "Qué ver y hacer en Barquisimeto: parques y rutas",
          url: "/guia/barquisimeto-parques-y-rutas",
        },
        {
          titulo: "Guía práctica para viajar a Tucacas y Morrocoy",
          url: "/guia/tucacas-morrocoy-guia-viajero",
        },
        {
          titulo: "Hotel Jirahara Barquisimeto",
          url: "/guia/hotel-jirahara-barquisimeto",
        },
        {
          titulo: "Aparto Posada del Mar en Tucacas (Morrocoy)",
          url: "/guia/aparto-posada-del-mar-tucacas-morrocoy",
        },
      ],
      destino_slug: "morrocoy",
    },
  },
];
