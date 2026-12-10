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

const ACTIVITY_LOGS_MISSING_KEY = "hdv_activity_logs_table_missing_v1";
let activityLogsMissingInMemory = false;

export function isMissingActivityLogsTableError(error: any): boolean {
  if (!error) return false;
  const code = String(error.code || "").toUpperCase();
  const status = Number(error.status || 0);
  const msg = String(error.message || "").toLowerCase();
  return (
    code === "PGRST205" ||
    code === "42P01" ||
    status === 404 ||
    msg.includes("could not find the table") ||
    msg.includes("schema cache") ||
    msg.includes("activity_logs") && msg.includes("does not exist")
  );
}

export function isActivityLogsTableUnavailable(): boolean {
  if (activityLogsMissingInMemory) return true;
  if (typeof window === "undefined") return false;
  try {
    if (sessionStorage.getItem(ACTIVITY_LOGS_MISSING_KEY) === "1") {
      activityLogsMissingInMemory = true;
      return true;
    }
  } catch {
    // ignore storage access issues
  }
  return false;
}

export function markActivityLogsTableUnavailable(): void {
  activityLogsMissingInMemory = true;
  if (typeof window === "undefined") return;
  try {
    sessionStorage.setItem(ACTIVITY_LOGS_MISSING_KEY, "1");
  } catch {
    // ignore storage access issues
  }
}

export function getLocalActivityLogs(): ActivityLog[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem("hdv_activity_logs");
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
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

  if (!isActivityLogsTableUnavailable()) {
    try {
      // 1. Guardar en Supabase (tabla public.activity_logs si existe en el esquema)
      const { error } = await supabase.from("activity_logs").insert([newLog]);
      if (error) {
        if (isMissingActivityLogsTableError(error)) {
          // Desactivar silenciosamente intentos repetidos en esta sesión (PGRST205 / 404)
          markActivityLogsTableUnavailable();
        } else {
          console.warn("[Auditoría] Falló el registro de log remoto en Supabase:", error.message || error);
        }
      }
    } catch (err) {
      if (isMissingActivityLogsTableError(err)) {
        markActivityLogsTableUnavailable();
      }
    }
  }

  // 2. Guardar en localStorage como respaldo persistente inmediato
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
