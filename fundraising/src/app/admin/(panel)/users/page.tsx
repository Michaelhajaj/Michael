import { ActionForm } from "@/components/AdminForms";
import { createUser, resetPassword, updateUser } from "../../actions";
import { requireAdmin } from "@/lib/auth";
import { query } from "@/lib/db";
import { ROLE_LABELS } from "@/lib/permissions";

export default async function Users() {
  const me = await requireAdmin("manage_users");
  const users = await query<any>("select id, email, role, active, last_login_at from admin_users order by created_at");
  return (
    <div className="space-y-8">
      <h1 className="text-3xl font-black">משתמשים והרשאות</h1>
      <ul className="space-y-3">
        {users.map((u) => (
          <li key={u.id} className="card !p-5">
            <form action={updateUser} className="flex flex-wrap items-center gap-3">
              <input type="hidden" name="id" value={u.id} />
              <span dir="ltr" className="font-semibold">{u.email}</span>
              <select name="role" defaultValue={u.role} className="input !w-auto !py-1.5" aria-label="תפקיד">{Object.entries(ROLE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
              <label className="flex items-center gap-1"><input type="checkbox" name="active" defaultChecked={u.active} /> פעיל</label>
              <button className="rounded-lg bg-navy-700 px-3 py-1.5 text-sm font-bold text-white">עדכון</button>
              {u.id === me.id && <span className="text-xs text-navy-500">(אתם)</span>}
            </form>
            <details className="mt-3"><summary className="cursor-pointer text-sm">איפוס סיסמה</summary>
              <ActionForm action={resetPassword}><input type="hidden" name="id" value={u.id} /><input name="password" type="password" minLength={12} autoComplete="new-password" placeholder="סיסמה חדשה (12+ תווים)" className="input mt-2 max-w-xs" dir="ltr" /></ActionForm></details>
          </li>
        ))}
      </ul>
      <section className="card">
        <h2 className="mb-3 text-xl font-bold">הוספת משתמש</h2>
        <ActionForm action={createUser} className="grid gap-3 sm:grid-cols-3">
          <input name="email" type="email" required placeholder="דוא״ל" className="input" dir="ltr" autoComplete="off" />
          <select name="role" className="input" aria-label="תפקיד">{Object.entries(ROLE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
          <input name="password" type="password" required minLength={12} placeholder="סיסמה זמנית (12+ תווים)" className="input" dir="ltr" autoComplete="new-password" />
        </ActionForm>
        <p className="mt-3 text-sm text-navy-600">צפייה: צפייה בלבד · עורך: אישור הודעות וטקסטים · מנהל: + יעד, החזרים וייצוא · בעלים: + ניהול משתמשים.</p>
      </section>
    </div>
  );
}
