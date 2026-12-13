"use client";
import { useEffect, useRef, useState } from "react";
import { formatILS, percent } from "@/lib/money";

/** Receives numbers computed server-side from VERIFIED payments only. Animates once when scrolled into view. */
export default function ProgressMeter({ goalAgorot, raisedAgorot, donationsCount }: { goalAgorot: number; raisedAgorot: number; donationsCount: number }) {
  const target = percent(raisedAgorot, goalAgorot);
  const [p, setP] = useState(0);
  const [raised, setRaised] = useState(0);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const run = () => {
      if (reduce) { setP(target); setRaised(raisedAgorot); return; }
      const t0 = performance.now();
      const step = (t: number) => {
        const k = Math.min(1, (t - t0) / 1400), e = 1 - Math.pow(1 - k, 3);
        setP(target * e); setRaised(raisedAgorot * e);
        if (k < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };
    const io = new IntersectionObserver(([en]) => { if (en.isIntersecting) { run(); io.disconnect(); } }, { threshold: 0.3 });
    if (ref.current) io.observe(ref.current);
    return () => io.disconnect();
  }, [target, raisedAgorot]);

  return (
    <div ref={ref} className="card">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="text-sm font-semibold text-navy-500">גויס עד כה</p>
          <p className="font-serif text-4xl font-black text-navy-800 sm:text-5xl" aria-label={`גויסו ${formatILS(raisedAgorot)}`}>{formatILS(Math.round(raised))}</p>
        </div>
        <div className="text-end">
          <p className="text-sm font-semibold text-navy-500">יעד הגיוס</p>
          <p className="font-serif text-2xl font-bold text-gold-600">{formatILS(goalAgorot)}</p>
        </div>
      </div>
      <div className="mt-5 h-4 overflow-hidden rounded-full bg-navy-100" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(target)} aria-label="התקדמות הגיוס">
        <div className="h-full rounded-full bg-gradient-to-l from-gold-500 to-gold-300" style={{ width: `${p}%` }} />
      </div>
      <div className="mt-3 flex justify-between text-sm text-navy-600">
        <span><b className="text-navy-800">{target.toLocaleString("he-IL")}%</b> מהיעד</span>
        <span><b className="text-navy-800">{donationsCount.toLocaleString("he-IL")}</b> תרומות מאומתות</span>
      </div>
    </div>
  );
}
