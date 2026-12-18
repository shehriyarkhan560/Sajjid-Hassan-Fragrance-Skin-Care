import fs from "fs";
import path from "path";
import { AdminAuditLog } from "@/types";
import { createServerClient, isSupabaseServerConfigured } from "@/lib/supabase/server";

const DATA_DIR = path.join(process.cwd(), "data");
const AUDIT_FILE = "audit_logs.json";
const MAX_LOGS = 500;

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function readLocalLogs(): AdminAuditLog[] {
  try {
    ensureDataDir();
    const fp = path.join(DATA_DIR, AUDIT_FILE);
    if (fs.existsSync(fp)) {
      const parsed = JSON.parse(fs.readFileSync(fp, "utf-8"));
      return Array.isArray(parsed) ? parsed : [];
    }
  } catch (err) {
    console.warn("Audit log read error:", err);
  }
  return [];
}

function writeLocalLogs(logs: AdminAuditLog[]) {
  try {
    ensureDataDir();
    const fp = path.join(DATA_DIR, AUDIT_FILE);
    fs.writeFileSync(fp, JSON.stringify(logs.slice(0, MAX_LOGS), null, 2), "utf-8");
  } catch (err) {
    console.error("Audit log write error:", err);
  }
}

export async function getServerAuditLogs(limit = 100): Promise<AdminAuditLog[]> {
  if (isSupabaseServerConfigured()) {
    try {
      const supabase = createServerClient();
      const { data, error } = await supabase
        .from("admin_audit_logs")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(limit);

      if (!error && Array.isArray(data)) {
        return data.map((row: any) => ({
          id: row.id,
          actorEmail: row.actor_email,
          actorRole: row.actor_role || "admin",
          action: row.action,
          entityType: row.entity_type,
          entityId: row.entity_id || undefined,
          summary: row.summary,
          metadata: row.metadata || undefined,
          createdAt: row.created_at,
        }));
      }
    } catch (err) {
      console.warn("Supabase audit_logs read failed:", err);
    }
  }

  return readLocalLogs().slice(0, limit);
}

export async function recordAdminAuditLog(entry: {
  actorEmail?: string;
  actorRole?: string;
  action: string;
  entityType: string;
  entityId?: string;
  summary: string;
  metadata?: Record<string, any>;
}): Promise<AdminAuditLog> {
  const log: AdminAuditLog = {
    id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    actorEmail: entry.actorEmail || "admin@sajidhassan.pk",
    actorRole: entry.actorRole || "admin",
    action: entry.action,
    entityType: entry.entityType,
    entityId: entry.entityId,
    summary: entry.summary,
    metadata: entry.metadata,
    createdAt: new Date().toISOString(),
  };

  const current = readLocalLogs();
  writeLocalLogs([log, ...current]);

  if (isSupabaseServerConfigured()) {
    try {
      const supabase = createServerClient();
      await supabase.from("admin_audit_logs").insert({
        id: log.id,
        actor_email: log.actorEmail,
        actor_role: log.actorRole,
        action: log.action,
        entity_type: log.entityType,
        entity_id: log.entityId || null,
        summary: log.summary,
        metadata: log.metadata || {},
        created_at: log.createdAt,
      });
    } catch (err) {
      console.warn("Supabase audit_logs write failed:", err);
    }
  }

  return log;
}
