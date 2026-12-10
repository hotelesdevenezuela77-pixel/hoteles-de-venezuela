// =============================================================================
// DIRECTORIO OFICIAL DE CORREOS CORPORATIVOS — @hotelesdevenezuela.com
// Fuente única de verdad para el módulo de correos (Resend / Cloudflare Pages),
// páginas legales (/privacidad, /terminos, /quienes-somos) y pie de página.
// =============================================================================

export type CorporateEmailKey =
  | "ventas"
  | "contacto"
  | "partners"
  | "alianzas"
  | "soportetecnico"
  | "gerencia"
  | "direccionejecutiva"
  | "privacidad";

export interface CorporateEmailEntry {
  key: CorporateEmailKey;
  email: string;
  area: string;
  shortArea: string;
  description: string;
  /** Cabecera From ASCII-safe para máxima entregabilidad en Resend / Gmail / Outlook */
  fromHeader: string;
  /** Si se muestra siempre visible en el bloque principal del Footer */
  featuredInFooter: boolean;
  /** Color oficial de acento HDV */
  accentColor: string;
}

export const CORPORATE_EMAIL_DIRECTORY: readonly CorporateEmailEntry[] = [
  {
    key: "ventas",
    email: "ventas@hotelesdevenezuela.com",
    area: "Departamento de Ventas",
    shortArea: "Ventas",
    description: "Propuestas comerciales, membresías y afiliaciones 0% comisiones.",
    fromHeader: "Hoteles de Venezuela (Dpto. Ventas) <ventas@hotelesdevenezuela.com>",
    featuredInFooter: true,
    accentColor: "#FF0096",
  },
  {
    key: "contacto",
    email: "contacto@hotelesdevenezuela.com",
    area: "Atención General",
    shortArea: "Contacto",
    description: "Consultas generales de viajeros, hoteles y prensa.",
    fromHeader: "Hoteles de Venezuela (Contacto) <contacto@hotelesdevenezuela.com>",
    featuredInFooter: true,
    accentColor: "#00C8D4",
  },
  {
    key: "partners",
    email: "partners@hotelesdevenezuela.com",
    area: "Red de Socios y Hoteles",
    shortArea: "Partners",
    description: "Gestión de socios hoteleros, posadas y cuentas afiliadas.",
    fromHeader: "Hoteles de Venezuela (Partners) <partners@hotelesdevenezuela.com>",
    featuredInFooter: true,
    accentColor: "#9B00CC",
  },
  {
    key: "alianzas",
    email: "alianzas@hotelesdevenezuela.com",
    area: "Alianzas Estratégicas",
    shortArea: "Alianzas",
    description: "Convenios B2B, agencias de viajes, marcas y patrocinios.",
    fromHeader: "Hoteles de Venezuela (Alianzas) <alianzas@hotelesdevenezuela.com>",
    featuredInFooter: false,
    accentColor: "#00C8D4",
  },
  {
    key: "soportetecnico",
    email: "soportetecnico@hotelesdevenezuela.com",
    area: "Soporte Técnico 24/7",
    shortArea: "Soporte",
    description: "Asistencia técnica para paneles de propietarios, web y reservas.",
    fromHeader: "Hoteles de Venezuela (Soporte Tecnico) <soportetecnico@hotelesdevenezuela.com>",
    featuredInFooter: false,
    accentColor: "#FF0096",
  },
  {
    key: "gerencia",
    email: "gerencia@hotelesdevenezuela.com",
    area: "Gerencia General",
    shortArea: "Gerencia",
    description: "Coordinación administrativa y operaciones corporativas.",
    fromHeader: "Hoteles de Venezuela (Gerencia) <gerencia@hotelesdevenezuela.com>",
    featuredInFooter: false,
    accentColor: "#9B00CC",
  },
  {
    key: "direccionejecutiva",
    email: "direccionejecutiva@hotelesdevenezuela.com",
    area: "Dirección Ejecutiva",
    shortArea: "Dirección",
    description: "Relaciones institucionales y presidencia ejecutiva.",
    fromHeader: "Hoteles de Venezuela (Direccion Ejecutiva) <direccionejecutiva@hotelesdevenezuela.com>",
    featuredInFooter: false,
    accentColor: "#00C8D4",
  },
  {
    key: "privacidad",
    email: "privacidad@hotelesdevenezuela.com",
    area: "Privacidad y Datos",
    shortArea: "Privacidad",
    description: "Protección de datos, cumplimiento legal y solicitudes Meta/Facebook.",
    fromHeader: "Hoteles de Venezuela (Privacidad) <privacidad@hotelesdevenezuela.com>",
    featuredInFooter: false,
    accentColor: "#FF0096",
  },
] as const;

export const CORPORATE_EMAILS: Record<CorporateEmailKey, string> = {
  ventas: "ventas@hotelesdevenezuela.com",
  contacto: "contacto@hotelesdevenezuela.com",
  partners: "partners@hotelesdevenezuela.com",
  alianzas: "alianzas@hotelesdevenezuela.com",
  soportetecnico: "soportetecnico@hotelesdevenezuela.com",
  gerencia: "gerencia@hotelesdevenezuela.com",
  direccionejecutiva: "direccionejecutiva@hotelesdevenezuela.com",
  privacidad: "privacidad@hotelesdevenezuela.com",
};

export const DEFAULT_CORPORATE_FROM_EMAIL =
  "Hoteles de Venezuela (Dpto. Ventas) <ventas@hotelesdevenezuela.com>";

export const PRIMARY_FOOTER_CORPORATE_EMAILS = CORPORATE_EMAIL_DIRECTORY.filter(
  (entry) => entry.featuredInFooter
);

export const SECONDARY_FOOTER_CORPORATE_EMAILS = CORPORATE_EMAIL_DIRECTORY.filter(
  (entry) => !entry.featuredInFooter
);

export function getCorporateEmailEntry(key: CorporateEmailKey): CorporateEmailEntry {
  return (
    CORPORATE_EMAIL_DIRECTORY.find((entry) => entry.key === key) ||
    CORPORATE_EMAIL_DIRECTORY[0]
  );
}
