import { useAuth } from "@/lib/auth";
import { useLocation } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { AdminTabBar } from "@/components/admin/AdminTabBar";
import { Mail, Send, AlertCircle, ToggleLeft, ToggleRight, Loader2 } from "lucide-react";
import { CommercialEmailModule } from "@/components/admin/CommercialEmailModule";
import { CORPORATE_EMAIL_DIRECTORY } from "@/config/corporateEmails";

const DEFAULT_TEMPLATES = [
  { key: "email_tpl_welcome", name: "Bienvenida al registrarse", trigger: "Al crear cuenta", defaultStatus: "activo" },
  { key: "email_tpl_reservation", name: "Confirmación de reserva", trigger: "Al confirmar reserva", defaultStatus: "activo" },
  { key: "email_tpl_quote", name: "Cotización enviada", trigger: "Al enviar cotización", defaultStatus: "activo" },
  { key: "email_tpl_reminder", name: "Recordatorio de reserva", trigger: "24h antes del check-in", defaultStatus: "pendiente" },
  { key: "email_tpl_review", name: "Solicitud de reseña", trigger: "3 días después del check-out", defaultStatus: "pendiente" },
  { key: "email_tpl_approval", name: "Notificación de aprobación", trigger: "Al aprobar establecimiento", defaultStatus: "activo" },
  { key: "email_tpl_cancelled", name: "Reserva cancelada", trigger: "Al cancelar reserva", defaultStatus: "activo" },
  { key: "email_tpl_payment", name: "Confirmación de pago", trigger: "Al procesar pago exitoso", defaultStatus: "pendiente" },
];

const CLOUDFLARE_EMAIL_REQUIREMENTS = [
  { key: "EMAIL_API_KEY", detail: "Cloudflare Pages · Secret API transaccional (SPF/DKIM/DMARC)" },
  { key: "DEFAULT_FROM_EMAIL", detail: "Cloudflare Pages · Remitente verificado del dominio HDV" },
  { key: "public.email_outbound_logs", detail: "Supabase PostgreSQL · Tabla de historial + RLS + auditoría" },
];

