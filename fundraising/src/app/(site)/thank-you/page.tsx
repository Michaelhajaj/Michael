import ThankYouStatus from "@/components/ThankYouStatus";
import ShareBar from "@/components/ShareBar";
import { SITE_URL } from "@/lib/config";
export const metadata = { title: "תודה", robots: { index: false } };

export default async function ThankYou({ searchParams }: { searchParams: Promise<{ ref?: string; failed?: string }> }) {
  const { ref = "", failed } = await searchParams;
  return (
    <div className="section">
      <ThankYouStatus reference={ref} hintFailed={failed === "1"} />
      <div className="mt-10 flex flex-col items-center gap-3"><p className="font-bold">עזרו לנו להגיע לעוד אנשים:</p><ShareBar url={SITE_URL} text="עוזרים למשפחה צעירה להגיע לבית משלה" /></div>
    </div>
  );
}
