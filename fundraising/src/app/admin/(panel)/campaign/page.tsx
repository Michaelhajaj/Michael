import { ActionForm } from "@/components/AdminForms";
import { saveCampaignText, saveGoal, toggleDonations } from "../../actions";
import { requireAdmin } from "@/lib/auth";
import { getCampaign } from "@/lib/campaign";
import { can } from "@/lib/permissions";

export default async function CampaignAdmin() {
  const a = await requireAdmin("view");
  const c = await getCampaign();
  const edit = can(a.role, "edit_campaign"), goal = can(a.role, "change_goal");
  return (
    <div className="space-y-8">
      <h1 className="text-3xl font-black">ניהול הקמפיין</h1>
      <section className="card">
        <h2 className="mb-3 text-xl font-bold">קבלת תרומות: <span className={c.donations_enabled ? "text-green-700" : "text-red-700"}>{c.donations_enabled ? "פתוחה" : "סגורה"}</span></h2>
        <p className="mb-3 text-sm text-navy-600">אין לפתוח לציבור לפני סיום "רשימת ההשקה" (README): אישור ספק הסליקה, בדיקות, ובדיקה משפטית.</p>
        {goal ? <ActionForm action={toggleDonations}><input type="hidden" name="enable" value={c.donations_enabled ? "0" : "1"} /><p className="text-sm">לחיצה תשנה ל: <b>{c.donations_enabled ? "סגורה" : "פתוחה"}</b></p></ActionForm> : <p className="text-sm">אין הרשאה לשינוי.</p>}
      </section>
      <section className="card">
        <h2 className="mb-3 text-xl font-bold">יעד גיוס (נטו, ב-₪)</h2>
        {goal ? <ActionForm action={saveGoal}><input name="goal" type="number" min={1000} step={1} defaultValue={c.goal_net_agorot / 100} className="input max-w-xs" aria-label="יעד" /></ActionForm> : <p>{c.goal_net_agorot / 100}</p>}
      </section>
      <section className="card">
        <h2 className="mb-3 text-xl font-bold">טקסטים</h2>
        {edit ? (
          <ActionForm action={saveCampaignText} className="space-y-4">
            <div><label className="label" htmlFor="h">כותרת ראשית</label><input id="h" name="headline" defaultValue={c.headline} maxLength={120} className="input" /></div>
            <div><label className="label" htmlFor="sh">כותרת משנית</label><input id="sh" name="subheadline" defaultValue={c.subheadline} maxLength={200} className="input" /></div>
            <div><label className="label" htmlFor="st">הסיפור (פסקאות מופרדות בשורה ריקה; טקסט רגיל בלבד)</label><textarea id="st" name="story" rows={14} defaultValue={c.story} maxLength={8000} className="input" /></div>
            <label className="flex items-center gap-2"><input type="checkbox" name="placeholder" defaultChecked={c.story_is_placeholder} className="h-5 w-5" /> הטקסט עדיין זמני (מציג תג "טקסט זמני" באתר — בטלו לאחר עריכה סופית)</label>
          </ActionForm>
        ) : <p>אין הרשאת עריכה.</p>}
      </section>
    </div>
  );
}
