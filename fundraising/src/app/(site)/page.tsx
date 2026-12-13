import Link from "next/link";
import AmountGrid from "@/components/AmountGrid";
import ProgressMeter from "@/components/ProgressMeter";
import ShareBar from "@/components/ShareBar";
import Story from "@/components/Story";
import { getCampaign, getPublicMessages, getPublicStats } from "@/lib/campaign";
import { SITE_URL } from "@/lib/config";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [c, stats, messages] = await Promise.all([getCampaign(), getPublicStats(), getPublicMessages(6)]);
  return (
    <>
      <section className="relative overflow-hidden bg-gradient-to-b from-navy-900 via-navy-800 to-navy-700 text-white">
        <div aria-hidden className="pointer-events-none absolute -start-24 -top-24 h-96 w-96 rounded-full bg-gold-500/15 blur-3xl" />
        <div className="section grid items-center gap-10 lg:grid-cols-2">
          <div>
            <p className="reveal mb-4 inline-block rounded-full border border-gold-400/50 px-4 py-1 text-sm font-semibold text-gold-300">גיוס המונים · משפחה צעירה · דירה ראשונה</p>
            <h1 className="reveal reveal-2 !text-white text-4xl font-black leading-tight sm:text-6xl">{c.headline}</h1>
            <p className="reveal reveal-3 mt-5 max-w-xl text-xl leading-9 text-navy-100">{c.subheadline}</p>
            <div className="reveal reveal-3 mt-8 flex flex-wrap gap-3">
              <Link href="/donate" className="btn btn-gold !min-h-[56px] text-lg">אני רוצה להיות חלק מהחלום</Link>
              <Link href="/story" className="btn border border-white/30 text-white hover:bg-white/10">הסיפור המלא</Link>
            </div>
          </div>
          <div className="reveal reveal-3 text-navy-900"><ProgressMeter goalAgorot={stats.goalAgorot} raisedAgorot={stats.raisedAgorot} donationsCount={stats.donationsCount} /></div>
        </div>
      </section>

      <section className="section" aria-labelledby="story-h">
        <div className="mx-auto max-w-3xl">
          <h2 id="story-h" className="mb-6 text-3xl font-black sm:text-4xl">הסיפור שלנו</h2>
          <Story text={c.story} placeholder={c.story_is_placeholder} limit={3} />
          <Link href="/story" className="font-bold text-navy-700 underline decoration-gold-500 underline-offset-4">להמשך הקריאה ←</Link>
        </div>
      </section>

      <section className="bg-cream-100"><div className="section">
        <h2 className="mb-2 text-center text-3xl font-black sm:text-4xl">כל סכום מקרב אותם לבית</h2>
        <p className="mb-8 text-center text-navy-600">בחרו סכום להמשך לתשלום מאובטח</p>
        <div className="mx-auto max-w-3xl"><AmountGrid /></div>
        <div className="mt-8 text-center"><Link href="/donate" className="btn btn-gold !min-h-[56px] text-lg">אני רוצה להיות חלק מהחלום</Link></div>
      </div></section>

      <section className="section"><div className="grid gap-6 md:grid-cols-3">
        {[["🔒", "תשלום מאובטח", "פרטי האשראי מוזנים רק בדף של ספק הסליקה — לא אצלנו."], ["🔍", "שקיפות מלאה", "מה היעד, מה העמלות ומה קורה עם הכסף — הכול מוסבר."], ["🤍", "פרטיות", "זהות המשפחה נשמרת. אפשר לתרום גם בעילום שם."]].map(([i, t, d]) => (
          <div key={t} className="card text-center"><div className="text-3xl">{i}</div><h3 className="mt-3 text-xl font-bold">{t}</h3><p className="mt-2 text-navy-600">{d}</p></div>
        ))}
      </div><p className="mt-8 text-center"><Link href="/transparency" className="font-bold underline decoration-gold-500 underline-offset-4">לעמוד השקיפות המלא ←</Link></p></section>

      {messages.length > 0 && (
        <section className="bg-navy-50"><div className="section">
          <h2 className="mb-8 text-center text-3xl font-black">מילים טובות מהתורמים</h2>
          <ul className="grid gap-5 md:grid-cols-3">
            {messages.map((m, i) => <li key={i} className="card !p-6"><blockquote className="whitespace-pre-line text-lg leading-8">“{m.text}”</blockquote><p className="mt-3 text-sm font-bold text-gold-600">— {m.who}</p></li>)}
          </ul>
        </div></section>
      )}

      <section className="section text-center">
        <h2 className="mb-3 text-3xl font-black">שתפו ועזרו לנו להגיע רחוק</h2>
        <p className="mb-6 text-navy-600">שיתוף קטן יכול להגיע בדיוק לאדם הנכון.</p>
        <div className="flex justify-center"><ShareBar url={SITE_URL} text="עוזרים למשפחה צעירה להגיע לבית משלה" /></div>
      </section>
    </>
  );
}