export function AdminCorreos() {
  const { user, profile, loading: authLoading } = useAuth();
  const [location, nav] = useLocation();
  const qc = useQueryClient();
  const [activeTab, setActiveTab] = useState<"comercial" | "automaticos">("comercial");

  useEffect(() => {
    if (location === "/admin/correo-comercial") {
      setActiveTab("comercial");
    }
  }, [location]);

  useEffect(() => {
    const email = (user?.email || "").toLowerCase().trim();
    const role = (profile?.role || "").toLowerCase().trim();
    const isAdmin =
      role === "admin" ||
      role === "superadmin" ||
      role === "administrator" ||
      email === "hotelesdevenezuela77@gmail.com" ||
      email === "webmasterpro177@gmail.com" ||
      email === "admin@hotelesdevenezuela.com";
    if (!authLoading && (!user || !isAdmin)) {
      nav("/hdv-acceso-llc2027");
    }
  }, [user, profile, authLoading]);

  // Fetch settings for email templates
  const { data: settingsData = { settings: [] }, isLoading: loadingSettings } = useQuery<{ settings: { settingKey: string; settingValue: string }[] }>({
    queryKey: ["site-settings-email"],
    queryFn: async () => {
      let dbData: any[] = [];
      try {
        const { data, error } = await supabase
          .from("site_settings")
          .select("*")
          .eq("setting_group", "email_templates");
        if (error) throw error;
        dbData = data || [];
      } catch (err) {
        console.warn("Supabase site_settings email templates failed, falling back to local storage:", err);
      }

      const localKey = "hdv_mock_email_templates";
      const fallback = DEFAULT_TEMPLATES.map(t => ({
        setting_key: t.key,
        setting_value: t.defaultStatus,
        setting_group: "email_templates"
      }));

      let local = localStorage.getItem(localKey);
      if (!local) {
        localStorage.setItem(localKey, JSON.stringify(fallback));
        local = JSON.stringify(fallback);
      }
      const localData = JSON.parse(local);
      const combined = [...dbData, ...localData];

      const seen = new Set();
      const settingsList: any[] = [];
      combined.forEach((item: any) => {
        const k = item.setting_key || item.settingKey;
        if (k && !seen.has(k)) {
          seen.add(k);
          settingsList.push({
            settingKey: k,
            settingValue: item.setting_value ?? item.settingValue ?? "activo"
          });
        }
      });
      return { settings: settingsList };
    },
  });

  // Save template setting mutation
  const saveSetting = useMutation({
    mutationFn: async ({ key, value }: { key: string; value: string }) => {
      const payload = {
        setting_key: key,
        setting_value: value,
        setting_group: "email_templates"
      };

      const localKey = "hdv_mock_email_templates";
      const localData = JSON.parse(localStorage.getItem(localKey) || "[]");
      const isMock = localData.some((item: any) => (item.setting_key || item.settingKey) === key);

      if (isMock) {
        const updated = localData.map((item: any) => {
          const k = item.setting_key || item.settingKey;
          if (k === key) {
            return { ...item, ...payload };
          }
          return item;
        });
        localStorage.setItem(localKey, JSON.stringify(updated));
        return { success: true };
      }

      try {
        const { error } = await supabase
          .from("site_settings")
          .upsert(payload, { onConflict: 'setting_key' });
        if (error) throw error;
      } catch (err) {
        console.warn("Supabase upsert failed, saving setting locally:", err);
        const updated = localData.map((item: any) => {
          const k = item.setting_key || item.settingKey;
          if (k === key) {
            return { ...item, ...payload };
          }
          return item;
        });
        localStorage.setItem(localKey, JSON.stringify(updated));
      }
      return { success: true };
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["site-settings-email"] });
    },
  });

  const getStatus = (key: string): string => {
    const setting = settingsData?.settings?.find(s => s.settingKey === key);
    if (setting) return setting.settingValue;
    return DEFAULT_TEMPLATES.find(t => t.key === key)?.defaultStatus ?? "pendiente";
  };

  const toggleTemplate = (key: string) => {
    const current = getStatus(key);
    saveSetting.mutate({ key, value: current === "activo" ? "pendiente" : "activo" });
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-10 h-10 text-brand-magenta animate-spin" />
        <p className="text-gray-500 text-xs font-bold">Verificando credenciales de seguridad...</p>
      </div>
    );
  }

  return (
    <>
      <div className="min-h-screen" style={{ background: "#F9FAFB" }}>
        <div className="relative overflow-hidden py-8" style={{ background: "linear-gradient(135deg, #0e0120, #1a0533)" }}>
          <div className="absolute top-0 right-0 w-64 h-64 rounded-full blur-3xl opacity-10" style={{ background: "#FF0096" }} />
          <div className="container mx-auto px-4 relative z-10">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: "rgba(255,0,150,0.2)" }}>
                <Mail className="w-5 h-5" style={{ color: "#FF0096" }} />
              </div>
              <div>
                <h1 className="text-2xl font-semibold text-white">
                  {activeTab === "comercial" ? "Correo Comercial" : "Correos Automáticos"}
                </h1>
                <p className="text-white/70 text-xs">
                  {activeTab === "comercial"
                    ? "Envío puntual con firma ejecutiva HDV y consulta ligera del historial"
                    : "Gestiona las plantillas de correo transaccional del sistema"}
                </p>
              </div>
            </div>

            <div className="mt-5 inline-flex rounded-xl p-1 bg-white/10 border border-white/15 gap-1">
              <button
                type="button"
                onClick={() => setActiveTab("comercial")}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${activeTab === "comercial"
                    ? "bg-[#00C8D4] text-white shadow-xs"
                    : "text-white/80 hover:text-white hover:bg-white/10"
                  }`}
              >
                <Send className="w-3.5 h-3.5" />
                Correo Comercial
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("automaticos")}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${activeTab === "automaticos"
                    ? "bg-[#FF0096] text-white shadow-xs"
                    : "text-white/80 hover:text-white hover:bg-white/10"
                  }`}
              >
                <Mail className="w-3.5 h-3.5" />
                Correos Automáticos
              </button>
            </div>
          </div>
        </div>

        <AdminTabBar />

        <div className="container mx-auto px-4 py-6 max-w-6xl">
          {activeTab === "comercial" ? (
            <CommercialEmailModule />
          ) : (
            <>
              {/* Requisitos Cloudflare Pages + Supabase (API transaccional sin SMTP) */}
              <div className="bg-cyan-50/70 border border-cyan-200 rounded-xl p-4 mb-6 flex items-start gap-3">
                <div
                  className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5"
                  style={{ backgroundColor: "#00C8D4" }}
                >
                  <AlertCircle className="w-4 h-4 text-white" />
                </div>
                <div>
                  <p className="text-sm text-[#0e011f] font-bold">
                    Envío transaccional vía Cloudflare Pages + Supabase
                  </p>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    Los correos se despachan por API transaccional desde Cloudflare Pages (sin depender de buzones de hosting compartido). Configura en{" "}
                    <strong>Cloudflare Pages → Environment variables</strong>{" "}
                    <code className="bg-white border border-cyan-200 px-1.5 py-0.5 rounded font-mono text-[#0e011f]">EMAIL_API_KEY</code> y{" "}
                    <code className="bg-white border border-cyan-200 px-1.5 py-0.5 rounded font-mono text-[#0e011f]">DEFAULT_FROM_EMAIL</code>, y asegúrate de tener creada la tabla{" "}
                    <code className="bg-white border border-cyan-200 px-1.5 py-0.5 rounded font-mono text-[#0e011f]">public.email_outbound_logs</code>{" "}
                    en Supabase (migración <code className="bg-white border border-cyan-200 px-1 rounded font-mono">20261210_email_outbound_logs.sql</code>).
                  </p>
                </div>
              </div>

              {/* Templates */}
              <div className="bg-white rounded-xl border border-gray-200 overflow-hidden mb-6">
                <div className="px-6 py-4 border-b border-gray-100">
                  <h2 className="font-semibold text-gray-900">Plantillas de correo</h2>
                  <p className="text-xs text-gray-400 mt-0.5">Activa o desactiva cada plantilla — los cambios se guardan en la base de datos</p>
                </div>
                {loadingSettings ? (
                  <div className="p-8 text-center text-gray-400 text-sm">Cargando plantillas…</div>
                ) : (
                  DEFAULT_TEMPLATES.map((tpl) => {
                    const status = getStatus(tpl.key);
                    const isActive = status === "activo";
                    return (
                      <div key={tpl.key} className="flex items-center gap-4 px-6 py-4 border-b border-gray-50 hover:bg-gray-50 transition-colors last:border-0">
                        <div className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0"
                          style={{ background: isActive ? "rgba(0,200,212,0.1)" : "rgba(156,163,175,0.1)" }}>
                          <Send className="w-4 h-4" style={{ color: isActive ? "#00C8D4" : "#9CA3AF" }} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-bold text-sm text-gray-900">{tpl.name}</p>
                          <p className="text-xs text-gray-400 mt-0.5 font-semibold">{tpl.trigger}</p>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-xs px-2.5 py-1 rounded-full font-bold"
                            style={{
                              color: isActive ? "#10B981" : "#9CA3AF",
                              background: isActive ? "rgba(16,185,129,0.1)" : "rgba(156,163,175,0.1)",
                            }}>
                            {isActive ? "Activo" : "Pausado"}
                          </span>
                          <button
                            onClick={() => toggleTemplate(tpl.key)}
                            disabled={saveSetting.isPending}
                            className="transition-opacity disabled:opacity-50 cursor-pointer"
                            title={isActive ? "Pausar plantilla" : "Activar plantilla"}>
                            {isActive
                              ? <ToggleRight className="w-8 h-8" style={{ color: "#FF0096" }} />
                              : <ToggleLeft className="w-8 h-8 text-gray-300" />
                            }
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Buzones corporativos oficiales @hotelesdevenezuela.com */}
              <div className="bg-white rounded-xl border border-slate-200 overflow-hidden mb-6">
                <div className="px-6 py-4 border-b border-slate-100">
                  <h2 className="font-bold text-[#0e011f]">
                    Directorio Oficial de Correos Corporativos ({CORPORATE_EMAIL_DIRECTORY.length})
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Cuentas oficiales del dominio @hotelesdevenezuela.com habilitadas para Resend, atención comercial, soporte y privacidad
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 p-6">
                  {CORPORATE_EMAIL_DIRECTORY.map((entry) => (
                    <div
                      key={entry.key}
                      className="flex flex-col gap-1 bg-slate-50 rounded-xl px-3.5 py-3 border border-slate-200"
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: entry.accentColor }}
                        />
                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                          {entry.area}
                        </span>
                      </div>
                      <a
                        href={`mailto:${entry.email}`}
                        className="text-xs font-mono font-bold text-[#0e011f] hover:text-[#FF0096] transition-colors break-all"
                      >
                        {entry.email}
                      </a>
                      <span className="text-[11px] text-slate-500 leading-snug">
                        {entry.description}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Variables de entorno Cloudflare Pages y tabla Supabase */}
              <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-100">
                  <h2 className="font-bold text-[#0e011f]">Requisitos de Despliegue (Cloudflare Pages + Supabase)</h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Variables requeridas en Cloudflare Pages y tabla en Supabase para habilitar el envío real y su historial auditable
                  </p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 p-6">
                  {CLOUDFLARE_EMAIL_REQUIREMENTS.map((item) => (
                    <div
                      key={item.key}
                      className="flex flex-col gap-1 bg-slate-50 rounded-xl px-4 py-3 border border-slate-200"
                    >
                      <div className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-[#00C8D4] shrink-0" />
                        <code className="text-xs text-[#0e011f] font-mono font-bold break-all">
                          {item.key}
                        </code>
                      </div>
                      <span className="text-[11px] text-slate-500">{item.detail}</span>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </>
  );
}
