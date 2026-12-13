import { notFound, redirect } from "next/navigation";
import { SITE_URL } from "@/lib/config";
import { formatILS } from "@/lib/money";
import { buildMockWebhook } from "@/lib/payments/mock";

export const dynamic = "force-dynamic";
export const metadata = { robots: { index: false } };

async function simulate(formData: FormData) {
  "use server";
  if (process.env.NODE_ENV === "production" || process.env.PAYMENT_PROVIDER !== "mock") notFound();
  const ref = String(formData.get("ref"));
  const amount = Number(formData.get("amount"));
  const outcome = String(formData.get("outcome")) as "paid" | "failed" | "cancelled";
  const wrongAmount = formData.get("wrong") === "1";
  const { body, signature } = buildMockWebhook(ref, wrongAmount ? amount + 100 : amount, outcome);
  await fetch(`${SITE_URL}/api/webhooks/mock`, { method: "POST", headers: { "x-mock-signature": signature, "content-type": "application/json" }, body });
  redirect(`/thank-you?ref=${encodeURIComponent(ref)}${outcome === "paid" ? "" : "&failed=1"}`);
}

export default async function MockPay({ searchParams }: { searchParams: Promise<{ ref?: string; amount?: string }> }) {
  if (process.env.NODE_ENV === "production" || process.env.PAYMENT_PROVIDER !== "mock") notFound();
  const { ref = "", amount = "0" } = await searchParams;
  return (
    <main className="mx-auto max-w-md p-8">
      <div className="rounded-xl border-2 border-dashed border-red-500 bg-red-50 p-6">
        <p className="font-bold text-red-700">⚠ סימולטור תשלום — סביבת פיתוח בלבד</p>
        <p className="mt-2 text-sm">דף זה מחליף את דף הסליקה של הספק. לא מתבצע חיוב אמיתי ולא נאספים פרטי כרטיס.</p>
        <p className="mt-4 text-lg">סכום: <b>{formatILS(Number(amount))}</b></p>
        <form action={simulate} className="mt-4 flex flex-col gap-2">
          <input type="hidden" name="ref" value={ref} />
          <input type="hidden" name="amount" value={amount} />
          <button name="outcome" value="paid" className="rounded bg-green-600 px-4 py-2 text-white">אשר תשלום (הצלחה)</button>
          <button name="outcome" value="failed" className="rounded bg-amber-600 px-4 py-2 text-white">כשל בתשלום</button>
          <button name="outcome" value="paid" className="rounded bg-slate-600 px-4 py-2 text-white" formAction={async (fd) => { "use server"; fd.set("wrong", "1"); await simulate(fd); }}>הצלחה עם סכום שגוי (בדיקת אבטחה)</button>
        </form>
      </div>
    </main>
  );
}
