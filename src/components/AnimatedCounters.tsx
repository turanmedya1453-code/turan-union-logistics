"use client";

import React, { useEffect, useRef, useState } from "react";
import { useLanguage } from "@/components/LanguageProvider";

interface StatItem {
  code: string;
  label: string;
  target: number;
  suffix: string;
  tag: string;
}

const STATS: StatItem[] = [
  { code: "KPI-01", label: "Trucks on Road", target: 148, suffix: "+", tag: "ELD Sync Ready" },
  { code: "KPI-02", label: "Deliveries Completed", target: 24500, suffix: "+", tag: "Historical Volume" },
  { code: "KPI-03", label: "Miles Covered", target: 1840000, suffix: "+", tag: "Corridor Telemetry" },
  { code: "KPI-04", label: "Customer Satisfaction", target: 99, suffix: ".2%", tag: "SLA Benchmark" },
];

function CounterValue({ target, suffix, active }: { target: number; suffix: string; active: boolean }) {
  const [val, setVal] = useState(0);

  useEffect(() => {
    if (!active) return;
    let frame = 0;
    const totalFrames = 38;
    const timer = setInterval(() => {
      frame += 1;
      const progress = 1 - Math.pow(1 - frame / totalFrames, 3);
      setVal(Math.round(target * progress));
      if (frame >= totalFrames) clearInterval(timer);
    }, 22);
    return () => clearInterval(timer);
  }, [target, active]);

  return (
    <span className="tabular-nums">
      {val.toLocaleString()}
      {suffix}
    </span>
  );
}

export default function AnimatedCounters() {
  const { tr } = useLanguage();
  const sectionRef = useRef<HTMLElement | null>(null);
  const [active, setActive] = useState(false);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setActive(true);
          obs.disconnect();
        }
      },
      { threshold: 0.2 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  return (
    <section ref={sectionRef} className="bg-[#F4F8FC] border-b border-[#E2ECF7]">
      <div className="max-w-7xl mx-auto px-5 sm:px-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[#DCE8F5]">
          {STATS.map((item, idx) => (
            <div
              key={item.label}
              style={{ transitionDelay: `${idx * 70}ms` }}
              className={`py-6 sm:py-7 px-3 sm:px-6 first:pl-0 last:pr-0 transition-all duration-500 ${
                active ? "opacity-100 translate-y-0" : "opacity-0 translate-y-3"
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#1769D2]">
                  {tr(item.label)}
                </span>
                <span className="font-mono text-[10px] font-semibold text-[#202B38]/55 hidden sm:inline">
                  {item.code}
                </span>
              </div>
              <div className="text-2xl sm:text-3xl lg:text-[34px] font-extrabold text-[#102B50] tracking-tight leading-none">
                <CounterValue target={item.target} suffix={item.suffix} active={active} />
              </div>
              <div className="mt-2.5 flex items-center gap-1.5 text-[11px] font-medium text-[#202B38]/60">
                <span className="w-1.5 h-1.5 rounded-full bg-[#45A5FF]" />
                <span>{tr(item.tag)} · {tr("Placeholder Slot")}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
