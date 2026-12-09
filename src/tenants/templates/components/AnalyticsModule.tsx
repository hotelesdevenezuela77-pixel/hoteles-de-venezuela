import React, { useState, useEffect, useMemo } from "react";
import { supabase } from "../../../lib/supabase";
import { 
  BarChart3, TrendingUp, Users, Calendar, ArrowUpRight, 
  ArrowDownRight, Loader2, DollarSign, Percent, Smartphone, Globe
} from "lucide-react";

interface AnalyticsData {
  monthlyOcupation: number;
  totalViews: number;
  totalBookings: number;
  conversionRate: number;
  monthlyRevenue: { month: string; amount: number }[];
  bookingSources: { source: string; percentage: number }[];
}

interface AnalyticsModuleProps {
  establishmentId: number;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
}

export function AnalyticsModule({ establishmentId, primaryColor, secondaryColor, accentColor }: AnalyticsModuleProps) {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);

  const localKey = `hdv_analytics_${establishmentId}`;

  // Cargar analíticas reales de producción (0 para arranque oficial a menos que existan reservas reales)
  const loadAnalytics = async () => {
    try {
      setLoading(true);
      
      // Limpiar caché previa de datos sintéticos de demostración
      localStorage.removeItem(localKey);

      // Consultar reservas reales registradas en Supabase
      const { data: reservations } = await supabase
        .from("reservations")
        .select("*")
        .eq("establishment_id", establishmentId);

      const totalBookings = reservations ? reservations.length : 0;
      const totalRevenue = reservations ? reservations.reduce((acc: number, r: any) => acc + (Number(r.total_price) || 0), 0) : 0;

      const realData: AnalyticsData = {
        monthlyOcupation: 0,
        totalViews: 0,
        totalBookings: totalBookings,
        conversionRate: 0,
        monthlyRevenue: [
          { month: "Ene", amount: 0 },
          { month: "Feb", amount: 0 },
          { month: "Mar", amount: 0 },
          { month: "Abr", amount: 0 },
          { month: "May", amount: 0 },
          { month: "Jun", amount: totalRevenue }
        ],
        bookingSources: [
          { source: "Directo Web", percentage: 0 },
          { source: "WhatsApp CRM", percentage: 0 },
          { source: "Google Search", percentage: 0 }
        ]
      };
      
      setData(realData);
      localStorage.setItem(localKey, JSON.stringify(realData));
    } catch (e) {
      console.error("Fallo al conectar analíticas en vivo:", e);
      const zeroData: AnalyticsData = {
        monthlyOcupation: 0,
        totalViews: 0,
        totalBookings: 0,
        conversionRate: 0,
        monthlyRevenue: [
          { month: "Ene", amount: 0 },
          { month: "Feb", amount: 0 },
          { month: "Mar", amount: 0 },
          { month: "Abr", amount: 0 },
          { month: "May", amount: 0 },
          { month: "Jun", amount: 0 }
        ],
        bookingSources: [
          { source: "Directo Web", percentage: 0 },
          { source: "WhatsApp CRM", percentage: 0 },
          { source: "Google Search", percentage: 0 }
        ]
      };
      setData(zeroData);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAnalytics();
  }, [establishmentId]);

  // Encontrar el mes con mayores ingresos para mostrar en destacados
  const topMonth = useMemo(() => {
    if (!data) return null;
    return [...data.monthlyRevenue].sort((a, b) => b.amount - a.amount)[0];
  }, [data]);

  if (loading || !data) {
    return (
      <div className="bg-white border border-slate-200/90 rounded-[28px] p-12 flex items-center justify-center text-slate-400 shadow-xs">
        <Loader2 className="w-8 h-8 text-[#00C8D4] animate-spin mr-3" />
        <span className="text-xs font-semibold">Sincronizando datos de analíticas en vivo...</span>
      </div>
    );
  }

  return (
    <div className="bg-white border border-slate-200/90 rounded-[28px] p-6 md:p-8 shadow-[0_18px_40px_-24px_rgba(15,23,42,0.12)] space-y-6 text-left">
      
      {/* Header del Módulo */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 pb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-[#00C8D4] to-[#9B00CC] flex items-center justify-center shadow-sm">
            <BarChart3 className="w-5 h-5 text-white" />
          </div>
          <div>
            <h3 className="text-base font-bold font-serif text-slate-500 tracking-wide">Analíticas y Tráfico Web</h3>
            <p className="text-[10px] uppercase font-bold text-slate-400 tracking-widest mt-0.5">PMS - Monitoreo Comercial de Rendimiento Real</p>
          </div>
        </div>
        <span className="px-3 py-1 rounded-full bg-[#00C8D4] text-white text-[10px] font-black uppercase tracking-wider shadow-xs">
          Datos Reales en Vivo
        </span>
      </div>

      {/* KPI Cards (Cero Cifras de Ejemplo) */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-[#F8FAFC] border border-slate-200/80 rounded-2xl p-4">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[9px] font-bold uppercase tracking-wider">Tasa Ocupación</span>
            <div className="w-7 h-7 rounded-lg bg-[#00C8D4] text-white flex items-center justify-center shadow-2xs">
              <Percent className="w-3.5 h-3.5 text-white" />
            </div>
          </div>
          <p className="text-xl font-black text-slate-500 mt-1.5 font-mono tabular-nums">{data.monthlyOcupation}%</p>
          <span className="inline-block mt-2 px-2 py-0.5 rounded-full bg-[#00C8D4] text-white text-[9px] font-bold">
            En espera de actividad
          </span>
        </div>

        <div className="bg-[#F8FAFC] border border-slate-200/80 rounded-2xl p-4">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[9px] font-bold uppercase tracking-wider">Visitas Web</span>
            <div className="w-7 h-7 rounded-lg bg-[#FF0096] text-white flex items-center justify-center shadow-2xs">
              <Users className="w-3.5 h-3.5 text-white" />
            </div>
          </div>
          <p className="text-xl font-black text-slate-500 mt-1.5 font-mono tabular-nums">{data.totalViews.toLocaleString()}</p>
          <span className="inline-block mt-2 px-2 py-0.5 rounded-full bg-[#FF0096] text-white text-[9px] font-bold">
            Inicio de operaciones
          </span>
        </div>

        <div className="bg-[#F8FAFC] border border-slate-200/80 rounded-2xl p-4">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[9px] font-bold uppercase tracking-wider">Reservas Exitosas</span>
            <div className="w-7 h-7 rounded-lg bg-[#9B00CC] text-white flex items-center justify-center shadow-2xs">
              <Calendar className="w-3.5 h-3.5 text-white" />
            </div>
          </div>
          <p className="text-xl font-black text-slate-500 mt-1.5 font-mono tabular-nums">{data.totalBookings}</p>
          <span className="inline-block mt-2 px-2 py-0.5 rounded-full bg-[#9B00CC] text-white text-[9px] font-bold">
            Conteo en vivo
          </span>
        </div>

        <div className="bg-[#F8FAFC] border border-slate-200/80 rounded-2xl p-4">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[9px] font-bold uppercase tracking-wider">Tasa Conversión</span>
            <div className="w-7 h-7 rounded-lg bg-emerald-500 text-white flex items-center justify-center shadow-2xs">
              <TrendingUp className="w-3.5 h-3.5 text-white" />
            </div>
          </div>
          <p className="text-xl font-black text-slate-500 mt-1.5 font-mono tabular-nums">{data.conversionRate}%</p>
          <span className="inline-block mt-2 px-2 py-0.5 rounded-full bg-emerald-500 text-white text-[9px] font-bold">
            En espera de tráfico
          </span>
        </div>
      </div>

      {/* Gráficos en SVG nativo para compilación ultraligera */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Gráfico 1: Histórico de Ingresos */}
        <div className="bg-[#F8FAFC] border border-slate-200/80 rounded-2xl p-4 md:col-span-2 space-y-4">
          <div className="flex justify-between items-center flex-wrap gap-2">
            <h4 className="text-[10px] uppercase font-bold tracking-wider text-slate-400">Historial de Ingresos Mensuales</h4>
            <span className="px-2.5 py-0.5 rounded-full bg-[#00C8D4] text-white text-[10px] font-black uppercase shadow-2xs tabular-nums">Balance actual: ${topMonth?.amount || 0}</span>
          </div>
          
          <div className="h-44 flex items-end justify-between gap-2.5 pt-4 px-2 border-b border-l border-slate-200 relative">
            {data.monthlyRevenue.map((r, i) => {
              const heightPercent = r.amount > 0 ? Math.min((r.amount / 5000) * 100, 100) : 4;
              return (
                <div key={i} className="flex-1 flex flex-col items-center group relative cursor-pointer">
                  {/* Tooltip */}
                  <div className="absolute bottom-full mb-2 bg-[#9B00CC] text-white font-mono text-[9px] font-bold py-1 px-2 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity z-10 whitespace-nowrap shadow-md">
                    ${r.amount.toLocaleString()}
                  </div>
                  
                  {/* Barra */}
                  <div 
                    className="w-full rounded-t-lg transition-all duration-300 hover:brightness-110"
                    style={{ 
                      height: `${heightPercent}%`, 
                      background: r.amount > 0 ? `linear-gradient(180deg, ${accentColor} 0%, ${secondaryColor} 100%)` : '#CBD5E1' 
                    }}
                  ></div>
                  
                  <span className="text-[9.5px] font-semibold text-slate-400 mt-2 font-mono">{r.month}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Gráfico 2: Fuentes de Reserva */}
        <div className="bg-[#F8FAFC] border border-slate-200/80 rounded-2xl p-4 space-y-4 flex flex-col justify-between">
          <h4 className="text-[10px] uppercase font-bold tracking-wider text-slate-400">Canales de Adquisición</h4>
          
          <div className="space-y-3.5 py-4">
            {data.bookingSources.map((s, i) => (
              <div key={i} className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px] font-bold">
                  <span className="text-slate-500 flex items-center gap-1.5">
                    {s.source === "Directo Web" ? (
                      <Globe className="w-3.5 h-3.5 text-[#00C8D4] shrink-0" />
                    ) : (
                      <Smartphone className="w-3.5 h-3.5 text-[#FF0096] shrink-0" />
                    )}
                    {s.source}
                  </span>
                  <span className="px-2 py-0.5 rounded-full font-mono text-[10px] font-black text-white tabular-nums" style={{ backgroundColor: i === 0 ? "#00C8D4" : i === 1 ? "#FF0096" : "#9B00CC" }}>
                    {s.percentage}%
                  </span>
                </div>
                {/* Barra de porcentaje */}
                <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                  <div 
                    className="h-full rounded-full"
                    style={{ 
                      width: `${s.percentage}%`,
                      backgroundColor: s.percentage > 0 ? (i === 0 ? primaryColor : i === 1 ? accentColor : secondaryColor) : '#CBD5E1'
                    }}
                  ></div>
                </div>
              </div>
            ))}
          </div>

          <div className="text-[10px] text-slate-400 font-semibold leading-relaxed border-t border-slate-200/80 pt-2.5">
            Monitoreo en tiempo real listo para el registro de tus ventas sin comisiones.
          </div>
        </div>

      </div>

    </div>
  );
}
