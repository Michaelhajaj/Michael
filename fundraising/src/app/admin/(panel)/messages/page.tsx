import { handleContact, moderateMessage } from "../../actions";
import { requireAdmin } from "@/lib/auth";
import { query } from "@/lib/db";
import { formatILS } from "@/lib/money";
import { can } from "@/lib/permissions";

const LBL: Record<string, string> = { pending: "ממתינה לאישור", approved: "מאושרת (מוצגת)", hidden: "מוסתרת" };

export default async function Messages() {
  const a = await requireAdmin("view");
  const canMod = can(a.role, "moderate");
  const msgs = await query<any>("select id, donor_name, show_name, message, show_message, message_status, amount_agorot, paid_at from donations where status in ('paid','partially_refunded') and message is not null and message <> '' order by paid_at desc limit 200");
  const contacts = await query<any>("select id, name, email, message, handled, created_at from contact_messages order by handled, created_at desc limit 100");
  return (
    <div className="space-y-10">
      <section className="space-y-4">
        <h1 className="text-3xl font-black">הודעות תורמים</h1>
        <p className="text-sm text-navy-600">רק הודעות שהתורם ביקש להציג <b>ושאושרו כאן</b> מופיעות באתר. תוכן ההודעות מוצג כטקסט בלבד.</p>
        {msgs.map((m) => (
          <article key={m.id} className="card !p-5">
            <p className="whitespace-pre-line text-lg">{m.message}</p>
            <p className="mt-2 text-sm text-navy-500">{m.donor_name || "ללא שם"} · {formatILS(m.amount_agorot)} · {m.show_message ? "ביקש להציג" : "פרטית (לא להצגה)"} · <b>{LBL[m.message_status]}</b>{m.show_message && m.show_name && " · שם יוצג"}</p>
            {canMod && m.show_message && (
              <form action={moderateMessage} className="mt-3 flex gap-2"><input type="hidden" name="id" value={m.id} />
                <button name="status" value="approved" className="rounded-lg bg-green-700 px-3 py-1.5 text-sm font-bold text-white">אישור</button>
                <button name="status" value="hidden" className="rounded-lg bg-red-700 px-3 py-1.5 text-sm font-bold text-white">הסתרה</button>
              </form>)}
          </article>
        ))}
        {!msgs.length && <p className="text-navy-500">אין הודעות.</p>}
      </section>
      <section className="space-y-4">
        <h2 className="text-2xl font-black">פניות מטופס יצירת קשר</h2>
        {contacts.map((c) => (
          <article key={c.id} className={`card !p-5 ${c.handled ? "opacity-60" : ""}`}>
            <p className="whitespace-pre-line">{c.message}</p>
            <p className="mt-2 text-sm text-navy-500">{c.name || "ללא שם"} · <span dir="ltr">{c.email}</span> · {c.created_at.toLocaleString("he-IL")}</p>
            {canMod && !c.handled && <form action={handleContact} className="mt-3"><input type="hidden" name="id" value={c.id} /><button className="rounded-lg bg-navy-700 px-3 py-1.5 text-sm font-bold text-white">סימון כטופל</button></form>}
          </article>
        ))}
        {!contacts.length && <p className="text-navy-500">אין פניות.</p>}
      </section>
    </div>
  );
}
