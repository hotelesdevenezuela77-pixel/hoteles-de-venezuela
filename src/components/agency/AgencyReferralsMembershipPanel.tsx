import React, { useEffect, useMemo, useState } from "react";
import {
  Award,
  CheckCircle2,
  ExternalLink,
  Globe,
  Loader2,
  MessageSquare,
  Receipt,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useBcvExchangeRate } from "@/hooks/useBcvExchangeRate";
import {
  fetchConsolidatedLeadsForEstablishments,
  type OwnerConsolidatedWhatsAppLead,
} from "@/lib/capturedLeadsStore";
import {
  findPreRegistrationReceiptForEstablishment,
  getSalesReceipts,
  syncSalesStateFromSupabase,
  type SalesPreRegistrationReceipt,
} from "@/lib/salesDepartmentStore";

interface AgencyReferralsMembershipPanelProps {
  establishmentId: number;
  establishmentName: string;
  establishmentSlug?: string;
}

interface MembershipPaymentRow {
  id: string | number;
  membership_tier?: string | null;
  amount?: number | null;
  currency?: string | null;
  payment_date?: string | null;
  payment_method?: string | null;
  payment_reference?: string | null;
  status?: string | null;
  notes?: string | null;
}

export const AgencyReferralsMembershipPanel: React.FC<
  AgencyReferralsMembershipPanelProps
