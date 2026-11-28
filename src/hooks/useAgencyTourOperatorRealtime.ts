import { useEffect, useState, useCallback } from "react";
import { supabase } from "../lib/supabase";
import type {
  AgencyPackage,
  AgencyQuote,
  AgencyPassenger,
  AgencyItineraryDay,
  SupplierPayment,
  ExpeditionExpense,
  AgencyKpiSummary,
  QuoteStatus
} from "../types/agencyTourOperator";

import { getBcvExchangeRate } from "./useBcvExchangeRate";

const DEFAULT_EXCHANGE_RATE = getBcvExchangeRate();

// Datos iniciales en cero (se alimenta de registros reales en Supabase)
const INITIAL_PACKAGES: AgencyPackage[] = [];

const INITIAL_QUOTES: AgencyQuote[] = [];

const INITIAL_PASSENGERS: AgencyPassenger[] = [];

const INITIAL_ITINERARIES: AgencyItineraryDay[] = [];

const INITIAL_PAYMENTS: SupplierPayment[] = [];

const INITIAL_EXPENSES: ExpeditionExpense[] = [];

export function useAgencyTourOperatorRealtime(establishmentId: number = 1) {
  const [packages, setPackages] = useState<AgencyPackage[]>(INITIAL_PACKAGES);
  const [quotes, setQuotes] = useState<AgencyQuote[]>(INITIAL_QUOTES);
  const [passengers, setPassengers] = useState<AgencyPassenger[]>(INITIAL_PASSENGERS);
  const [itineraries, setItineraries] = useState<AgencyItineraryDay[]>(INITIAL_ITINERARIES);
  const [supplierPayments, setSupplierPayments] = useState<SupplierPayment[]>(INITIAL_PAYMENTS);
  const [expeditionExpenses, setExpeditionExpenses] = useState<ExpeditionExpense[]>(INITIAL_EXPENSES);
  const [loading, setLoading] = useState(true);

  // Carga desde Supabase con fallback local
  const loadData = useCallback(async () => {
    try {
      setLoading(true);

      const { data: pkgData } = await supabase
        .from("agency_packages")
        .select("*")
        .eq("establishment_id", establishmentId);

      if (pkgData && pkgData.length > 0) setPackages(pkgData);

      const { data: qData } = await supabase
        .from("agency_quotes")
        .select("*")
        .eq("establishment_id", establishmentId)
        .order("created_at", { ascending: false });

      if (qData && qData.length > 0) setQuotes(qData);

      const { data: spData } = await supabase
        .from("agency_supplier_payments")
        .select("*")
        .eq("establishment_id", establishmentId);

      if (spData && spData.length > 0) setSupplierPayments(spData);

      const { data: expData } = await supabase
        .from("agency_expedition_expenses")
        .select("*")
        .eq("establishment_id", establishmentId);

      if (expData && expData.length > 0) setExpeditionExpenses(expData);

    } catch (err) {
      console.warn("[AgencyRealtime] Carga Supabase fallback interactivo activo:", err);
    } finally {
      setLoading(false);
    }
  }, [establishmentId]);

  useEffect(() => {
    loadData();

    const channel = supabase.channel(`agency_realtime_${establishmentId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'agency_quotes', filter: `establishment_id=eq.${establishmentId}` }, () => loadData())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'agency_packages', filter: `establishment_id=eq.${establishmentId}` }, () => loadData())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'agency_supplier_payments', filter: `establishment_id=eq.${establishmentId}` }, () => loadData())
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [establishmentId, loadData]);

  // Cómputo consolidado de KPIs
  const kpis: AgencyKpiSummary = (() => {
    const validQuotes = quotes.filter(q => q.status === "confirmed" || q.status === "paid_in_full" || q.status === "completed");
    const monthlyGrossSalesUsd = validQuotes.reduce((acc, q) => acc + (q.total_sale_usd || 0), 0);
    const monthlyGrossSalesBs = monthlyGrossSalesUsd * DEFAULT_EXCHANGE_RATE;

    const avgMarkup = validQuotes.length > 0
      ? (packages.length > 0
          ? Number((packages.reduce((acc, p) => acc + (p.markup_percentage || 0), 0) / packages.length).toFixed(1))
          : 25.0)
      : 0;
    const monthlyNetMarginUsd = Math.round(monthlyGrossSalesUsd * (avgMarkup / 100));
    const monthlyNetMarginBs = monthlyNetMarginUsd * DEFAULT_EXCHANGE_RATE;

    // Viajeros activos en ruta o saliendo < 48h
    const nowTs = Date.now();
    const activeTravelersInRoute = passengers.length;
    const departuresNext48h = quotes.filter(q => {
      const startTs = new Date(q.travel_start_date).getTime();
      return startTs >= nowTs && startTs <= nowTs + 48 * 3600000;
    }).reduce((acc, q) => acc + q.adults_count + q.children_count, 0);

    const quotesCountDraft = quotes.filter(q => q.status === "draft").length;
    const quotesCountConfirmed = quotes.filter(q => q.status === "confirmed").length;
    const quotesCountPaidFull = quotes.filter(q => q.status === "paid_in_full" || q.status === "completed").length;

    const pendingPayables = supplierPayments.filter(sp => sp.status === "pending");
    const pendingSupplierPayablesUsd = pendingPayables.reduce((acc, sp) => acc + sp.amount_usd, 0);
    const pendingSupplierPayablesBs = pendingSupplierPayablesUsd * DEFAULT_EXCHANGE_RATE;

    // Deadlines < 72h
    const urgentDeadlinesCount = pendingPayables.filter(sp => {
      const d = new Date(sp.payment_deadline).getTime();
      return d <= nowTs + 72 * 3600000;
    }).length;

    return {
      monthlyGrossSalesUsd,
      monthlyGrossSalesBs,
      monthlyNetMarginUsd,
      monthlyNetMarginBs,
      averageMarkupPercentage: avgMarkup,
      activeTravelersInRoute,
      departuresNext48h,
      quotesCountDraft,
      quotesCountConfirmed,
      quotesCountPaidFull,
      pendingSupplierPayablesUsd,
      pendingSupplierPayablesBs,
      urgentDeadlinesCount
    };
  })();

  // Acciones CRUD
  const createQuote = async (data: Partial<AgencyQuote>): Promise<AgencyQuote> => {
    const qNum = `COT-2026-${Math.floor(100 + Math.random() * 900)}`;
    const newQuote: AgencyQuote = {
      id: `q-${Date.now()}`,
      establishment_id: establishmentId,
      quote_number: qNum,
      client_name: data.client_name || "Cliente Agencia",
      client_email: data.client_email,
      client_phone: data.client_phone || "+58 414 000 0000",
      package_id: data.package_id,
      package_title: data.package_title || "Paquete a Medida",
      travel_start_date: data.travel_start_date || new Date().toISOString().split("T")[0],
      travel_end_date: data.travel_end_date || new Date(Date.now() + 3 * 24 * 3600000).toISOString().split("T")[0],
      adults_count: data.adults_count || 2,
      children_count: data.children_count || 0,
      total_sale_usd: data.total_sale_usd || 500,
      total_sale_bs: (data.total_sale_usd || 500) * DEFAULT_EXCHANGE_RATE,
      deposit_paid_usd: data.deposit_paid_usd || 0,
      remaining_balance_usd: (data.total_sale_usd || 500) - (data.deposit_paid_usd || 0),
      status: data.deposit_paid_usd && data.deposit_paid_usd >= (data.total_sale_usd || 500) ? "paid_in_full" : "confirmed",
      created_at: new Date().toISOString()
    };

    try {
      await supabase.from("agency_quotes").insert([newQuote]);
    } catch (err) {
      console.warn("Direct quote insert fallback:", err);
    }

    setQuotes(prev => [newQuote, ...prev]);
    return newQuote;
  };

  const createPackage = async (pkgData: Partial<AgencyPackage>): Promise<AgencyPackage> => {
    const net = pkgData.net_cost_usd || 100;
    const markup = pkgData.markup_percentage || 25;
    const priceUsd = Math.round(net * (1 + markup / 100));

    const newPkg: AgencyPackage = {
      id: `pkg-${Date.now()}`,
      establishment_id: establishmentId,
      title: pkgData.title || "Nuevo Paquete Turístico",
      destination: pkgData.destination || "Venezuela",
      duration_days: pkgData.duration_days || 3,
      duration_nights: pkgData.duration_nights || 2,
      net_cost_usd: net,
      markup_percentage: markup,
      price_per_person_usd: priceUsd,
      price_per_person_bs: priceUsd * DEFAULT_EXCHANGE_RATE,
      min_passengers: pkgData.min_passengers || 2,
      inclusions: pkgData.inclusions || ["Hospedaje", "Traslados"],
      exclusions: pkgData.exclusions || ["Impuestos locales"],
      status: "active",
      created_at: new Date().toISOString()
    };

    try {
      await supabase.from("agency_packages").insert([newPkg]);
    } catch (err) {
      console.warn("Direct package insert fallback:", err);
    }

    setPackages(prev => [newPkg, ...prev]);
    return newPkg;
  };

  const addPassenger = (pas: Partial<AgencyPassenger>) => {
    const newPas: AgencyPassenger = {
      id: `p-${Date.now()}`,
      quote_id: pas.quote_id || quotes[0]?.id || "q-7701",
      full_name: pas.full_name || "Pasajero Ejemplo",
      document_type: pas.document_type || "Cédula",
      document_number: pas.document_number || "V-00.000.000",
      birth_date: pas.birth_date,
      nationality: pas.nationality || "Venezolana",
      dietary_restrictions: pas.dietary_restrictions || "Ninguna",
      medical_conditions: pas.medical_conditions || "Ninguna",
      emergency_contact: pas.emergency_contact
    };

    setPassengers(prev => [...prev, newPas]);
  };

  const addItineraryDay = (day: Partial<AgencyItineraryDay>) => {
    const newDay: AgencyItineraryDay = {
      id: `itin-${Date.now()}`,
      quote_id: day.quote_id || quotes[0]?.id || "q-7701",
      day_number: day.day_number || 1,
      time_schedule: day.time_schedule || "08:00 AM",
      title: day.title || "Actividad Programada",
      description: day.description || "Descripción del itinerario de viaje.",
      location_name: day.location_name,
      outfit_recommendations: day.outfit_recommendations
    };

    setItineraries(prev => [...prev, newDay]);
  };

  const paySupplier = (paymentId: string, bankRef: string) => {
    setSupplierPayments(prev => prev.map(sp => {
      if (sp.id === paymentId) {
        return {
          ...sp,
          status: "paid",
          paid_at: new Date().toISOString(),
          bank_reference: bankRef || `REF-${Math.floor(100000 + Math.random() * 900000)}`
        };
      }
      return sp;
    }));
  };

  const addExpeditionExpense = (expense: Partial<ExpeditionExpense>) => {
    const newExp: ExpeditionExpense = {
      id: `exp-${Date.now()}`,
      establishment_id: establishmentId,
      quote_id: expense.quote_id,
      description: expense.description || "Gasto logístico de campo",
      category: expense.category || "imprevistos",
      amount_usd: expense.amount_usd || 0,
      amount_bs: (expense.amount_usd || 0) * DEFAULT_EXCHANGE_RATE,
      logged_by: expense.logged_by || "Agente de Operaciones",
      created_at: new Date().toISOString()
    };

    setExpeditionExpenses(prev => [newExp, ...prev]);
  };

  return {
    packages,
    quotes,
    passengers,
    itineraries,
    supplierPayments,
    expeditionExpenses,
    kpis,
    loading,
    createQuote,
    createPackage,
    addPassenger,
    addItineraryDay,
    paySupplier,
    addExpeditionExpense,
    refresh: loadData
  };
}
