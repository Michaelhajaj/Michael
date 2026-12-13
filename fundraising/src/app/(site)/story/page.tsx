import Link from "next/link";
import Story from "@/components/Story";
import { getCampaign } from "@/lib/campaign";
export const dynamic = "force-dynamic";
export const metadata = { title: "הסיפור" };

export default async function StoryPage() {
  const c = await getCampaign();
  return (
    <div className="section max-w-3xl">
      <h1 className="mb-8 text-4xl font-black sm:text-5xl">הסיפור שלנו</h1>
      <Story text={c.story} placeholder={c.story_is_placeholder} />
      <div className="mt-10 rounded-2xl bg-cream-100 p-6 text-navy-700">למען שמירה על פרטיות המשפחה, אנו לא מפרסמים שם משפחה, כתובת, מספרי טלפון או תמונות ילדים. <Link href="/transparency" className="underline">איך נשמרת האמינות?</Link></div>
      <div className="mt-8"><Link href="/donate" className="btn btn-gold !min-h-[56px] text-lg">אני רוצה להיות חלק מהחלום</Link></div>
    </div>
  );
}