> = ({ establishmentId, establishmentName, establishmentSlug }) => {
  const { bcvRate, formatBs } = useBcvExchangeRate();
  const [loading, setLoading] = useState(true);
  const [receipt, setReceipt] = useState<SalesPreRegistrationReceipt | null>(null);
  const [leads, setLeads] = useState<OwnerConsolidatedWhatsAppLead[]>([]);
  const [payments, setPayments] = useState<MembershipPaymentRow[]>([]);

  useEffect(() => {
    let active = true;
    const loadRealData = async () => {
      setLoading(true);
      try {
        // 1. Estado real de pre-registro / exoneración / alianza (sin datos mock)
        const synced = await syncSalesStateFromSupabase().catch(() => null);
        const allReceipts =
          Array.isArray(synced?.receipts) && synced!.receipts.length > 0
            ? synced!.receipts
            : getSalesReceipts();

        const matchedReceipt = findPreRegistrationReceiptForEstablishment(
          {
            id: establishmentId,
            slug: establishmentSlug || null,
            name: establishmentName,
          },
          allReceipts
        );

        // 2. Leads / referidos reales capturados en Supabase para esta agencia (preservando historial real)
        const realLeads = await fetchConsolidatedLeadsForEstablishments([
          {
            id: establishmentId,
            slug: establishmentSlug,
            name: establishmentName,
          },
        ]).catch(() => []);

        // 3. Asientos reales en `public.membership_payments` (respetando RLS)
        const paymentIdsToCheck = Array.from(
          new Set(
            [String(establishmentId), establishmentSlug || ""]
              .map((v) => v.trim())
              .filter(Boolean)
          )
        );
        let realPayments: MembershipPaymentRow[] = [];
        if (paymentIdsToCheck.length > 0) {
          const { data: payData } = await supabase
            .from("membership_payments")
            .select(
              "id, membership_tier, amount, currency, payment_date, payment_method, payment_reference, status, notes"
            )
            .in("establishment_id", paymentIdsToCheck)
            .order("payment_date", { ascending: false })
            .limit(10);
          if (Array.isArray(payData)) {
            realPayments = payData as MembershipPaymentRow[];
          }
        }

        if (!active) return;
        setReceipt(matchedReceipt);
        setLeads(realLeads);
        setPayments(realPayments);
      } finally {
        if (active) setLoading(false);
      }
    };

    void loadRealData();
    return () => {
      active = false;
    };
  }, [establishmentId, establishmentName, establishmentSlug]);

  const isExonerated = useMemo(() => {
    if (!receipt) return false;
    return (
      receipt.financialStatus === "exonerado" ||
      Number(receipt.monthlyAmountUsd || 0) === 0
    );
  }, [receipt]);

  const membershipLabel = useMemo(() => {
    if (!receipt) return "Afiliación Directa · 0% Comisiones";
    if (receipt.modality === "exclusivo_prestigio") {
      return "Selección Exclusiva Prestigio · Exonerada ($0.00)";
    }
    if (receipt.modality === "fundadores_50") {
      return receipt.founderSlotNumber
        ? `Alianza 50 Fundadores (Cupo #${receipt.founderSlotNumber}/50)`
        : "Alianza 50 Fundadores · Exonerada ($0.00)";
    }
    return receipt.financialStatusLabel || "Membresía Directa HDV";
  }, [receipt]);

  return (
    <div className="space-y-6 text-left">
      {/* Banner Garantía 0% Comisiones */}
      <div className="rounded-3xl bg-white border border-slate-200/85 p-6 shadow-xs relative overflow-hidden">
        <div
          className="pointer-events-none absolute -top-16 -right-16 w-48 h-48 rounded-full opacity-15 blur-2xl"
          style={{
            background: "radial-gradient(circle, #00C8D4 0%, #9B00CC 70%, transparent 100%)",
          }}
        />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl bg-[#00C8D4] flex items-center justify-center shrink-0 shadow-md">
              <ShieldCheck className="w-6 h-6 text-white" />
            </div>
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-black uppercase tracking-wider">
                  0% Comisiones por Reserva
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-cyan-50 border border-cyan-200 text-[#008f99] text-[10px] font-black uppercase tracking-wider">
                  Trato Directo Sin Intermediarios
                </span>
              </div>
              <h3
                className="text-xl font-bold text-[#0f172a] leading-snug"
                style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
              >
                Referidos 0% Comisiones & Estado de Membresía
              </h3>
              <p className="text-xs text-slate-600 max-w-2xl leading-relaxed">
                En <strong>Hoteles de Venezuela</strong> no cobramos comisiones porcentuales sobre
                tus ventas ni sobre los viajeros referidos a <strong>{establishmentName}</strong>.
                El 100% del ingreso neto de tus paquetes, expediciones y contactos directos pertenece
                íntegramente a tu agencia.
              </p>
            </div>
          </div>

          <div className="rounded-2xl bg-slate-50 border border-slate-200 px-4 py-3 shrink-0 space-y-1">
            <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">
              Comisión Plataforma HDV
            </span>
            <p className="text-2xl font-black text-emerald-600 leading-none">0.00%</p>
            <span className="text-[11px] font-semibold text-slate-500 block">
              Tasa BCV: Bs. {bcvRate.toLocaleString("es-VE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} / USD
            </span>
          </div>
        </div>
      </div>

      {/* Grid: Estado de Afiliación / Exoneración + Referidos Reales */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Columna Izquierda: Estado de Alianza / Membresía */}
        <div className="lg:col-span-5 bg-white border border-slate-200/85 rounded-3xl p-6 shadow-xs space-y-4">
          <div className="flex items-center gap-3 pb-3 border-b border-slate-100">
            <div className="w-10 h-10 rounded-xl bg-[#9B00CC] flex items-center justify-center shrink-0 shadow-xs">
              <Award className="w-5 h-5 text-white" />
            </div>
            <div>
              <h4 className="text-sm font-black text-[#0f172a]">
                Estatus de Alianza & Exoneración
              </h4>
              <p className="text-[11px] text-slate-500">
                Sincronizado con auditoría de pre-registros y finanzas HDV
              </p>
            </div>
          </div>

          {loading ? (
            <div className="py-8 flex items-center justify-center gap-2 text-xs text-slate-500">
              <Loader2 className="w-4 h-4 animate-spin text-[#00C8D4]" />
              <span>Consultando estatus real en Supabase...</span>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                    Modalidad Activa
                  </span>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-black">
                    <CheckCircle2 className="w-3 h-3" />
                    <span>{isExonerated ? "EXONERADA" : "ACTIVA"}</span>
                  </span>
                </div>
                <p className="text-sm font-extrabold text-[#0f172a]">{membershipLabel}</p>
                {receipt?.folio && (
                  <p className="text-[11px] font-mono text-slate-600">
                    Folio Oficial: <strong className="text-[#9B00CC]">{receipt.folio}</strong>
                    {receipt.financialCorrelative ? ` · ${receipt.financialCorrelative}` : ""}
                  </p>
                )}
                {receipt && (
                  <div className="pt-2 border-t border-slate-200/70 flex items-center justify-between text-xs">
                    <span className="text-slate-500 font-semibold">Tarifa de membresía:</span>
                    <span className="font-black text-[#0f172a]">
                      ${Number(receipt.monthlyAmountUsd || 0).toFixed(2)} USD
                      {Number(receipt.monthlyAmountUsd || 0) > 0
                        ? ` (Bs. ${formatBs(Number(receipt.monthlyAmountUsd || 0))})`
                        : " · Exonerada"}
                    </span>
                  </div>
                )}
              </div>

              <div className="rounded-2xl border border-slate-200/80 p-4 space-y-2">
                <p className="text-[11px] font-black uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#FF0096]" />
                  <span>Garantías del Modelo Directo</span>
                </p>
                <ul className="space-y-1.5 text-xs text-slate-600">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                    <span>Sin retenciones ni porcentajes por reserva confirmada.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                    <span>Contacto directo del viajero a tu WhatsApp y correo corporativo.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                    <span>Control total de precios netos, markup propio y moneda dual USD/VES.</span>
                  </li>
                </ul>
              </div>

              {/* Comprobantes reales de membership_payments si existen */}
              {payments.length > 0 && (
                <div className="pt-2 space-y-2">
                  <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                    <Receipt className="w-3.5 h-3.5 text-[#00C8D4]" />
                    <span>Asientos de Membresía ({payments.length})</span>
                  </p>
                  <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                    {payments.map((pay) => (
                      <div
                        key={pay.id}
                        className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <span className="font-bold text-[#0f172a] block truncate">
                            {pay.payment_reference || pay.membership_tier || "Registro HDV"}
                          </span>
                          <span className="text-[10px] text-slate-500">
                            {pay.payment_date || "Fecha registrada"}
                          </span>
                        </div>
                        <span className="font-black text-emerald-700 shrink-0">
                          ${Number(pay.amount || 0).toFixed(2)} {pay.currency || "USD"}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Columna Derecha: Referidos / Leads Directos Reales Capturados */}
        <div className="lg:col-span-7 bg-white border border-slate-200/85 rounded-3xl p-6 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#FF0096] flex items-center justify-center shrink-0 shadow-xs">
                <Users className="w-5 h-5 text-white" />
              </div>
              <div>
                <h4 className="text-sm font-black text-[#0f172a]">
                  Referidos & Leads Directos Capturados ({leads.length})
                </h4>
                <p className="text-[11px] text-slate-500">
                  Consultas reales llegadas desde Hoteles de Venezuela con 0% comisión
                </p>
              </div>
            </div>

            {establishmentSlug && (
              <a
                href={`/establecimiento/${establishmentSlug}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 hover:bg-cyan-50 text-[#0f172a] border border-slate-200 hover:border-[#00C8D4] text-[11px] font-bold transition-colors"
              >
                <Globe className="w-3.5 h-3.5 text-[#00C8D4]" />
                <span>Ver Ficha Pública</span>
                <ExternalLink className="w-3 h-3 text-slate-400" />
              </a>
            )}
          </div>

          {loading ? (
            <div className="py-10 flex items-center justify-center gap-2 text-xs text-slate-500">
              <Loader2 className="w-4 h-4 animate-spin text-[#FF0096]" />
              <span>Cargando referidos y leads reales...</span>
            </div>
          ) : leads.length === 0 ? (
            <div className="rounded-2xl bg-slate-50 border border-dashed border-slate-200 p-8 text-center space-y-2">
              <div className="w-10 h-10 rounded-xl bg-[#00C8D4]/15 text-[#008f99] flex items-center justify-center mx-auto">
                <MessageSquare className="w-5 h-5" />
              </div>
              <p className="text-xs font-extrabold text-[#0f172a]">
                Aún no hay referidos directos registrados para este perfil
              </p>
              <p className="text-[11px] text-slate-500 max-w-md mx-auto leading-relaxed">
                Cada vez que un viajero nacional o internacional solicite información desde tu
                ficha en Hoteles de Venezuela, aparecerá aquí automáticamente sin comisiones.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
              {leads.map((lead) => (
                <div
                  key={String(lead.id)}
                  className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 hover:border-[#00C8D4]/50 transition-colors space-y-1.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-xs font-black text-[#0f172a] truncate">
                        {lead.visitor_name || "Viajero Interesado"}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-black">
                        0% Comisión
                      </span>
                    </div>
                    <span className="text-[10px] font-semibold text-slate-500">
                      {lead.created_at
                        ? new Date(lead.created_at).toLocaleDateString("es-VE", {
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                          })
                        : "Registrado"}
                    </span>
                  </div>

                  {lead.message && (
                    <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">
                      {lead.message}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500 pt-1">
                    {lead.visitor_phone && (
                      <span className="font-mono font-bold text-[#0f172a]">
                        {lead.visitor_phone}
                      </span>
                    )}
                    {lead.origin_label && (
                      <span className="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-[10px] font-bold uppercase text-slate-600">
                        {lead.origin_label}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
