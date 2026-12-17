import type { GuiaEntity } from "@/types/guiaEntity";

/**
 * Registro semilla de fichas informativas y de guía para /guia/:slug.
 * Preparado para crecer por lotes de 20 en 20 o sincronizarse con registros JSONB (`datos_guia`) en Supabase.
 */
export const GUIAS_ENTITIES_SEED: GuiaEntity[] = [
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
        telefono: "+58 251-254-0411",
        whatsapp: "+58 414-506-9774",
        correo: "reservas@hoteljirahara.com",
        web: "https://hotelesdevenezuela.com/establecimientos?destination=barquisimeto",
        instagram: "@hoteljirahara",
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
];
