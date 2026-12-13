import { LEGAL_REVIEWED } from "@/lib/config";

/** Visible until NEXT_PUBLIC_LEGAL_REVIEWED=true, so unreviewed legal text can't go live unnoticed. */
export default function DraftNotice({ what = "טקסט זה" }: { what?: string }) {
  if (LEGAL_REVIEWED) return null;
  return <p role="note" className="mb-8 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm leading-6 text-amber-900">⚠ {what} הוא <b>טיוטה</b> ולא נבדק על ידי עורך דין. יש לבדוק ולאשר לפני ההשקה.</p>;
}
export const Todo = ({ children }: { children: React.ReactNode }) =>
  LEGAL_REVIEWED ? <>{children}</> : <mark className="rounded bg-amber-100 px-1 text-amber-900">[להשלמה: {children}]</mark>;
