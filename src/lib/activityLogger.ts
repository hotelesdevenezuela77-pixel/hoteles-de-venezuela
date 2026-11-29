import { supabase } from "./supabase";
import { recordSecurityAuditEvent, type SecurityEventCategory, type SecuritySeverity } from "./securityAuditClient";

export interface ActivityLog {
  id: string;
  user_id: string | null;
  email: string;
  action: string;
  details: string;
  created_at: string;
}

export async function logActivity(userId: string | null, email: string, action: string, details: string) {
  const newLog: ActivityLog = {
    id: crypto.randomUUID(),
    user_id: userId,
    email: email || "anonimo@hotelesdevenezuela.com",
    action,
    details,
    created_at: new Date().toISOString()
  };

  // 0. Despachar en paralelo al sistema de Auditoría Inmutable Multi-Dominio (Edge Cloudflare + security_audit_logs)
  try {
    const upper = String(action || "").toUpperCase();
    let category: SecurityEventCategory = "SYSTEM";
    let severity: SecuritySeverity = "INFO";

    if (upper.includes("LOGIN") || upper.includes("LOGOUT") || upper.includes("REGISTER") || upper.includes("ROLE")) {
      category = "AUTH";
      if (upper.includes("FAIL") || upper.includes("ROLE")) severity = "WARNING";
    } else if (upper.includes("WHATSAPP") || upper.includes("PHONE") || upper.includes("CONTACT")) {
      category = "CONTACT_CHANGE";
      severity = "CRITICAL";
    } else if (upper.includes("BANK") || upper.includes("PAYMENT") || upper.includes("FINANCE")) {
      category = "FINANCE_CHANGE";
      severity = "CRITICAL";
    } else if (upper.includes("RATE") || upper.includes("PRICE")) {
      category = "RATE_UPDATE";
      severity = "WARNING";
    }

    recordSecurityAuditEvent({
      actorId: userId,
      actorEmail: newLog.email,
      eventCategory: category,
      severity,
      action: upper || "ACTIVITY_LOG",
      changes: { details }
    }).catch(() => {});
  } catch {}

  try {
    // 1. Guardar en Supabase (tabla activity_logs si existe)
    const { error } = await supabase.from("activity_logs").insert([newLog]);
    if (error) {
      console.warn("[Auditoría] Falló el registro de log remoto en Supabase:", error);
    }
  } catch (err) {
    console.warn("[Auditoría] Error registrando log en base de datos remota:", err);
  }

  // 2. Guardar en localStorage como simulación/respaldo robusto
  try {
    const localKey = "hdv_activity_logs";
    const existing = localStorage.getItem(localKey);
    const logsList = existing ? JSON.parse(existing) : [];
    logsList.unshift(newLog);
    // Limitar a los últimos 500 registros
    localStorage.setItem(localKey, JSON.stringify(logsList.slice(0, 500)));
  } catch (e) {
    console.error("Error al escribir log en localStorage:", e);
  }
}
