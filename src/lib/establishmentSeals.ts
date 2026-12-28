import { useEffect, useState } from "react";
import {
  getExcellenceSealAward,
  resolveCanonicalExcellenceSlug,
  slugifyExcellenceKey,
  useExcellenceSeals,
  type ExcellenceSealAward,
  type ExcellenceSealCandidate,
  type ExcellenceSealsConfig,
} from "./excellenceSealStore";
import {
  getSalesReceipts,
  syncSalesStateFromSupabase,
  type SalesPreRegistrationReceipt,
} from "./salesDepartmentStore";

const SALES_STATE_UPDATED_EVENT = "hdv_sales_v13_updated";

export const VERIFIED_HDV_SEAL_IMAGE_URL = "/images/sello-hdv.png";

export interface UnifiedEstablishmentSealCandidate extends ExcellenceSealCandidate {
  has_hdv_seal?: boolean | null;
  badges?: {
    has_hdv_seal?: boolean;
    [key: string]: unknown;
  } | null;
  features?: any;
}

export interface ResolvedEstablishmentSeals {
  isVerifiedHdv: boolean;
  excellenceAward: ExcellenceSealAward | null;
  hasAnySeal: boolean;
}

function normalizeName(value?: string | null): string {
  if (!value) return "";
  return String(value)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function findMatchingSalesReceipt(
  est: UnifiedEstablishmentSealCandidate,
  receipts: SalesPreRegistrationReceipt[]
): SalesPreRegistrationReceipt | null {
  if (!receipts || receipts.length === 0) return null;
  const estName = est.name || est.establishmentTitle || "";
  const estSlug = est.slug || est.establishmentSlug || "";
  const canonSlug = resolveCanonicalExcellenceSlug(estSlug, estName);
  const normEstName = normalizeName(estName);

  // Pasada 1: coincidencia por slug canónico derivado del título (evita cruces de slugs heredados)
  if (canonSlug) {
    const byCanon = receipts.find((r) => {
      const rCanon = resolveCanonicalExcellenceSlug(r.establishmentSlug, r.establishmentTitle);
      return rCanon === canonSlug;
    });
    if (byCanon) return byCanon;
  }

  // Pasada 2: coincidencia por nombre comercial normalizado
  if (normEstName) {
    const byName = receipts.find((r) => normalizeName(r.establishmentTitle) === normEstName);
    if (byName) return byName;
  }

  // Pasada 3: slug crudo solo si no contradice el nombre
  const rawSlug = slugifyExcellenceKey(estSlug);
  if (rawSlug) {
    const byRaw = receipts.find((r) => {
      if (slugifyExcellenceKey(r.establishmentSlug) !== rawSlug) return false;
      return !normEstName || normalizeName(r.establishmentTitle) === normEstName;
    });
    if (byRaw) return byRaw;
  }

  return null;
}

/**
 * Fuente única de verdad para resolver ambos sellos oficiales de cualquier establecimiento:
 * 1. Sello Verificado HDV (`sello-hdv.png`)
 * 2. Certificado de Excelencia 2027 (`hdv_excellence_seals_v1`, con respaldo inaugural para Posada La Ardileña)
 */
export function resolveEstablishmentSeals(
  est?: UnifiedEstablishmentSealCandidate | null,
  options?: {
    excellenceConfig?: ExcellenceSealsConfig | null;
    salesReceipts?: SalesPreRegistrationReceipt[] | null;
  }
): ResolvedEstablishmentSeals {
  if (!est) {
    return { isVerifiedHdv: false, excellenceAward: null, hasAnySeal: false };
  }

  const excellenceAward = getExcellenceSealAward(est, options?.excellenceConfig);
  const receipts = options?.salesReceipts ?? getSalesReceipts();
  const matchedReceipt = findMatchingSalesReceipt(est, receipts);

  let isVerifiedHdv = false;

  if (matchedReceipt) {
    const rawAny = matchedReceipt as any;
    const explicitBadge = matchedReceipt.badges?.has_hdv_seal;
    if (explicitBadge === true || rawAny.hasHdvSeal === true) {
      isVerifiedHdv = true;
    } else if (explicitBadge === false) {
      // Si el pre-registro oficial marca explícitamente has_hdv_seal = false, respetarlo
      isVerifiedHdv = false;
    } else {
      isVerifiedHdv = Boolean(matchedReceipt.termsAccepted);
    }
  } else {
    isVerifiedHdv =
      est.has_hdv_seal === true ||
      est.badges?.has_hdv_seal === true ||
      est.features?.badges?.has_hdv_seal === true;
  }

  return {
    isVerifiedHdv,
    excellenceAward,
    hasAnySeal: isVerifiedHdv || Boolean(excellenceAward),
  };
}

let hasHydratedSalesReceiptsOnce = false;

/**
 * Hook reactivo compartido: garantiza que tanto los recibos de verificación HDV
 * como los galardones de `hdv_excellence_seals_v1` se hidraten una sola vez
 * y mantengan sincronizadas todas las tarjetas, mapas, comparadores y fichas.
 */
export function useEstablishmentSeals(
  est?: UnifiedEstablishmentSealCandidate | null
): ResolvedEstablishmentSeals {
  const excellenceConfig = useExcellenceSeals();
  const [salesReceipts, setSalesReceipts] = useState<SalesPreRegistrationReceipt[]>(() =>
    getSalesReceipts()
  );

  useEffect(() => {
    let active = true;

    if (!hasHydratedSalesReceiptsOnce) {
      hasHydratedSalesReceiptsOnce = true;
      syncSalesStateFromSupabase()
        .then((state) => {
          if (active && Array.isArray(state?.receipts)) {
            setSalesReceipts(state.receipts);
          }
        })
        .catch(() => {
          // Mantener respaldo local si hay fallo transitorio
        });
    }

    const handleSalesUpdate = () => {
      if (active) setSalesReceipts(getSalesReceipts());
    };

    window.addEventListener(SALES_STATE_UPDATED_EVENT, handleSalesUpdate);
    return () => {
      active = false;
      window.removeEventListener(SALES_STATE_UPDATED_EVENT, handleSalesUpdate);
    };
  }, []);

  return resolveEstablishmentSeals(est, {
    excellenceConfig,
    salesReceipts,
  });
}
