"use server";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { audit } from "@/lib/audit";
import { LOCK_MINUTES, MAX_FAILED, checkPassword, dummyHash, endSession, hashPassword, requireAdmin, startSession } from "@/lib/auth";
import { getCampaign } from "@/lib/campaign";
import { one, query, tx } from "@/lib/db";
import { clientIp, hashId } from "@/lib/http";
import { getProvider } from "@/lib/payments";
import { rateLimit } from "@/lib/rate-limit";
import { passwordSchema } from "@/lib/validation";

export type FormState = { error?: string; ok?: string; email?: string } | undefined;
const GENERIC = "פרטי ההתחברות שגויים או שהחשבון נעול זמנית.";

export async function loginAction(_: FormState, fd: FormData): Promise<FormState> {
  const ip = hashId(clientIp(await headers()));
  if (!(await rateLimit(`login:${ip}`, 10, 900))) return { error: "יותר מדי ניסיונות. נסו שוב בעוד 15 דקות.", email: String(fd.get("email") ?? "") };
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  const password = String(fd.get("password") ?? "");
  const u = await one<{ id: string; password_hash: string; active: boolean; token_version: number; failed_attempts: number; locked_until: Date | null }>(
    "select id, password_hash, active, token_version, failed_attempts, locked_until from admin_users where email = $1",
    [email],
  );
  const valid = await checkPassword(password, u?.password_hash ?? dummyHash()); // always run bcrypt → uniform timing
  const locked = !!u?.locked_until && u.locked_until > new Date();
  if (!u || !u.active || locked || !valid) {
    if (u && !locked) {
      const attempts = u.failed_attempts + 1;
      await query(
        "update admin_users set failed_attempts = $2::int, locked_until = case when $2::int >= $3::int then now() + make_interval(mins => $4::int) else locked_until end where id = $1",
        [u.id, attempts, MAX_FAILED, LOCK_MINUTES],
      );
      await audit(u.id, "login_failed");
    }
    return { error: GENERIC, email };
  }
  await query("update admin_users set failed_attempts = 0, locked_until = null, last_login_at = now() where id = $1", [u.id]);
  await startSession(u.id, u.token_version);
  await audit(u.id, "login");
  redirect("/admin");
}

export async function logoutAction() {
  await endSession();
  redirect("/admin/login");
}

// ---- Messages moderation ----------------------------------------------------------------------
export async function moderateMessage(fd: FormData) {
  const a = await requireAdmin("moderate");
  const id = z.string().uuid().parse(fd.get("id"));
  const status = z.enum(["approved", "hidden", "pending"]).parse(fd.get("status"));
  await query("update donations set message_status = $2 where id = $1 and message is not null", [id, status]);
  await audit(a.id, "message_" + status, { donation: id });
  revalidatePath("/admin/messages");
  revalidatePath("/");
}

export async function handleContact(fd: FormData) {
  const a = await requireAdmin("moderate");
  const id = z.string().uuid().parse(fd.get("id"));
  await query("update contact_messages set handled = true where id = $1", [id]);
  await audit(a.id, "contact_handled", { id });
  revalidatePath("/admin/messages");
}

// ---- Campaign ---------------------------------------------------------------------------------
export async function saveCampaignText(_: FormState, fd: FormData): Promise<FormState> {
  const a = await requireAdmin("edit_campaign");
  const p = z
    .object({
      headline: z.string().trim().min(3).max(120),
      subheadline: z.string().trim().min(3).max(200),
      story: z.string().trim().min(20).max(8000),
      placeholder: z.string().optional(),
    })
    .safeParse(Object.fromEntries(fd));
  if (!p.success) return { error: "בדקו את השדות: כותרות וסיפור (לפחות 20 תווים)." };
  await query("update campaign set headline=$1, subheadline=$2, story=$3, story_is_placeholder=$4, updated_at=now() where id=1", [
    p.data.headline, p.data.subheadline, p.data.story, p.data.placeholder === "on",
  ]);
  await audit(a.id, "campaign_text_updated");
  revalidatePath("/", "layout");
  return { ok: "נשמר" };
}

export async function saveGoal(_: FormState, fd: FormData): Promise<FormState> {
  const a = await requireAdmin("change_goal");
  const shekels = z.coerce.number().int().min(1000).max(100_000_000).safeParse(fd.get("goal"));
  if (!shekels.success) return { error: "יעד לא תקין" };
  const before = await getCampaign();
  await query("update campaign set goal_net_agorot=$1, updated_at=now() where id=1", [shekels.data * 100]);
  await audit(a.id, "goal_changed", { from: before.goal_net_agorot, to: shekels.data * 100 });
  revalidatePath("/", "layout");
  return { ok: "היעד עודכן" };
}

