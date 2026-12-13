"use client";
import { useState } from "react";

export default function ShareBar({ url, text }: { url: string; text: string }) {
  const [copied, setCopied] = useState(false);
  const wa = `https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`;
  const fb = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`;
  const copy = async () => { try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2500); } catch { window.prompt("העתיקו את הקישור:", url); } };
  return (
    <div className="flex flex-wrap items-center gap-3" role="group" aria-label="שיתוף">
      <a className="btn btn-ghost" href={wa} target="_blank" rel="noopener noreferrer">שיתוף ב-WhatsApp</a>
      <a className="btn btn-ghost" href={fb} target="_blank" rel="noopener noreferrer">שיתוף ב-Facebook</a>
      <button type="button" className="btn btn-ghost" onClick={copy}>{copied ? "✓ הקישור הועתק" : "העתקת קישור"}</button>
      <span className="sr-only" aria-live="polite">{copied ? "הקישור הועתק" : ""}</span>
    </div>
  );
}
