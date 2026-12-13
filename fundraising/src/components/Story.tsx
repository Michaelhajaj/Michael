/** Renders campaign story as plain text paragraphs (never HTML → no XSS). */
export default function Story({ text, placeholder, limit }: { text: string; placeholder: boolean; limit?: number }) {
  const paras = text.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean).slice(0, limit);
  return (
    <div className="prose-he">
      {placeholder && <p className="!mb-6 inline-block rounded-full bg-amber-100 px-4 py-1 !text-sm font-bold !text-amber-900">טקסט זמני — ממתין לעריכה</p>}
      {paras.map((p, i) => <p key={i}>{p}</p>)}
    </div>
  );
}