export async function toggleDonations(_: FormState, fd: FormData): Promise<FormState> {
  const a = await requireAdmin("change_goal");
  const enable = fd.get("enable") === "1";
  if (enable) {
    try { getProvider(); } catch { return { error: "לא ניתן לפתוח תרומות: ספק הסליקה אינו מוגדר לסביבה זו." }; }
  }
  await query("update campaign set donations_enabled=$1, updated_at=now() where id=1", [enable]);
  await audit(a.id, enable ? "donations_enabled" : "donations_disabled");
  revalidatePath("/", "layout");
  return { ok: enable ? "התרומות נפתחו" : "התרומות נסגרו" };
}

// ---- Refunds (through the provider only; amounts of paid donations are never edited) -------------
export async function refundDonation(_: FormState, fd: FormData): Promise<FormState> {
  const a = await requireAdmin("refund");
  const p = z.object({ id: z.string().uuid(), amount: z.coerce.number().positive().max(1_000_000) }).safeParse(Object.fromEntries(fd));
  if (!p.success) return { error: "נתונים לא תקינים" };
  const amount = Math.round(p.data.amount * 100);
  const d = await one<{ id: string; public_ref: string; amount_agorot: number; refunded_agorot: number; status: string; provider: string; provider_txn_id: string | null }>(
    "select id, public_ref, amount_agorot, refunded_agorot, status, provider, provider_txn_id from donations where id = $1",
    [p.data.id],
  );
  if (!d || !["paid", "partially_refunded"].includes(d.status) || !d.provider_txn_id) return { error: "לא ניתן להחזיר תרומה זו" };
  if (amount > d.amount_agorot - d.refunded_agorot) return { error: "סכום ההחזר גבוה מהיתרה הניתנת להחזר" };
  const provider = getProvider();
  if (provider.name !== d.provider) return { error: "התרומה נסלקה דרך ספק אחר" };
  let refundId: string;
  try {
    refundId = (await provider.refund({ providerTxnId: d.provider_txn_id, amountAgorot: amount, publicRef: d.public_ref })).providerRefundId;
  } catch {
    await audit(a.id, "refund_failed", { donation: d.id, amount });
    return { error: "הספק דחה את ההחזר. לא בוצע שינוי." };
  }
  await tx(async (c) => {
    await c.query("insert into refunds (donation_id, amount_agorot, provider_refund_id, created_by) values ($1,$2,$3,$4)", [d.id, amount, refundId, a.id]);
    await c.query(
      "update donations set refunded_agorot = refunded_agorot + $2, status = case when refunded_agorot + $2 >= amount_agorot then 'refunded' else 'partially_refunded' end where id = $1",
      [d.id, amount],
    );
  });
  await audit(a.id, "refund", { donation: d.id, amount });
  revalidatePath("/admin/donations");
  return { ok: "ההחזר בוצע" };
}

// ---- Users (owner only) ---------------------------------------------------------------------------
const roleEnum = z.enum(["viewer", "editor", "admin", "owner"]);

export async function createUser(_: FormState, fd: FormData): Promise<FormState> {
  const a = await requireAdmin("manage_users");
  const p = z.object({ email: z.string().trim().toLowerCase().email(), role: roleEnum, password: passwordSchema }).safeParse(Object.fromEntries(fd));
  if (!p.success) return { error: p.error.issues[0].message };
  try {
    await query("insert into admin_users (email, password_hash, role) values ($1,$2,$3)", [p.data.email, await hashPassword(p.data.password), p.data.role]);
  } catch {
    return { error: "משתמש עם דוא״ל זה כבר קיים" };
  }
  await audit(a.id, "user_created", { role: p.data.role });
  revalidatePath("/admin/users");
  return { ok: "המשתמש נוצר" };
}

export async function updateUser(fd: FormData) {
  const a = await requireAdmin("manage_users");
  const p = z.object({ id: z.string().uuid(), role: roleEnum, active: z.string().optional() }).parse(Object.fromEntries(fd));
  const active = p.active === "on";
  if (p.id === a.id && (!active || p.role !== "owner")) return; // can't demote or lock yourself out
  await query("update admin_users set role=$2, active=$3, token_version = token_version + 1 where id=$1", [p.id, p.role, active]); // revokes sessions
  await audit(a.id, "user_updated", { target: p.id, role: p.role, active });
  revalidatePath("/admin/users");
}

export async function resetPassword(_: FormState, fd: FormData): Promise<FormState> {
  const a = await requireAdmin("manage_users");
  const p = z.object({ id: z.string().uuid(), password: passwordSchema }).safeParse(Object.fromEntries(fd));
  if (!p.success) return { error: p.error.issues[0].message };
  await query("update admin_users set password_hash=$2, token_version = token_version + 1, failed_attempts=0, locked_until=null where id=$1", [p.data.id, await hashPassword(p.data.password)]);
  await audit(a.id, "password_reset", { target: p.data.id });
  return { ok: "הסיסמה עודכנה וההתחברויות הקיימות בוטלו" };
}
