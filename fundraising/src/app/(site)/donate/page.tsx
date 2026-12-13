import DonateForm from "@/components/DonateForm";
import ProgressMeter from "@/components/ProgressMeter";
import { getCampaign, getPublicStats } from "@/lib/campaign";
export const dynamic = "force-dynamic";
export const metadata = { title: "תרומה" };

export default async function Donate({ searchParams }: { searchParams: Promise<{ amount?: string }> }) {
  const { amount } = await searchParams;
  const n = Number(amount);
  const [c, stats] = await Promise.all([getCampaign(), getPublicStats()]);
  return (
    <div className="section max-w-3xl">
      <h1 className="mb-2 text-4xl font-black sm:text-5xl">אני רוצה להיות חלק מהחלום</h1>
      <p className="mb-8 text-lg text-navy-600">תרומה חד-פעמית, תשלום מאובטח, אפשרות מלאה לשמור על אנונימיות.</p>
      <div className="mb-8"><ProgressMeter goalAgorot={stats.goalAgorot} raisedAgorot={stats.raisedAgorot} donationsCount={stats.donationsCount} /></div>
      <DonateForm enabled={c.donations_enabled} initialAmount={Number.isInteger(n) && n > 0 ? n : undefined} />
    </div>
  );
}
