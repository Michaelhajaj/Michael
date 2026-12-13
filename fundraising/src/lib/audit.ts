import { query } from "./db";

export async function audit(adminId: string | null, action: string, details: Record<string, unknown> = {}) {
  await query("insert into audit_log (admin_id, action, details) values ($1, $2, $3)", [adminId, action, JSON.stringify(details)]);
}
