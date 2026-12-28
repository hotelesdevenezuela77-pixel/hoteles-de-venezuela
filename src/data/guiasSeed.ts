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

  // ═══════════════════════════════════════════════════════════════
  // LOTE 2 (Fichas 21 a 40)
  // ═══════════════════════════════════════════════════════════════

  // Ficha 21
  {
    id: "guia-seed-021",
    slug: "sanare-parque-nacional-yacambu-lara",
    titulo: "Sanare y Parque Nacional Yacambú en Lara",
    categoria: "Destino y parque natural",
    destino: "Sanare",
    ciudad: "Sanare",
    sector: "Sanare / Parque Nacional Yacambú",
    estado: "Lara",
    latitud: 9.7285,
    longitud: -69.6182,
    coordenadas_texto: "9.7285° N, 69.6182° O",
    status: "borrador",
    updated_at: "2026-12-16T00:00:00Z",
    datos_guia: {
      extracto_corto:
        "Corredor de altura en el municipio Andrés Eloy Blanco del estado Lara, reconocido por su clima fresco, vegetación de montaña y conexión con el Parque Nacional Yacambú.",
      enfoque_viajero:
        "Amantes del clima fresco, senderismo, naturaleza y escapadas de fin de semana desde Barquisimeto",
      servicios_confirmados: [
        "Clima de montaña y ambiente fresco",
        "Entorno natural y boscoso",
        "Ruta de escapada desde el área metropolitana de Lara",
      ],
      contacto_directo: {
        whatsapp: "",
        telefono: "",
        correo: "",
        web: "",
        instagram: "",
      },
      direccion_referencia:
        "Sanare y acceso al Parque Nacional Yacambú, municipio Andrés Eloy Blanco, estado Lara",
      como_llegar:
        "Se accede por carretera desde Barquisimeto en dirección sur/suroeste hacia Sanare, con continuación hacia los accesos de la zona natural.",
      notas_operativas:
        "Llevar abrigo para la tarde y noche, calzado cerrado, agua y repelente; verificar condiciones de acceso y horarios antes de salir.",
      zona: {
        destino: "Sanare",
        sector: "Sanare / Yacambú",
        resumen_entorno:
          "Pueblo de montaña con identidad agrícola y frescura notable, ideal para combinar con otras rutas altas de Lara como Cubiro.",
      },
      sitio_cercano: {
        nombre: "Casco de Sanare y miradores de montaña",
        relacion:
          "Permiten completar la jornada con comida local, paseos tranquilos y vistas del entorno serrano.",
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
          titulo: "Las Lomas de Cubiro en Lara",
          url: "/guia/las-lomas-de-cubiro-lara",
        },
        {
          titulo: "Qué ver y hacer en Barquisimeto: parques y rutas",
          url: "/guia/barquisimeto-parques-y-rutas",
        },
      ],
      destino_slug: "sanare",
    },
  },

  // Ficha 22
  {
    id: "guia-seed-022",
    slug: "quibor-lara-guia-de-ruta",
    titulo: "Quíbor en Lara: Guía de Paso y Ruta hacia Cubiro",
    categoria: "Guía de destino y paso de ruta",
    destino: "Quíbor",
    ciudad: "Quíbor",
    sector: "Valle de Quíbor / Municipio Jiménez",
    estado: "Lara",
    latitud: 9.9288,
    longitud: -69.6215,
    coordenadas_texto: "9.9288° N, 69.6215° O",
    status: "borrador",
    updated_at: "2026-12-16T00:00:00Z",
    datos_guia: {
      extracto_corto:
        "Ciudad del municipio Jiménez y punto de enlace natural entre el corredor de Barquisimeto y el ascenso hacia Cubiro y Las Lomas en el estado Lara.",
      enfoque_viajero:
        "Viajeros por carretera, interés cultural y artesanal, y quienes suben hacia Cubiro desde Lara",
      servicios_confirmados: [
        "Enlace vial hacia Cubiro",
        "Tradición artesanal y alfarera del valle",
        "Servicios urbanos de paso",
      ],
      contacto_directo: {
        whatsapp: "",
        telefono: "",
        correo: "",
        web: "",
        instagram: "",
      },
      direccion_referencia: "Quíbor, municipio Jiménez, estado Lara",
      como_llegar:
        "Conectado por carretera desde Barquisimeto y desde allí enlazado hacia las vías de ascenso a Cubiro.",
      notas_operativas:
        "Útil para abastecerse, estirar las piernas o coordinar rutas hacia la zona alta antes de iniciar el tramo de montaña.",
      zona: {
        destino: "Quíbor",
        sector: "Valle de Quíbor",
        resumen_entorno:
          "Valle de clima cálido y seco en comparación con las lomas cercanas, con fuerte tradición cultural y agrícola en el estado Lara.",
      },
      sitio_cercano: {
        nombre: "Cubiro y Las Lomas de Cubiro",
        relacion:
          "Ofrecen el contraste de altura y clima fresco a pocos kilómetros de ascenso desde el valle.",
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

  // Ficha 23
  {
    id: "guia-seed-023",
    slug: "chichiriviche-corredor-costero-falcon",
    titulo: "Chichiriviche en Falcón: Cómo Llegar y Guía de Playa",
    categoria: "Guía de destino costero",
    destino: "Chichiriviche",
    ciudad: "Chichiriviche",
    sector: "Chichiriviche / Litoral de Falcón",
    estado: "Falcón",
    latitud: 10.9335,
    longitud: -68.2682,
    coordenadas_texto: "10.9335° N, 68.2682° O",
    status: "borrador",
    updated_at: "2026-12-16T00:00:00Z",
    datos_guia: {
      extracto_corto:
        "Localidad costera del estado Falcón en el entorno de Morrocoy, alternativa de playa y embarque para quienes buscan mar, cayos y ambiente de costa en el oriente falconiano.",
      enfoque_viajero:
        "Viajeros de playa, parejas, grupos y amantes de rutas costeras en Falcón",
      servicios_confirmados: [
        "Entorno costero y de playa",
        "Acceso a rutas marítimas y cayos cercanos",
        "Alternativa junto al corredor de Tucacas y Morrocoy",
      ],
      contacto_directo: {
        whatsapp: "",
        telefono: "",
        correo: "",
        web: "",
        instagram: "",
      },
      direccion_referencia:
        "Chichiriviche, municipio Monseñor Iturriza, estado Falcón",
      como_llegar:
        "Se accede por carretera siguiendo el corredor costero falconiano en conexión con el eje de Tucacas y Morrocoy.",
      notas_operativas:
        "Confirmar con antelación disponibilidad de alojamiento, condiciones de embarque y horarios de retorno para evitar contratiempos.",
      zona: {
        destino: "Chichiriviche",
        sector: "Litoral de Falcón",
        resumen_entorno:
          "Complementa el eje de Tucacas y Morrocoy con su propia dinámica de pueblo costero y salidas hacia el mar.",
      },
      sitio_cercano: {
        nombre: "Tucacas y Parque Nacional Morrocoy",
        relacion:
          "Forman parte del mismo corredor turístico costero del estado Falcón.",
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

  // Ficha 24
  {
    id: "guia-seed-024",
    slug: "como-elegir-hotel-en-barquisimeto-por-zona",
    titulo: "Dónde Hospedarse en Barquisimeto: Guía por Zonas",
    categoria: "Guía práctica y consejos",
    destino: "Barquisimeto",
    ciudad: "Barquisimeto",
    sector: "Barquisimeto — Nueva Segovia, Este y Centro",
    estado: "Lara",
    latitud: 10.0672,
    longitud: -69.295,
    coordenadas_texto: "10.0672° N, 69.2950° O",
    status: "borrador",
    updated_at: "2026-12-16T00:00:00Z",
    datos_guia: {
      extracto_corto:
        "Criterios prácticos para elegir dónde hospedarte en Barquisimeto según el motivo de tu viaje: negocios, paseo familiar, movilidad por el este o rutas hacia Cubiro y Sanare.",
      enfoque_viajero:
        "Viajeros que comparan zonas de Barquisimeto antes de reservar directamente sin intermediarios",
      servicios_confirmados: [
        "Comparativa práctica de zonas en Barquisimeto",
        "Consejos de reserva directa",
        "Conexión con fichas de hoteles y guías",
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
        "Elegir el sector según tus trayectos diarios (este/Nueva Segovia para comercios y avenidas principales, o rutas de salida hacia el sur/montaña) reduce tiempos en traslados.",
      notas_operativas:
        "Consulta siempre directamente con el alojamiento horarios de check-in/check-out, respaldo eléctrico/agua y condiciones de pago antes de confirmar.",
      zona: {
        destino: "Barquisimeto",
        sector: "Corredor Este / Nueva Segovia",
        resumen_entorno:
          "El este y Nueva Segovia concentran buena parte de la oferta hotelera, gastronómica y de servicios, con acceso ágil al resto de la ciudad.",
      },
      sitio_cercano: {
        nombre: "Hotel Jirahara y Monumento Nacional Flor de Venezuela",
        relacion:
          "Puntos de referencia claros en el eje este para orientarte al planificar tu estadía.",
      },
      reportaje_relacionado: {
        titulo: "Nueva Segovia en Barquisimeto: guía de zona y consejos",
        slug_o_url: "/guia/barquisimeto-nueva-segovia",
      },
      enlaces_sugeridos: [
        {
          titulo: "Hotel Jirahara Barquisimeto",
          url: "/guia/hotel-jirahara-barquisimeto",
        },
        {
          titulo: "Hotel Tiffany en Barquisimeto",
          url: "/guia/hotel-tiffany-barquisimeto",
        },
        {
          titulo: "The Place Hotel en Barquisimeto",
          url: "/guia/the-place-hotel-barquisimeto",
        },
        {
          titulo: "Nueva Segovia en Barquisimeto: guía de zona y consejos",
          url: "/guia/barquisimeto-nueva-segovia",
        },
      ],
      destino_slug: "barquisimeto",
    },
  },

  // Ficha 25
  {
    id: "guia-seed-025",
    slug: "escapadas-de-fin-de-semana-desde-barquisimeto",
    titulo: "Escapadas de Fin de Semana desde Barquisimeto",
    categoria: "Guía de rutas y escapadas",
    destino: "Barquisimeto y rutas cercanas",
    ciudad: "Barquisimeto",
    sector: "Rutas hacia Cubiro, Sanare y Tucacas / Morrocoy",
    estado: "Lara / Falcón",
    latitud: 10.0678,
    longitud: -69.3474,
    coordenadas_texto: "10.0678° N, 69.3474° O",
    status: "borrador",
    updated_at: "2026-12-16T00:00:00Z",
    datos_guia: {
      extracto_corto:
        "Ideas y recomendaciones prácticas para organizar escapadas de fin de semana desde Barquisimeto hacia el clima fresco de Cubiro y Sanare o hacia las playas de Tucacas y Morrocoy.",
      enfoque_viajero:
        "Parejas, familias y viajeros que usan Barquisimeto como base o punto de partida para escapadas cortas",
      servicios_confirmados: [
        "Opciones de escapada de montaña y playa",
        "Consejos de preparación según el destino",
        "Enlaces directos a guías y alojamientos",
      ],
      contacto_directo: {
        whatsapp: "",
        telefono: "",
        correo: "",
        web: "",
        instagram: "",
      },
      direccion_referencia: "Salida desde Barquisimeto, estado Lara",
      como_llegar:
        "Planifica horarios de salida y regreso con luz natural, revisa el vehículo y adapta tu equipaje según vayas a altura (Cubiro/Sanare) o costa (Tucacas/Morrocoy).",
      notas_operativas:
        "Confirma con antelación disponibilidad de posadas, traslados y horarios en temporada alta o fines de semana largos.",
      zona: {
        destino: "Barquisimeto y rutas cercanas",
        sector: "Centroccidente y litoral",
        resumen_entorno:
          "La posición de Barquisimeto facilita enlazar rutas de montaña en el mismo estado Lara con salidas hacia el litoral falconiano.",
      },
      sitio_cercano: {
        nombre: "Las Lomas de Cubiro y corredor Tucacas / Morrocoy",
        relacion:
          "Dos polos distintos (frescura de altura vs. costa y cayos) para variar el estilo de escapada.",
      },
      reportaje_relacionado: {
        titulo: "Ruta Barquisimeto a Tucacas y Morrocoy: guía práctica",
        slug_o_url: "/guia/ruta-barquisimeto-tucacas-morrocoy",
      },
      enlaces_sugeridos: [
        {
          titulo: "Las Lomas de Cubiro en Lara",
          url: "/guia/las-lomas-de-cubiro-lara",
        },
        {
          titulo: "Sanare y Parque Nacional Yacambú en Lara",
          url: "/guia/sanare-parque-nacional-yacambu-lara",
        },
        {
          titulo: "Guía práctica para viajar a Tucacas y Morrocoy",
          url: "/guia/tucacas-morrocoy-guia-viajero",
        },
        {
          titulo: "Ruta Barquisimeto a Tucacas y Morrocoy: guía práctica",
          url: "/guia/ruta-barquisimeto-tucacas-morrocoy",
        },
      ],
      destino_slug: "barquisimeto",
    },
  },

  // Ficha 26
  {
    id: "guia-seed-026",
    slug: "cabudare-lara-guia-urbana",
    titulo: "Cabudare en Lara: Ubicación, Acceso y Guía Práctica",
    categoria: "Guía de destino y zona",
    destino: "Cabudare",
    ciudad: "Cabudare",
    sector: "Municipio Palavecino / Eje Este",
    estado: "Lara",
    latitud: 10.0266,
    longitud: -69.2618,
    coordenadas_texto: "10.0266° N, 69.2618° O",
    status: "borrador",
    updated_at: "2026-12-16T00:00:00Z",
    datos_guia: {
      extracto_corto:
        "Ciudad del municipio Palavecino integrada al área metropolitana de Barquisimeto, valorada por su tranquilidad residencial, crecimiento comercial y cercanía con las rutas del este larense.",
      enfoque_viajero:
        "Familias, viajeros en vehículo propio y visitantes que buscan servicios y acceso rápido al este de Barquisimeto",
      servicios_confirmados: [
        "Acceso vial directo al este de Barquisimeto",
        "Servicios comerciales y gastronómicos",
        "Enlace hacia rutas del sur y montaña",
      ],
      contacto_directo: {
        whatsapp: "",
        telefono: "",
        correo: "",
        web: "",
        instagram: "",
      },
      direccion_referencia: "Cabudare, municipio Palavecino, estado Lara",
      como_llegar:
        "Se conecta con Barquisimeto a través del corredor vial de la Avenida Ribereña y el acceso este (Av. Lara / distribuidores hacia Palavecino).",
      notas_operativas:
        "Toma en cuenta las horas pico de traslado entre Cabudare y Barquisimeto para planificar salidas a eventos, compras o recorridos.",
      zona: {
        destino: "Cabudare",
        sector: "Palavecino / Valle del Turbio",
        resumen_entorno:
          "Combina ambiente residencial con centros comerciales, restaurantes y conexión fluida hacia el este barquisimetano y el Parque Nacional Terepaima.",
      },
      sitio_cercano: {
        nombre: "Urbanización Nueva Segovia y Parque Nacional Terepaima",
        relacion:
          "Permiten alternar fácilmente entre hotelería urbana y escapadas de naturaleza.",
      },
      reportaje_relacionado: {
        titulo: "Dónde hospedarse en Barquisimeto: guía por zonas",
        slug_o_url: "/guia/como-elegir-hotel-en-barquisimeto-por-zona",
      },
      enlaces_sugeridos: [
        {
          titulo: "Nueva Segovia en Barquisimeto: guía de zona y consejos",
          url: "/guia/barquisimeto-nueva-segovia",
        },
        {
          titulo: "Parque Nacional Terepaima en Lara",
          url: "/guia/parque-nacional-terepaima-lara",
        },
        {
          titulo: "Dónde hospedarse en Barquisimeto: guía por zonas",
          url: "/guia/como-elegir-hotel-en-barquisimeto-por-zona",
        },
      ],
      destino_slug: "barquisimeto",
    },
  },

  // Ficha 27
  {
    id: "guia-seed-027",
    slug: "parque-nacional-terepaima-lara",
    titulo: "Parque Nacional Terepaima en Lara: Cómo Llegar y Consejos",
    categoria: "Parque nacional y área natural",
    destino: "Barquisimeto / Cabudare",
    ciudad: "Cabudare / Barquisimeto",
    sector: "Sierra de Terepaima / Sur de Palavecino",
    estado: "Lara",
    latitud: 9.9583,
    longitud: -69.2667,
    coordenadas_texto: "9.9583° N, 69.2667° O",
    status: "borrador",
    updated_at: "2026-12-16T00:00:00Z",
    datos_guia: {
      extracto_corto:
        "Área natural protegida al sur de Barquisimeto y Cabudare, reconocida por sus bosques húmedos, clima más fresco en altura y rutas para caminatas y observación de naturaleza.",
      enfoque_viajero:
        "Senderistas, amantes de la naturaleza, fotografía de paisaje y escapadas diurnas desde Barquisimeto",
      servicios_confirmados: [
        "Entorno de montaña y bosque húmedo",
        "Rutas de caminata y aire libre",
        "Proximidad al área metropolitana de Lara",
      ],
      contacto_directo: {
        whatsapp: "",
        telefono: "",
        correo: "",
        web: "",
        instagram: "",
      },
      direccion_referencia:
        "Acceso sur desde Cabudare / Agua Viva hacia la Sierra de Terepaima, estado Lara",
      como_llegar:
        "Se llega por carretera desde Barquisimeto o Cabudare tomando las vías rurales hacia las zonas de acceso del parque.",
      notas_operativas:
        "Llevar calzado de agarre, hidratación, ropa cómoda y consultar previamente condiciones climáticas y permisos o recomendaciones de acceso.",
      zona: {
        destino: "Barquisimeto / Cabudare",
        sector: "Sierra de Terepaima",
        resumen_entorno:
          "Funciona como refugio verde cercano a la ciudad, con vegetación de transición y temperaturas más frescas que el valle.",
      },
      sitio_cercano: {
        nombre: "Bosque Macuto y Cabudare",
        relacion:
          "Complementan un itinerario enfocado en espacios verdes y aire libre en el estado Lara.",
      },
      reportaje_relacionado: {
        titulo: "Qué ver y hacer en Barquisimeto: parques y rutas",
        slug_o_url: "/guia/barquisimeto-parques-y-rutas",
      },
      enlaces_sugeridos: [
        {
          titulo: "Cabudare en Lara: ubicación, acceso y guía práctica",
          url: "/guia/cabudare-lara-guia-urbana",
        },
        {
          titulo: "Bosque Macuto en Barquisimeto",
          url: "/guia/bosque-macuto-barquisimeto",
        },
        {
          titulo: "Qué ver y hacer en Barquisimeto: parques y rutas",
          url: "/guia/barquisimeto-parques-y-rutas",
        },
      ],
      destino_slug: "barquisimeto",
    },
  },

  // Ficha 28
  {
    id: "guia-seed-028",
    slug: "el-tocuyo-lara-guia-historica",
    titulo: "El Tocuyo en Lara: Historia, Cómo Llegar y Guía de Visita",
    categoria: "Destino histórico y cultural",
    destino: "El Tocuyo",
    ciudad: "El Tocuyo",
    sector: "Municipio Morán / Valle del Tocuyo",
    estado: "Lara",
    latitud: 9.7869,
    longitud: -69.7931,
    coordenadas_texto: "9.7869° N, 69.7931° O",
    status: "borrador",
    updated_at: "2026-12-16T00:00:00Z",
    datos_guia: {
      extracto_corto:
        "Histórica ciudad del estado Lara ubicada en el valle del río Tocuyo, conocida como la Ciudad Madre de Venezuela por su legado colonial, tradiciones culturales y cercanía con pueblos de montaña.",
      enfoque_viajero:
        "Interés histórico, cultura tradicional, viajeros por carretera y rutas hacia el occidente y la sierra larense",
      servicios_confirmados: [
        "Patrimonio histórico y cultural",
        "Tradiciones musicales y religiosas larenses",
        "Punto de conexión hacia rutas de montaña",
      ],
      contacto_directo: {
        whatsapp: "",
        telefono: "",
        correo: "",
        web: "",
        instagram: "",
      },
      direccion_referencia: "El Tocuyo, municipio Morán, estado Lara",
      como_llegar:
        "Se accede por carretera desde Barquisimeto pasando por el eje de Quíbor en dirección suroeste hacia el valle del Tocuyo.",
      notas_operativas:
        "Planifica el recorrido en horas de mañana para caminar con comodidad por el casco urbano y prever paradas de hidratación por el clima cálido del valle.",
      zona: {
        destino: "El Tocuyo",
        sector: "Valle del Tocuyo",
        resumen_entorno:
          "Combina historia colonial, identidad cultural profunda y conexión carretera hacia otros enclaves agrícolas y de altura del estado Lara.",
      },
      sitio_cercano: {
        nombre: "Quíbor y corredor de Cubiro / Sanare",
        relacion:
          "Permiten armar una ruta cultural y de paisaje por el occidente larense.",
      },
      reportaje_relacionado: {
        titulo: "Quíbor en Lara: guía de paso y ruta hacia Cubiro",
        slug_o_url: "/guia/quibor-lara-guia-de-ruta",
      },
      enlaces_sugeridos: [
        {
          titulo: "Quíbor en Lara: guía de paso y ruta hacia Cubiro",
          url: "/guia/quibor-lara-guia-de-ruta",
        },
        {
          titulo: "Sanare y Parque Nacional Yacambú en Lara",
          url: "/guia/sanare-parque-nacional-yacambu-lara",
        },
      ],
      destino_slug: "barquisimeto",
    },
  },

  // Ficha 29
  {
    id: "guia-seed-029",
    slug: "carora-lara-zona-colonial",
    titulo: "Carora en Lara: Zona Colonial, Cómo Llegar y Qué Saber",
    categoria: "Destino histórico y cultural",
    destino: "Carora",
    ciudad: "Carora",
    sector: "Casco Colonial / Municipio Torres",
    estado: "Lara",
    latitud: 10.1725,
    longitud: -70.0819,
    coordenadas_texto: "10.1725° N, 70.0819° O",
    status: "borrador",
    updated_at: "2026-12-16T00:00:00Z",
    datos_guia: {
      extracto_corto:
        "Capital del municipio Torres en el occidente de Lara, destacada por su arquitectura colonial bien conservada, gastronomía típica y su ubicación estratégica en la ruta hacia Zulia y los Andes.",
      enfoque_viajero:
        "Amantes de la arquitectura colonial, viajeros por carretera hacia occidente y turismo cultural",
      servicios_confirmados: [
        "Casco histórico colonial",
        "Gastronomía y dulcería tradicional",
        "Eje de paso hacia occidente",
      ],
      contacto_directo: {
        whatsapp: "",
        telefono: "",
        correo: "",
        web: "",
        instagram: "",
      },
      direccion_referencia: "Carora, municipio Torres, estado Lara",
      como_llegar:
        "Ubicada sobre el eje carretero Lara-Zulia, al oeste de Barquisimeto, con acceso directo por la vía nacional.",
      notas_operativas:
        "El clima es cálido durante gran parte del día; conviene recorrer la zona colonial en la mañana o al caer la tarde y llevar hidratación.",
      zona: {
        destino: "Carora",
        sector: "Zona Colonial",
        resumen_entorno:
          "Conserva calles empedradas y casonas tradicionales que la convierten en una parada cultural distinta dentro del estado Lara.",
      },
      sitio_cercano: {
        nombre: "Casco histórico de Carora y ruta Lara-Zulia",
        relacion:
          "Ideal tanto para una visita cultural como para una parada planificada en viajes largos por carretera.",
      },
      reportaje_relacionado: {
        titulo: "Escapadas de fin de semana desde Barquisimeto",
        slug_o_url: "/guia/escapadas-de-fin-de-semana-desde-barquisimeto",
      },
      enlaces_sugeridos: [
        {
          titulo: "Escapadas de fin de semana desde Barquisimeto",
          url: "/guia/escapadas-de-fin-de-semana-desde-barquisimeto",
        },
        {
          titulo: "Qué ver y hacer en Barquisimeto: parques y rutas",
          url: "/guia/barquisimeto-parques-y-rutas",
        },
      ],
      destino_slug: "barquisimeto",
    },
  },

  // Ficha 30
  {
    id: "guia-seed-030",
    slug: "cayos-de-morrocoy-planificacion-falcon",
    titulo: "Cayos de Morrocoy en Falcón: Cómo Planificar tu Visita",
    categoria: "Guía de playa y logística",
    destino: "Tucacas / Morrocoy",
    ciudad: "Tucacas / Chichiriviche",
    sector: "Parque Nacional Morrocoy",
    estado: "Falcón",
    latitud: 10.858,
    longitud: -68.258,
    coordenadas_texto: "10.8580° N, 68.2580° O",
    status: "borrador",
    updated_at: "2026-12-16T00:00:00Z",
    datos_guia: {
      extracto_corto:
        "Orientación esencial para planificar la visita a los cayos del Parque Nacional Morrocoy desde Tucacas o Chichiriviche: horarios de salida, qué llevar y recomendaciones de cuidado del entorno.",
      enfoque_viajero:
        "Viajeros de playa, familias y grupos que organizan un día de lancha en Morrocoy",
      servicios_confirmados: [
        "Consejos de embarque y retorno",
        "Recomendaciones de equipaje de playa",
        "Orientación para elegir base en Tucacas o Chichiriviche",
      ],
      contacto_directo: {
        whatsapp: "",
        telefono: "",
        correo: "",
        web: "",
        instagram: "",
      },
      direccion_referencia:
        "Embarcaderos autorizados de Tucacas y Chichiriviche, estado Falcón",
      como_llegar:
        "Se accede por vía marítima desde los embarcaderos de Tucacas o Chichiriviche tras llegar por carretera al litoral falconiano.",
      notas_operativas:
        "Llega temprano en fines de semana y temporadas altas, confirma el horario de retorno con la embarcación y lleva de regreso todos tus desechos para cuidar el parque.",
      zona: {
        destino: "Tucacas / Morrocoy",
        sector: "Parque Nacional Morrocoy",
        resumen_entorno:
          "Conjunto de cayos de aguas claras y manglares donde una buena planificación de transporte, hidratación y sombra marca toda la diferencia.",
      },
      sitio_cercano: {
        nombre: "Tucacas y Chichiriviche",
        relacion:
          "Funcionan como bases complementarias de hospedaje, comida y salida hacia los distintos cayos.",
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
          titulo: "Chichiriviche en Falcón: cómo llegar y guía de playa",
          url: "/guia/chichiriviche-corredor-costero-falcon",
        },
        {
          titulo: "Aparto Posada del Mar en Tucacas (Morrocoy)",
          url: "/guia/aparto-posada-del-mar-tucacas-morrocoy",
        },
      ],
      destino_slug: "morrocoy",
    },
  },

  // Ficha 31
  {
    id: "guia-seed-031",
    slug: "hotel-tamanaco-caracas",
    titulo: "Hotel Tamanaco en Caracas",
    categoria: "Hotel de ciudad y convenciones",
    destino: "Caracas",
    ciudad: "Caracas",
    sector: "Las Mercedes / Este de Caracas",
    estado: "Distrito Capital",
    latitud: 10.4764,
    longitud: -66.8631,
    coordenadas_texto: "10.4764° N, 66.8631° O",
    status: "borrador",
    updated_at: "2026-12-16T00:00:00Z",
    datos_guia: {
      extracto_corto:
        "Referencia clásica de la hotelería en Caracas ubicada en la zona de Las Mercedes, orientada a viajeros de negocios, eventos corporativos y estadías con acceso rápido al este de la capital.",
      enfoque_viajero:
        "Viajeros corporativos, asistentes a convenciones y familias que buscan hospedaje amplio en el este de Caracas",
      servicios_confirmados: [
        "Ubicación en el eje Las Mercedes",
        "Perfil corporativo y de eventos",
        "Acceso a zonas comerciales y gastronómicas",
      ],
      contacto_directo: {
        whatsapp: "",
        telefono: "",
        correo: "",
        web: "",
        instagram: "",
      },
      direccion_referencia: "Final Avenida Principal de Las Mercedes, Caracas",
      como_llegar:
        "Ubicado en una zona estratégica del este de Caracas con conexión hacia la autopista Francisco Fajardo y los principales corredores empresariales.",
      notas_operativas:
        "Confirmar directamente horarios de check-in/check-out, estacionamiento y condiciones vigentes antes de tu llegada.",
      zona: {
        destino: "Caracas",
        sector: "Las Mercedes",
        resumen_entorno:
          "Sector reconocido por su oferta gastronómica, comercial y de servicios empresariales en la capital.",
      },
      sitio_cercano: {
        nombre: "Zona comercial y gastronómica de Las Mercedes",
        relacion:
          "Permite resolver reuniones, compras y cenas a pocos minutos del hotel.",
      },
      reportaje_relacionado: {
        titulo: "Guía de zonas para hospedarse en Caracas",
        slug_o_url: "/guia/caracas-zonas-y-consejos",
      },
      enlaces_sugeridos: [
        {
          titulo: "Dónde hospedarse en Caracas: guía por zonas y consejos",
          url: "/guia/caracas-zonas-y-consejos",
        },
        {
          titulo: "Lidotel Caracas en Chacao",
          url: "/guia/lidotel-caracas",
        },
      ],
      destino_slug: "caracas",
    },
  },

  // Ficha 32
  {
    id: "guia-seed-032",
    slug: "lidotel-caracas",
    titulo: "Lidotel Caracas en Chacao",
    categoria: "Hotel ejecutivo",
    destino: "Caracas",
    ciudad: "Caracas",
    sector: "Chacao / Avenida Libertador",
    estado: "Distrito Capital",
    latitud: 10.4892,
    longitud: -66.8548,
    coordenadas_texto: "10.4892° N, 66.8548° O",
    status: "borrador",
    updated_at: "2026-12-16T00:00:00Z",
    datos_guia: {
      extracto_corto:
        "Hotel de perfil ejecutivo en el municipio Chacao, con conexión práctica a comercios, restaurantes y ejes financieros del este de Caracas.",
      enfoque_viajero:
        "Viajeros de negocios, compras y estadías urbanas cortas en Caracas",
      servicios_confirmados: [
        "Perfil ejecutivo y urbano",
        "Ubicación en el municipio Chacao",
        "Acceso inmediato a oferta comercial",
      ],
      contacto_directo: {
        whatsapp: "",
        telefono: "",
        correo: "",
        web: "",
        instagram: "",
      },
      direccion_referencia: "Avenida Libertador, municipio Chacao, Caracas",
      como_llegar:
        "Fácil acceso vehicular desde la autopista y vías principales del municipio Chacao; cuenta con cercanía a transporte urbano.",
      notas_operativas:
        "Prever tiempos de traslado en horas pico en la Avenida Libertador y confirmar políticas vigentes directamente con recepción.",
      zona: {
        destino: "Caracas",
        sector: "Chacao",
        resumen_entorno:
          "Eje dinámico con bancos, oficinas, cafés y tiendas que facilita moverse por el este capitalino.",
      },
      sitio_cercano: {
        nombre: "Casco y corredores comerciales de Chacao",
        relacion:
          "Ofrecen gran variedad de servicios y gastronomía a corta distancia.",
      },
      reportaje_relacionado: {
        titulo: "Guía de zonas para hospedarse en Caracas",
        slug_o_url: "/guia/caracas-zonas-y-consejos",
      },
      enlaces_sugeridos: [
        {
          titulo: "Dónde hospedarse en Caracas: guía por zonas y consejos",
          url: "/guia/caracas-zonas-y-consejos",
        },
        {
          titulo: "Hotel Tamanaco en Caracas",
          url: "/guia/hotel-tamanaco-caracas",
        },
      ],
      destino_slug: "caracas",
    },
  },

  // Ficha 33
  {
    id: "guia-seed-033",
    slug: "hotel-humboldt-caracas-avila",
    titulo: "Hotel Humboldt en El Ávila, Caracas",
    categoria: "Hotel icónico de montaña",
    destino: "Caracas",
    ciudad: "Caracas",
    sector: "Parque Nacional Waraira Repano (El Ávila)",
    estado: "Distrito Capital",
    latitud: 10.5425,
    longitud: -66.8781,
    coordenadas_texto: "10.5425° N, 66.8781° O",
    status: "borrador",
    updated_at: "2026-12-16T00:00:00Z",
    datos_guia: {
      extracto_corto:
        "Emblema arquitectónico en la cima del Waraira Repano (El Ávila), con vistas panorámicas hacia Caracas y el litoral central en un entorno de clima frío de montaña.",
      enfoque_viajero:
        "Escapadas especiales, turismo icónico, fotografía panorámica y clima frío sobre la ciudad",
      servicios_confirmados: [
        "Ubicación en la cima del Ávila",
        "Vistas panorámicas hacia Caracas y el mar",
        "Clima frío de montaña",
      ],
      contacto_directo: {
        whatsapp: "",
        telefono: "",
        correo: "",
        web: "",
        instagram: "",
      },
      direccion_referencia: "Cima del Waraira Repano (El Ávila), Caracas",
      como_llegar:
        "El acceso principal se realiza a través del sistema de teleférico o en vehículos rústicos autorizados según operación vigente.",
      notas_operativas:
        "Llevar ropa de abrigo, calzado cómodo y confirmar con anticipación horarios de operación del transporte de ascenso y condiciones climáticas.",
      zona: {
        destino: "Caracas",
        sector: "Waraira Repano (El Ávila)",
        resumen_entorno:
          "Contraste natural único sobre la capital, con neblina frecuente, temperaturas frescas y senderos cercanos hacia Galipán.",
      },
      sitio_cercano: {
        nombre: "Teleférico de Caracas y ruta hacia Galipán",
        relacion:
          "Complementan el paseo con miradores, gastronomía local y vistas del mar Caribe.",
      },
      reportaje_relacionado: {
        titulo: "Guía de zonas para hospedarse en Caracas",
        slug_o_url: "/guia/caracas-zonas-y-consejos",
      },
      enlaces_sugeridos: [
        {
          titulo: "Dónde hospedarse en Caracas: guía por zonas y consejos",
          url: "/guia/caracas-zonas-y-consejos",
        },
        {
          titulo: "Hotel Tamanaco en Caracas",
          url: "/guia/hotel-tamanaco-caracas",
        },
      ],
      destino_slug: "caracas",
    },
  },

  // Ficha 34
  {
    id: "guia-seed-034",
    slug: "caracas-zonas-y-consejos",
    titulo: "Dónde Hospedarse en Caracas: Guía por Zonas y Consejos",
    categoria: "Guía de zona y reportaje",
    destino: "Caracas",
    ciudad: "Caracas",
    sector: "Chacao, Las Mercedes y El Ávila",
    estado: "Distrito Capital",
    latitud: 10.488,
    longitud: -66.859,
    coordenadas_texto: "10.4880° N, 66.8590° O",
    status: "borrador",
    updated_at: "2026-12-16T00:00:00Z",
    datos_guia: {
      extracto_corto:
        "Resumen práctico para orientarte al elegir hospedaje en Caracas según tu motivo de viaje: negocios en Chacao, gastronomía en Las Mercedes o escapada de altura en El Ávila.",
      enfoque_viajero:
        "Viajeros de negocios, turistas nacionales y visitantes que planifican su estadía en la capital",
      servicios_confirmados: [
        "Orientación práctica por zonas",
        "Consejos de movilidad urbana",
        "Enlace a fichas de hoteles icónicos",
      ],
      contacto_directo: {
        whatsapp: "",
        telefono: "",
        correo: "",
        web: "",
        instagram: "",
      },
      direccion_referencia:
        "Área Metropolitana de Caracas, Distrito Capital / Miranda",
      como_llegar:
        "Caracas se conecta por autopistas con el resto del país y cuenta con el Aeropuerto Internacional de Maiquetía en el litoral cercano.",
      notas_operativas:
        "Planifica tus traslados fuera de las horas pico de la mañana y final de la tarde, y coordina directamente con el hotel opciones de estacionamiento o traslado.",
      zona: {
        destino: "Caracas",
        sector: "Corredor Este / Waraira Repano",
        resumen_entorno:
          "El este capitalino concentra gran parte de la hotelería ejecutiva y vida comercial, mientras El Ávila ofrece un escape natural inmediato.",
      },
      sitio_cercano: {
        nombre: "Las Mercedes, Chacao y Parque Nacional Waraira Repano",
        relacion:
          "Tres puntos clave que resumen la oferta urbana, gastronómica y natural de Caracas.",
      },
      reportaje_relacionado: {
        titulo: "Hotel Tamanaco en Caracas: ubicación y guía práctica",
        slug_o_url: "/guia/hotel-tamanaco-caracas",
      },
      enlaces_sugeridos: [
        {
          titulo: "Hotel Tamanaco en Caracas",
          url: "/guia/hotel-tamanaco-caracas",
        },
        {
          titulo: "Lidotel Caracas en Chacao",
          url: "/guia/lidotel-caracas",
        },
        {
          titulo: "Hotel Humboldt en El Ávila, Caracas",
          url: "/guia/hotel-humboldt-caracas-avila",
        },
      ],
      destino_slug: "caracas",
    },
  },

  // Ficha 35
  {
    id: "guia-seed-035",
    slug: "marriott-maracay-golf-resort",
    titulo: "Marriott Maracay Golf Resort",
    categoria: "Hotel y resort",
    destino: "Maracay",
    ciudad: "Maracay",
    sector: "Las Delicias / Norte de Maracay",
    estado: "Aragua",
    latitud: 10.2785,
    longitud: -67.5732,
    coordenadas_texto: "10.2785° N, 67.5732° O",
    status: "borrador",
    updated_at: "2026-12-16T00:00:00Z",
    datos_guia: {
      extracto_corto:
        "Hotel y resort de gran formato en la zona de Las Delicias en Maracay, rodeado de áreas verdes y campo de golf, ideal para eventos, viajes corporativos y descanso en el estado Aragua.",
      enfoque_viajero:
        "Viajeros de negocios, asistentes a eventos, familias y escapadas de descanso en el centro del país",
      servicios_confirmados: [
        "Entorno de áreas verdes y golf",
        "Ubicación en Las Delicias, Maracay",
        "Perfil para eventos y estadías familiares",
      ],
      contacto_directo: {
        whatsapp: "",
        telefono: "",
        correo: "",
        web: "",
        instagram: "",
      },
      direccion_referencia: "Avenida Las Delicias, Maracay, estado Aragua",
      como_llegar:
        "Acceso desde la Autopista Regional del Centro tomando la salida hacia Maracay y siguiendo por la Avenida Las Delicias hacia el norte.",
      notas_operativas:
        "Confirmar directamente con el hotel horarios de check-in/check-out, acceso a instalaciones recreativas y políticas vigentes.",
      zona: {
        destino: "Maracay",
        sector: "Las Delicias",
        resumen_entorno:
          "Zona arborizada y de clima algo más fresco al pie de la montaña, puerta de entrada hacia la ruta de Choroní y Bahía de Cata.",
      },
      sitio_cercano: {
        nombre: "Avenida Las Delicias y vía hacia el Parque Nacional Henri Pittier",
        relacion:
          "Permite combinar una estadía de hotel con paseos hacia la montaña o la costa aragüeña.",
      },
      reportaje_relacionado: {
        titulo: "Guía práctica de destinos y rutas en Venezuela",
        slug_o_url: "/guia/ruta-barquisimeto-tucacas-morrocoy",
      },
      enlaces_sugeridos: [
        {
          titulo: "Dónde hospedarse en Caracas: guía por zonas y consejos",
          url: "/guia/caracas-zonas-y-consejos",
        },
        {
          titulo: "Ruta Barquisimeto a Tucacas y Morrocoy: guía práctica",
          url: "/guia/ruta-barquisimeto-tucacas-morrocoy",
        },
      ],
      destino_slug: "maracay",
    },
  },

  // Ficha 36
  {
    id: "guia-seed-036",
    slug: "choroni-puerto-colombia-aragua",
    titulo: "Choroní y Puerto Colombia en Aragua: Cómo Llegar y Guía",
    categoria: "Destino costero y colonial",
    destino: "Choroní / Puerto Colombia",
    ciudad: "Choroní",
    sector: "Puerto Colombia / Parque Nacional Henri Pittier",
    estado: "Aragua",
    latitud: 10.4918,
    longitud: -67.6065,
    coordenadas_texto: "10.4918° N, 67.6065° O",
    status: "borrador",
    updated_at: "2026-12-16T00:00:00Z",
    datos_guia: {
      extracto_corto:
        "Pueblo costero y colonial en el estado Aragua al que se llega atravesando el Parque Nacional Henri Pittier, reconocido por su arquitectura tradicional, tambor costero y playas cercanas como Playa Grande.",
      enfoque_viajero:
        "Viajeros de playa, escapadas de fin de semana, cultura costera y rutas de naturaleza y montaña",
      servicios_confirmados: [
        "Ambiente colonial y costero",
        "Acceso por carretera de montaña",
        "Proximidad a playas del litoral aragüeño",
      ],
      contacto_directo: {
        whatsapp: "",
        telefono: "",
        correo: "",
        web: "",
        instagram: "",
      },
      direccion_referencia:
        "Choroní y Puerto Colombia, municipio Girardot, estado Aragua",
      como_llegar:
        "Se accede desde Maracay tomando la carretera de montaña que cruza el Parque Nacional Henri Pittier hasta descender a la costa.",
      notas_operativas:
        "Conviene subir y bajar con luz diurna, revisar frenos antes de la vía de montaña y confirmar con antelación disponibilidad de posadas en fines de semana largos.",
      zona: {
        destino: "Choroní / Puerto Colombia",
        sector: "Litoral de Aragua",
        resumen_entorno:
          "Combina casas coloniales, río, vegetación tropical y acceso directo al mar Caribe en un ambiente relajado.",
      },
      sitio_cercano: {
        nombre: "Playa Grande y el Parque Nacional Henri Pittier",
        relacion:
          "Permiten unir selva nublada, ruta panorámica y playa en un solo viaje.",
      },
      reportaje_relacionado: {
        titulo: "Marriott Maracay Golf Resort: ubicación y guía práctica",
        slug_o_url: "/guia/marriott-maracay-golf-resort",
      },
      enlaces_sugeridos: [
        {
          titulo: "Marriott Maracay Golf Resort",
          url: "/guia/marriott-maracay-golf-resort",
        },
        {
          titulo: "Bahía de Cata en Aragua: cómo llegar y consejos de viaje",
          url: "/guia/bahia-de-cata-aragua",
        },
      ],
      destino_slug: "choroni",
    },
  },

  // Ficha 37
  {
    id: "guia-seed-037",
    slug: "bahia-de-cata-aragua",
    titulo: "Bahía de Cata en Aragua: Cómo Llegar y Consejos de Viaje",
    categoria: "Playa y destino costero",
    destino: "Ocumare de la Costa / Bahía de Cata",
    ciudad: "Ocumare de la Costa",
    sector: "Bahía de Cata / Ocumare de la Costa",
    estado: "Aragua",
    latitud: 10.4836,
    longitud: -67.7375,
    coordenadas_texto: "10.4836° N, 67.7375° O",
    status: "borrador",
    updated_at: "2026-12-16T00:00:00Z",
    datos_guia: {
      extracto_corto:
        "Amplia ensenada en el litoral del estado Aragua, cerca de Ocumare de la Costa, valorada por sus aguas, palmeras y acceso por la ruta escénica de montaña desde Maracay.",
      enfoque_viajero:
        "Familias, viajeros de playa y grupos que planifican escapadas desde el centro del país",
      servicios_confirmados: [
        "Playa amplia y entorno costero",
        "Acceso por Ocumare de la Costa",
        "Opción de estadía en el corredor litoral",
      ],
      contacto_directo: {
        whatsapp: "",
        telefono: "",
        correo: "",
        web: "",
        instagram: "",
      },
      direccion_referencia:
        "Bahía de Cata, vía Ocumare de la Costa, estado Aragua",
      como_llegar:
        "Se llega desde Maracay siguiendo la carretera hacia Ocumare de la Costa a través del Parque Nacional Henri Pittier.",
      notas_operativas:
        "Llevar hidratación y protección solar, manejar con precaución en curvas de montaña y salir temprano en temporadas de alta afluencia.",
      zona: {
        destino: "Ocumare de la Costa / Bahía de Cata",
        sector: "Litoral de Aragua",
        resumen_entorno:
          "Alternativa clásica del centro del país para disfrutar de playa de mar abierto y ambiente relajado.",
      },
      sitio_cercano: {
        nombre: "Ocumare de la Costa y Choroní",
        relacion:
          "Dos polos del mismo litoral aragüeño para variar de playa y estilo de pueblo costero.",
      },
      reportaje_relacionado: {
        titulo: "Choroní y Puerto Colombia en Aragua: cómo llegar y guía",
        slug_o_url: "/guia/choroni-puerto-colombia-aragua",
      },
      enlaces_sugeridos: [
        {
          titulo: "Choroní y Puerto Colombia en Aragua: cómo llegar y guía",
          url: "/guia/choroni-puerto-colombia-aragua",
        },
        {
          titulo: "Marriott Maracay Golf Resort",
          url: "/guia/marriott-maracay-golf-resort",
        },
      ],
      destino_slug: "bahia-de-cata",
    },
  },

  // Ficha 38
  {
    id: "guia-seed-038",
    slug: "colonia-tovar-aragua-guia-de-montana",
    titulo: "Colonia Tovar en Aragua: Cómo Llegar, Clima y Guía",
    categoria: "Destino de montaña",
    destino: "Colonia Tovar",
    ciudad: "Colonia Tovar",
    sector: "Municipio Tovar / Cordillera de la Costa",
    estado: "Aragua",
    latitud: 10.4083,
    longitud: -67.2875,
    coordenadas_texto: "10.4083° N, 67.2875° O",
    status: "borrador",
    updated_at: "2026-12-16T00:00:00Z",
    datos_guia: {
      extracto_corto:
        "Pueblo de montaña en el estado Aragua famoso por su clima frío, arquitectura de inspiración alemana, gastronomía típica y cultivos de altura en la Cordillera de la Costa.",
      enfoque_viajero:
        "Parejas, familias y viajeros que buscan clima fresco, gastronomía y escapadas cortas desde Caracas o Maracay",
      servicios_confirmados: [
        "Clima frío de montaña",
        "Gastronomía y productos locales de altura",
        "Ambiente pintoresco y tranquilo",
      ],
      contacto_directo: {
        whatsapp: "",
        telefono: "",
        correo: "",
        web: "",
        instagram: "",
      },
      direccion_referencia: "Colonia Tovar, municipio Tovar, estado Aragua",
      como_llegar:
        "Se puede acceder por carretera desde Caracas (vía El Junquito) o desde el estado Aragua (vía La Victoria), revisando siempre el estado de la ruta antes de salir.",
      notas_operativas:
        "Empaca abrigo para la tarde y noche, conduce con calma por las curvas de montaña y reserva alojamiento con antelación si viajas en fin de semana.",
      zona: {
        destino: "Colonia Tovar",
        sector: "Cordillera de la Costa",
        resumen_entorno:
          "Escapada clásica de clima fresco donde el paseo gastronómico, los miradores y la neblina de tarde son parte de la experiencia.",
      },
      sitio_cercano: {
        nombre: "Casco central de la Colonia Tovar y miradores",
        relacion:
          "Concentran cafés, artesanía, dulces y vistas hacia el entorno montañoso.",
      },
      reportaje_relacionado: {
        titulo: "Dónde hospedarse en Caracas: guía por zonas y consejos",
        slug_o_url: "/guia/caracas-zonas-y-consejos",
      },
      enlaces_sugeridos: [
        {
          titulo: "Dónde hospedarse en Caracas: guía por zonas y consejos",
          url: "/guia/caracas-zonas-y-consejos",
        },
        {
          titulo: "Marriott Maracay Golf Resort",
          url: "/guia/marriott-maracay-golf-resort",
        },
      ],
      destino_slug: "colonia-tovar",
    },
  },

  // Ficha 39
  {
    id: "guia-seed-039",
    slug: "valencia-carabobo-guia-de-zonas",
    titulo: "Valencia en Carabobo: Guía de Zonas y Consejos de Viaje",
    categoria: "Guía de ciudad y zonas",
    destino: "Valencia",
    ciudad: "Valencia",
    sector: "Norte de Valencia / Eje El Viñedo y Naguanagua",
    estado: "Carabobo",
    latitud: 10.2145,
    longitud: -68.0085,
    coordenadas_texto: "10.2145° N, 68.0085° O",
    status: "borrador",
    updated_at: "2026-12-16T00:00:00Z",
    datos_guia: {
      extracto_corto:
        "Panorama práctico de Valencia y su eje norte (El Viñedo, Prebo y Naguanagua), pensado para viajeros corporativos y de paso que conectan el centro del país con la costa y occidente.",
      enfoque_viajero:
        "Viajeros de negocios, compras y conexiones carreteras entre Caracas, Maracay, Barquisimeto y Morrocoy",
      servicios_confirmados: [
        "Eje empresarial y comercial",
        "Conexión vial estratégica del centro del país",
        "Oferta gastronómica y hotelera en la zona norte",
      ],
      contacto_directo: {
        whatsapp: "",
        telefono: "",
        correo: "",
        web: "",
        instagram: "",
      },
      direccion_referencia: "Zona Norte de Valencia, estado Carabobo",
      como_llegar:
        "Ubicada sobre la Autopista Regional del Centro, con salida hacia occidente (Lara/Yaracuy) y hacia la costa (Puerto Cabello / Morrocoy).",
      notas_operativas:
        "Elegir hospedaje en la zona norte facilita el acceso a restaurantes, comercios y salidas rápidas hacia la autopista.",
      zona: {
        destino: "Valencia",
        sector: "Zona Norte / El Viñedo",
        resumen_entorno:
          "Reúne buena parte de la vida comercial, financiera y gastronómica de la capital carabobeña.",
      },
      sitio_cercano: {
        nombre: "El Viñedo, Prebo y Naguanagua",
        relacion:
          "Principales sectores de referencia para hoteles, cafés y diligencias en Valencia.",
      },
      reportaje_relacionado: {
        titulo: "Ruta Barquisimeto a Tucacas y Morrocoy: guía práctica",
        slug_o_url: "/guia/ruta-barquisimeto-tucacas-morrocoy",
      },
      enlaces_sugeridos: [
        {
          titulo: "Ruta Barquisimeto a Tucacas y Morrocoy: guía práctica",
          url: "/guia/ruta-barquisimeto-tucacas-morrocoy",
        },
        {
          titulo: "Marriott Maracay Golf Resort",
          url: "/guia/marriott-maracay-golf-resort",
        },
      ],
      destino_slug: "valencia",
    },
  },

  // Ficha 40
  {
    id: "guia-seed-040",
    slug: "medanos-de-coro-falcon-guia",
    titulo: "Médanos de Coro en Falcón: Cómo Llegar y Mejores Horarios",
    categoria: "Parque nacional y atractivo natural",
    destino: "Coro / Paraguaná",
    ciudad: "Coro",
    sector: "Istmo de los Médanos / Coro",
    estado: "Falcón",
    latitud: 11.4395,
    longitud: -69.6715,
    coordenadas_texto: "11.4395° N, 69.6715° O",
    status: "borrador",
    updated_at: "2026-12-16T00:00:00Z",
    datos_guia: {
      extracto_corto:
        "Paisaje emblemático de dunas doradas en el estado Falcón, justo en el corredor que une la ciudad histórica de Coro con la Península de Paraguaná.",
      enfoque_viajero:
        "Amantes de la fotografía, familias, viajeros culturales y rutas por el estado Falcón",
      servicios_confirmados: [
        "Paisaje de dunas y parque nacional",
        "Acceso inmediato desde Coro",
        "Parada icónica rumbo a Paraguaná",
      ],
      contacto_directo: {
        whatsapp: "",
        telefono: "",
        correo: "",
        web: "",
        instagram: "",
      },
      direccion_referencia:
        "Vía Coro — Punto Fijo, Parque Nacional Médanos de Coro, estado Falcón",
      como_llegar:
        "Se accede directamente desde las afueras de Santa Ana de Coro por la carretera que conduce hacia la Península de Paraguaná.",
      notas_operativas:
        "Visitar temprano en la mañana o al caer la tarde para evitar el calor fuerte; llevar agua, gafas de sol y protección para la piel.",
      zona: {
        destino: "Coro / Paraguaná",
        sector: "Médanos de Coro",
        resumen_entorno:
          "Combina uno de los paisajes desérticos más conocidos de Venezuela con la cercanía al casco colonial de Coro.",
      },
      sitio_cercano: {
        nombre: "Casco histórico de Coro y ruta hacia Paraguaná",
        relacion:
          "Permiten completar un recorrido variado de historia, paisaje y costa en Falcón.",
      },
      reportaje_relacionado: {
        titulo: "Chichiriviche en Falcón: cómo llegar y guía de playa",
        slug_o_url: "/guia/chichiriviche-corredor-costero-falcon",
      },
      enlaces_sugeridos: [
        {
          titulo: "Chichiriviche en Falcón: cómo llegar y guía de playa",
          url: "/guia/chichiriviche-corredor-costero-falcon",
        },
        {
          titulo: "Guía práctica para viajar a Tucacas y Morrocoy",
          url: "/guia/tucacas-morrocoy-guia-viajero",
        },
      ],
      destino_slug: "medanos-de-coro",
    },
  },

  // ═══════════════════════════════════════════════════════════════
  // LOTE 3 (Fichas 41 a 60)
  // ═══════════════════════════════════════════════════════════════

  // Ficha 41
  {
    id: "guia-seed-041",
    slug: "merida-sierra-nevada-guia-de-viaje",
    titulo: "Mérida y Sierra Nevada: Cómo Llegar, Clima y Guía",
    categoria: "Destino de montaña y andes",
    destino: "Mérida",
    ciudad: "Mérida",
    sector: "Casco Central / Sierra Nevada y corredor andino",
    estado: "Mérida",
    latitud: 8.5897,
    longitud: -71.1561,
    coordenadas_texto: "8.5897° N, 71.1561° O",
    status: "borrador",
    updated_at: "2026-12-16T00:00:00Z",
    datos_guia: {
      extracto_corto:
        "Ciudad universitaria y puerta de entrada a los Andes venezolanos, reconocida por su clima fresco a frío, paisajes de montaña y cercanía con rutas hacia la Sierra Nevada y pueblos andinos.",
      enfoque_viajero:
        "Viajeros de montaña, clima frío, familias, parejas y rutas por los Andes venezolanos",
      servicios_confirmados: [
        "Clima de montaña y altura",
        "Base urbana con acceso a rutas andinas",
        "Ambiente universitario y cultural",
      ],
      contacto_directo: {
        whatsapp: "",
        telefono: "",
        correo: "",
        web: "",
        instagram: "",
      },
      direccion_referencia: "Ciudad de Mérida, estado Mérida",
      como_llegar:
        "Se accede por carretera desde el occidente y centro del país a través de los corredores viales hacia los Andes merideños.",
      notas_operativas:
        "Llevar ropa de abrigo en capas, hidratación y protector solar de altura; planificar desplazamientos de carretera con luz natural y verificar condiciones climáticas y de la vía.",
      zona: {
        destino: "Mérida",
        sector: "Corredor Andino de Mérida",
        resumen_entorno:
          "Combina servicios urbanos, plazas y cafés con paisajes de montaña, miradores y rutas hacia páramos y pueblos cercanos.",
      },
      sitio_cercano: {
        nombre: "Casco central de Mérida y rutas hacia la Sierra Nevada",
        relacion:
          "Permiten alternar paseos urbanos con vistas de montaña y escapadas hacia zonas de mayor altura.",
      },
      reportaje_relacionado: {
        titulo: "Escapadas de fin de semana desde Barquisimeto",
        slug_o_url: "/guia/escapadas-de-fin-de-semana-desde-barquisimeto",
      },
      enlaces_sugeridos: [
        {
          titulo: "Escapadas de fin de semana desde Barquisimeto",
          url: "/guia/escapadas-de-fin-de-semana-desde-barquisimeto",
        },
        {
          titulo: "Sanare y Parque Nacional Yacambú en Lara",
          url: "/guia/sanare-parque-nacional-yacambu-lara",
        },
      ],
      destino_slug: "merida",
    },
  },

  // Ficha 42
  {
    id: "guia-seed-042",
    slug: "isla-de-margarita-nueva-esparta-guia",
    titulo: "Isla de Margarita en Nueva Esparta: Guía de Playa y Viaje",
    categoria: "Destino insular y playas",
    destino: "Isla de Margarita",
    ciudad: "Porlamar / Pampatar",
    sector: "Corredor costero y comercial de Margarita",
    estado: "Nueva Esparta",
    latitud: 10.9578,
    longitud: -63.8697,
    coordenadas_texto: "10.9578° N, 63.8697° O",
    status: "borrador",
    updated_at: "2026-12-16T00:00:00Z",
    datos_guia: {
      extracto_corto:
        "Principal destino insular de Venezuela en el estado Nueva Esparta, reconocido por su variedad de playas, ambiente costero, oferta comercial y opciones de hospedaje para vacaciones.",
      enfoque_viajero:
        "Familias, parejas, viajeros de playa y escapadas vacacionales en el Caribe venezolano",
      servicios_confirmados: [
        "Variedad de playas y zonas costeras",
        "Oferta comercial y gastronómica insular",
        "Opciones de hoteles, posadas y resorts",
      ],
      contacto_directo: {
        whatsapp: "",
        telefono: "",
        correo: "",
        web: "",
        instagram: "",
      },
      direccion_referencia: "Isla de Margarita, estado Nueva Esparta",
      como_llegar:
        "Se accede principalmente por vía aérea hacia el Aeropuerto Internacional del Caribe General en Jefe Santiago Mariño o por vía marítima desde el oriente del país.",
      notas_operativas:
        "Confirmar con antelación itinerarios de vuelo o ferry, traslados en la isla, protección solar e hidratación para jornadas de playa.",
      zona: {
        destino: "Isla de Margarita",
        sector: "Porlamar / Pampatar / Litoral insular",
        resumen_entorno:
          "Reúne sectores de playa, bahías tranquilas, zonas de compras y vida gastronómica repartidos a lo largo de la isla.",
      },
      sitio_cercano: {
        nombre: "Eje Porlamar — Pampatar y playas de la isla",
        relacion:
          "Facilitan combinar comercio, restaurantes y días de mar durante la estadía.",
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
          titulo: "Cayos de Morrocoy en Falcón: cómo planificar tu visita",
          url: "/guia/cayos-de-morrocoy-planificacion-falcon",
        },
      ],
      destino_slug: "isla-de-margarita",
    },
  },

  // Ficha 43
  {
    id: "guia-seed-043",
    slug: "maracaibo-zulia-guia-de-viaje",
    titulo: "Maracaibo en Zulia: Cómo Llegar, Clima y Guía Práctica",
    categoria: "Guía de ciudad y destino",
    destino: "Maracaibo",
    ciudad: "Maracaibo",
    sector: "Corredor urbano y lacustre de Maracaibo",
    estado: "Zulia",
    latitud: 10.6427,
    longitud: -71.6125,
    coordenadas_texto: "10.6427° N, 71.6125° O",
    status: "borrador",
    updated_at: "2026-12-16T00:00:00Z",
    datos_guia: {
      extracto_corto:
        "Capital del estado Zulia a orillas del Lago de Maracaibo, destacada por su identidad cultural, gastronomía regional y actividad comercial en el occidente del país.",
      enfoque_viajero:
        "Viajeros de negocios, turismo cultural y gastronómico, y conexiones por carretera o vía aérea hacia el occidente",
      servicios_confirmados: [
        "Identidad cultural y gastronomía zuliana",
        "Centro urbano y comercial del occidente",
        "Conexión carretera desde Lara y Falcón",
      ],
      contacto_directo: {
        whatsapp: "",
        telefono: "",
        correo: "",
        web: "",
        instagram: "",
      },
      direccion_referencia: "Maracaibo, estado Zulia",
      como_llegar:
        "Se conecta por carretera desde el estado Lara (vía Carora y el eje Lara-Zulia) y por vía aérea a través del Aeropuerto Internacional La Chinita.",
      notas_operativas:
        "El clima es cálido durante gran parte del año; lleva ropa ligera, mantente hidratado y planifica los traslados con anticipación.",
      zona: {
        destino: "Maracaibo",
        sector: "Área Metropolitana de Maracaibo",
        resumen_entorno:
          "Ciudad de fuerte carácter regional, con oferta gastronómica propia, comercio activo y cercanía al entorno del lago.",
      },
      sitio_cercano: {
        nombre: "Corredor comercial y gastronómico de Maracaibo",
        relacion:
          "Concentra servicios, restaurantes y puntos de referencia para estadías de trabajo o visita.",
      },
      reportaje_relacionado: {
        titulo: "Carora en Lara: zona colonial, cómo llegar y qué saber",
        slug_o_url: "/guia/carora-lara-zona-colonial",
      },
      enlaces_sugeridos: [
        {
          titulo: "Carora en Lara: zona colonial, cómo llegar y qué saber",
          url: "/guia/carora-lara-zona-colonial",
        },
        {
          titulo: "Médanos de Coro en Falcón: cómo llegar y mejores horarios",
          url: "/guia/medanos-de-coro-falcon-guia",
        },
      ],
      destino_slug: "maracaibo",
    },
  },

  // Ficha 44
  {
    id: "guia-seed-044",
    slug: "puerto-la-cruz-lecheria-anzoategui-guia",
    titulo: "Puerto La Cruz y Lechería en Anzoátegui: Guía de Viaje",
    categoria: "Destino costero y marinas",
    destino: "Puerto La Cruz / Lechería",
    ciudad: "Puerto La Cruz / Lechería",
    sector: "Litoral central de Anzoátegui",
    estado: "Anzoátegui",
    latitud: 10.2138,
    longitud: -64.6328,
    coordenadas_texto: "10.2138° N, 64.6328° O",
    status: "borrador",
    updated_at: "2026-12-16T00:00:00Z",
    datos_guia: {
      extracto_corto:
        "Conurbación costera del estado Anzoátegui en el oriente venezolano, reconocida por su entorno de playa, marinas, paseos costeros y conexión hacia islas y parques cercanos.",
      enfoque_viajero:
        "Viajeros de costa, familias, paseos en embarcación y escapadas en el oriente del país",
      servicios_confirmados: [
        "Entorno costero y zonas de marina",
        "Oferta de hospedaje y gastronomía",
        "Conexión con rutas marítimas del oriente",
      ],
      contacto_directo: {
        whatsapp: "",
        telefono: "",
        correo: "",
        web: "",
        instagram: "",
      },
      direccion_referencia: "Puerto La Cruz y Lechería, estado Anzoátegui",
      como_llegar:
        "Se accede por carretera a través de la Troncal 9 / vías costeras orientales o por vía aérea hacia el Aeropuerto General José Antonio Anzoátegui en Barcelona.",
      notas_operativas:
        "Llevar protección solar e hidratación, y verificar con antelación horarios de embarque, traslados y disponibilidad de alojamiento.",
      zona: {
        destino: "Puerto La Cruz / Lechería",
        sector: "Litoral de Anzoátegui",
        resumen_entorno:
          "Combina zonas residenciales y de marina en Lechería con la actividad portuaria, comercial y de playa en Puerto La Cruz.",
      },
      sitio_cercano: {
        nombre: "Borde costero y embarcaderos del oriente anzoatiguense",
        relacion:
          "Facilitan organizar días de playa y recorridos náuticos.",
      },
      reportaje_relacionado: {
        titulo: "Isla de Margarita en Nueva Esparta: guía de playa y viaje",
        slug_o_url: "/guia/isla-de-margarita-nueva-esparta-guia",
      },
      enlaces_sugeridos: [
        {
          titulo: "Isla de Margarita en Nueva Esparta: guía de playa y viaje",
          url: "/guia/isla-de-margarita-nueva-esparta-guia",
        },
        {
          titulo: "Bahía de Cata en Aragua: cómo llegar y consejos de viaje",
          url: "/guia/bahia-de-cata-aragua",
        },
      ],
      destino_slug: "puerto-la-cruz",
    },
  },

  // Ficha 45
  {
    id: "guia-seed-045",
    slug: "canaima-parque-nacional-bolivar-guia",
    titulo: "Parque Nacional Canaima en Bolívar: Cómo Llegar y Guía",
    categoria: "Destino natural y expedición",
    destino: "Canaima",
    ciudad: "Canaima",
    sector: "Parque Nacional Canaima / Gran Sabana",
    estado: "Bolívar",
    latitud: 6.2356,
    longitud: -62.8528,
    coordenadas_texto: "6.2356° N, 62.8528° O",
    status: "borrador",
    updated_at: "2026-12-16T00:00:00Z",
    datos_guia: {
      extracto_corto:
        "Uno de los entornos naturales más emblemáticos de Venezuela en el estado Bolívar, caracterizado por sus tepuyes, lagunas, saltos de agua y experiencias de aventura y naturaleza.",
      enfoque_viajero:
        "Viajeros de naturaleza, fotografía de paisaje, aventura y experiencias icónicas de Venezuela",
      servicios_confirmados: [
        "Entorno de tepuyes y selva",
        "Rutas de excursión y navegación fluvial",
        "Experiencias de naturaleza de alto valor paisajístico",
      ],
      contacto_directo: {
        whatsapp: "",
        telefono: "",
        correo: "",
        web: "",
        instagram: "",
      },
      direccion_referencia: "Parque Nacional Canaima, estado Bolívar",
      como_llegar:
        "El acceso habitual se realiza mediante vuelos regionales autorizados hacia la pista de Canaima, con coordinación previa de paquetes o alojamiento.",
      notas_operativas:
        "Llevar ropa ligera de secado rápido, calzado antideslizante para humedad/rocas, repelente, protector solar e impermeable; coordinar todo con antelación.",
      zona: {
        destino: "Canaima",
        sector: "Parque Nacional Canaima",
        resumen_entorno:
          "Entorno natural protegido donde el clima tropical, las lagunas y la presencia de los tepuyes definen el ritmo del viaje.",
      },
      sitio_cercano: {
        nombre: "Laguna de Canaima y rutas hacia la Gran Sabana",
        relacion:
          "Amplían el recorrido por el sur venezolano para quienes buscan paisajes de gran escala.",
      },
      reportaje_relacionado: {
        titulo: "Escapadas de fin de semana desde Barquisimeto",
        slug_o_url: "/guia/escapadas-de-fin-de-semana-desde-barquisimeto",
      },
      enlaces_sugeridos: [
        {
          titulo: "Escapadas de fin de semana desde Barquisimeto",
          url: "/guia/escapadas-de-fin-de-semana-desde-barquisimeto",
        },
        {
          titulo: "Mérida y Sierra Nevada: cómo llegar, clima y guía",
          url: "/guia/merida-sierra-nevada-guia-de-viaje",
        },
      ],
      destino_slug: "canaima",
    },
  },

  // Ficha 46
  {
    id: "guia-seed-046",
    slug: "archipielago-los-roques-guia-de-viaje",
    titulo: "Los Roques en Venezuela: Cómo Llegar, Consejos y Guía",
    categoria: "Destino insular y parque nacional",
    destino: "Los Roques",
    ciudad: "Gran Roque",
    sector: "Parque Nacional Archipiélago de Los Roques",
    estado: "Dependencias Federales",
    latitud: 11.9467,
    longitud: -66.6789,
    coordenadas_texto: "11.9467° N, 66.6789° O",
    status: "borrador",
    updated_at: "2026-12-16T00:00:00Z",
    datos_guia: {
      extracto_corto:
        "Conjunto de cayos e islas de aguas turquesas en el Caribe venezolano, reconocido como uno de los principales parques nacionales marinos del país, con base operativa en Gran Roque.",
      enfoque_viajero:
        "Parejas, viajeros de playa, snorkel, buceo y escapadas insulares de descanso",
      servicios_confirmados: [
        "Parque nacional marino",
        "Base de posadas en Gran Roque",
        "Excursiones diarias en lancha hacia los cayos",
      ],
      contacto_directo: {
        whatsapp: "",
        telefono: "",
        correo: "",
        web: "",
        instagram: "",
      },
      direccion_referencia:
        "Gran Roque, Parque Nacional Archipiélago de Los Roques",
      como_llegar:
        "El acceso principal se realiza por vía aérea en vuelos autorizados hacia la pista de Gran Roque.",
      notas_operativas:
        "Llevar protector solar biodegradable, hidratación, ropa ligera y efectivo o medios de pago acordados previamente; confirmar con antelación tasas de ingreso al parque y traslados a los cayos.",
      zona: {
        destino: "Los Roques",
        sector: "Gran Roque / Cayos",
        resumen_entorno:
          "Pueblo costero de calles de arena en Gran Roque desde donde parten las embarcaciones hacia cayos de aguas cristalinas.",
      },
      sitio_cercano: {
        nombre: "Cayos del Parque Nacional Los Roques",
        relacion:
          "Constituyen el atractivo principal para jornadas de playa, snorkel y descanso frente al mar.",
      },
      reportaje_relacionado: {
        titulo: "Isla de Margarita en Nueva Esparta: guía de playa y viaje",
        slug_o_url: "/guia/isla-de-margarita-nueva-esparta-guia",
      },
      enlaces_sugeridos: [
        {
          titulo: "Isla de Margarita en Nueva Esparta: guía de playa y viaje",
          url: "/guia/isla-de-margarita-nueva-esparta-guia",
        },
        {
          titulo: "Parque Nacional Canaima en Bolívar: cómo llegar y guía",
          url: "/guia/canaima-parque-nacional-bolivar-guia",
        },
      ],
      destino_slug: "los-roques",
    },
  },

  // Ficha 47
  {
    id: "guia-seed-047",
    slug: "parque-nacional-mochima-sucre-anzoategui",
    titulo: "Parque Nacional Mochima: Cómo Llegar y Guía de Playas",
    categoria: "Parque nacional y playas",
    destino: "Mochima",
    ciudad: "Mochima / Santa Fe",
    sector: "Corredor costero Puerto La Cruz — Cumaná",
    estado: "Sucre / Anzoátegui",
    latitud: 10.3542,
    longitud: -64.3569,
    coordenadas_texto: "10.3542° N, 64.3569° O",
    status: "borrador",
    updated_at: "2026-12-16T00:00:00Z",
    datos_guia: {
      extracto_corto:
        "Corredor marino-costero compartido entre Sucre y Anzoátegui, famoso por sus bahías, islas cercanas, paseos en lancha y paisajes donde la montaña cae hacia el mar Caribe.",
      enfoque_viajero:
        "Viajeros de playa, familias, grupos y rutas por el oriente venezolano",
      servicios_confirmados: [
        "Bahías e islas de parque nacional",
        "Salidas en lancha desde embarcaderos locales",
        "Conexión carretera entre Puerto La Cruz y Cumaná",
      ],
      contacto_directo: {
        whatsapp: "",
        telefono: "",
        correo: "",
        web: "",
        instagram: "",
      },
      direccion_referencia:
        "Pueblo de Mochima y accesos costeros entre Puerto La Cruz y Cumaná",
      como_llegar:
        "Se llega por la carretera costera oriental (Troncal 9), desviando hacia el pueblo de Mochima o embarcaderos cercanos.",
      notas_operativas:
        "Salir temprano para aprovechar la mañana en las playas, llevar agua y protección solar, y coordinar el regreso con la embarcación antes de partir.",
      zona: {
        destino: "Mochima",
        sector: "Eje costero Sucre — Anzoátegui",
        resumen_entorno:
          "Ideal para combinar una base urbana en Puerto La Cruz o Lechería con días de navegación y playa en el parque.",
      },
      sitio_cercano: {
        nombre: "Puerto La Cruz y Lechería",
        relacion:
          "Ofrecen infraestructura hotelera, marinas y servicios complementarios a corta distancia.",
      },
      reportaje_relacionado: {
        titulo: "Puerto La Cruz y Lechería en Anzoátegui: guía de viaje",
        slug_o_url: "/guia/puerto-la-cruz-lecheria-anzoategui-guia",
      },
      enlaces_sugeridos: [
        {
          titulo: "Puerto La Cruz y Lechería en Anzoátegui: guía de viaje",
          url: "/guia/puerto-la-cruz-lecheria-anzoategui-guia",
        },
        {
          titulo: "Isla de Margarita en Nueva Esparta: guía de playa y viaje",
          url: "/guia/isla-de-margarita-nueva-esparta-guia",
        },
      ],
      destino_slug: "mochima",
    },
  },

  // Ficha 48
  {
    id: "guia-seed-048",
    slug: "caripe-cueva-del-guacharo-monagas",
    titulo: "Caripe y Cueva del Guácharo en Monagas: Guía de Viaje",
    categoria: "Destino de montaña y monumento natural",
    destino: "Caripe",
    ciudad: "Caripe",
    sector: "Valle de Caripe / Parque Nacional El Guácharo",
    estado: "Monagas",
    latitud: 10.1722,
    longitud: -63.5042,
    coordenadas_texto: "10.1722° N, 63.5042° O",
    status: "borrador",
    updated_at: "2026-12-16T00:00:00Z",
    datos_guia: {
      extracto_corto:
        "Localidad de clima fresco en el norte del estado Monagas, conocida como el Jardín de Oriente y hogar del Monumento Natural Cueva del Guácharo.",
      enfoque_viajero:
        "Familias, amantes de la naturaleza, turismo ecológico y escapadas de montaña en el oriente del país",
      servicios_confirmados: [
        "Clima fresco de montaña",
        "Acceso al Monumento Natural Cueva del Guácharo",
        "Entorno agrícola y tranquilo",
      ],
      contacto_directo: {
        whatsapp: "",
        telefono: "",
        correo: "",
        web: "",
        instagram: "",
      },
      direccion_referencia: "Caripe, municipio Caripe, estado Monagas",
      como_llegar:
        "Se accede por carretera desde Maturín o desde el eje costero de Sucre hacia la zona montañosa del norte de Monagas.",
      notas_operativas:
        "Llevar calzado cerrado antideslizante para recorrer la cueva, abrigo ligero para la tarde y verificar horarios de visitas guiadas antes de asistir.",
      zona: {
        destino: "Caripe",
        sector: "Valle de Caripe",
        resumen_entorno:
          "Alternativa de frescura y verde en el oriente venezolano que contrasta con el calor de los llanos y la costa.",
      },
      sitio_cercano: {
        nombre: "Monumento Natural Alejandro de Humboldt (Cueva del Guácharo)",
        relacion:
          "Es el principal atractivo natural de la zona y una parada clásica para visitantes.",
      },
      reportaje_relacionado: {
        titulo: "Parque Nacional Mochima: cómo llegar y guía de playas",
        slug_o_url: "/guia/parque-nacional-mochima-sucre-anzoategui",
      },
      enlaces_sugeridos: [
        {
          titulo: "Parque Nacional Mochima: cómo llegar y guía de playas",
          url: "/guia/parque-nacional-mochima-sucre-anzoategui",
        },
        {
          titulo: "Parque Nacional Canaima en Bolívar: cómo llegar y guía",
          url: "/guia/canaima-parque-nacional-bolivar-guia",
        },
      ],
      destino_slug: "caripe",
    },
  },

  // Ficha 49
  {
    id: "guia-seed-049",
    slug: "punto-fijo-peninsula-de-paraguana-falcon",
    titulo: "Punto Fijo y Península de Paraguaná en Falcón: Guía",
    categoria: "Destino costero y comercial",
    destino: "Punto Fijo / Paraguaná",
    ciudad: "Punto Fijo",
    sector: "Península de Paraguaná / Falcón",
    estado: "Falcón",
    latitud: 11.6956,
    longitud: -70.1996,
    coordenadas_texto: "11.6956° N, 70.1996° O",
    status: "borrador",
    updated_at: "2026-12-16T00:00:00Z",
    datos_guia: {
      extracto_corto:
        "Centro urbano de la Península de Paraguaná en el estado Falcón, punto de enlace hacia playas de mar abierto, pueblos costeros y el Cabo San Román.",
      enfoque_viajero:
        "Viajeros por carretera en Falcón, compras, playas de viento y rutas fotográficas",
      servicios_confirmados: [
        "Servicios urbanos y comerciales en la península",
        "Acceso hacia playas y rutas costeras",
        "Conexión carretera desde Coro",
      ],
      contacto_directo: {
        whatsapp: "",
        telefono: "",
        correo: "",
        web: "",
        instagram: "",
      },
      direccion_referencia:
        "Punto Fijo, Península de Paraguaná, estado Falcón",
      como_llegar:
        "Se accede desde Santa Ana de Coro cruzando el istmo del Parque Nacional Médanos de Coro por la vía nacional hacia la península.",
      notas_operativas:
        "Prever protección solar, hidratación y ropa ligera por el clima seco y ventoso; revisar el vehículo antes de recorrer tramos hacia el norte de la península.",
      zona: {
        destino: "Punto Fijo / Paraguaná",
        sector: "Península de Paraguaná",
        resumen_entorno:
          "Reúne actividad comercial, hotelería de ciudad y salida hacia playas de gran extensión y atardeceres despejados.",
      },
      sitio_cercano: {
        nombre: "Parque Nacional Médanos de Coro",
        relacion:
          "Marca la entrada obligatoria por tierra hacia la Península de Paraguaná.",
      },
      reportaje_relacionado: {
        titulo: "Médanos de Coro en Falcón: cómo llegar y mejores horarios",
        slug_o_url: "/guia/medanos-de-coro-falcon-guia",
      },
      enlaces_sugeridos: [
        {
          titulo: "Médanos de Coro en Falcón: cómo llegar y mejores horarios",
          url: "/guia/medanos-de-coro-falcon-guia",
        },
        {
          titulo: "Chichiriviche en Falcón: cómo llegar y guía de playa",
          url: "/guia/chichiriviche-corredor-costero-falcon",
        },
      ],
      destino_slug: "punto-fijo",
    },
  },

  // Ficha 50
  {
    id: "guia-seed-050",
    slug: "la-guaira-litoral-central-guia",
    titulo: "La Guaira y Litoral Central: Playas, Acceso y Guía",
    categoria: "Destino costero y tránsito aéreo",
    destino: "La Guaira",
    ciudad: "La Guaira / Macuto / Caraballeda",
    sector: "Litoral Central",
    estado: "La Guaira",
    latitud: 10.6003,
    longitud: -66.9331,
    coordenadas_texto: "10.6003° N, 66.9331° O",
    status: "borrador",
    updated_at: "2026-12-16T00:00:00Z",
    datos_guia: {
      extracto_corto:
        "Corredor costero más cercano a Caracas y sede del principal aeropuerto internacional del país, con opciones de playa, paseo marítimo y hospedaje de tránsito o fin de semana.",
      enfoque_viajero:
        "Viajeros en tránsito aéreo, escapadas rápidas de playa desde Caracas y familias",
      servicios_confirmados: [
        "Proximidad al Aeropuerto Internacional de Maiquetía",
        "Corredor de playas y clubes en Macuto y Caraballeda",
        "Conexión directa con Caracas por autopista",
      ],
      contacto_directo: {
        whatsapp: "",
        telefono: "",
        correo: "",
        web: "",
        instagram: "",
      },
      direccion_referencia:
        "Litoral Central (Maiquetía, La Guaira, Macuto y Caraballeda), estado La Guaira",
      como_llegar:
        "Se conecta directamente con Caracas a través de la autopista Caracas — La Guaira.",
      notas_operativas:
        "Calcular tiempos de traslado con margen si vas al aeropuerto, especialmente en fines de semana o feriados con mayor movimiento playero.",
      zona: {
        destino: "La Guaira",
        sector: "Litoral Central",
        resumen_entorno:
          "Franja costera al pie del Waraira Repano que combina vida de playa, puerto, casco histórico y logística aeroportuaria.",
      },
      sitio_cercano: {
        nombre: "Caracas y Parque Nacional Waraira Repano",
        relacion:
          "A menos de una hora por autopista, permiten combinar ciudad y mar en el mismo viaje.",
      },
      reportaje_relacionado: {
        titulo: "Dónde hospedarse en Caracas: guía por zonas y consejos",
        slug_o_url: "/guia/caracas-zonas-y-consejos",
      },
      enlaces_sugeridos: [
        {
          titulo: "Dónde hospedarse en Caracas: guía por zonas y consejos",
          url: "/guia/caracas-zonas-y-consejos",
        },
        {
          titulo: "Hotel Humboldt en El Ávila, Caracas",
          url: "/guia/hotel-humboldt-caracas-avila",
        },
      ],
      destino_slug: "la-guaira",
    },
  },

  // Ficha 51
  {
    id: "guia-seed-051",
    slug: "apure-llanos-venezolanos-guia",
    titulo: "Apure y Los Llanos Venezolanos: Guía de Viaje y Consejos",
    categoria: "Destino de llanos y naturaleza",
    destino: "Apure / Los Llanos",
    ciudad: "San Fernando de Apure / Elorza",
    sector: "Llanos de Apure",
    estado: "Apure",
    latitud: 7.8878,
    longitud: -67.4724,
    coordenadas_texto: "7.8878° N, 67.4724° O",
    status: "borrador",
    updated_at: "2026-12-16T00:00:00Z",
    datos_guia: {
      extracto_corto:
        "Región emblemática de los llanos venezolanos, conocida por sus sabanas abiertas, ríos, avistamiento de fauna, atardeceres extensos y tradición cultural y musical.",
      enfoque_viajero:
        "Amantes de la naturaleza, fotografía de fauna, cultura llanera y rutas de aventura terrestre",
      servicios_confirmados: [
        "Paisajes de sabana y ríos llaneros",
        "Avistamiento de fauna silvestre",
        "Tradición cultural y gastronomía regional",
      ],
      contacto_directo: {
        whatsapp: "",
        telefono: "",
        correo: "",
        web: "",
        instagram: "",
      },
      direccion_referencia:
        "San Fernando de Apure y rutas llaneras, estado Apure",
      como_llegar:
        "Se accede por carretera desde el centro del país (Guárico / Aragua) o desde el occidente llanero.",
      notas_operativas:
        "Llevar ropa ligera de manga larga para el sol y los insectos, repelente, sombrero y abundante hidratación; confirmar condiciones de la vía según la temporada de lluvias o sequía.",
      zona: {
        destino: "Apure / Los Llanos",
        sector: "Llanos Occidentales y Centrales",
        resumen_entorno:
          "Combina cultura criolla, faenas de campo y biodiversidad en un paisaje completamente distinto al de costa o montaña.",
      },
      sitio_cercano: {
        nombre: "Río Apure y hatos/rutas ecoturísticas del estado",
        relacion:
          "Ofrecen oportunidades para recorridos de observación y descanso en la sabana.",
      },
      reportaje_relacionado: {
        titulo: "Escapadas de fin de semana desde Barquisimeto",
        slug_o_url: "/guia/escapadas-de-fin-de-semana-desde-barquisimeto",
      },
      enlaces_sugeridos: [
        {
          titulo: "Escapadas de fin de semana desde Barquisimeto",
          url: "/guia/escapadas-de-fin-de-semana-desde-barquisimeto",
        },
        {
          titulo: "Parque Nacional Canaima en Bolívar: cómo llegar y guía",
          url: "/guia/canaima-parque-nacional-bolivar-guia",
        },
      ],
      destino_slug: "apure",
    },
  },

  // Ficha 52
  {
    id: "guia-seed-052",
    slug: "gran-sabana-bolivar-guia-de-ruta",
    titulo: "Gran Sabana en Bolívar: Ruta, Cómo Llegar y Consejos",
    categoria: "Ruta de naturaleza y aventura",
    destino: "Gran Sabana",
    ciudad: "Santa Elena de Uairén",
    sector: "Gran Sabana / Parque Nacional Canaima",
    estado: "Bolívar",
    latitud: 4.6023,
    longitud: -61.1103,
    coordenadas_texto: "4.6023° N, 61.1103° O",
    status: "borrador",
    updated_at: "2026-12-16T00:00:00Z",
    datos_guia: {
      extracto_corto:
        "Corredor de sabanas elevadas, saltos de agua y tepuyes en el sureste de Bolívar, con Santa Elena de Uairén como punto de abastecimiento y base logística.",
      enfoque_viajero:
        "Viajeros por carretera, campistas, fotografía de paisaje y expediciones hacia los tepuyes",
      servicios_confirmados: [
        "Acceso por la Troncal 10",
        "Cascadas, quebradas y miradores de altura",
        "Base urbana de servicios en Santa Elena de Uairén",
      ],
      contacto_directo: {
        whatsapp: "",
        telefono: "",
        correo: "",
        web: "",
        instagram: "",
      },
      direccion_referencia:
        "Troncal 10, sector Gran Sabana — Santa Elena de Uairén, estado Bolívar",
      como_llegar:
        "Se accede por carretera siguiendo la Troncal 10 desde Ciudad Guayana / Upata hacia el sur del estado Bolívar.",
      notas_operativas:
        "Llevar ropa para clima variable (sol intenso de día y fresco en la noche), impermeable, calzado de agarre y planificar combustible y provisiones antes de avanzar por los tramos más largos.",
      zona: {
        destino: "Gran Sabana",
        sector: "Santa Elena de Uairén / Troncal 10",
        resumen_entorno:
          "Paisaje único de mesetas y ríos que requiere buena planificación logística para disfrutar sus paradas naturales con seguridad.",
      },
      sitio_cercano: {
        nombre: "Parque Nacional Canaima",
        relacion:
          "Comparten el mismo sistema de tepuyes y patrimonio natural del sur de Venezuela.",
      },
      reportaje_relacionado: {
        titulo: "Parque Nacional Canaima en Bolívar: cómo llegar y guía",
        slug_o_url: "/guia/canaima-parque-nacional-bolivar-guia",
      },
      enlaces_sugeridos: [
        {
          titulo: "Parque Nacional Canaima en Bolívar: cómo llegar y guía",
          url: "/guia/canaima-parque-nacional-bolivar-guia",
        },
        {
          titulo: "Apure y Los Llanos venezolanos: guía de viaje y consejos",
          url: "/guia/apure-llanos-venezolanos-guia",
        },
      ],
      destino_slug: "canaima",
    },
  },

  // Ficha 53
  {
    id: "guia-seed-053",
    slug: "puerto-cabello-carabobo-guia",
    titulo: "Puerto Cabello en Carabobo: Historia, Playas y Guía",
    categoria: "Destino costero e histórico",
    destino: "Puerto Cabello",
    ciudad: "Puerto Cabello",
    sector: "Casco Colonial / Malecón y litoral",
    estado: "Carabobo",
    latitud: 10.4731,
    longitud: -68.0125,
    coordenadas_texto: "10.4731° N, 68.0125° O",
    status: "borrador",
    updated_at: "2026-12-16T00:00:00Z",
    datos_guia: {
      extracto_corto:
        "Ciudad portuaria e histórica de Carabobo que combina su casco colonial, el Malecón y cercanía con playas del litoral central-occidental, justo en la ruta hacia Morrocoy.",
      enfoque_viajero:
        "Familias, viajeros de historia y costa, y quienes enlazan Valencia con Tucacas / Morrocoy",
      servicios_confirmados: [
        "Casco histórico y Malecón",
        "Acceso cercano a playas de la costa carabobeña",
        "Eje de paso hacia el litoral falconiano",
      ],
      contacto_directo: {
        whatsapp: "",
        telefono: "",
        correo: "",
        web: "",
        instagram: "",
      },
      direccion_referencia: "Puerto Cabello, estado Carabobo",
      como_llegar:
        "Se conecta con Valencia por la autopista Valencia — Puerto Cabello y desde allí continúa hacia el oeste rumbo a Morón y Tucacas.",
      notas_operativas:
        "Llevar hidratación y protección solar para el recorrido costero; conviene visitar el casco histórico y el Malecón al caer la tarde.",
      zona: {
        destino: "Puerto Cabello",
        sector: "Litoral de Carabobo",
        resumen_entorno:
          "Funciona como bisagra histórica y costera entre Valencia y el corredor turístico de Tucacas y Morrocoy.",
      },
      sitio_cercano: {
        nombre: "Valencia y Tucacas / Morrocoy",
        relacion:
          "Permiten unir ciudad, historia portuaria y playas de cayos en una misma ruta.",
      },
      reportaje_relacionado: {
        titulo: "Valencia en Carabobo: guía de zonas y consejos de viaje",
        slug_o_url: "/guia/valencia-carabobo-guia-de-zonas",
      },
      enlaces_sugeridos: [
        {
          titulo: "Valencia en Carabobo: guía de zonas y consejos de viaje",
          url: "/guia/valencia-carabobo-guia-de-zonas",
        },
        {
          titulo: "Guía práctica para viajar a Tucacas y Morrocoy",
          url: "/guia/tucacas-morrocoy-guia-viajero",
        },
      ],
      destino_slug: "valencia",
    },
  },

  // Ficha 54
  {
    id: "guia-seed-054",
    slug: "cumana-sucre-guia-de-viaje",
    titulo: "Cumaná en Sucre: Historia, Cómo Llegar y Guía Práctica",
    categoria: "Destino histórico y costero",
    destino: "Cumaná",
    ciudad: "Cumaná",
    sector: "Casco histórico / Litoral de Sucre",
    estado: "Sucre",
    latitud: 10.4539,
    longitud: -64.1826,
    coordenadas_texto: "10.4539° N, 64.1826° O",
    status: "borrador",
    updated_at: "2026-12-16T00:00:00Z",
    datos_guia: {
      extracto_corto:
        "Capital del estado Sucre y una de las ciudades más antiguas del continente, ubicada en el litoral oriental como enlace hacia Mochima y las penínsulas de Araya y Paria.",
      enfoque_viajero:
        "Interés histórico, cultura oriental, viajeros por carretera y conexión hacia playas de Sucre",
      servicios_confirmados: [
        "Patrimonio histórico y cultural",
        "Acceso a rutas costeras de Sucre",
        "Enlace inmediato con Mochima",
      ],
      contacto_directo: {
        whatsapp: "",
        telefono: "",
        correo: "",
        web: "",
        instagram: "",
      },
      direccion_referencia: "Cumaná, estado Sucre",
      como_llegar:
        "Conectada por la carretera costera oriental (Troncal 9) desde Puerto La Cruz / Anzoátegui hacia el estado Sucre.",
      notas_operativas:
        "Planificar recorridos históricos en la mañana o al final de la tarde por el clima cálido y confirmar horarios de embarcaciones si cruzas hacia Araya.",
      zona: {
        destino: "Cumaná",
        sector: "Litoral de Sucre",
        resumen_entorno:
          "Punto estratégico del oriente venezolano que une tradición histórica con playas cercanas y rutas hacia el norte de Monagas.",
      },
      sitio_cercano: {
        nombre: "Parque Nacional Mochima",
        relacion:
          "A poca distancia por la costa, complementa la visita con islas y bahías.",
      },
      reportaje_relacionado: {
        titulo: "Parque Nacional Mochima: cómo llegar y guía de playas",
        slug_o_url: "/guia/parque-nacional-mochima-sucre-anzoategui",
      },
      enlaces_sugeridos: [
        {
          titulo: "Parque Nacional Mochima: cómo llegar y guía de playas",
          url: "/guia/parque-nacional-mochima-sucre-anzoategui",
        },
        {
          titulo: "Caripe y Cueva del Guácharo en Monagas: guía de viaje",
          url: "/guia/caripe-cueva-del-guacharo-monagas",
        },
      ],
      destino_slug: "mochima",
    },
  },

  // Ficha 55
  {
    id: "guia-seed-055",
    slug: "trujillo-monumento-a-la-paz-guia",
    titulo: "Trujillo y Monumento a la Paz: Cómo Llegar y Guía",
    categoria: "Destino de montaña y mirador",
    destino: "Trujillo",
    ciudad: "Trujillo",
    sector: "Peña de la Virgen / Ciudad de Trujillo",
    estado: "Trujillo",
    latitud: 9.3658,
    longitud: -70.4369,
    coordenadas_texto: "9.3658° N, 70.4369° O",
    status: "borrador",
    updated_at: "2026-12-16T00:00:00Z",
    datos_guia: {
      extracto_corto:
        "Ciudad andina rodeada de montañas en el estado Trujillo, famosa por el Monumento a la Virgen de la Paz, sus paisajes verdes y su clima agradable en altura.",
      enfoque_viajero:
        "Viajeros de montaña, turismo religioso y cultural, familias y rutas por los Andes",
      servicios_confirmados: [
        "Clima fresco de montaña",
        "Monumento y miradores panorámicos",
        "Ambiente andino tradicional",
      ],
      contacto_directo: {
        whatsapp: "",
        telefono: "",
        correo: "",
        web: "",
        instagram: "",
      },
      direccion_referencia:
        "Trujillo y acceso a la Peña de la Virgen, estado Trujillo",
      como_llegar:
        "Se accede por carretera desde Lara (vía Carora / Valera) hacia la capital trujillana y desde allí en ascenso hacia el monumento.",
      notas_operativas:
        "Llevar abrigo ligero para la tarde y neblina de altura; conducir con precaución en las curvas de subida al mirador.",
      zona: {
        destino: "Trujillo",
        sector: "Andes Trujillanos",
        resumen_entorno:
          "Alternativa más tranquila de los Andes venezolanos que combina historia, vistas panorámicas y acceso cercano a pueblos de montaña.",
      },
      sitio_cercano: {
        nombre: "Casco histórico de Trujillo y rutas hacia Boconó o Mérida",
        relacion:
          "Permiten ampliar el recorrido por la cordillera andina.",
      },
      reportaje_relacionado: {
        titulo: "Mérida y Sierra Nevada: cómo llegar, clima y guía",
        slug_o_url: "/guia/merida-sierra-nevada-guia-de-viaje",
      },
      enlaces_sugeridos: [
        {
          titulo: "Mérida y Sierra Nevada: cómo llegar, clima y guía",
          url: "/guia/merida-sierra-nevada-guia-de-viaje",
        },
        {
          titulo: "Carora en Lara: zona colonial, cómo llegar y qué saber",
          url: "/guia/carora-lara-zona-colonial",
        },
      ],
      destino_slug: "",
    },
  },

  // Ficha 56
  {
    id: "guia-seed-056",
    slug: "san-cristobal-tachira-guia-de-viaje",
    titulo: "San Cristóbal en Táchira: Cómo Llegar, Clima y Guía",
    categoria: "Destino de ciudad y montaña",
    destino: "San Cristóbal",
    ciudad: "San Cristóbal",
    sector: "Área Metropolitana / Andes Tachirenses",
    estado: "Táchira",
    latitud: 7.7669,
    longitud: -72.225,
    coordenadas_texto: "7.7669° N, 72.2250° O",
    status: "borrador",
    updated_at: "2026-12-16T00:00:00Z",
    datos_guia: {
      extracto_corto:
        "Capital del estado Táchira en los Andes suroccidentales, reconocida por su clima agradable de montaña, gastronomía típica, comercio activo y conexión con pueblos andinos.",
      enfoque_viajero:
        "Viajeros por carretera hacia los Andes, turismo gastronómico y cultural, y estadías de negocios",
      servicios_confirmados: [
        "Clima fresco de montaña",
        "Oferta urbana, comercial y gastronómica",
        "Enlace hacia rutas de páramo y pueblos tachirenses",
      ],
      contacto_directo: {
        whatsapp: "",
        telefono: "",
        correo: "",
        web: "",
        instagram: "",
      },
      direccion_referencia: "San Cristóbal, estado Táchira",
      como_llegar:
        "Se accede por carretera desde el eje andino (Mérida / Barinas) o por vía aérea hacia el Aeropuerto Internacional de Santo Domingo (La Fría o Santo Domingo según operación vigente).",
      notas_operativas:
        "Llevar ropa ligera con abrigo para la tarde y noche; planificar traslados de montaña con luz diurna y verificar el estado de la vía antes de salir.",
      zona: {
        destino: "San Cristóbal",
        sector: "Andes Tachirenses",
        resumen_entorno:
          "Combina la dinámica de capital andina con acceso cercano a pueblos tradicionales, miradores y zonas de clima frío.",
      },
      sitio_cercano: {
        nombre: "Casco urbano de San Cristóbal y rutas hacia Mérida",
        relacion:
          "Permiten articular un recorrido amplio por la cordillera andina venezolana.",
      },
      reportaje_relacionado: {
        titulo: "Mérida y Sierra Nevada: cómo llegar, clima y guía",
        slug_o_url: "/guia/merida-sierra-nevada-guia-de-viaje",
      },
      enlaces_sugeridos: [
        {
          titulo: "Mérida y Sierra Nevada: cómo llegar, clima y guía",
          url: "/guia/merida-sierra-nevada-guia-de-viaje",
        },
        {
          titulo: "Trujillo y Monumento a la Paz: cómo llegar y guía",
          url: "/guia/trujillo-monumento-a-la-paz-guia",
        },
      ],
      destino_slug: "",
    },
  },

  // Ficha 57
  {
    id: "guia-seed-057",
    slug: "barinas-piedemonte-y-llanos-guia",
    titulo: "Barinas en Venezuela: Guía de Ruta entre Llanos y Andes",
    categoria: "Destino de llanos y piedemonte",
    destino: "Barinas",
    ciudad: "Barinas",
    sector: "Piedemonte andino-llanero",
    estado: "Barinas",
    latitud: 8.6226,
    longitud: -70.2075,
    coordenadas_texto: "8.6226° N, 70.2075° O",
    status: "borrador",
    updated_at: "2026-12-16T00:00:00Z",
    datos_guia: {
      extracto_corto:
        "Ciudad puente entre los Andes venezolanos y los llanos occidentales, conocida por su vegetación, ríos, tradición llanera y acceso por carretera hacia Mérida y Apure.",
      enfoque_viajero:
        "Viajeros por carretera, turismo de naturaleza y cultura llanera, y conexión hacia los Andes",
      servicios_confirmados: [
        "Punto de enlace entre llanos y montaña",
        "Servicios urbanos y hotelería de paso",
        "Entorno de ríos y cultura regional",
      ],
      contacto_directo: {
        whatsapp: "",
        telefono: "",
        correo: "",
        web: "",
        instagram: "",
      },
      direccion_referencia: "Barinas, estado Barinas",
      como_llegar:
        "Ubicada sobre el eje vial de los llanos occidentales (Troncal 5), con conexión directa hacia Portuguesa, Mérida (vía Santo Domingo) y Táchira.",
      notas_operativas:
        "Llevar ropa fresca, hidratación y repelente si planeas actividades al aire libre; revisar condiciones climáticas si subes hacia el páramo merideño.",
      zona: {
        destino: "Barinas",
        sector: "Piedemonte Andino",
        resumen_entorno:
          "Funciona como base cómoda para descansar en viajes largos entre el centroccidente, los llanos y los Andes.",
      },
      sitio_cercano: {
        nombre: "Ruta hacia Santo Domingo y Mérida",
        relacion:
          "Permite pasar de la sabana al frío de montaña en pocas horas de recorrido.",
      },
      reportaje_relacionado: {
        titulo: "Apure y Los Llanos venezolanos: guía de viaje y consejos",
        slug_o_url: "/guia/apure-llanos-venezolanos-guia",
      },
      enlaces_sugeridos: [
        {
          titulo: "Apure y Los Llanos venezolanos: guía de viaje y consejos",
          url: "/guia/apure-llanos-venezolanos-guia",
        },
        {
          titulo: "Mérida y Sierra Nevada: cómo llegar, clima y guía",
          url: "/guia/merida-sierra-nevada-guia-de-viaje",
        },
      ],
      destino_slug: "",
    },
  },

  // Ficha 58
  {
    id: "guia-seed-058",
    slug: "ciudad-guayana-puerto-ordaz-bolivar-guia",
    titulo: "Ciudad Guayana y Puerto Ordaz en Bolívar: Guía de Viaje",
    categoria: "Guía de ciudad y naturaleza",
    destino: "Ciudad Guayana",
    ciudad: "Puerto Ordaz / Ciudad Guayana",
    sector: "Confluencia Caroní — Orinoco",
    estado: "Bolívar",
    latitud: 8.2974,
    longitud: -62.7196,
    coordenadas_texto: "8.2974° N, 62.7196° O",
    status: "borrador",
    updated_at: "2026-12-16T00:00:00Z",
    datos_guia: {
      extracto_corto:
        "Principal centro urbano e industrial del sur de Venezuela, reconocido por la unión de los ríos Caroní y Orinoco, sus parques urbanos y su papel como puerta de entrada hacia la Gran Sabana.",
      enfoque_viajero:
        "Viajeros de negocios, familias y punto de partida hacia rutas naturales del estado Bolívar",
      servicios_confirmados: [
        "Parques y miradores fluviales",
        "Infraestructura urbana y hotelera",
        "Enlace hacia Gran Sabana y Canaima",
      ],
      contacto_directo: {
        whatsapp: "",
        telefono: "",
        correo: "",
        web: "",
        instagram: "",
      },
      direccion_referencia: "Puerto Ordaz / Ciudad Guayana, estado Bolívar",
      como_llegar:
        "Se accede por vía aérea hacia el Aeropuerto Internacional Manuel Carlos Piar o por carretera desde el oriente y centro del país.",
      notas_operativas:
        "Llevar ropa ligera, protección solar e hidratación; es un punto clave para abastecerse antes de emprender ruta hacia la Gran Sabana.",
      zona: {
        destino: "Ciudad Guayana",
        sector: "Puerto Ordaz",
        resumen_entorno:
          "Combina zonas comerciales y ejecutivas en Puerto Ordaz con áreas verdes de gran escala alrededor del río Caroní.",
      },
      sitio_cercano: {
        nombre: "Río Caroní y salida hacia la Troncal 10 (Gran Sabana)",
        relacion:
          "Conectan la estadía urbana con los grandes paisajes naturales del sur venezolano.",
      },
      reportaje_relacionado: {
        titulo: "Gran Sabana en Bolívar: ruta, cómo llegar y consejos",
        slug_o_url: "/guia/gran-sabana-bolivar-guia-de-ruta",
      },
      enlaces_sugeridos: [
        {
          titulo: "Gran Sabana en Bolívar: ruta, cómo llegar y consejos",
          url: "/guia/gran-sabana-bolivar-guia-de-ruta",
        },
        {
          titulo: "Parque Nacional Canaima en Bolívar: cómo llegar y guía",
          url: "/guia/canaima-parque-nacional-bolivar-guia",
        },
      ],
      destino_slug: "canaima",
    },
  },

  // Ficha 59
  {
    id: "guia-seed-059",
    slug: "maturin-monagas-guia-de-viaje",
    titulo: "Maturín en Monagas: Cómo Llegar, Clima y Guía Práctica",
    categoria: "Guía de ciudad y tránsito",
    destino: "Maturín",
    ciudad: "Maturín",
    sector: "Área Metropolitana de Maturín",
    estado: "Monagas",
    latitud: 9.7457,
    longitud: -63.1832,
    coordenadas_texto: "9.7457° N, 63.1832° O",
    status: "borrador",
    updated_at: "2026-12-16T00:00:00Z",
    datos_guia: {
      extracto_corto:
        "Capital del estado Monagas en el oriente venezolano, con ritmo comercial activo y ubicación estratégica para enlazar viajes hacia Caripe, el Delta del Orinoco y Ciudad Guayana.",
      enfoque_viajero:
        "Viajeros corporativos, conexiones carreteras orientales y punto de partida hacia Caripe",
      servicios_confirmados: [
        "Servicios urbanos y hotelería ejecutiva",
        "Conexión carretera en el oriente",
        "Acceso cercano hacia la ruta de Caripe",
      ],
      contacto_directo: {
        whatsapp: "",
        telefono: "",
        correo: "",
        web: "",
        instagram: "",
      },
      direccion_referencia: "Maturín, estado Monagas",
      como_llegar:
        "Conectada por carretera con Anzoátegui, Sucre y Bolívar, además del Aeropuerto Internacional José Tadeo Monagas.",
      notas_operativas:
        "Planificar ropa fresca para la ciudad y abrigo ligero si subes en el mismo viaje hacia el valle de Caripe.",
      zona: {
        destino: "Maturín",
        sector: "Monagas",
        resumen_entorno:
          "Funciona como nodo logístico y de servicios del oriente, con fácil salida hacia enclaves de naturaleza y montaña.",
      },
      sitio_cercano: {
        nombre: "Caripe y Cueva del Guácharo",
        relacion:
          "Atractivo principal del norte de Monagas a una distancia práctica por carretera.",
      },
      reportaje_relacionado: {
        titulo: "Caripe y Cueva del Guácharo en Monagas: guía de viaje",
        slug_o_url: "/guia/caripe-cueva-del-guacharo-monagas",
      },
      enlaces_sugeridos: [
        {
          titulo: "Caripe y Cueva del Guácharo en Monagas: guía de viaje",
          url: "/guia/caripe-cueva-del-guacharo-monagas",
        },
        {
          titulo: "Ciudad Guayana y Puerto Ordaz en Bolívar: guía de viaje",
          url: "/guia/ciudad-guayana-puerto-ordaz-bolivar-guia",
        },
      ],
      destino_slug: "caripe",
    },
  },

  // Ficha 60
  {
    id: "guia-seed-060",
    slug: "bocono-trujillo-guia-de-montana",
    titulo: "Boconó en Trujillo: Clima, Cómo Llegar y Guía de Montaña",
    categoria: "Destino de montaña y tradición",
    destino: "Boconó",
    ciudad: "Boconó",
    sector: "Valle de Boconó / Andes Trujillanos",
    estado: "Trujillo",
    latitud: 9.2533,
    longitud: -70.2511,
    coordenadas_texto: "9.2533° N, 70.2511° O",
    status: "borrador",
    updated_at: "2026-12-16T00:00:00Z",
    datos_guia: {
      extracto_corto:
        "Localidad de montaña en el estado Trujillo conocida como el Jardín de Venezuela por sus laderas verdes, clima fresco, cultivo de café y ambiente tranquilo para descansar.",
      enfoque_viajero:
        "Parejas, familias, amantes del clima fresco y rutas tranquilas por los Andes trujillanos",
      servicios_confirmados: [
        "Clima fresco de montaña",
        "Tradición cafetalera y rural",
        "Entorno ideal para descanso y caminatas",
      ],
      contacto_directo: {
        whatsapp: "",
        telefono: "",
        correo: "",
        web: "",
        instagram: "",
      },
      direccion_referencia: "Boconó, estado Trujillo",
      como_llegar:
        "Se accede por carretera desde Trujillo, Guanare (Portuguesa) o Barinas hacia el valle de Boconó.",
      notas_operativas:
        "Llevar abrigo ligero, calzado cómodo y revisar condiciones de la vía de montaña antes de iniciar el ascenso.",
      zona: {
        destino: "Boconó",
        sector: "Andes Trujillanos",
        resumen_entorno:
          "Ritmo pausado, vegetación abundante y cercanía con otros pueblos y miradores del estado Trujillo.",
      },
      sitio_cercano: {
        nombre: "Trujillo y Monumento a la Virgen de la Paz",
        relacion:
          "Complementan un itinerario cultural y panorámico por la cordillera trujillana.",
      },
      reportaje_relacionado: {
        titulo: "Trujillo y Monumento a la Paz: cómo llegar y guía",
        slug_o_url: "/guia/trujillo-monumento-a-la-paz-guia",
      },
      enlaces_sugeridos: [
        {
          titulo: "Trujillo y Monumento a la Paz: cómo llegar y guía",
          url: "/guia/trujillo-monumento-a-la-paz-guia",
        },
        {
          titulo: "Mérida y Sierra Nevada: cómo llegar, clima y guía",
          url: "/guia/merida-sierra-nevada-guia-de-viaje",
        },
      ],
      destino_slug: "",
    },
  },

  // ═══════════════════════════════════════════════════════════════
  // LOTE 4 (Fichas 61 a 80)
  // ═══════════════════════════════════════════════════════════════

  // Ficha 61
  {
    id: "guia-seed-061",
    slug: "guanare-portuguesa-guia-de-viaje",
    titulo: "Guanare en Portuguesa: Cómo Llegar, Clima y Guía Práctica",
    categoria: "Destino cultural y de ruta",
    destino: "Guanare",
    ciudad: "Guanare",
    sector: "Casco Central / Llanos Occidentales",
    estado: "Portuguesa",
    latitud: 9.0418,
    longitud: -69.7421,
    coordenadas_texto: "9.0418° N, 69.7421° O",
    status: "borrador",
    updated_at: "2026-12-16T00:00:00Z",
    datos_guia: {
      extracto_corto:
        "Capital del estado Portuguesa y punto clave en los llanos occidentales, conocida por su tradición espiritual, actividad agrícola y conexión carretera entre el centroccidente, los Andes y los llanos.",
      enfoque_viajero:
        "Peregrinaciones y turismo religioso, viajeros por carretera y conexiones hacia Barinas o Boconó",
      servicios_confirmados: [
        "Tradición cultural y religiosa de la ciudad",
        "Conexión carretera en los llanos occidentales",
        "Servicios urbanos de hospedaje y paso",
      ],
      contacto_directo: {
        whatsapp: "",
        telefono: "",
        correo: "",
        web: "",
        instagram: "",
      },
      direccion_referencia: "Guanare, estado Portuguesa",
      como_llegar:
        "Ubicada sobre el eje vial de los llanos occidentales, con conexión por carretera desde Barquisimeto / Lara y hacia Barinas o Trujillo.",
      notas_operativas:
        "Llevar ropa ligera, hidratación y protección solar por el clima cálido; planificar traslados con antelación en fechas de mayor afluencia.",
      zona: {
        destino: "Guanare",
        sector: "Portuguesa",
        resumen_entorno:
          "Eje de paso y destino regional con fuerte identidad llanera y fácil enlace tanto a rutas de montaña como a la sabana.",
      },
      sitio_cercano: {
        nombre: "Barinas y Boconó",
        relacion:
          "Ofrecen continuidad natural hacia los llanos o los Andes trujillanos.",
      },
      reportaje_relacionado: {
        titulo: "Barinas en Venezuela: guía de ruta entre llanos y Andes",
        slug_o_url: "/guia/barinas-piedemonte-y-llanos-guia",
      },
      enlaces_sugeridos: [
        {
          titulo: "Barinas en Venezuela: guía de ruta entre llanos y Andes",
          url: "/guia/barinas-piedemonte-y-llanos-guia",
        },
        {
          titulo: "Boconó en Trujillo: clima, cómo llegar y guía de montaña",
          url: "/guia/bocono-trujillo-guia-de-montana",
        },
      ],
      destino_slug: "",
    },
  },

  // Ficha 62
  {
    id: "guia-seed-062",
    slug: "san-felipe-yaracuy-guia-de-viaje",
    titulo: "San Felipe en Yaracuy: Cómo Llegar y Guía de Viaje",
    categoria: "Destino de valle y naturaleza",
    destino: "San Felipe",
    ciudad: "San Felipe",
    sector: "Valle del Yaracuy / Parque Yurubí",
    estado: "Yaracuy",
    latitud: 10.3399,
    longitud: -68.7425,
    coordenadas_texto: "10.3399° N, 68.7425° O",
    status: "borrador",
    updated_at: "2026-12-16T00:00:00Z",
    datos_guia: {
      extracto_corto:
        "Capital del estado Yaracuy rodeada de vegetación, clima templado a cálido y cercanía con el Parque Nacional Yurubí, en el corredor natural entre Lara y la costa/centro.",
      enfoque_viajero:
        "Viajeros por carretera entre Lara y el centro/costa, amantes de la naturaleza y escapadas tranquilas",
      servicios_confirmados: [
        "Entorno verde y cercanía al Parque Yurubí",
        "Servicios urbanos en el valle del Yaracuy",
        "Conexión carretera con Barquisimeto y Morón/Tucacas",
      ],
      contacto_directo: {
        whatsapp: "",
        telefono: "",
        correo: "",
        web: "",
        instagram: "",
      },
      direccion_referencia:
        "San Felipe, municipio San Felipe, estado Yaracuy",
      como_llegar:
        "Se conecta por carretera desde Barquisimeto hacia el valle del Yaracuy y desde allí hacia el eje costero o central.",
      notas_operativas:
        "Llevar ropa cómoda, hidratación y repelente si visitas zonas arboladas; confirmar condiciones de acceso y horarios antes de desplazarte a áreas naturales.",
      zona: {
        destino: "San Felipe",
        sector: "Yaracuy",
        resumen_entorno:
          "Valle agrícola con ambiente más relajado y arbolado, útil tanto como parada de ruta como para un descanso corto.",
      },
      sitio_cercano: {
        nombre: "Parque Nacional Yurubí y corredor hacia Tucacas / Morrocoy",
        relacion:
          "Permiten combinar un entorno boscoso con salidas hacia el litoral falconiano.",
      },
      reportaje_relacionado: {
        titulo: "Ruta Barquisimeto a Tucacas y Morrocoy: guía práctica",
        slug_o_url: "/guia/ruta-barquisimeto-tucacas-morrocoy",
      },
      enlaces_sugeridos: [
        {
          titulo: "Ruta Barquisimeto a Tucacas y Morrocoy: guía práctica",
          url: "/guia/ruta-barquisimeto-tucacas-morrocoy",
        },
        {
          titulo: "Guía práctica para viajar a Tucacas y Morrocoy",
          url: "/guia/tucacas-morrocoy-guia-viajero",
        },
      ],
      destino_slug: "",
    },
  },

  // Ficha 63
  {
    id: "guia-seed-063",
    slug: "ciudad-bolivar-orinoco-guia-historica",
    titulo: "Ciudad Bolívar y el Río Orinoco: Historia y Guía",
    categoria: "Destino histórico y fluvial",
    destino: "Ciudad Bolívar",
    ciudad: "Ciudad Bolívar",
    sector: "Casco Histórico / Orillas del Río Orinoco",
    estado: "Bolívar",
    latitud: 8.1292,
    longitud: -63.5409,
    coordenadas_texto: "8.1292° N, 63.5409° O",
    status: "borrador",
    updated_at: "2026-12-16T00:00:00Z",
    datos_guia: {
      extracto_corto:
        "Ciudad histórica a orillas del río Orinoco en el estado Bolívar, destacada por su arquitectura colonial, miradores sobre el río, paseos al atardecer y su rol en la historia venezolana.",
      enfoque_viajero:
        "Interés histórico, fotografía fluvial y de atardecer, y rutas por el oriente y sur del país",
      servicios_confirmados: [
        "Casco histórico y arquitectura tradicional",
        "Vistas y paseos junto al río Orinoco",
        "Enlace hacia Ciudad Guayana y la Gran Sabana",
      ],
      contacto_directo: {
        whatsapp: "",
        telefono: "",
        correo: "",
        web: "",
        instagram: "",
      },
      direccion_referencia: "Ciudad Bolívar, municipio Heres, estado Bolívar",
      como_llegar:
        "Conectada por carretera con el oriente del país y con Ciudad Guayana, además de contar con conexión aérea regional.",
      notas_operativas:
        "Recorrer el casco histórico y el borde del río en la mañana o al caer la tarde para evitar el calor fuerte; llevar hidratación y sombrero.",
      zona: {
        destino: "Ciudad Bolívar",
        sector: "Orinoco / Casco Histórico",
        resumen_entorno:
          "Mezcla calles empedradas, historia republicana y la amplitud del río Orinoco en un entorno de gran carácter.",
      },
      sitio_cercano: {
        nombre: "Ciudad Guayana (Puerto Ordaz) y Troncal 10",
        relacion:
          "Completan la ruta por el estado Bolívar hacia los parques y paisajes del sur.",
      },
      reportaje_relacionado: {
        titulo: "Ciudad Guayana y Puerto Ordaz en Bolívar: guía de viaje",
        slug_o_url: "/guia/ciudad-guayana-puerto-ordaz-bolivar-guia",
      },
      enlaces_sugeridos: [
        {
          titulo: "Ciudad Guayana y Puerto Ordaz en Bolívar: guía de viaje",
          url: "/guia/ciudad-guayana-puerto-ordaz-bolivar-guia",
        },
        {
          titulo: "Gran Sabana en Bolívar: ruta, cómo llegar y consejos",
          url: "/guia/gran-sabana-bolivar-guia-de-ruta",
        },
      ],
      destino_slug: "canaima",
    },
  },

  // Ficha 64
  {
    id: "guia-seed-064",
    slug: "guarico-llanos-centrales-guia",
    titulo: "Guárico y Llanos Centrales: Guía de Ruta y Viaje",
    categoria: "Destino de llanos y ruta",
    destino: "Guárico",
    ciudad: "San Juan de los Morros / Calabozo",
    sector: "Llanos Centrales y Morros de San Juan",
    estado: "Guárico",
    latitud: 9.9115,
    longitud: -67.3536,
    coordenadas_texto: "9.9115° N, 67.3536° O",
    status: "borrador",
    updated_at: "2026-12-16T00:00:00Z",
    datos_guia: {
      extracto_corto:
        "Corredor entre el centro del país y los llanos centrales en el estado Guárico, marcado por formaciones como los Morros de San Juan y la transición hacia extensas sabanas y embalses.",
      enfoque_viajero:
        "Viajeros por carretera hacia los llanos o el sur, amantes de paisajes abiertos y rutas terrestres",
      servicios_confirmados: [
        "Transición entre centro del país y sabana llanera",
        "Paisajes característicos como los Morros de San Juan",
        "Conexión vial hacia Apure y el oriente",
      ],
      contacto_directo: {
        whatsapp: "",
        telefono: "",
        correo: "",
        web: "",
        instagram: "",
      },
      direccion_referencia:
        "San Juan de los Morros y corredor central, estado Guárico",
      como_llegar:
        "Se accede por carretera desde Aragua / Maracay o Caracas hacia el sur en dirección a los llanos centrales.",
      notas_operativas:
        "Llevar ropa fresca, protector solar, repelente e hidratación; verificar condiciones de la vía y disponibilidad de servicios en tramos largos.",
      zona: {
        destino: "Guárico",
        sector: "Llanos Centrales",
        resumen_entorno:
          "Ofrece el contraste entre formaciones rocosas del norte guariqueño y la amplitud de las sabanas del llano.",
      },
      sitio_cercano: {
        nombre: "Apure y Maracay",
        relacion:
          "Enlazan este corredor con los llanos occidentales y el eje central del país.",
      },
      reportaje_relacionado: {
        titulo: "Apure y Los Llanos venezolanos: guía de viaje y consejos",
        slug_o_url: "/guia/apure-llanos-venezolanos-guia",
      },
      enlaces_sugeridos: [
        {
          titulo: "Apure y Los Llanos venezolanos: guía de viaje y consejos",
          url: "/guia/apure-llanos-venezolanos-guia",
        },
        {
          titulo: "Marriott Maracay Golf Resort",
          url: "/guia/marriott-maracay-golf-resort",
        },
      ],
      destino_slug: "apure",
    },
  },

  // Ficha 65
  {
    id: "guia-seed-065",
    slug: "reservar-directo-sin-intermediarios-hoteles-de-venezuela",
    titulo: "Cómo Reservar Directo sin Intermediarios en Venezuela",
    categoria: "Guía práctica del viajero",
    destino: "Venezuela",
    ciudad: "Barquisimeto",
    sector: "Directorio Nacional HDV",
    estado: "Lara",
    latitud: 10.0678,
    longitud: -69.3474,
    coordenadas_texto: "10.0678° N, 69.3474° O",
    status: "borrador",
    updated_at: "2026-12-16T00:00:00Z",
    datos_guia: {
      extracto_corto:
        "Recomendaciones claras para coordinar estadías y consultas directas con hoteles, posadas y establecimientos en Venezuela sin comisiones de intermediarios.",
      enfoque_viajero:
        "Viajeros nacionales e internacionales que buscan trato directo, claridad en condiciones y atención personalizada",
      servicios_confirmados: [
        "Orientación para trato directo con establecimientos",
        "Checklist de preguntas clave antes de confirmar",
        "Conexión con guías de destinos y rutas",
      ],
      contacto_directo: {
        whatsapp: "",
        telefono: "",
        correo: "",
        web: "",
        instagram: "",
      },
      direccion_referencia: "Cobertura nacional en Hoteles de Venezuela",
      como_llegar:
        "Explora la guía o ficha del destino o establecimiento de tu interés y contacta directamente al alojamiento cuando cuente con canal propio publicado.",
      notas_operativas:
        "Verifica siempre horarios de check-in/check-out, políticas de cancelación, respaldo de servicios básicos y medios de pago directamente con el establecimiento.",
      zona: {
        destino: "Venezuela",
        sector: "Guías y establecimientos",
        resumen_entorno:
          "Reúne guías prácticas por ciudad, ruta y atractivo para que el viajero planifique con información clara antes de desplazarse.",
      },
      sitio_cercano: {
        nombre: "Barquisimeto, Cubiro y Tucacas / Morrocoy",
        relacion:
          "Destinos de referencia del directorio con guías detalladas de zona y acceso.",
      },
      reportaje_relacionado: {
        titulo: "Dónde hospedarse en Barquisimeto: guía por zonas",
        slug_o_url: "/guia/como-elegir-hotel-en-barquisimeto-por-zona",
      },
      enlaces_sugeridos: [
        {
          titulo: "Dónde hospedarse en Barquisimeto: guía por zonas",
          url: "/guia/como-elegir-hotel-en-barquisimeto-por-zona",
        },
        {
          titulo: "Guía práctica para viajar a Tucacas y Morrocoy",
          url: "/guia/tucacas-morrocoy-guia-viajero",
        },
        {
          titulo: "Qué ver y hacer en Barquisimeto: parques y rutas",
          url: "/guia/barquisimeto-parques-y-rutas",
        },
      ],
      destino_slug: "",
    },
  },

  // Ficha 66
  {
    id: "guia-seed-066",
    slug: "tucupita-delta-del-orinoco-guia",
    titulo: "Tucupita y Delta del Orinoco: Cómo Llegar y Guía",
    categoria: "Destino natural y fluvial",
    destino: "Tucupita / Delta del Orinoco",
    ciudad: "Tucupita",
    sector: "Delta del Orinoco / Caño Mánamo",
    estado: "Delta Amacuro",
    latitud: 9.0622,
    longitud: -62.0517,
    coordenadas_texto: "9.0622° N, 62.0517° O",
    status: "borrador",
    updated_at: "2026-12-16T00:00:00Z",
    datos_guia: {
      extracto_corto:
        "Capital del estado Delta Amacuro y punto de partida hacia los caños del Delta del Orinoco, reconocida por su entorno fluvial, vegetación tropical, fauna silvestre y cultura warao.",
      enfoque_viajero:
        "Amantes del ecoturismo, fotografía de naturaleza, navegación por caños y experiencias culturales en el oriente del país",
      servicios_confirmados: [
        "Base urbana y embarcadero hacia el delta",
        "Rutas de navegación por caños y ríos",
        "Entorno de selva tropical y biodiversidad",
      ],
      contacto_directo: {
        whatsapp: "",
        telefono: "",
        correo: "",
        web: "",
        instagram: "",
      },
      direccion_referencia:
        "Tucupita, municipio Tucupita, estado Delta Amacuro",
      como_llegar:
        "Se accede por carretera desde Maturín (Monagas) o Ciudad Guayana (Bolívar) hacia la capital deltana.",
      notas_operativas:
        "Llevar ropa ligera de secado rápido, repelente, impermeable, protector solar e hidratación; coordinar siempre las excursiones fluviales con guías u operadores locales.",
      zona: {
        destino: "Tucupita / Delta del Orinoco",
        sector: "Caño Mánamo",
        resumen_entorno:
          "Red de ríos, islas y vegetación densa que ofrece una experiencia de naturaleza distinta al resto del oriente venezolano.",
      },
      sitio_cercano: {
        nombre: "Maturín y Ciudad Guayana",
        relacion:
          "Sirven como nodos viales y aéreos principales para enlazar la visita al delta.",
      },
      reportaje_relacionado: {
        titulo: "Maturín en Monagas: cómo llegar, clima y guía práctica",
        slug_o_url: "/guia/maturin-monagas-guia-de-viaje",
      },
      enlaces_sugeridos: [
        {
          titulo: "Maturín en Monagas: cómo llegar, clima y guía práctica",
          url: "/guia/maturin-monagas-guia-de-viaje",
        },
        {
          titulo: "Ciudad Guayana y Puerto Ordaz en Bolívar: guía de viaje",
          url: "/guia/ciudad-guayana-puerto-ordaz-bolivar-guia",
        },
      ],
      destino_slug: "",
    },
  },

  // Ficha 67
  {
    id: "guia-seed-067",
    slug: "puerto-ayacucho-amazonas-guia-de-viaje",
    titulo: "Puerto Ayacucho en Amazonas: Cómo Llegar y Guía",
    categoria: "Destino de selva y naturaleza",
    destino: "Puerto Ayacucho",
    ciudad: "Puerto Ayacucho",
    sector: "Eje Orinoco / Alto Orinoco",
    estado: "Amazonas",
    latitud: 5.6639,
    longitud: -67.6236,
    coordenadas_texto: "5.6639° N, 67.6236° O",
    status: "borrador",
    updated_at: "2026-12-16T00:00:00Z",
    datos_guia: {
      extracto_corto:
        "Capital del estado Amazonas a orillas del río Orinoco, puerta de entrada a paisajes de selva, ríos caudalosos, rápidos y comunidades tradicionales del sur venezolano.",
      enfoque_viajero:
        "Viajeros de naturaleza, expediciones culturales, fotografía fluvial y rutas por el sur de Venezuela",
      servicios_confirmados: [
        "Servicios urbanos y base logística del estado",
        "Acceso a paseos fluviales y miradores del Orinoco",
        "Tradición artesanal y cultural amazónica",
      ],
      contacto_directo: {
        whatsapp: "",
        telefono: "",
        correo: "",
        web: "",
        instagram: "",
      },
      direccion_referencia:
        "Puerto Ayacucho, municipio Atures, estado Amazonas",
      como_llegar:
        "Se accede principalmente por vía aérea hacia el Aeropuerto Cacique Aramare o por carretera en ruta larga desde los llanos (vía Apure / Bolívar según estado de la vía).",
      notas_operativas:
        "Llevar ropa ligera, repelente, hidratación, protección solar e impermeable; verificar condiciones de acceso y permisos antes de recorrer zonas protegidas.",
      zona: {
        destino: "Puerto Ayacucho",
        sector: "Amazonas",
        resumen_entorno:
          "Combina selva, formaciones rocosas del escudo guayanés y la inmensidad del río Orinoco.",
      },
      sitio_cercano: {
        nombre: "Raudales de Atures y miradores del Orinoco",
        relacion:
          "Representan algunos de los paisajes fluviales más característicos de la región.",
      },
      reportaje_relacionado: {
        titulo: "Ciudad Bolívar y el Río Orinoco: historia y guía",
        slug_o_url: "/guia/ciudad-bolivar-orinoco-guia-historica",
      },
      enlaces_sugeridos: [
        {
          titulo: "Ciudad Bolívar y el Río Orinoco: historia y guía",
          url: "/guia/ciudad-bolivar-orinoco-guia-historica",
        },
        {
          titulo: "Parque Nacional Canaima en Bolívar: cómo llegar y guía",
          url: "/guia/canaima-parque-nacional-bolivar-guia",
        },
      ],
      destino_slug: "",
    },
  },

  // Ficha 68
  {
    id: "guia-seed-068",
    slug: "higuerote-barlovento-miranda-guia",
    titulo: "Higuerote en Miranda: Playas, Cómo Llegar y Guía",
    categoria: "Destino costero y playas",
    destino: "Higuerote",
    ciudad: "Higuerote",
    sector: "Barlovento / Litoral de Miranda",
    estado: "Miranda",
    latitud: 10.4836,
    longitud: -66.1003,
    coordenadas_texto: "10.4836° N, 66.1003° O",
    status: "borrador",
    updated_at: "2026-12-16T00:00:00Z",
    datos_guia: {
      extracto_corto:
        "Principal destino costero de la región de Barlovento en el estado Miranda, muy frecuentado para escapadas de playa, canales náuticos y descanso desde Caracas.",
      enfoque_viajero:
        "Familias, grupos y escapadas de fin de semana de playa desde la capital",
      servicios_confirmados: [
        "Playas y acceso a canales náuticos",
        "Opciones de posadas, clubes y casas vacacionales",
        "Conexión carretera con Caracas",
      ],
      contacto_directo: {
        whatsapp: "",
        telefono: "",
        correo: "",
        web: "",
        instagram: "",
      },
      direccion_referencia: "Higuerote, municipio Brión, estado Miranda",
      como_llegar:
        "Se accede desde Caracas tomando la autopista Gran Mariscal de Ayacucho hacia Guarenas / Guatire y continuando hacia el litoral barloventeño.",
      notas_operativas:
        "Salir temprano en fines de semana y feriados para evitar tráfico en la autopista; llevar protección solar, repelente e hidratación.",
      zona: {
        destino: "Higuerote",
        sector: "Barlovento",
        resumen_entorno:
          "Ambiente costero cálido con acceso hacia embarcaderos y playas cercanas del litoral mirandino.",
      },
      sitio_cercano: {
        nombre: "Caracas y eje costero de Carenero",
        relacion:
          "Facilitan organizar escapadas cortas de fin de semana o salidas en embarcación.",
      },
      reportaje_relacionado: {
        titulo: "Dónde hospedarse en Caracas: guía por zonas y consejos",
        slug_o_url: "/guia/caracas-zonas-y-consejos",
      },
      enlaces_sugeridos: [
        {
          titulo: "Dónde hospedarse en Caracas: guía por zonas y consejos",
          url: "/guia/caracas-zonas-y-consejos",
        },
        {
          titulo: "La Guaira y Litoral Central: playas, acceso y guía",
          url: "/guia/la-guaira-litoral-central-guia",
        },
      ],
      destino_slug: "caracas",
    },
  },

  // Ficha 69
  {
    id: "guia-seed-069",
    slug: "san-carlos-cojedes-guia-de-ruta",
    titulo: "San Carlos en Cojedes: Guía de Ruta y Viaje",
    categoria: "Guía de ciudad y ruta llanera",
    destino: "San Carlos",
    ciudad: "San Carlos",
    sector: "Llanos Altos / Municipio Ezequiel Zamora",
    estado: "Cojedes",
    latitud: 9.6612,
    longitud: -68.5827,
    coordenadas_texto: "9.6612° N, 68.5827° O",
    status: "borrador",
    updated_at: "2026-12-16T00:00:00Z",
    datos_guia: {
      extracto_corto:
        "Capital del estado Cojedes en los llanos altos centrales, ubicada sobre la ruta que une Carabobo con los llanos occidentales hacia Portuguesa y Barinas.",
      enfoque_viajero:
        "Viajeros por carretera, turismo regional y conexiones entre el centro y el occidente llanero",
      servicios_confirmados: [
        "Eje de paso sobre la Troncal 5",
        "Servicios urbanos básicos y comercios",
        "Transición paisajística hacia la sabana",
      ],
      contacto_directo: {
        whatsapp: "",
        telefono: "",
        correo: "",
        web: "",
        instagram: "",
      },
      direccion_referencia: "San Carlos, estado Cojedes",
      como_llegar:
        "Conectada por carretera con Valencia (Carabobo) hacia el noreste y con Acarigua / Guanare (Portuguesa) hacia el suroeste.",
      notas_operativas:
        "Llevar hidratación y ropa ligera por el clima cálido; planificar paradas de descanso y combustible en viajes largos por la Troncal 5.",
      zona: {
        destino: "San Carlos",
        sector: "Cojedes",
        resumen_entorno:
          "Entorno tranquilo de transición entre las colinas centrales y las llanuras abiertas del occidente.",
      },
      sitio_cercano: {
        nombre: "Valencia y Guanare",
        relacion:
          "Conectan este tramo con dos de los principales corredores urbanos y llaneros del país.",
      },
      reportaje_relacionado: {
        titulo: "Guanare en Portuguesa: cómo llegar, clima y guía práctica",
        slug_o_url: "/guia/guanare-portuguesa-guia-de-viaje",
      },
      enlaces_sugeridos: [
        {
          titulo: "Guanare en Portuguesa: cómo llegar, clima y guía práctica",
          url: "/guia/guanare-portuguesa-guia-de-viaje",
        },
        {
          titulo: "Valencia en Carabobo: guía de zonas y consejos de viaje",
          url: "/guia/valencia-carabobo-guia-de-zonas",
        },
      ],
      destino_slug: "",
    },
  },

  // Ficha 70
  {
    id: "guia-seed-070",
    slug: "que-llevar-segun-clima-venezuela-guia",
    titulo: "Qué Llevar al Viajar por Venezuela según el Clima",
    categoria: "Guía práctica del viajero",
    destino: "Venezuela",
    ciudad: "Barquisimeto",
    sector: "Cobertura Nacional HDV",
    estado: "Lara",
    latitud: 10.0678,
    longitud: -69.3474,
    coordenadas_texto: "10.0678° N, 69.3474° O",
    status: "borrador",
    updated_at: "2026-12-16T00:00:00Z",
    datos_guia: {
      extracto_corto:
        "Checklist práctico de equipaje para viajar por Venezuela según tu destino: frío de montaña en Andes o Cubiro, sol y mar en Morrocoy o Margarita, y sabana en los Llanos.",
      enfoque_viajero:
        "Viajeros nacionales e internacionales que combinan distintos destinos en un mismo viaje",
      servicios_confirmados: [
        "Checklist práctico de equipaje",
        "Recomendaciones por tipo de clima",
        "Consejos de hidratación y protección solar",
      ],
      contacto_directo: {
        whatsapp: "",
        telefono: "",
        correo: "",
        web: "",
        instagram: "",
      },
      direccion_referencia: "Recomendaciones generales para rutas en Venezuela",
      como_llegar:
        "Antes de armar tu maleta, revisa si tu itinerario cruza zonas de altura (Mérida, Cubiro, Sanare, Colonia Tovar) o litoral y sabana.",
      notas_operativas:
        "Lleva siempre protector solar, hidratación reutilizable, calzado cómodo según terreno y un abrigo ligero en capas para trayectos de montaña o carretera.",
      zona: {
        destino: "Venezuela",
        sector: "Guía de planificación",
        resumen_entorno:
          "Venezuela permite pasar de playas cálidas a bosques nublados y páramos fríos en pocas horas de viaje.",
      },
      sitio_cercano: {
        nombre: "Cubiro, Mérida y Tucacas / Morrocoy",
        relacion:
          "Ejemplos clásicos de la diversidad de climas y paisajes del país.",
      },
      reportaje_relacionado: {
        titulo: "Cómo reservar directo sin intermediarios en Venezuela",
        slug_o_url: "/guia/reservar-directo-sin-intermediarios-hoteles-de-venezuela",
      },
      enlaces_sugeridos: [
        {
          titulo: "Cómo reservar directo sin intermediarios en Venezuela",
          url: "/guia/reservar-directo-sin-intermediarios-hoteles-de-venezuela",
        },
        {
          titulo: "Guía práctica para viajar a Tucacas y Morrocoy",
          url: "/guia/tucacas-morrocoy-guia-viajero",
        },
        {
          titulo: "Mérida y Sierra Nevada: cómo llegar, clima y guía",
          url: "/guia/merida-sierra-nevada-guia-de-viaje",
        },
      ],
      destino_slug: "",
    },
  },

  // Ficha 71
  {
    id: "guia-seed-071",
    slug: "paramo-de-mucubaji-santo-domingo-merida",
    titulo: "Páramo de Mucubají y Santo Domingo en Mérida: Guía",
    categoria: "Destino de alta montaña y parque nacional",
    destino: "Páramo de Mucubají / Santo Domingo",
    ciudad: "Santo Domingo / Mucuchíes",
    sector: "Páramo de Mucubají / Parque Nacional Sierra Nevada",
    estado: "Mérida",
    latitud: 8.7972,
    longitud: -70.8286,
    coordenadas_texto: "8.7972° N, 70.8286° O",
    status: "borrador",
    updated_at: "2026-12-16T00:00:00Z",
    datos_guia: {
      extracto_corto:
        "Corredor de alta montaña en el estado Mérida famoso por la Laguna de Mucubají, los frailejones, el clima frío de páramo y las posadas tradicionales de la zona de Santo Domingo.",
      enfoque_viajero:
        "Amantes del frío, senderismo de altura, fotografía de paisaje y escapadas románticas o familiares",
      servicios_confirmados: [
        "Clima frío de páramo y altura",
        "Rutas de caminata hacia lagunas glaciares",
        "Enlace carretero entre Mérida y Barinas",
      ],
      contacto_directo: {
        whatsapp: "",
        telefono: "",
        correo: "",
        web: "",
        instagram: "",
      },
      direccion_referencia:
        "Carretera Trasandina, sector Laguna de Mucubají / Santo Domingo, estado Mérida",
      como_llegar:
        "Se accede por la Carretera Trasandina subiendo desde Mérida hacia Mucuchíes o desde Barinas subiendo por la vía a Santo Domingo.",
      notas_operativas:
        "Llevar ropa térmica o abrigo en capas, calzado cerrado para caminata, hidratación y protector solar; caminar con calma para aclimatarse a la altura.",
      zona: {
        destino: "Páramo de Mucubají / Santo Domingo",
        sector: "Sierra Nevada de Mérida",
        resumen_entorno:
          "Uno de los paisajes de páramo más emblemáticos de Venezuela, con neblina frecuente, vegetación de frailejones y vistas amplias de la cordillera.",
      },
      sitio_cercano: {
        nombre: "Laguna de Mucubají y pueblo de Mucuchíes",
        relacion:
          "Permiten combinar senderismo en altura con gastronomía andina y hospedaje acogedor.",
      },
      reportaje_relacionado: {
        titulo: "Mérida y Sierra Nevada: cómo llegar, clima y guía",
        slug_o_url: "/guia/merida-sierra-nevada-guia-de-viaje",
      },
      enlaces_sugeridos: [
        {
          titulo: "Mérida y Sierra Nevada: cómo llegar, clima y guía",
          url: "/guia/merida-sierra-nevada-guia-de-viaje",
        },
        {
          titulo: "Barinas en Venezuela: guía de ruta entre llanos y Andes",
          url: "/guia/barinas-piedemonte-y-llanos-guia",
        },
      ],
      destino_slug: "merida",
    },
  },

  // Ficha 72
  {
    id: "guia-seed-072",
    slug: "carupano-peninsula-de-paria-sucre",
    titulo: "Carúpano y Península de Paria en Sucre: Guía de Viaje",
    categoria: "Destino costero y cultural",
    destino: "Carúpano / Paria",
    ciudad: "Carúpano",
    sector: "Eje Carúpano — Río Caribe / Península de Paria",
    estado: "Sucre",
    latitud: 10.6678,
    longitud: -63.2585,
    coordenadas_texto: "10.6678° N, 63.2585° O",
    status: "borrador",
    updated_at: "2026-12-16T00:00:00Z",
    datos_guia: {
      extracto_corto:
        "Puerta de entrada a la Península de Paria en el estado Sucre, reconocida por su tradición cultural, ruta del cacao, pueblos costeros como Río Caribe y playas del Caribe oriental.",
      enfoque_viajero:
        "Viajeros de playa, cultura oriental, gastronomía del cacao y rutas tranquilas fuera del circuito masivo",
      servicios_confirmados: [
        "Acceso a pueblos y playas de Paria",
        "Tradición cultural y ruta del cacao",
        "Conexión carretera desde Cumaná o Maturín",
      ],
      contacto_directo: {
        whatsapp: "",
        telefono: "",
        correo: "",
        web: "",
        instagram: "",
      },
      direccion_referencia:
        "Carúpano y corredor hacia Río Caribe, estado Sucre",
      como_llegar:
        "Se llega por carretera siguiendo la Troncal 9 desde Cumaná o conectando hacia el norte desde el estado Monagas.",
      notas_operativas:
        "Planificar los desplazamientos con luz diurna, llevar protección solar e hidratación y confirmar con antelación disponibilidad de posadas en temporada alta.",
      zona: {
        destino: "Carúpano / Paria",
        sector: "Oriente de Sucre",
        resumen_entorno:
          "Combina historia local, bahías tranquilas, haciendas cacaoteras y un ritmo pausado frente al mar.",
      },
      sitio_cercano: {
        nombre: "Río Caribe y Cumaná",
        relacion:
          "Permiten articular una ruta costera y cultural completa por el estado Sucre.",
      },
      reportaje_relacionado: {
        titulo: "Cumaná en Sucre: historia, cómo llegar y guía práctica",
        slug_o_url: "/guia/cumana-sucre-guia-de-viaje",
      },
      enlaces_sugeridos: [
        {
          titulo: "Cumaná en Sucre: historia, cómo llegar y guía práctica",
          url: "/guia/cumana-sucre-guia-de-viaje",
        },
        {
          titulo: "Caripe y Cueva del Guácharo en Monagas: guía de viaje",
          url: "/guia/caripe-cueva-del-guacharo-monagas",
        },
      ],
      destino_slug: "mochima",
    },
  },

  // Ficha 73
  {
    id: "guia-seed-073",
    slug: "isla-de-coche-nueva-esparta-guia",
    titulo: "Isla de Coche en Nueva Esparta: Cómo Llegar y Playas",
    categoria: "Destino insular y playas",
    destino: "Isla de Coche",
    ciudad: "San Pedro de Coche",
    sector: "Playa La Punta / Isla de Coche",
    estado: "Nueva Esparta",
    latitud: 10.7785,
    longitud: -63.9412,
    coordenadas_texto: "10.7785° N, 63.9412° O",
    status: "borrador",
    updated_at: "2026-12-16T00:00:00Z",
    datos_guia: {
      extracto_corto:
        "Isla vecina de Margarita en el estado Nueva Esparta, valorada por sus playas amplias de aguas tranquilas, viento constante para deportes náuticos y ambiente mucho más sosegado.",
      enfoque_viajero:
        "Parejas, familias, viajeros que buscan calma frente al mar y aficionados al kitesurf o windsurf",
      servicios_confirmados: [
        "Playas de aguas tranquilas y arena clara",
        "Ambiente insular relajado",
        "Excursiones de día o estadía en hoteles de playa",
      ],
      contacto_directo: {
        whatsapp: "",
        telefono: "",
        correo: "",
        web: "",
        instagram: "",
      },
      direccion_referencia:
        "Isla de Coche, municipio Villalba, estado Nueva Esparta",
      como_llegar:
        "Se accede por vía marítima en lancha o ferry desde el sur de la Isla de Margarita (El Yaque / Punta de Piedras) según horarios vigentes.",
      notas_operativas:
        "Llevar protector solar, gorra, hidratación y confirmar horarios de retorno de la embarcación si visitas en modalidad full day.",
      zona: {
        destino: "Isla de Coche",
        sector: "Nueva Esparta",
        resumen_entorno:
          "Ideal como escapada complementaria desde Margarita para disfrutar de un día de playa calmada y atardeceres despejados.",
      },
      sitio_cercano: {
        nombre: "Isla de Margarita",
        relacion:
          "Funciona como base principal de llegada aérea y punto de embarque hacia Coche.",
      },
      reportaje_relacionado: {
        titulo: "Isla de Margarita en Nueva Esparta: guía de playa y viaje",
        slug_o_url: "/guia/isla-de-margarita-nueva-esparta-guia",
      },
      enlaces_sugeridos: [
        {
          titulo: "Isla de Margarita en Nueva Esparta: guía de playa y viaje",
          url: "/guia/isla-de-margarita-nueva-esparta-guia",
        },
        {
          titulo: "Los Roques en Venezuela: cómo llegar, consejos y guía",
          url: "/guia/archipielago-los-roques-guia-de-viaje",
        },
      ],
      destino_slug: "isla-de-margarita",
    },
  },

  // Ficha 74
  {
    id: "guia-seed-074",
    slug: "acarigua-araure-portuguesa-guia",
    titulo: "Acarigua y Araure en Portuguesa: Guía de Ruta y Viaje",
    categoria: "Guía de ciudad y paso de ruta",
    destino: "Acarigua / Araure",
    ciudad: "Acarigua / Araure",
    sector: "Área Metropolitana Acarigua — Araure",
    estado: "Portuguesa",
    latitud: 9.5545,
    longitud: -69.1956,
    coordenadas_texto: "9.5545° N, 69.1956° O",
    status: "borrador",
    updated_at: "2026-12-16T00:00:00Z",
    datos_guia: {
      extracto_corto:
        "Conurbación agrícola y comercial del norte de Portuguesa, punto estratégico en la ruta carretera que enlaza Barquisimeto (Lara) con Cojedes, Guanare y Barinas.",
      enfoque_viajero:
        "Viajeros de negocios agroindustriales, conexiones por carretera y paradas de descanso",
      servicios_confirmados: [
        "Servicios urbanos, banca y comercio",
        "Enlace vial entre Lara y los llanos occidentales",
        "Oferta gastronómica y hotelera de ciudad",
      ],
      contacto_directo: {
        whatsapp: "",
        telefono: "",
        correo: "",
        web: "",
        instagram: "",
      },
      direccion_referencia: "Acarigua — Araure, estado Portuguesa",
      como_llegar:
        "Conectada directamente con Barquisimeto por la Autopista José Antonio Páez / vías regionales hacia el sur, y con San Carlos y Guanare por la Troncal 5.",
      notas_operativas:
        "El clima es cálido; lleva ropa fresca e hidratación y planifica paradas de combustible o descanso antes de continuar por la autopista.",
      zona: {
        destino: "Acarigua / Araure",
        sector: "Norte de Portuguesa",
        resumen_entorno:
          "Funciona como nodo de servicios y paso fluido entre el centroccidente y la región llanera.",
      },
      sitio_cercano: {
        nombre: "Barquisimeto y Guanare",
        relacion:
          "Dos polos cercanos que conectan la actividad urbana de Lara con los llanos de Portuguesa.",
      },
      reportaje_relacionado: {
        titulo: "Guanare en Portuguesa: cómo llegar, clima y guía práctica",
        slug_o_url: "/guia/guanare-portuguesa-guia-de-viaje",
      },
      enlaces_sugeridos: [
        {
          titulo: "Guanare en Portuguesa: cómo llegar, clima y guía práctica",
          url: "/guia/guanare-portuguesa-guia-de-viaje",
        },
        {
          titulo: "San Carlos en Cojedes: guía de ruta y viaje",
          url: "/guia/san-carlos-cojedes-guia-de-ruta",
        },
      ],
      destino_slug: "",
    },
  },

  // Ficha 75
  {
    id: "guia-seed-075",
    slug: "valera-trujillo-guia-de-ruta",
    titulo: "Valera en Trujillo: Guía de Ruta hacia los Andes",
    categoria: "Guía de ciudad y tránsito andino",
    destino: "Valera",
    ciudad: "Valera",
    sector: "Valle del Motatán / Trujillo",
    estado: "Trujillo",
    latitud: 9.3178,
    longitud: -70.6036,
    coordenadas_texto: "9.3178° N, 70.6036° O",
    status: "borrador",
    updated_at: "2026-12-16T00:00:00Z",
    datos_guia: {
      extracto_corto:
        "Principal centro comercial del estado Trujillo, ubicado como bisagra vial entre Lara (vía Carora), Zulia y las rutas de ascenso hacia la ciudad de Trujillo, Boconó y Mérida.",
      enfoque_viajero:
        "Viajeros por carretera hacia los Andes, comercio regional y estadías prácticas de paso",
      servicios_confirmados: [
        "Nodo vial entre Lara, Zulia y Mérida",
        "Servicios urbanos y comerciales completos",
        "Acceso rápido hacia pueblos de montaña trujillanos",
      ],
      contacto_directo: {
        whatsapp: "",
        telefono: "",
        correo: "",
        web: "",
        instagram: "",
      },
      direccion_referencia: "Valera, estado Trujillo",
      como_llegar:
        "Se accede desde Barquisimeto / Carora por la ruta hacia occidente o desde la carretera Panamericana en el sur del Lago.",
      notas_operativas:
        "Buen punto para descansar o abastecerse antes de subir hacia zonas de mayor altitud en Trujillo o Mérida.",
      zona: {
        destino: "Valera",
        sector: "Trujillo",
        resumen_entorno:
          "Reúne actividad comercial activa en el valle y sirve de puerta de entrada hacia atractivos históricos y de montaña cercanos.",
      },
      sitio_cercano: {
        nombre: "Trujillo y Monumento a la Virgen de la Paz",
        relacion:
          "A corta distancia en ascenso, ofrecen vistas panorámicas y clima más fresco.",
      },
      reportaje_relacionado: {
        titulo: "Trujillo y Monumento a la Paz: cómo llegar y guía",
        slug_o_url: "/guia/trujillo-monumento-a-la-paz-guia",
      },
      enlaces_sugeridos: [
        {
          titulo: "Trujillo y Monumento a la Paz: cómo llegar y guía",
          url: "/guia/trujillo-monumento-a-la-paz-guia",
        },
        {
          titulo: "Boconó en Trujillo: clima, cómo llegar y guía de montaña",
          url: "/guia/bocono-trujillo-guia-de-montana",
        },
      ],
      destino_slug: "",
    },
  },

  // Ficha 76
  {
    id: "guia-seed-076",
    slug: "adicora-peninsula-de-paraguana-falcon",
    titulo: "Adícora en Paraguaná, Falcón: Playas, Cómo Llegar y Guía",
    categoria: "Destino costero y deportes acuáticos",
    destino: "Adícora / Paraguaná",
    ciudad: "Adícora",
    sector: "Costa oriental de la Península de Paraguaná",
    estado: "Falcón",
    latitud: 11.9417,
    longitud: -69.8053,
    coordenadas_texto: "11.9417° N, 69.8053° O",
    status: "borrador",
    updated_at: "2026-12-16T00:00:00Z",
    datos_guia: {
      extracto_corto:
        "Pueblo costero en la Península de Paraguaná, reconocido por sus playas amplias, brisa constante y ambiente relajado para quienes disfrutan del kitesurf, windsurf y descanso frente al mar.",
      enfoque_viajero:
        "Aficionados a deportes de viento, familias, parejas y escapadas de playa en Falcón",
      servicios_confirmados: [
        "Playas amplias con viento constante",
        "Ambiente costero relajado",
        "Posadas y gastronomía local frente al mar",
      ],
      contacto_directo: {
        whatsapp: "",
        telefono: "",
        correo: "",
        web: "",
        instagram: "",
      },
      direccion_referencia:
        "Adícora, municipio Falcón, Península de Paraguaná, estado Falcón",
      como_llegar:
        "Se accede por carretera desde Coro cruzando el istmo de los Médanos de Coro hacia el noreste de la Península de Paraguaná.",
      notas_operativas:
        "Llevar protección solar alta, gorra o sombrero, gafas de sol e hidratación constante por la combinación de sol y viento.",
      zona: {
        destino: "Adícora / Paraguaná",
        sector: "Costa oriental de Paraguaná",
        resumen_entorno:
          "Pueblo tranquilo de casas costeras y bahías abiertas que suele ser base preferida para escapadas de fin de semana en el norte falconiano.",
      },
      sitio_cercano: {
        nombre: "Punto Fijo y Parque Nacional Médanos de Coro",
        relacion:
          "Permiten completar el recorrido por la península combinando comercio, paisaje de dunas y playa.",
      },
      reportaje_relacionado: {
        titulo: "Punto Fijo y Península de Paraguaná en Falcón: guía",
        slug_o_url: "/guia/punto-fijo-peninsula-de-paraguana-falcon",
      },
      enlaces_sugeridos: [
        {
          titulo: "Punto Fijo y Península de Paraguaná en Falcón: guía",
          url: "/guia/punto-fijo-peninsula-de-paraguana-falcon",
        },
        {
          titulo: "Médanos de Coro en Falcón: cómo llegar y mejores horarios",
          url: "/guia/medanos-de-coro-falcon-guia",
        },
      ],
      destino_slug: "punto-fijo",
    },
  },

  // Ficha 77
  {
    id: "guia-seed-077",
    slug: "santa-ana-de-coro-casco-historico-falcon",
    titulo: "Santa Ana de Coro en Falcón: Casco Histórico y Guía",
    categoria: "Destino histórico y cultural",
    destino: "Santa Ana de Coro",
    ciudad: "Coro",
    sector: "Zona Colonial / Santa Ana de Coro",
    estado: "Falcón",
    latitud: 11.4045,
    longitud: -69.6734,
    coordenadas_texto: "11.4045° N, 69.6734° O",
    status: "borrador",
    updated_at: "2026-12-16T00:00:00Z",
    datos_guia: {
      extracto_corto:
        "Capital del estado Falcón y ciudad patrimonial reconocida por su arquitectura colonial de tierra cruda, calles empedradas, iglesias antiguas y cercanía inmediata con los Médanos de Coro.",
      enfoque_viajero:
        "Amantes de la historia, fotografía arquitectónica, cultura y rutas por el occidente falconiano",
      servicios_confirmados: [
        "Casco histórico de arquitectura colonial",
        "Plazas, iglesias y casonas patrimoniales",
        "Acceso inmediato a los Médanos de Coro",
      ],
      contacto_directo: {
        whatsapp: "",
        telefono: "",
        correo: "",
        web: "",
        instagram: "",
      },
      direccion_referencia:
        "Casco histórico de Santa Ana de Coro, municipio Miranda, estado Falcón",
      como_llegar:
        "Se conecta por carretera desde Lara/Zulia hacia el norte falconiano y sirve como puerta de entrada terrestre hacia la Península de Paraguaná.",
      notas_operativas:
        "Recorrer el centro colonial en la mañana o al caer la tarde para evitar las horas de mayor calor; llevar calzado cómodo e hidratación.",
      zona: {
        destino: "Santa Ana de Coro",
        sector: "Casco Histórico",
        resumen_entorno:
          "Reúne patrimonio arquitectónico único junto con acceso rápido a dunas y rutas costeras de Falcón.",
      },
      sitio_cercano: {
        nombre: "Parque Nacional Médanos de Coro",
        relacion:
          "A pocos minutos del casco urbano, permite unir historia colonial y paisaje desértico en un mismo día.",
      },
      reportaje_relacionado: {
        titulo: "Médanos de Coro en Falcón: cómo llegar y mejores horarios",
        slug_o_url: "/guia/medanos-de-coro-falcon-guia",
      },
      enlaces_sugeridos: [
        {
          titulo: "Médanos de Coro en Falcón: cómo llegar y mejores horarios",
          url: "/guia/medanos-de-coro-falcon-guia",
        },
        {
          titulo: "Adícora en Paraguaná, Falcón: playas, cómo llegar y guía",
          url: "/guia/adicora-peninsula-de-paraguana-falcon",
        },
      ],
      destino_slug: "medanos-de-coro",
    },
  },

  // Ficha 78
  {
    id: "guia-seed-078",
    slug: "el-valle-del-espiritu-santo-pampatar-margarita",
    titulo: "El Valle del Espíritu Santo y Pampatar en Margarita",
    categoria: "Destino cultural y costero",
    destino: "Isla de Margarita",
    ciudad: "Pampatar / El Valle",
    sector: "Municipio García y Maneiro — Margarita",
    estado: "Nueva Esparta",
    latitud: 10.9852,
    longitud: -63.8458,
    coordenadas_texto: "10.9852° N, 63.8458° O",
    status: "borrador",
    updated_at: "2026-12-16T00:00:00Z",
    datos_guia: {
      extracto_corto:
        "Corredor cultural, religioso y gastronómico de la Isla de Margarita que une la devoción en El Valle del Espíritu Santo con la bahía, historia y restaurantes de Pampatar.",
      enfoque_viajero:
        "Familias, viajeros culturales, gastronomía isleña y estadías en el este de Margarita",
      servicios_confirmados: [
        "Patrimonio religioso y cultural de la isla",
        "Oferta gastronómica destacada en Pampatar",
        "Acceso cercano a playas y zonas comerciales",
      ],
      contacto_directo: {
        whatsapp: "",
        telefono: "",
        correo: "",
        web: "",
        instagram: "",
      },
      direccion_referencia:
        "El Valle del Espíritu Santo y Pampatar, Isla de Margarita, estado Nueva Esparta",
      como_llegar:
        "Fácil acceso vehicular desde Porlamar o el aeropuerto insular siguiendo las vías principales hacia el este de la isla.",
      notas_operativas:
        "En septiembre o fechas festivas suele haber mayor afluencia en El Valle; planificar horarios con antelación y llevar hidratación.",
      zona: {
        destino: "Isla de Margarita",
        sector: "El Valle / Pampatar",
        resumen_entorno:
          "Combina tradición insular, tranquilidad de bahía y algunos de los corredores gastronómicos más activos de Nueva Esparta.",
      },
      sitio_cercano: {
        nombre: "Porlamar y playas del este de Margarita",
        relacion:
          "Permiten completar el día entre compras, paseos y mar.",
      },
      reportaje_relacionado: {
        titulo: "Isla de Margarita en Nueva Esparta: guía de playa y viaje",
        slug_o_url: "/guia/isla-de-margarita-nueva-esparta-guia",
      },
      enlaces_sugeridos: [
        {
          titulo: "Isla de Margarita en Nueva Esparta: guía de playa y viaje",
          url: "/guia/isla-de-margarita-nueva-esparta-guia",
        },
        {
          titulo: "Isla de Coche en Nueva Esparta: cómo llegar y playas",
          url: "/guia/isla-de-coche-nueva-esparta-guia",
        },
      ],
      destino_slug: "isla-de-margarita",
    },
  },

  // Ficha 79
  {
    id: "guia-seed-079",
    slug: "barcelona-anzoategui-guia-de-viaje",
    titulo: "Barcelona en Anzoátegui: Historia, Aeropuerto y Guía",
    categoria: "Guía de ciudad y destino histórico",
    destino: "Barcelona / Puerto La Cruz",
    ciudad: "Barcelona",
    sector: "Casco Histórico / Conurbación Anzoátegui",
    estado: "Anzoátegui",
    latitud: 10.1362,
    longitud: -64.6862,
    coordenadas_texto: "10.1362° N, 64.6862° O",
    status: "borrador",
    updated_at: "2026-12-16T00:00:00Z",
    datos_guia: {
      extracto_corto:
        "Capital del estado Anzoátegui e integrante del área metropolitana junto a Lechería y Puerto La Cruz, con patrimonio histórico colonial y el principal aeropuerto de la zona.",
      enfoque_viajero:
        "Viajeros de negocios, tránsito aéreo oriental y visitantes interesados en historia local",
      servicios_confirmados: [
        "Aeropuerto General José Antonio Anzoátegui",
        "Casco histórico colonial",
        "Conexión directa con Lechería y Puerto La Cruz",
      ],
      contacto_directo: {
        whatsapp: "",
        telefono: "",
        correo: "",
        web: "",
        instagram: "",
      },
      direccion_referencia:
        "Barcelona, municipio Simón Bolívar, estado Anzoátegui",
      como_llegar:
        "Conectada por carretera con el centro y oriente del país y por vía aérea a través del aeropuerto regional de Barcelona.",
      notas_operativas:
        "Prever tiempos de traslado entre Barcelona, Lechería y Puerto La Cruz según horas pico urbanas; llevar ropa fresca por el clima costero.",
      zona: {
        destino: "Barcelona / Puerto La Cruz",
        sector: "Área Metropolitana de Anzoátegui",
        resumen_entorno:
          "Funciona como nodo histórico y aéreo del oriente anzoatiguense, a corta distancia de las marinas y playas de Lechería y Puerto La Cruz.",
      },
      sitio_cercano: {
        nombre: "Puerto La Cruz y Lechería",
        relacion:
          "Complementan la estadía con zonas de playa, paseos marítimos y gastronomía.",
      },
      reportaje_relacionado: {
        titulo: "Puerto La Cruz y Lechería en Anzoátegui: guía de viaje",
        slug_o_url: "/guia/puerto-la-cruz-lecheria-anzoategui-guia",
      },
      enlaces_sugeridos: [
        {
          titulo: "Puerto La Cruz y Lechería en Anzoátegui: guía de viaje",
          url: "/guia/puerto-la-cruz-lecheria-anzoategui-guia",
        },
        {
          titulo: "Parque Nacional Mochima: cómo llegar y guía de playas",
          url: "/guia/parque-nacional-mochima-sucre-anzoategui",
        },
      ],
      destino_slug: "puerto-la-cruz",
    },
  },

  // Ficha 80
  {
    id: "guia-seed-080",
    slug: "jaji-merida-pueblo-colonial-guia",
    titulo: "Jají en Mérida: Pueblo Colonial, Cómo Llegar y Guía",
    categoria: "Destino de montaña y pueblo colonial",
    destino: "Jají / Mérida",
    ciudad: "Jají",
    sector: "Municipio Campo Elías / Ruta colonial de Mérida",
    estado: "Mérida",
    latitud: 8.5678,
    longitud: -71.3456,
    coordenadas_texto: "8.5678° N, 71.3456° O",
    status: "borrador",
    updated_at: "2026-12-16T00:00:00Z",
    datos_guia: {
      extracto_corto:
        "Pintoresco pueblo colonial de montaña cercano a la ciudad de Mérida, valorado por su arquitectura tradicional, clima fresco, plaza central y entorno rural verde.",
      enfoque_viajero:
        "Parejas, familias, fotografía de pueblos coloniales y paseos de medio día desde Mérida",
      servicios_confirmados: [
        "Arquitectura colonial restaurada",
        "Clima fresco de montaña",
        "Cercanía a la ciudad de Mérida",
      ],
      contacto_directo: {
        whatsapp: "",
        telefono: "",
        correo: "",
        web: "",
        instagram: "",
      },
      direccion_referencia: "Jají, municipio Campo Elías, estado Mérida",
      como_llegar:
        "Se accede por carretera de montaña saliendo desde el oeste de la ciudad de Mérida en dirección hacia Campo Elías y la ruta de Jají.",
      notas_operativas:
        "Llevar abrigo ligero para la neblina de la tarde, calzado cómodo para caminar y conducir con precaución en curvas de montaña.",
      zona: {
        destino: "Jají / Mérida",
        sector: "Cordillera de Mérida",
        resumen_entorno:
          "Escapada tranquila de aire fresco y paisaje serrano, ideal para combinar con otras paradas andinas de la zona.",
      },
      sitio_cercano: {
        nombre: "Ciudad de Mérida y Páramo de Mucubají",
        relacion:
          "Permiten armar un itinerario completo de pueblos coloniales y alta montaña en Mérida.",
      },
      reportaje_relacionado: {
        titulo: "Páramo de Mucubají y Santo Domingo en Mérida: guía",
        slug_o_url: "/guia/paramo-de-mucubaji-santo-domingo-merida",
      },
      enlaces_sugeridos: [
        {
          titulo: "Mérida y Sierra Nevada: cómo llegar, clima y guía",
          url: "/guia/merida-sierra-nevada-guia-de-viaje",
        },
        {
          titulo: "Páramo de Mucubají y Santo Domingo en Mérida: guía",
          url: "/guia/paramo-de-mucubaji-santo-domingo-merida",
        },
      ],
      destino_slug: "merida",
    },
  },

  // =========================================================================
  // LOTE 5 — FICHAS 81 A 107
  // =========================================================================

  // Ficha 81
  {
    id: "guia-seed-081",
    slug: "bailadores-valle-del-mocoties-merida",
    titulo: "Bailadores en Mérida: Valle del Mocotíes y Guía de Viaje",
    categoria: "Destino de montaña y naturaleza",
    destino: "Bailadores",
    ciudad: "Bailadores",
    sector: "Valle del Mocotíes / Municipio Rivas Dávila",
    estado: "Mérida",
    latitud: 8.2547,
    longitud: -71.8258,
    coordenadas_texto: "8.2547° N, 71.8258° O",
    status: "borrador",
    updated_at: "2026-12-16T00:00:00Z",
    datos_guia: {
      extracto_corto:
        "Localidad andina de clima fresco en el suroeste del estado Mérida, conocida por sus cultivos de altura, paisajes verdes y atractivos naturales como la Cascada India Carú.",
      enfoque_viajero:
        "Familias, parejas, amantes del clima de montaña y rutas tranquilas entre Mérida y Táchira",
      servicios_confirmados: [
        "Clima fresco de montaña",
        "Paisajes agrícolas del valle del Mocotíes",
        "Acceso a atractivos naturales y miradores",
      ],
      contacto_directo: {
        whatsapp: "",
        telefono: "",
        correo: "",
        web: "",
        instagram: "",
      },
      direccion_referencia: "Bailadores, municipio Rivas Dávila, estado Mérida",
      como_llegar:
        "Se accede por carretera siguiendo el corredor vial del Mocotíes desde Mérida hacia Tovar y Bailadores, o desde Táchira.",
      notas_operativas:
        "Llevar abrigo ligero para la tarde, calzado cómodo y conducir con calma en los tramos de montaña.",
      zona: {
        destino: "Bailadores",
        sector: "Valle del Mocotíes",
        resumen_entorno:
          "Combina tranquilidad rural, valles cultivados y fácil enlace hacia otros pueblos andinos de Mérida y Táchira.",
      },
      sitio_cercano: {
        nombre: "Mérida y San Cristóbal",
        relacion:
          "Permiten articular una ruta andina completa entre ambos estados.",
      },
      reportaje_relacionado: {
        titulo: "Mérida y Sierra Nevada: cómo llegar, clima y guía",
        slug_o_url: "/guia/merida-sierra-nevada-guia-de-viaje",
      },
      enlaces_sugeridos: [
        {
          titulo: "Mérida y Sierra Nevada: cómo llegar, clima y guía",
          url: "/guia/merida-sierra-nevada-guia-de-viaje",
        },
        {
          titulo: "San Cristóbal en Táchira: cómo llegar, clima y guía",
          url: "/guia/san-cristobal-tachira-guia-de-viaje",
        },
      ],
      destino_slug: "merida",
    },
  },

  // Ficha 82
  {
    id: "guia-seed-082",
    slug: "galipan-avila-la-guaira-guia",
    titulo: "Galipán en El Ávila: Cómo Llegar, Clima y Gastronomía",
    categoria: "Destino de montaña y gastronomía",
    destino: "Galipán / El Ávila",
    ciudad: "Galipán",
    sector: "Vertiente norte del Waraira Repano (El Ávila)",
    estado: "La Guaira",
    latitud: 10.5625,
    longitud: -66.8986,
    coordenadas_texto: "10.5625° N, 66.8986° O",
    status: "borrador",
    updated_at: "2026-12-16T00:00:00Z",
    datos_guia: {
      extracto_corto:
        "Pueblo de montaña ubicado en la ladera norte del Waraira Repano, reconocido por su clima fresco, flores, gastronomía local y vistas panorámicas hacia el mar Caribe.",
      enfoque_viajero:
        "Parejas, familias, paseos gastronómicos y escapadas cortas desde Caracas o La Guaira",
      servicios_confirmados: [
        "Clima fresco de montaña sobre la costa",
        "Oferta gastronómica y posadas de montaña",
        "Miradores hacia el litoral central",
      ],
      contacto_directo: {
        whatsapp: "",
        telefono: "",
        correo: "",
        web: "",
        instagram: "",
      },
      direccion_referencia:
        "Galipán, Parque Nacional Waraira Repano, estado La Guaira",
      como_llegar:
        "Se accede en vehículos rústicos autorizados desde Caracas (sector Cotiza o teleférico) o desde Macuto en el litoral central.",
      notas_operativas:
        "Llevar abrigo ligero para la neblina y la tarde, calzado cerrado y confirmar traslados de regreso con antelación.",
      zona: {
        destino: "Galipán / El Ávila",
        sector: "Waraira Repano",
        resumen_entorno:
          "Escapada singular a pocos minutos de Caracas donde se combinan montaña, neblina y vista abierta al mar.",
      },
      sitio_cercano: {
        nombre: "Hotel Humboldt y La Guaira",
        relacion:
          "Complementan el recorrido entre la cima del Ávila y la costa.",
      },
      reportaje_relacionado: {
        titulo: "Hotel Humboldt en El Ávila, Caracas: cómo llegar y guía",
        slug_o_url: "/guia/hotel-humboldt-caracas-avila",
      },
      enlaces_sugeridos: [
        {
          titulo: "Hotel Humboldt en El Ávila, Caracas: cómo llegar y guía",
          url: "/guia/hotel-humboldt-caracas-avila",
        },
        {
          titulo: "La Guaira y Litoral Central: playas, acceso y guía",
          url: "/guia/la-guaira-litoral-central-guia",
        },
      ],
      destino_slug: "la-guaira",
    },
  },

  // Ficha 83
  {
    id: "guia-seed-083",
    slug: "juan-griego-isla-de-margarita-guia",
    titulo: "Juan Griego en Margarita: Atardeceres, Cómo Llegar y Guía",
    categoria: "Destino costero y mirador",
    destino: "Isla de Margarita",
    ciudad: "Juan Griego",
    sector: "Municipio Marcano — Costa norte de Margarita",
    estado: "Nueva Esparta",
    latitud: 11.0844,
    longitud: -63.9656,
    coordenadas_texto: "11.0844° N, 63.9656° O",
    status: "borrador",
    updated_at: "2026-12-16T00:00:00Z",
    datos_guia: {
      extracto_corto:
        "Localidad costera del norte de la Isla de Margarita famosa por su bahía, su ambiente tradicional y algunos de los atardeceres más fotografiados del Caribe venezolano.",
      enfoque_viajero:
        "Parejas, viajeros de playa, fotografía de atardeceres y recorridos por el norte de Margarita",
      servicios_confirmados: [
        "Bahía y paseo costero tradicional",
        "Miradores hacia la puesta de sol",
        "Gastronomía local y comercio",
      ],
      contacto_directo: {
        whatsapp: "",
        telefono: "",
        correo: "",
        web: "",
        instagram: "",
      },
      direccion_referencia:
        "Juan Griego, municipio Marcano, Isla de Margarita, estado Nueva Esparta",
      como_llegar:
        "Se accede por carretera desde Porlamar o Pampatar hacia el noroeste de la isla.",
      notas_operativas:
        "Llevar hidratación y protección solar durante el día, y llegar antes de las 5:30 p.m. para disfrutar del atardecer frente a la bahía.",
      zona: {
        destino: "Isla de Margarita",
        sector: "Juan Griego / Norte",
        resumen_entorno:
          "Pueblo pesquero y comercial con ritmo relajado y gran atractivo visual al caer la tarde.",
      },
      sitio_cercano: {
        nombre: "Porlamar y El Valle del Espíritu Santo",
        relacion:
          "Permiten completar el itinerario insular combinando costa, cultura y compras.",
      },
      reportaje_relacionado: {
        titulo: "Isla de Margarita en Nueva Esparta: guía de playa y viaje",
        slug_o_url: "/guia/isla-de-margarita-nueva-esparta-guia",
      },
      enlaces_sugeridos: [
        {
          titulo: "Isla de Margarita en Nueva Esparta: guía de playa y viaje",
          url: "/guia/isla-de-margarita-nueva-esparta-guia",
        },
        {
          titulo: "El Valle del Espíritu Santo y Pampatar en Margarita: guía",
          url: "/guia/el-valle-del-espiritu-santo-pampatar-margarita",
        },
      ],
      destino_slug: "isla-de-margarita",
    },
  },

  // Ficha 84
  {
    id: "guia-seed-084",
    slug: "tovar-merida-guia-de-viaje",
    titulo: "Tovar en Mérida: Ubicación, Cómo Llegar y Guía Práctica",
    categoria: "Destino de ciudad y montaña",
    destino: "Tovar",
    ciudad: "Tovar",
    sector: "Valle del Mocotíes / Mérida",
    estado: "Mérida",
    latitud: 8.3328,
    longitud: -71.7586,
    coordenadas_texto: "8.3328° N, 71.7586° O",
    status: "borrador",
    updated_at: "2026-12-16T00:00:00Z",
    datos_guia: {
      extracto_corto:
        "Ciudad andina del valle del Mocotíes en el estado Mérida, con fuerte tradición cultural, clima templado a fresco y ubicación clave para explorar Bailadores y los pueblos del sur merideño.",
      enfoque_viajero:
        "Viajeros culturales, rutas por carretera en los Andes y base intermedia hacia Bailadores",
      servicios_confirmados: [
        "Servicios urbanos en el valle del Mocotíes",
        "Tradición cultural y artística local",
        "Enlace vial hacia Bailadores y Mérida",
      ],
      contacto_directo: {
        whatsapp: "",
        telefono: "",
        correo: "",
        web: "",
        instagram: "",
      },
      direccion_referencia: "Tovar, municipio Tovar, estado Mérida",
      como_llegar:
        "Conectada por la carretera que une la ciudad de Mérida con El Vigía y el eje hacia Bailadores y Táchira.",
      notas_operativas:
        "Buen punto para abastecerse o hacer parada antes de subir hacia Bailadores o continuar rumbo al estado Táchira.",
      zona: {
        destino: "Tovar",
        sector: "Valle del Mocotíes",
        resumen_entorno:
          "Reúne dinámica comercial regional en un valle rodeado de montañas verdes.",
      },
      sitio_cercano: {
        nombre: "Bailadores",
        relacion:
          "A pocos kilómetros en ascenso, ofrece clima más fresco y paisajes agrícolas.",
      },
      reportaje_relacionado: {
        titulo: "Bailadores en Mérida: Valle del Mocotíes y guía de viaje",
        slug_o_url: "/guia/bailadores-valle-del-mocoties-merida",
      },
      enlaces_sugeridos: [
        {
          titulo: "Bailadores en Mérida: Valle del Mocotíes y guía de viaje",
          url: "/guia/bailadores-valle-del-mocoties-merida",
        },
        {
          titulo: "Mérida y Sierra Nevada: cómo llegar, clima y guía",
          url: "/guia/merida-sierra-nevada-guia-de-viaje",
        },
      ],
      destino_slug: "merida",
    },
  },

  // Ficha 85
  {
    id: "guia-seed-085",
    slug: "san-antonio-del-tachira-guia-de-viaje",
    titulo: "San Antonio del Táchira: Guía de Tránsito y Acceso",
    categoria: "Guía de ciudad y tránsito",
    destino: "San Antonio del Táchira",
    ciudad: "San Antonio del Táchira",
    sector: "Eje Fronterizo / Municipio Bolívar",
    estado: "Táchira",
    latitud: 7.8147,
    longitud: -72.4431,
    coordenadas_texto: "7.8147° N, 72.4431° O",
    status: "borrador",
    updated_at: "2026-12-16T00:00:00Z",
    datos_guia: {
      extracto_corto:
        "Ciudad fronteriza del estado Táchira con clima cálido a templado y papel estratégico como corredor de tránsito terrestre y comercial hacia los Andes venezolanos.",
      enfoque_viajero:
        "Viajeros en tránsito terrestre, comercio regional y conexiones hacia San Cristóbal",
      servicios_confirmados: [
        "Nodo de tránsito terrestre en Táchira",
        "Servicios comerciales y hotelería de paso",
        "Conexión directa con San Cristóbal",
      ],
      contacto_directo: {
        whatsapp: "",
        telefono: "",
        correo: "",
        web: "",
        instagram: "",
      },
      direccion_referencia:
        "San Antonio del Táchira, municipio Bolívar, estado Táchira",
      como_llegar:
        "Conectada por carretera con San Cristóbal a través del corredor vial de la frontera tachirense.",
      notas_operativas:
        "Llevar documentación vigente al día y verificar condiciones de paso y horarios antes de desplazarse por la zona fronteriza.",
      zona: {
        destino: "San Antonio del Táchira",
        sector: "Frontera Táchira",
        resumen_entorno:
          "Funciona como punto de entrada y salida terrestre en el suroccidente del país.",
      },
      sitio_cercano: {
        nombre: "San Cristóbal",
        relacion:
          "Principal centro urbano y hotelero cercano para continuar el viaje por los Andes.",
      },
      reportaje_relacionado: {
        titulo: "San Cristóbal en Táchira: cómo llegar, clima y guía",
        slug_o_url: "/guia/san-cristobal-tachira-guia-de-viaje",
      },
      enlaces_sugeridos: [
        {
          titulo: "San Cristóbal en Táchira: cómo llegar, clima y guía",
          url: "/guia/san-cristobal-tachira-guia-de-viaje",
        },
        {
          titulo: "Mérida y Sierra Nevada: cómo llegar, clima y guía",
          url: "/guia/merida-sierra-nevada-guia-de-viaje",
        },
      ],
      destino_slug: "",
    },
  },

  // Ficha 86
  {
    id: "guia-seed-086",
    slug: "rio-caribe-peninsula-de-paria-sucre",
    titulo: "Río Caribe en Paria, Sucre: Playas, Cacao y Guía",
    categoria: "Destino costero y colonial",
    destino: "Río Caribe / Paria",
    ciudad: "Río Caribe",
    sector: "Península de Paria / Municipio Arismendi",
    estado: "Sucre",
    latitud: 10.6978,
    longitud: -63.1097,
    coordenadas_texto: "10.6978° N, 63.1097° O",
    status: "borrador",
    updated_at: "2026-12-16T00:00:00Z",
    datos_guia: {
      extracto_corto:
        "Pintoresco pueblo costero en la Península de Paria del estado Sucre, valorado por su arquitectura tradicional, tradición cacaotera, puerto pesquero y cercanía con playas tranquilas.",
      enfoque_viajero:
        "Parejas, viajeros culturales, amantes del cacao y escapadas de playa con ritmo pausado",
      servicios_confirmados: [
        "Arquitectura costera tradicional",
        "Acceso a playas de la Península de Paria",
        "Entorno tranquilo y gastronomía local",
      ],
      contacto_directo: {
        whatsapp: "",
        telefono: "",
        correo: "",
        web: "",
        instagram: "",
      },
      direccion_referencia: "Río Caribe, municipio Arismendi, estado Sucre",
      como_llegar:
        "Se accede por carretera desde Carúpano siguiendo el corredor costero hacia el este en la Península de Paria.",
      notas_operativas:
        "Llevar protección solar, hidratación y efectivo o medios de pago acordados previamente; confirmar disponibilidad de posadas antes de viajar.",
      zona: {
        destino: "Río Caribe / Paria",
        sector: "Península de Paria",
        resumen_entorno:
          "Combina casonas coloridas, cultura pesquera y rutas hacia haciendas cacaoteras y bahías del Caribe oriental.",
      },
      sitio_cercano: {
        nombre: "Carúpano",
        relacion:
          "Principal centro de servicios cercano para abastecerse y enlazar con el resto del estado Sucre.",
      },
      reportaje_relacionado: {
        titulo: "Carúpano y Península de Paria en Sucre: guía de viaje",
        slug_o_url: "/guia/carupano-peninsula-de-paria-sucre",
      },
      enlaces_sugeridos: [
        {
          titulo: "Carúpano y Península de Paria en Sucre: guía de viaje",
          url: "/guia/carupano-peninsula-de-paria-sucre",
        },
        {
          titulo: "Cumaná en Sucre: historia, cómo llegar y guía práctica",
          url: "/guia/cumana-sucre-guia-de-viaje",
        },
      ],
      destino_slug: "mochima",
    },
  },

  // Ficha 87
  {
    id: "guia-seed-087",
    slug: "el-morro-lecheria-anzoategui-guia",
    titulo: "El Morro en Lechería, Anzoátegui: Marinas y Guía",
    categoria: "Destino costero y náutico",
    destino: "Lechería / Puerto La Cruz",
    ciudad: "Lechería",
    sector: "Complejo Turístico El Morro / Lechería",
    estado: "Anzoátegui",
    latitud: 10.2014,
    longitud: -64.6852,
    coordenadas_texto: "10.2014° N, 64.6852° O",
    status: "borrador",
    updated_at: "2026-12-16T00:00:00Z",
    datos_guia: {
      extracto_corto:
        "Zona náutica, residencial y turística en Lechería, estado Anzoátegui, caracterizada por sus canales navegables, marinas, restaurantes frente al agua y playas urbanas.",
      enfoque_viajero:
        "Familias, viajeros de costa, paseos en embarcación y escapadas gastronómicas en el oriente",
      servicios_confirmados: [
        "Canales navegables y marinas",
        "Oferta gastronómica y comercial frente al agua",
        "Cercanía a playas de Lechería",
      ],
      contacto_directo: {
        whatsapp: "",
        telefono: "",
        correo: "",
        web: "",
        instagram: "",
      },
      direccion_referencia:
        "Complejo Turístico El Morro, Lechería, estado Anzoátegui",
      como_llegar:
        "Fácil acceso vehicular desde Barcelona y Puerto La Cruz a través de las avenidas principales del área metropolitana anzoatiguense.",
      notas_operativas:
        "Llevar protección solar e hidratación; los atardeceres en la zona del cerro y la costa suelen ser el mejor momento para paseos.",
      zona: {
        destino: "Lechería / Puerto La Cruz",
        sector: "El Morro",
        resumen_entorno:
          "Área moderna y ordenada que sirve como base cómoda para moverse hacia las playas y cayos del oriente.",
      },
      sitio_cercano: {
        nombre: "Puerto La Cruz y Parque Nacional Mochima",
        relacion:
          "Permiten complementar la estadía con salidas marítimas hacia islas cercanas.",
      },
      reportaje_relacionado: {
        titulo: "Puerto La Cruz y Lechería en Anzoátegui: guía de viaje",
        slug_o_url: "/guia/puerto-la-cruz-lecheria-anzoategui-guia",
      },
      enlaces_sugeridos: [
        {
          titulo: "Puerto La Cruz y Lechería en Anzoátegui: guía de viaje",
          url: "/guia/puerto-la-cruz-lecheria-anzoategui-guia",
        },
        {
          titulo: "Barcelona en Anzoátegui: historia, cómo llegar y guía",
          url: "/guia/barcelona-anzoategui-guia-de-viaje",
        },
      ],
      destino_slug: "lecheria",
    },
  },

  // Ficha 88
  {
    id: "guia-seed-088",
    slug: "cabo-san-roman-paraguana-falcon",
    titulo: "Cabo San Román en Paraguaná, Falcón: Cómo Llegar y Guía",
    categoria: "Atractivo natural y geográfico",
    destino: "Península de Paraguaná",
    ciudad: "Península de Paraguaná",
    sector: "Extremo norte de la Península de Paraguaná",
    estado: "Falcón",
    latitud: 12.1969,
    longitud: -70.0089,
    coordenadas_texto: "12.1969° N, 70.0089° O",
    status: "borrador",
    updated_at: "2026-12-16T00:00:00Z",
    datos_guia: {
      extracto_corto:
        "Punto geográfico más al norte de la Venezuela continental, ubicado en el extremo de la Península de Paraguaná, con acantilados bajos, faro y vistas despejadas hacia el mar Caribe.",
      enfoque_viajero:
        "Viajeros por carretera, fotografía de paisaje y rutas de exploración en el estado Falcón",
      servicios_confirmados: [
        "Hito geográfico y mirador natural",
        "Vistas abiertas al Caribe",
        "Parada icónica en el recorrido por Paraguaná",
      ],
      contacto_directo: {
        whatsapp: "",
        telefono: "",
        correo: "",
        web: "",
        instagram: "",
      },
      direccion_referencia:
        "Cabo San Román, municipio Falcón, Península de Paraguaná, estado Falcón",
      como_llegar:
        "Se accede por carretera hacia el extremo norte de la Península de Paraguaná partiendo desde Adícora o Punto Fijo.",
      notas_operativas:
        "Llevar abundante agua, combustible suficiente antes de salir de centros poblados, protección solar y regresar con luz diurna.",
      zona: {
        destino: "Península de Paraguaná",
        sector: "Norte de Falcón",
        resumen_entorno:
          "Paisaje árido, ventoso y solitario que ofrece una perspectiva geográfica única dentro de Venezuela.",
      },
      sitio_cercano: {
        nombre: "Adícora y Punto Fijo",
        relacion:
          "Funcionan como bases de hospedaje, comida y abastecimiento para completar la ruta.",
      },
      reportaje_relacionado: {
        titulo: "Adícora en Paraguaná, Falcón: playas, cómo llegar y guía",
        slug_o_url: "/guia/adicora-peninsula-de-paraguana-falcon",
      },
      enlaces_sugeridos: [
        {
          titulo: "Adícora en Paraguaná, Falcón: playas, cómo llegar y guía",
          url: "/guia/adicora-peninsula-de-paraguana-falcon",
        },
        {
          titulo: "Punto Fijo y Península de Paraguaná en Falcón: guía",
          url: "/guia/punto-fijo-peninsula-de-paraguana-falcon",
        },
      ],
      destino_slug: "punto-fijo",
    },
  },

  // Ficha 89
  {
    id: "guia-seed-089",
    slug: "el-junquito-ruta-de-montana-caracas",
    titulo: "El Junquito en Caracas: Cómo Llegar, Clima y Ruta",
    categoria: "Destino de montaña y paso de ruta",
    destino: "El Junquito",
    ciudad: "El Junquito",
    sector: "Corredor Caracas — El Junquito — Colonia Tovar",
    estado: "Distrito Capital",
    latitud: 10.4667,
    longitud: -67.0833,
    coordenadas_texto: "10.4667° N, 67.0833° O",
    status: "borrador",
    updated_at: "2026-12-16T00:00:00Z",
    datos_guia: {
      extracto_corto:
        "Corredor de montaña al oeste de Caracas muy visitado por su clima frío, neblina, gastronomía típica y por ser una de las rutas tradicionales hacia la Colonia Tovar.",
      enfoque_viajero:
        "Familias, escapadas de medio día desde Caracas y viajeros rumbo a la Colonia Tovar",
      servicios_confirmados: [
        "Clima frío de montaña",
        "Paradas gastronómicas tradicionales",
        "Conexión hacia la Colonia Tovar",
      ],
      contacto_directo: {
        whatsapp: "",
        telefono: "",
        correo: "",
        web: "",
        instagram: "",
      },
      direccion_referencia:
        "Carretera Caracas — El Junquito, Distrito Capital",
      como_llegar:
        "Se accede desde el oeste de Caracas subiendo por la carretera hacia El Junquito.",
      notas_operativas:
        "Llevar abrigo ligero para la neblina y revisar frenos y estado de la vía antes de continuar hacia la Colonia Tovar.",
      zona: {
        destino: "El Junquito",
        sector: "Oeste de Caracas / Cordillera",
        resumen_entorno:
          "Alternativa rápida de clima fresco sin alejarse demasiado del área metropolitana de Caracas.",
      },
      sitio_cercano: {
        nombre: "Colonia Tovar",
        relacion:
          "Continuación natural de la ruta de montaña para estadías de fin de semana.",
      },
      reportaje_relacionado: {
        titulo: "Colonia Tovar en Aragua: cómo llegar, clima y guía",
        slug_o_url: "/guia/colonia-tovar-aragua-guia-de-montana",
      },
      enlaces_sugeridos: [
        {
          titulo: "Colonia Tovar en Aragua: cómo llegar, clima y guía",
          url: "/guia/colonia-tovar-aragua-guia-de-montana",
        },
        {
          titulo: "Dónde hospedarse en Caracas: guía por zonas y consejos",
          url: "/guia/caracas-zonas-y-consejos",
        },
      ],
      destino_slug: "colonia-tovar",
    },
  },

  // Ficha 90
  {
    id: "guia-seed-090",
    slug: "san-juan-de-los-morros-guarico-guia",
    titulo: "San Juan de los Morros en Guárico: Cómo Llegar y Guía",
    categoria: "Destino de naturaleza y ruta",
    destino: "San Juan de los Morros",
    ciudad: "San Juan de los Morros",
    sector: "Municipio Juan Germán Roscio / Morros de San Juan",
    estado: "Guárico",
    latitud: 9.9115,
    longitud: -67.3536,
    coordenadas_texto: "9.9115° N, 67.3536° O",
    status: "borrador",
    updated_at: "2026-12-16T00:00:00Z",
    datos_guia: {
      extracto_corto:
        "Capital del estado Guárico y puerta de entrada a los llanos centrales, distinguida por las singulares formaciones rocosas de los Morros de San Juan.",
      enfoque_viajero:
        "Viajeros por carretera hacia el sur, senderismo ligero, fotografía y rutas llaneras",
      servicios_confirmados: [
        "Formaciones rocosas emblemáticas",
        "Servicios urbanos en el acceso a los llanos",
        "Conexión carretera desde Aragua y Carabobo",
      ],
      contacto_directo: {
        whatsapp: "",
        telefono: "",
        correo: "",
        web: "",
        instagram: "",
      },
      direccion_referencia: "San Juan de los Morros, estado Guárico",
      como_llegar:
        "Se accede por carretera desde Maracay / Villa de Cura hacia el sur en dirección a los llanos centrales.",
      notas_operativas:
        "Llevar ropa fresca, calzado cómodo e hidratación; es un buen punto de abastecimiento antes de continuar hacia Calabozo o Apure.",
      zona: {
        destino: "San Juan de los Morros",
        sector: "Norte de Guárico",
        resumen_entorno:
          "Combina relieve montañoso con el inicio de las extensas llanuras del centro del país.",
      },
      sitio_cercano: {
        nombre: "Corredor de los Llanos Centrales y Maracay",
        relacion:
          "Permiten enlazar el centro industrial con las sabanas guariqueñas.",
      },
      reportaje_relacionado: {
        titulo: "Guárico y Llanos Centrales: guía de ruta y viaje",
        slug_o_url: "/guia/guarico-llanos-centrales-guia",
      },
      enlaces_sugeridos: [
        {
          titulo: "Guárico y Llanos Centrales: guía de ruta y viaje",
          url: "/guia/guarico-llanos-centrales-guia",
        },
        {
          titulo: "Apure y los Llanos Venezolanos: guía de fauna y viaje",
          url: "/guia/apure-llanos-venezolanos-guia",
        },
      ],
      destino_slug: "",
    },
  },

  // Ficha 91
  {
    id: "guia-seed-091",
    slug: "apartaderos-collado-del-condor-merida",
    titulo: "Apartaderos y Collado del Cóndor en Mérida: Guía",
    categoria: "Destino de alta montaña y mirador",
    destino: "Apartaderos / Páramo",
    ciudad: "Apartaderos",
    sector: "Carretera Trasandina / Páramo de Mérida",
    estado: "Mérida",
    latitud: 8.8031,
    longitud: -70.8558,
    coordenadas_texto: "8.8031° N, 70.8558° O",
    status: "borrador",
    updated_at: "2026-12-16T00:00:00Z",
    datos_guia: {
      extracto_corto:
        "Punto emblemático de la Cordillera de Mérida en la Carretera Trasandina, muy cerca del Collado del Cóndor (Pico El Águila), reconocido por su clima frío de páramo y paisajes de frailejones.",
      enfoque_viajero:
        "Amantes de la alta montaña, rutas panorámicas por carretera y fotografía de páramo",
      servicios_confirmados: [
        "Clima frío de páramo",
        "Miradores de alta montaña",
        "Enlace hacia Santo Domingo, Mucuchíes y Valera",
      ],
      contacto_directo: {
        whatsapp: "",
        telefono: "",
        correo: "",
        web: "",
        instagram: "",
      },
      direccion_referencia:
        "Apartaderos y Collado del Cóndor (Pico El Águila), estado Mérida",
      como_llegar:
        "Se accede por la Carretera Trasandina desde Mérida (vía Mucuchíes) o desde Barinas / Trujillo.",
      notas_operativas:
        "Llevar abrigo térmico, guantes o gorro si hay viento, y conducir con calma por neblina frecuente y curvas de altura.",
      zona: {
        destino: "Apartaderos / Páramo",
        sector: "Sierra Nevada / Trasandina",
        resumen_entorno:
          "Paso obligado de los Andes merideños donde se cruzan las rutas hacia Mérida, Barinas y Trujillo.",
      },
      sitio_cercano: {
        nombre: "Laguna de Mucubají y Santo Domingo",
        relacion:
          "A pocos minutos por la Trasandina, permiten completar una jornada de páramo y lagunas.",
      },
      reportaje_relacionado: {
        titulo: "Páramo de Mucubají y Santo Domingo en Mérida: guía",
        slug_o_url: "/guia/paramo-de-mucubaji-santo-domingo-merida",
      },
      enlaces_sugeridos: [
        {
          titulo: "Páramo de Mucubají y Santo Domingo en Mérida: guía",
          url: "/guia/paramo-de-mucubaji-santo-domingo-merida",
        },
        {
          titulo: "Mérida y Sierra Nevada: cómo llegar, clima y guía",
          url: "/guia/merida-sierra-nevada-guia-de-viaje",
        },
      ],
      destino_slug: "merida",
    },
  },

  // Ficha 92
  {
    id: "guia-seed-092",
    slug: "playa-el-yaque-isla-de-margarita",
    titulo: "Playa El Yaque en Margarita: Kitesurf, Cómo Llegar y Guía",
    categoria: "Playa y deportes acuáticos",
    destino: "Isla de Margarita",
    ciudad: "El Yaque",
    sector: "Costa sur de la Isla de Margarita",
    estado: "Nueva Esparta",
    latitud: 10.9006,
    longitud: -63.9631,
    coordenadas_texto: "10.9006° N, 63.9631° O",
    status: "borrador",
    updated_at: "2026-12-16T00:00:00Z",
    datos_guia: {
      extracto_corto:
        "Reconocida playa del sur de la Isla de Margarita, famosa internacionalmente por sus condiciones constantes de viento para kitesurf y windsurf, aguas bajas y cercanía al aeropuerto.",
      enfoque_viajero:
        "Deportistas náuticos, viajeros jóvenes, familias y escapadas cerca del aeropuerto insular",
      servicios_confirmados: [
        "Playa de aguas poco profundas y viento constante",
        "Hoteles, posadas y escuelas de deportes náuticos",
        "Proximidad al aeropuerto de Margarita",
      ],
      contacto_directo: {
        whatsapp: "",
        telefono: "",
        correo: "",
        web: "",
        instagram: "",
      },
      direccion_referencia:
        "Playa El Yaque, municipio Díaz, Isla de Margarita, estado Nueva Esparta",
      como_llegar:
        "Ubicada a pocos minutos por carretera del Aeropuerto Internacional del Caribe General en Jefe Santiago Mariño.",
      notas_operativas:
        "Llevar protector solar resistente al agua, gafas de sol e hidratación; es una de las zonas más prácticas para estadías cortas.",
      zona: {
        destino: "Isla de Margarita",
        sector: "El Yaque / Sur",
        resumen_entorno:
          "Ambiente internacional y relajado alrededor del viento y el mar, con salida rápida hacia la Isla de Coche.",
      },
      sitio_cercano: {
        nombre: "Isla de Coche y Porlamar",
        relacion:
          "Permiten alternar días de navegación o playa tranquila con zonas comerciales.",
      },
      reportaje_relacionado: {
        titulo: "Isla de Coche en Nueva Esparta: cómo llegar y playas",
        slug_o_url: "/guia/isla-de-coche-nueva-esparta-guia",
      },
      enlaces_sugeridos: [
        {
          titulo: "Isla de Margarita en Nueva Esparta: guía de playa y viaje",
          url: "/guia/isla-de-margarita-nueva-esparta-guia",
        },
        {
          titulo: "Isla de Coche en Nueva Esparta: cómo llegar y playas",
          url: "/guia/isla-de-coche-nueva-esparta-guia",
        },
      ],
      destino_slug: "isla-de-margarita",
    },
  },

  // Ficha 93
  {
    id: "guia-seed-093",
    slug: "mucuchies-merida-guia-de-viaje",
    titulo: "Mucuchíes en Mérida: Clima, Cómo Llegar y Guía",
    categoria: "Destino de montaña y tradición",
    destino: "Mucuchíes",
    ciudad: "Mucuchíes",
    sector: "Municipio Rangel / Páramo de Mérida",
    estado: "Mérida",
    latitud: 8.7486,
    longitud: -70.9167,
    coordenadas_texto: "8.7486° N, 70.9167° O",
    status: "borrador",
    updated_at: "2026-12-16T00:00:00Z",
    datos_guia: {
      extracto_corto:
        "Histórico pueblo andino en el estado Mérida situado sobre la Carretera Trasandina, conocido por su arquitectura tradicional, clima frío y cercanía con los páramos y capillas de piedra.",
      enfoque_viajero:
        "Viajeros culturales, parejas, familias y quienes recorren la Carretera Trasandina",
      servicios_confirmados: [
        "Clima frío de montaña",
        "Arquitectura y tradición andina",
        "Parada estratégica entre Mérida y Apartaderos",
      ],
      contacto_directo: {
        whatsapp: "",
        telefono: "",
        correo: "",
        web: "",
        instagram: "",
      },
      direccion_referencia: "Mucuchíes, municipio Rangel, estado Mérida",
      como_llegar:
        "Ubicado sobre la Carretera Trasandina entre Tabay / Mérida y Apartaderos.",
      notas_operativas:
        "Llevar abrigo para la tarde y noche, calzado cómodo para caminar por el casco del pueblo y disfrutar la gastronomía local.",
      zona: {
        destino: "Mucuchíes",
        sector: "Páramo de Mérida",
        resumen_entorno:
          "Pueblo tranquilo de raíces agrícolas y fuerte identidad andina rodeado de laderas altas.",
      },
      sitio_cercano: {
        nombre: "Apartaderos y Laguna de Mucubají",
        relacion:
          "Están a corta distancia en ascenso por la Carretera Trasandina.",
      },
      reportaje_relacionado: {
        titulo: "Apartaderos y Collado del Cóndor en Mérida: guía",
        slug_o_url: "/guia/apartaderos-collado-del-condor-merida",
      },
      enlaces_sugeridos: [
        {
          titulo: "Apartaderos y Collado del Cóndor en Mérida: guía",
          url: "/guia/apartaderos-collado-del-condor-merida",
        },
        {
          titulo: "Páramo de Mucubají y Santo Domingo en Mérida: guía",
          url: "/guia/paramo-de-mucubaji-santo-domingo-merida",
        },
      ],
      destino_slug: "merida",
    },
  },

  // Ficha 94
  {
    id: "guia-seed-094",
    slug: "playa-el-agua-isla-de-margarita",
    titulo: "Playa El Agua en Margarita: Cómo Llegar y Consejos",
    categoria: "Playa y destino turístico",
    destino: "Isla de Margarita",
    ciudad: "Playa El Agua",
    sector: "Municipio Antolín del Campo — Noreste de Margarita",
    estado: "Nueva Esparta",
    latitud: 11.1489,
    longitud: -63.8647,
    coordenadas_texto: "11.1489° N, 63.8647° O",
    status: "borrador",
    updated_at: "2026-12-16T00:00:00Z",
    datos_guia: {
      extracto_corto:
        "Una de las playas más extensas y conocidas de la Isla de Margarita, destacada por su franja de arena clara, cocoteros, oleaje abierto y oferta de servicios frente al mar.",
      enfoque_viajero:
        "Familias, grupos, turistas vacacionales y viajeros de playa en Margarita",
      servicios_confirmados: [
        "Playa extensa de arena dorada",
        "Servicios playeros y gastronomía a la orilla",
        "Hoteles y posadas en la zona cercana",
      ],
      contacto_directo: {
        whatsapp: "",
        telefono: "",
        correo: "",
        web: "",
        instagram: "",
      },
      direccion_referencia:
        "Playa El Agua, municipio Antolín del Campo, Isla de Margarita, estado Nueva Esparta",
      como_llegar:
        "Se accede por carretera desde Porlamar o Pampatar siguiendo las vías hacia el noreste de la isla.",
      notas_operativas:
        "Ten precaución con el oleaje cuando hay bandera amarilla o mar picado, y lleva protección solar e hidratación.",
      zona: {
        destino: "Isla de Margarita",
        sector: "Playa El Agua / Noreste",
        resumen_entorno:
          "Balneario emblemático con buena infraestructura para pasar el día o hospedarse cerca de la costa.",
      },
      sitio_cercano: {
        nombre: "Juan Griego y Pampatar",
        relacion:
          "Permiten variar de ambiente entre bahías tranquilas, restaurantes y atardeceres.",
      },
      reportaje_relacionado: {
        titulo: "Isla de Margarita en Nueva Esparta: guía de playa y viaje",
        slug_o_url: "/guia/isla-de-margarita-nueva-esparta-guia",
      },
      enlaces_sugeridos: [
        {
          titulo: "Isla de Margarita en Nueva Esparta: guía de playa y viaje",
          url: "/guia/isla-de-margarita-nueva-esparta-guia",
        },
        {
          titulo: "Juan Griego en Margarita: atardeceres, cómo llegar y guía",
          url: "/guia/juan-griego-isla-de-margarita-guia",
        },
      ],
      destino_slug: "isla-de-margarita",
    },
  },

  // Ficha 95
  {
    id: "guia-seed-095",
    slug: "los-teques-altos-mirandinos-guia",
    titulo: "Los Teques y Altos Mirandinos: Guía de Ruta y Clima",
    categoria: "Guía de zona y montaña",
    destino: "Los Teques / Altos Mirandinos",
    ciudad: "Los Teques",
    sector: "Altos Mirandinos / Miranda",
    estado: "Miranda",
    latitud: 10.3445,
    longitud: -67.0432,
    coordenadas_texto: "10.3445° N, 67.0432° O",
    status: "borrador",
    updated_at: "2026-12-16T00:00:00Z",
    datos_guia: {
      extracto_corto:
        "Capital del estado Miranda ubicada en los Altos Mirandinos, con clima más fresco que el valle de Caracas y conexión directa por carretera hacia Aragua y la capital.",
      enfoque_viajero:
        "Viajeros de paso, clima fresco cerca de Caracas y rutas hacia el centro del país",
      servicios_confirmados: [
        "Clima fresco de montaña",
        "Conexión por carretera con Caracas y Aragua",
        "Servicios urbanos y comercios",
      ],
      contacto_directo: {
        whatsapp: "",
        telefono: "",
        correo: "",
        web: "",
        instagram: "",
      },
      direccion_referencia: "Los Teques, Altos Mirandinos, estado Miranda",
      como_llegar:
        "Conectada con Caracas a través de la carretera Panamericana y con el estado Aragua hacia el suroeste.",
      notas_operativas:
        "Prever tráfico en horas pico en la carretera Panamericana y llevar abrigo ligero para la tarde.",
      zona: {
        destino: "Los Teques / Altos Mirandinos",
        sector: "Miranda",
        resumen_entorno:
          "Zona de transición montañosa con neblina ocasional y fácil acceso hacia áreas verdes y el resto del centro.",
      },
      sitio_cercano: {
        nombre: "Caracas y Maracay",
        relacion:
          "Dos ejes urbanos cercanos enlazados por el corredor de los Altos Mirandinos.",
      },
      reportaje_relacionado: {
        titulo: "Dónde hospedarse en Caracas: guía por zonas y consejos",
        slug_o_url: "/guia/caracas-zonas-y-consejos",
      },
      enlaces_sugeridos: [
        {
          titulo: "Dónde hospedarse en Caracas: guía por zonas y consejos",
          url: "/guia/caracas-zonas-y-consejos",
        },
        {
          titulo: "El Junquito en Caracas: cómo llegar, clima y ruta",
          url: "/guia/el-junquito-ruta-de-montana-caracas",
        },
      ],
      destino_slug: "caracas",
    },
  },

  // Ficha 96
  {
    id: "guia-seed-096",
    slug: "playa-medina-peninsula-de-paria-sucre",
    titulo: "Playa Medina en Paria, Sucre: Cómo Llegar y Guía",
    categoria: "Playa y destino costero",
    destino: "Península de Paria",
    ciudad: "Río Caribe",
    sector: "Península de Paria / Municipio Arismendi",
    estado: "Sucre",
    latitud: 10.7131,
    longitud: -63.0194,
    coordenadas_texto: "10.7131° N, 63.0194° O",
    status: "borrador",
    updated_at: "2026-12-16T00:00:00Z",
    datos_guia: {
      extracto_corto:
        "Emblemática bahía de aguas verdes y un denso palmar en la Península de Paria, estado Sucre, valorada por su entorno natural protegido y ambiente tranquilo.",
      enfoque_viajero:
        "Parejas, familias, fotografía de playa y viajeros que recorren la Península de Paria",
      servicios_confirmados: [
        "Bahía de aguas tranquilas rodeada de cocoteros",
        "Entorno natural de baja densidad urbana",
        "Acceso por carretera desde Río Caribe",
      ],
      contacto_directo: {
        whatsapp: "",
        telefono: "",
        correo: "",
        web: "",
        instagram: "",
      },
      direccion_referencia:
        "Playa Medina, vía Río Caribe — Chacopata / Paria, estado Sucre",
      como_llegar:
        "Se accede por carretera desde Carúpano y Río Caribe siguiendo el desvío costero hacia la bahía.",
      notas_operativas:
        "Llevar hidratación, protector solar y efectivo o medios de pago acordados previamente; conviene llegar temprano para aprovechar el día con calma.",
      zona: {
        destino: "Península de Paria",
        sector: "Playa Medina / Río Caribe",
        resumen_entorno:
          "Una de las postales costeras más reconocidas del oriente venezolano, ideal para desconectar entre montaña y mar.",
      },
      sitio_cercano: {
        nombre: "Río Caribe y Carúpano",
        relacion:
          "Funcionan como bases cercanas de hospedaje, comida y abastecimiento.",
      },
      reportaje_relacionado: {
        titulo: "Río Caribe en Paria, Sucre: playas, cacao y guía",
        slug_o_url: "/guia/rio-caribe-peninsula-de-paria-sucre",
      },
      enlaces_sugeridos: [
        {
          titulo: "Río Caribe en Paria, Sucre: playas, cacao y guía",
          url: "/guia/rio-caribe-peninsula-de-paria-sucre",
        },
        {
          titulo: "Carúpano y Península de Paria en Sucre: guía de viaje",
          url: "/guia/carupano-peninsula-de-paria-sucre",
        },
      ],
      destino_slug: "mochima",
    },
  },

  // Ficha 97
  {
    id: "guia-seed-097",
    slug: "parque-nacional-la-restinga-margarita",
    titulo: "Parque Nacional La Restinga en Margarita: Guía",
    categoria: "Parque nacional y playa",
    destino: "Isla de Margarita",
    ciudad: "Isla de Margarita",
    sector: "Istmo de La Restinga / Península de Macanao",
    estado: "Nueva Esparta",
    latitud: 10.9769,
    longitud: -64.1558,
    coordenadas_texto: "10.9769° N, 64.1558° O",
    status: "borrador",
    updated_at: "2026-12-16T00:00:00Z",
    datos_guia: {
      extracto_corto:
        "Parque nacional en la Isla de Margarita que conecta la parte oriental con la Península de Macanao, famoso por sus paseos en peñero por canales de manglares y su extensa playa de arena de conchas.",
      enfoque_viajero:
        "Familias, amantes de la naturaleza, paseos en lancha por manglares y viajeros en Margarita",
      servicios_confirmados: [
        "Paseos en embarcación por canales de manglares",
        "Playa extensa de mar abierto",
        "Enlace natural hacia la Península de Macanao",
      ],
      contacto_directo: {
        whatsapp: "",
        telefono: "",
        correo: "",
        web: "",
        instagram: "",
      },
      direccion_referencia:
        "Embarcadero del Parque Nacional Laguna de La Restinga, Isla de Margarita, estado Nueva Esparta",
      como_llegar:
        "Se accede por carretera desde Porlamar o Juan Griego en dirección oeste hacia el istmo que lleva a Macanao.",
      notas_operativas:
        "Llevar gorra, protector solar e hidratación; coordinar el horario de retorno con la embarcación antes de cruzar hacia la playa.",
      zona: {
        destino: "Isla de Margarita",
        sector: "La Restinga / Macanao",
        resumen_entorno:
          "Combina ecosistema de manglares, avistamiento de aves y una de las franjas costeras más largas de Nueva Esparta.",
      },
      sitio_cercano: {
        nombre: "Juan Griego y Península de Macanao",
        relacion:
          "Permiten armar una ruta de día completo por el oeste y norte de la isla.",
      },
      reportaje_relacionado: {
        titulo: "Isla de Margarita en Nueva Esparta: guía de playa y viaje",
        slug_o_url: "/guia/isla-de-margarita-nueva-esparta-guia",
      },
      enlaces_sugeridos: [
        {
          titulo: "Isla de Margarita en Nueva Esparta: guía de playa y viaje",
          url: "/guia/isla-de-margarita-nueva-esparta-guia",
        },
        {
          titulo: "Juan Griego en Margarita: atardeceres, cómo llegar y guía",
          url: "/guia/juan-griego-isla-de-margarita-guia",
        },
      ],
      destino_slug: "isla-de-margarita",
    },
  },

  // Ficha 98
  {
    id: "guia-seed-098",
    slug: "el-vigia-merida-guia-de-ruta",
    titulo: "El Vigía en Mérida: Aeropuerto, Acceso y Guía de Ruta",
    categoria: "Guía de ciudad y tránsito aéreo",
    destino: "El Vigía / Mérida",
    ciudad: "El Vigía",
    sector: "Eje Panamericano / Sur del Lago",
    estado: "Mérida",
    latitud: 8.6136,
    longitud: -71.6531,
    coordenadas_texto: "8.6136° N, 71.6531° O",
    status: "borrador",
    updated_at: "2026-12-16T00:00:00Z",
    datos_guia: {
      extracto_corto:
        "Ciudad clave del estado Mérida en la carretera Panamericana, sede del aeropuerto Juan Pablo Pérez Alfonzo y punto de entrada más directo hacia la ciudad de Mérida y el valle del Mocotíes.",
      enfoque_viajero:
        "Viajeros en tránsito aéreo hacia Mérida, comercio regional y rutas por carretera en el sur del Lago",
      servicios_confirmados: [
        "Aeropuerto Juan Pablo Pérez Alfonzo",
        "Conexión rápida hacia Mérida y Tovar",
        "Servicios urbanos, comercios y hotelería de paso",
      ],
      contacto_directo: {
        whatsapp: "",
        telefono: "",
        correo: "",
        web: "",
        instagram: "",
      },
      direccion_referencia:
        "El Vigía, municipio Alberto Adriani, estado Mérida",
      como_llegar:
        "Conectada por la carretera Panamericana con Zulia y Trujillo, y con la ciudad de Mérida a través de la vía de los túneles.",
      notas_operativas:
        "Llevar ropa ligera en El Vigía y tener abrigo a mano si subes en el mismo trayecto hacia la ciudad de Mérida o los páramos.",
      zona: {
        destino: "El Vigía / Mérida",
        sector: "Sur del Lago",
        resumen_entorno:
          "Funciona como nodo logístico y aéreo que facilita el acceso a los Andes merideños.",
      },
      sitio_cercano: {
        nombre: "Ciudad de Mérida y Tovar",
        relacion:
          "Principales destinos de montaña conectados desde el aeropuerto y la vía Panamericana.",
      },
      reportaje_relacionado: {
        titulo: "Mérida y Sierra Nevada: cómo llegar, clima y guía",
        slug_o_url: "/guia/merida-sierra-nevada-guia-de-viaje",
      },
      enlaces_sugeridos: [
        {
          titulo: "Mérida y Sierra Nevada: cómo llegar, clima y guía",
          url: "/guia/merida-sierra-nevada-guia-de-viaje",
        },
        {
          titulo: "Tovar en Mérida: ubicación, cómo llegar y guía práctica",
          url: "/guia/tovar-merida-guia-de-viaje",
        },
      ],
      destino_slug: "merida",
    },
  },

  // Ficha 99
  {
    id: "guia-seed-099",
    slug: "playa-parguito-isla-de-margarita",
    titulo: "Playa Parguito en Margarita: Surf, Cómo Llegar y Guía",
    categoria: "Playa y surf",
    destino: "Isla de Margarita",
    ciudad: "Playa Parguito",
    sector: "Municipio Antolín del Campo — Noreste de Margarita",
    estado: "Nueva Esparta",
    latitud: 11.1242,
    longitud: -63.8492,
    coordenadas_texto: "11.1242° N, 63.8492° O",
    status: "borrador",
    updated_at: "2026-12-16T00:00:00Z",
    datos_guia: {
      extracto_corto:
        "Playa de oleaje constante ubicada justo al sur de Playa El Agua en la Isla de Margarita, preferida por surfistas, viajeros jóvenes y quienes buscan un ambiente animado frente al mar.",
      enfoque_viajero:
        "Surfistas, grupos de amigos y viajeros de playa en el noreste de Margarita",
      servicios_confirmados: [
        "Oleaje ideal para surf y bodyboard",
        "Servicios playeros y gastronomía a pie de arena",
        "Cercanía inmediata con Playa El Agua",
      ],
      contacto_directo: {
        whatsapp: "",
        telefono: "",
        correo: "",
        web: "",
        instagram: "",
      },
      direccion_referencia:
        "Playa Parguito, municipio Antolín del Campo, Isla de Margarita, estado Nueva Esparta",
      como_llegar:
        "Se accede por carretera desde Porlamar o Pampatar siguiendo la ruta hacia el noreste de la isla, muy cerca de Playa El Agua.",
      notas_operativas:
        "Respetar las condiciones del oleaje si no eres nadador experimentado, y llevar protector solar e hidratación.",
      zona: {
        destino: "Isla de Margarita",
        sector: "Playa Parguito / Noreste",
        resumen_entorno:
          "Alternativa compacta y vibrante frente al mar abierto, muy cerca de los principales alojamientos del noreste insular.",
      },
      sitio_cercano: {
        nombre: "Playa El Agua y Pampatar",
        relacion: "Permiten alternar entre balnearios cercanos y restaurantes.",
      },
      reportaje_relacionado: {
        titulo: "Playa El Agua en Margarita: cómo llegar y consejos",
        slug_o_url: "/guia/playa-el-agua-isla-de-margarita",
      },
      enlaces_sugeridos: [
        {
          titulo: "Playa El Agua en Margarita: cómo llegar y consejos",
          url: "/guia/playa-el-agua-isla-de-margarita",
        },
        {
          titulo: "Isla de Margarita en Nueva Esparta: guía de playa y viaje",
          url: "/guia/isla-de-margarita-nueva-esparta-guia",
        },
      ],
      destino_slug: "isla-de-margarita",
    },
  },

  // Ficha 100
  {
    id: "guia-seed-100",
    slug: "la-azulita-merida-guia-de-montana",
    titulo: "La Azulita en Mérida: Clima, Cómo Llegar y Guía",
    categoria: "Destino de montaña y naturaleza",
    destino: "La Azulita",
    ciudad: "La Azulita",
    sector: "Municipio Andrés Bello / Mérida",
    estado: "Mérida",
    latitud: 8.7128,
    longitud: -71.4453,
    coordenadas_texto: "8.7128° N, 71.4453° O",
    status: "borrador",
    updated_at: "2026-12-16T00:00:00Z",
    datos_guia: {
      extracto_corto:
        "Tranquilo pueblo de montaña en el estado Mérida rodeado de bosques, café y clima fresco, ideal para quienes buscan naturaleza, aire limpio y un ritmo pausado fuera de las rutas más concurridas.",
      enfoque_viajero:
        "Amantes de la naturaleza, parejas, ecoturismo y escapadas tranquilas desde Mérida o El Vigía",
      servicios_confirmados: [
        "Clima fresco de montaña",
        "Entorno boscoso y rutas rurales",
        "Ambiente pintoresco y sosegado",
      ],
      contacto_directo: {
        whatsapp: "",
        telefono: "",
        correo: "",
        web: "",
        instagram: "",
      },
      direccion_referencia:
        "La Azulita, municipio Andrés Bello, estado Mérida",
      como_llegar:
        "Se accede por carretera de montaña desviando desde la ruta entre Mérida y El Vigía hacia el municipio Andrés Bello.",
      notas_operativas:
        "Llevar abrigo ligero para la tarde, calzado cómodo para caminar y conducir con precaución por curvas y posible neblina.",
      zona: {
        destino: "La Azulita",
        sector: "Andes Merideños",
        resumen_entorno:
          "Ofrece vegetación exuberante, tranquilidad de pueblo pequeño y cercanía a miradores naturales.",
      },
      sitio_cercano: {
        nombre: "El Vigía y Jají",
        relacion:
          "Conectan esta zona boscosa con el eje aéreo y la ruta colonial de Mérida.",
      },
      reportaje_relacionado: {
        titulo: "Jají en Mérida: pueblo colonial, cómo llegar y guía",
        slug_o_url: "/guia/jaji-merida-pueblo-colonial-guia",
      },
      enlaces_sugeridos: [
        {
          titulo: "Jají en Mérida: pueblo colonial, cómo llegar y guía",
          url: "/guia/jaji-merida-pueblo-colonial-guia",
        },
        {
          titulo: "El Vigía en Mérida: aeropuerto, acceso y guía de ruta",
          url: "/guia/el-vigia-merida-guia-de-ruta",
        },
      ],
      destino_slug: "merida",
    },
  },

  // Ficha 101
  {
    id: "guia-seed-101",
    slug: "calabozo-guarico-guia-de-viaje",
    titulo: "Calabozo en Guárico: Historia, Cómo Llegar y Guía",
    categoria: "Destino histórico y llanero",
    destino: "Calabozo",
    ciudad: "Calabozo",
    sector: "Llanos Centrales / Embalse de Guárico",
    estado: "Guárico",
    latitud: 8.9242,
    longitud: -67.4293,
    coordenadas_texto: "8.9242° N, 67.4293° O",
    status: "borrador",
    updated_at: "2026-12-16T00:00:00Z",
    datos_guia: {
      extracto_corto:
        "Histórica ciudad llanera en el estado Guárico, destacada por su casco colonial, su actividad agrícola, el embalse de Guárico y su posición estratégica en la ruta hacia Apure.",
      enfoque_viajero:
        "Viajeros por carretera hacia Apure, turismo histórico y cultura de los llanos centrales",
      servicios_confirmados: [
        "Casco histórico colonial",
        "Acceso hacia el embalse y rutas llaneras",
        "Parada clave rumbo a San Fernando de Apure",
      ],
      contacto_directo: {
        whatsapp: "",
        telefono: "",
        correo: "",
        web: "",
        instagram: "",
      },
      direccion_referencia:
        "Calabozo, municipio Francisco de Miranda, estado Guárico",
      como_llegar:
        "Se accede por carretera siguiendo la Troncal 2 desde San Juan de los Morros hacia el sur en dirección a San Fernando de Apure.",
      notas_operativas:
        "Llevar ropa ligera, protección solar e hidratación; es un buen punto para abastecerse antes de cruzar el tramo hacia Apure.",
      zona: {
        destino: "Calabozo",
        sector: "Guárico",
        resumen_entorno:
          "Combina historia colonial con paisaje de sabana abierta y agua en los llanos centrales.",
      },
      sitio_cercano: {
        nombre: "San Juan de los Morros y San Fernando de Apure",
        relacion:
          "Dos referencias claras a lo largo del eje carretero de la Troncal 2.",
      },
      reportaje_relacionado: {
        titulo: "Guárico y Llanos Centrales: guía de ruta y viaje",
        slug_o_url: "/guia/guarico-llanos-centrales-guia",
      },
      enlaces_sugeridos: [
        {
          titulo: "Guárico y Llanos Centrales: guía de ruta y viaje",
          url: "/guia/guarico-llanos-centrales-guia",
        },
        {
          titulo: "Apure y los Llanos Venezolanos: guía de fauna y viaje",
          url: "/guia/apure-llanos-venezolanos-guia",
        },
      ],
      destino_slug: "",
    },
  },

  // Ficha 102
  {
    id: "guia-seed-102",
    slug: "el-morro-de-puerto-santo-sucre",
    titulo: "El Morro de Puerto Santo en Sucre: Cómo Llegar y Guía",
    categoria: "Destino costero y pueblo pesquero",
    destino: "Península de Paria / Sucre",
    ciudad: "El Morro de Puerto Santo",
    sector: "Municipio Arismendi / Corredor Carúpano — Río Caribe",
    estado: "Sucre",
    latitud: 10.7014,
    longitud: -63.1681,
    coordenadas_texto: "10.7014° N, 63.1681° O",
    status: "borrador",
    updated_at: "2026-12-16T00:00:00Z",
    datos_guia: {
      extracto_corto:
        "Localidad costera tradicional entre Carúpano y Río Caribe en el estado Sucre, reconocida por sus dos bahías de agua calmada, su istmo y su ambiente pesquero auténtico.",
      enfoque_viajero:
        "Viajeros de playa, familias y quienes recorren la ruta costera hacia la Península de Paria",
      servicios_confirmados: [
        "Bahías tranquilas y entorno pesquero",
        "Acceso por carretera desde Carúpano",
        "Parada cercana hacia Río Caribe y Playa Medina",
      ],
      contacto_directo: {
        whatsapp: "",
        telefono: "",
        correo: "",
        web: "",
        instagram: "",
      },
      direccion_referencia:
        "El Morro de Puerto Santo, municipio Arismendi, estado Sucre",
      como_llegar:
        "Se accede por carretera siguiendo el desvío costero desde Carúpano en dirección a Río Caribe.",
      notas_operativas:
        "Llevar hidratación y protección solar; es una parada tranquila ideal para combinar en el mismo día con Río Caribe.",
      zona: {
        destino: "Península de Paria / Sucre",
        sector: "El Morro de Puerto Santo",
        resumen_entorno:
          "Pueblo costero de ritmo pausado que mantiene el encanto pesquero del oriente venezolano.",
      },
      sitio_cercano: {
        nombre: "Río Caribe y Playa Medina",
        relacion:
          "Permiten completar un recorrido variado por el litoral oriental de Sucre.",
      },
      reportaje_relacionado: {
        titulo: "Río Caribe en Paria, Sucre: playas, cacao y guía",
        slug_o_url: "/guia/rio-caribe-peninsula-de-paria-sucre",
      },
      enlaces_sugeridos: [
        {
          titulo: "Río Caribe en Paria, Sucre: playas, cacao y guía",
          url: "/guia/rio-caribe-peninsula-de-paria-sucre",
        },
        {
          titulo: "Playa Medina en Paria, Sucre: cómo llegar y guía",
          url: "/guia/playa-medina-peninsula-de-paria-sucre",
        },
      ],
      destino_slug: "mochima",
    },
  },

  // Ficha 103
  {
    id: "guia-seed-103",
    slug: "peninsula-de-araya-salinas-sucre",
    titulo: "Península de Araya en Sucre: Salinas, Castillo y Guía",
    categoria: "Destino costero e histórico",
    destino: "Araya / Cumaná",
    ciudad: "Araya",
    sector: "Península de Araya / Municipio Cruz Salmerón Acosta",
    estado: "Sucre",
    latitud: 10.5778,
    longitud: -64.2542,
    coordenadas_texto: "10.5778° N, 64.2542° O",
    status: "borrador",
    updated_at: "2026-12-16T00:00:00Z",
    datos_guia: {
      extracto_corto:
        "Península árida y soleada frente a Cumaná en el estado Sucre, famosa por sus históricas salinas, los restos de la fortaleza colonial de Santiago de León de Araya y playas de agua clara.",
      enfoque_viajero:
        "Amantes de la historia, fotografía de paisaje árido-costero y escapadas de día desde Cumaná",
      servicios_confirmados: [
        "Patrimonio histórico y ruinas del castillo",
        "Paisaje característico de salinas",
        "Playas tranquilas frente al Golfo de Cariaco",
      ],
      contacto_directo: {
        whatsapp: "",
        telefono: "",
        correo: "",
        web: "",
        instagram: "",
      },
      direccion_referencia:
        "Araya, municipio Cruz Salmerón Acosta, estado Sucre",
      como_llegar:
        "El acceso más habitual desde Cumaná es por vía marítima en embarcación o lancha; también existe acceso terrestre por carretera dando la vuelta por el Golfo de Cariaco.",
      notas_operativas:
        "Llevar gorra, gafas de sol, protección solar alta y abundante agua potable, ya que el clima es muy seco y soleado.",
      zona: {
        destino: "Araya / Cumaná",
        sector: "Península de Araya",
        resumen_entorno:
          "Contraste visual singular entre mar azul intenso, salinas rosadas/blancas y tierra árida.",
      },
      sitio_cercano: {
        nombre: "Cumaná",
        relacion:
          "Funciona como base principal de hospedaje y punto de embarque hacia la península.",
      },
      reportaje_relacionado: {
        titulo: "Cumaná en Sucre: historia, cómo llegar y guía práctica",
        slug_o_url: "/guia/cumana-sucre-guia-de-viaje",
      },
      enlaces_sugeridos: [
        {
          titulo: "Cumaná en Sucre: historia, cómo llegar y guía práctica",
          url: "/guia/cumana-sucre-guia-de-viaje",
        },
        {
          titulo: "Parque Nacional Mochima: cómo llegar y guía de playas",
          url: "/guia/parque-nacional-mochima-sucre-anzoategui",
        },
      ],
      destino_slug: "mochima",
    },
  },

  // Ficha 104
  {
    id: "guia-seed-104",
    slug: "el-hatillo-caracas-miranda-guia",
    titulo: "El Hatillo en Caracas, Miranda: Gastronomía y Guía",
    categoria: "Destino cultural y gastronómico",
    destino: "Caracas / El Hatillo",
    ciudad: "El Hatillo",
    sector: "Sureste de Caracas / Municipio El Hatillo",
    estado: "Miranda",
    latitud: 10.4242,
    longitud: -66.8264,
    coordenadas_texto: "10.4242° N, 66.8264° O",
    status: "borrador",
    updated_at: "2026-12-16T00:00:00Z",
    datos_guia: {
      extracto_corto:
        "Encantador pueblo de origen colonial en el sureste del área metropolitana de Caracas, valorado por sus casas coloridas, plaza Bolívar, cafés, restaurantes y tiendas de artesanía.",
      enfoque_viajero:
        "Parejas, familias, paseos gastronómicos y visitantes que buscan un plan tranquilo cerca de Caracas",
      servicios_confirmados: [
        "Casco histórico peatonal y plaza Bolívar",
        "Amplia oferta de cafés y restaurantes",
        "Ambiente artístico y artesanal",
      ],
      contacto_directo: {
        whatsapp: "",
        telefono: "",
        correo: "",
        web: "",
        instagram: "",
      },
      direccion_referencia: "Casco histórico de El Hatillo, estado Miranda",
      como_llegar:
        "Se accede desde el sureste de Caracas siguiendo las avenidas principales hacia La Boyera y subiendo al pueblo de El Hatillo.",
      notas_operativas:
        "Fines de semana suele haber mayor afluencia; conviene ir temprano o prever estacionamiento en las zonas habilitadas.",
      zona: {
        destino: "Caracas / El Hatillo",
        sector: "Sureste Metropolitano",
        resumen_entorno:
          "Combina clima ligeramente más fresco con arquitectura tradicional y buena vida gastronómica.",
      },
      sitio_cercano: {
        nombre: "Las Mercedes y Chacao",
        relacion:
          "Complementan la oferta urbana y hotelera del este de Caracas.",
      },
      reportaje_relacionado: {
        titulo: "Dónde hospedarse en Caracas: guía por zonas y consejos",
        slug_o_url: "/guia/caracas-zonas-y-consejos",
      },
      enlaces_sugeridos: [
        {
          titulo: "Dónde hospedarse en Caracas: guía por zonas y consejos",
          url: "/guia/caracas-zonas-y-consejos",
        },
        {
          titulo: "Hotel Tamanaco en Caracas: ubicación, zonas y guía",
          url: "/guia/hotel-tamanaco-caracas",
        },
      ],
      destino_slug: "caracas",
    },
  },

  // Ficha 105
  {
    id: "guia-seed-105",
    slug: "naiguata-camuri-chico-la-guaira",
    titulo: "Naiguatá y Camurí Chico en La Guaira: Cómo Llegar",
    categoria: "Playa y litoral",
    destino: "La Guaira",
    ciudad: "Naiguatá / Camurí Chico",
    sector: "Eje oriental del Litoral Central",
    estado: "La Guaira",
    latitud: 10.6186,
    longitud: -66.7425,
    coordenadas_texto: "10.6186° N, 66.7425° O",
    status: "borrador",
    updated_at: "2026-12-16T00:00:00Z",
    datos_guia: {
      extracto_corto:
        "Franja de playas y pueblos costeros al este de Caraballeda en el estado La Guaira, muy frecuentada por quienes buscan un día de mar sin alejarse demasiado de Caracas.",
      enfoque_viajero:
        "Familias, grupos y escapadas de día desde Caracas hacia el litoral central",
      servicios_confirmados: [
        "Balnearios y playas de fácil acceso",
        "Servicios playeros y comida típica de costa",
        "Tradición cultural costera en Naiguatá",
      ],
      contacto_directo: {
        whatsapp: "",
        telefono: "",
        correo: "",
        web: "",
        instagram: "",
      },
      direccion_referencia: "Camurí Chico y Naiguatá, estado La Guaira",
      como_llegar:
        "Se accede desde Caracas bajando por la autopista Caracas — La Guaira y continuando hacia el este por la avenida costera.",
      notas_operativas:
        "Salir temprano en fines de semana para evitar congestión y llevar protección solar e hidratación.",
      zona: {
        destino: "La Guaira",
        sector: "Camurí Chico / Naiguatá",
        resumen_entorno:
          "Balnearios clásicos del litoral central con fondo de montaña del Waraira Repano.",
      },
      sitio_cercano: {
        nombre: "La Guaira, Macuto y Caraballeda",
        relacion:
          "Forman parte del mismo corredor costero cercano al aeropuerto de Maiquetía.",
      },
      reportaje_relacionado: {
        titulo: "La Guaira y Litoral Central: playas, acceso y guía",
        slug_o_url: "/guia/la-guaira-litoral-central-guia",
      },
      enlaces_sugeridos: [
        {
          titulo: "La Guaira y Litoral Central: playas, acceso y guía",
          url: "/guia/la-guaira-litoral-central-guia",
        },
        {
          titulo: "Galipán en El Ávila: cómo llegar, clima y gastronomía",
          url: "/guia/galipan-avila-la-guaira-guia",
        },
      ],
      destino_slug: "la-guaira",
    },
  },

  // Ficha 106
  {
    id: "guia-seed-106",
    slug: "upata-bolivar-ruta-gran-sabana",
    titulo: "Upata en Bolívar: Guía de Paso Rumbo a la Gran Sabana",
    categoria: "Guía de ciudad y paso de ruta",
    destino: "Upata / Bolívar",
    ciudad: "Upata",
    sector: "Municipio Piar / Troncal 10",
    estado: "Bolívar",
    latitud: 8.0086,
    longitud: -62.3989,
    coordenadas_texto: "8.0086° N, 62.3989° O",
    status: "borrador",
    updated_at: "2026-12-16T00:00:00Z",
    datos_guia: {
      extracto_corto:
        "Ciudad del estado Bolívar conocida como la Villa del Yocoima, ubicada estratégicamente sobre la Troncal 10 en el trayecto que une Ciudad Guayana con la Gran Sabana.",
      enfoque_viajero:
        "Viajeros por carretera hacia la Gran Sabana y paradas de abastecimiento en el sur",
      servicios_confirmados: [
        "Parada de servicios sobre la Troncal 10",
        "Comercio, alimentación y combustible",
        "Enlace entre Puerto Ordaz y Guasipati / El Callao",
      ],
      contacto_directo: {
        whatsapp: "",
        telefono: "",
        correo: "",
        web: "",
        instagram: "",
      },
      direccion_referencia: "Upata, municipio Piar, estado Bolívar",
      como_llegar:
        "Se accede desde Puerto Ordaz / San Félix tomando la Troncal 10 hacia el sureste.",
      notas_operativas:
        "Buen punto para abastecerse de agua, provisiones y combustible antes de avanzar por los tramos más largos hacia Santa Elena de Uairén.",
      zona: {
        destino: "Upata / Bolívar",
        sector: "Troncal 10",
        resumen_entorno:
          "Transición entre la zona urbana industrial de Ciudad Guayana y los paisajes mineros y naturales del sur.",
      },
      sitio_cercano: {
        nombre: "Ciudad Guayana y Gran Sabana",
        relacion: "Polos unidos por la Troncal 10 en el oriente de Bolívar.",
      },
      reportaje_relacionado: {
        titulo: "Gran Sabana en Bolívar: ruta, cómo llegar y consejos",
        slug_o_url: "/guia/gran-sabana-bolivar-guia-de-ruta",
      },
      enlaces_sugeridos: [
        {
          titulo: "Gran Sabana en Bolívar: ruta, cómo llegar y consejos",
          url: "/guia/gran-sabana-bolivar-guia-de-ruta",
        },
        {
          titulo: "Ciudad Guayana y Puerto Ordaz en Bolívar: guía de viaje",
          url: "/guia/ciudad-guayana-puerto-ordaz-bolivar-guia",
        },
      ],
      destino_slug: "canaima",
    },
  },

  // Ficha 107
  {
    id: "guia-seed-107",
    slug: "guia-nacional-destinos-y-rutas-venezuela",
    titulo: "Guía Nacional de Destinos y Rutas en Venezuela",
    categoria: "Hub nacional y guía del viajero",
    destino: "Venezuela",
    ciudad: "Barquisimeto",
    sector: "Cobertura Nacional HDV",
    estado: "Lara",
    latitud: 10.0678,
    longitud: -69.3474,
    coordenadas_texto: "10.0678° N, 69.3474° O",
    status: "borrador",
    updated_at: "2026-12-16T00:00:00Z",
    datos_guia: {
      extracto_corto:
        "Punto de encuentro editorial de Hoteles de Venezuela que conecta guías de playa, montaña, llanos, ciudades y rutas de todo el país para planificar viajes y contactar alojamientos directamente.",
      enfoque_viajero:
        "Viajeros nacionales e internacionales que exploran destinos de Venezuela y buscan reservas sin intermediarios",
      servicios_confirmados: [
        "Acceso organizado a guías por regiones",
        "Orientación para planificación de rutas",
        "Enlace directo a la plataforma principal HDV",
      ],
      contacto_directo: {
        whatsapp: "",
        telefono: "",
        correo: "",
        web: "",
        instagram: "",
      },
      direccion_referencia: "Hoteles de Venezuela — Cobertura Nacional",
      como_llegar:
        "Navega por cada región (Centroccidente, Costas, Andes, Oriente, Llanos y Sur) y revisa las recomendaciones prácticas antes de salir.",
      notas_operativas:
        "Verifica siempre horarios, condiciones viales y políticas de estadía directamente con cada establecimiento antes de confirmar tu viaje.",
      zona: {
        destino: "Venezuela",
        sector: "Todas las regiones",
        resumen_entorno:
          "Desde los cayos de Morrocoy y Los Roques hasta los páramos de Mérida y los tepuyes de Canaima y la Gran Sabana.",
      },
      sitio_cercano: {
        nombre: "Barquisimeto, Tucacas / Morrocoy, Mérida y Margarita",
        relacion:
          "Principales ejes del directorio con múltiples guías conectadas entre sí.",
      },
      reportaje_relacionado: {
        titulo: "Cómo reservar directo sin intermediarios en Venezuela",
        slug_o_url:
          "/guia/reservar-directo-sin-intermediarios-hoteles-de-venezuela",
      },
      enlaces_sugeridos: [
        {
          titulo: "Explorar hoteles y posadas en Hoteles de Venezuela",
          url: "/",
        },
        {
          titulo: "Cómo reservar directo sin intermediarios en Venezuela",
          url: "/guia/reservar-directo-sin-intermediarios-hoteles-de-venezuela",
        },
        {
          titulo: "Qué llevar según el clima de Venezuela: guía práctica",
          url: "/guia/que-llevar-segun-clima-venezuela-guia",
        },
      ],
    },
  },
];
