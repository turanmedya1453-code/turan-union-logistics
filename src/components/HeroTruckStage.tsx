"use client";

import React, { useEffect, useState } from "react";
import { RotateCcw, CheckCircle2, Radio, Gauge } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import { FeatureGate } from "@/components/FeatureControlProvider";

export default function HeroTruckStage({ heroImage = "/images/hero-semi-truck.jpg" }: { heroImage?: string }) {
  const { tr } = useLanguage();
  const [animKey, setAnimKey] = useState(0);
  const [scanKey, setScanKey] = useState(0);
  const [speed, setSpeed] = useState(68);
  const [arrived, setArrived] = useState(false);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });

  useEffect(() => {
    setArrived(false);
    setSpeed(68);
    const t1 = setTimeout(() => setSpeed(42), 520);
    const t2 = setTimeout(() => setSpeed(14), 980);
    const t3 = setTimeout(() => {
      setSpeed(0);
      setArrived(true);
    }, 1420);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [animKey]);

  function handleReplay() {
    setAnimKey((k) => k + 1);
    setScanKey((k) => k + 1);
  }

  function handleTelemetryScan() {
    setScanKey((k) => k + 1);
  }

  function handleMouseMove(e: React.MouseEvent<HTMLDivElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      x: Number((-ny * 4).toFixed(2)),
      y: Number((nx * 4.5).toFixed(2)),
    });
  }

  return (
    <div className="relative" style={{ perspective: "1100px" }}>
      <div
        key={animKey}
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setTilt({ x: 0, y: 0 })}
        style={{
          transform: `rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)`,
          transition: "transform 0.25s cubic-bezier(0.22, 1, 0.36, 1)",
        }}
        className="relative rounded-3xl overflow-hidden border border-[#DCE8F5] shadow-2xl bg-[#F4F8FC] animate-hero-arrive group"
      >
        <img
          src={heroImage || "/images/hero-semi-truck.jpg"}
          alt="Modern American Class-8 semi-truck hauling commercial freight on interstate highway"
          className="w-full h-[240px] sm:h-[400px] lg:h-[460px] object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
        />

        {/* Animated Telemetry Light Sweep */}
        <div
          key={`sweep-${scanKey}`}
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-[#45A5FF]/35 to-transparent skew-x-[-18deg] animate-telemetry-sweep"
        />

        {/* Top Telemetry & Controls Bar (Clean Non-Overlapping Wrap on Mobile) */}
        <div className="p-3 sm:p-4 sm:absolute sm:top-0 sm:inset-x-0 flex flex-wrap items-center justify-between gap-2 bg-white/95 sm:bg-transparent border-y sm:border-y-0 border-[#E2ECF7]">
          {/* Speed Readout */}
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#F4F8FC] sm:bg-white/92 sm:backdrop-blur-md border border-[#DCE8F5] text-[11px] font-bold text-[#102B50] shadow-xs">
            <span className="relative flex h-2.5 w-2.5">
              <span
                className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
                  arrived ? "bg-emerald-400" : "bg-[#45A5FF]"
                }`}
              />
              <span
                className={`relative inline-flex rounded-full h-2.5 w-2.5 ${
                  arrived ? "bg-emerald-500" : "bg-[#1769D2]"
                }`}
              />
            </span>
            <Gauge className="w-3.5 h-3.5 text-[#1769D2]" />
            <span className="font-mono tabular-nums">{speed} mph</span>
          </div>

          {/* Interactive Controls */}
          <div className="flex items-center gap-2 flex-wrap justify-end">
            <FeatureGate controlKey="btn_hero_replay_arrival" variant="compact">
              <>
                <button
                  type="button"
                  onClick={handleTelemetryScan}
                  className="btn-shimmer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/95 backdrop-blur-md border border-[#DCE8F5] text-[11px] font-bold text-[#102B50] hover:bg-white shadow-sm"
                >
                  <Radio className="w-3 h-3 text-[#1769D2]" />
                  {tr("Telemetry Scan")}
                </button>
                <button
                  type="button"
                  onClick={handleReplay}
                  className="btn-shimmer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#102B50]/95 backdrop-blur-md border border-[#1769D2]/40 text-[11px] font-bold text-white hover:bg-[#1769D2] shadow-sm group/btn"
                >
                  <RotateCcw className="w-3 h-3 text-[#45A5FF] group-hover/btn:-rotate-180 transition-transform duration-500" />
                  {tr("Replay Arrival")}
                </button>
              </>
            </FeatureGate>
          </div>
        </div>

        {/* Bottom Telemetry Card (Stacks Cleanly Below Photo on Small Phones, Floats on >= sm) */}
        <div
          onClick={handleTelemetryScan}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") handleTelemetryScan();
          }}
          className="animate-float-gentle cursor-pointer m-3 sm:m-0 sm:absolute sm:bottom-4 sm:left-4 sm:w-88 bg-white/95 backdrop-blur-md border border-[#E2ECF7] rounded-2xl p-4 shadow-md sm:shadow-lg hover:border-[#45A5FF] hover:shadow-xl"
        >
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#1769D2]">
              {tr("Corridor Intelligence")}
            </span>
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold border transition-colors duration-300 ${
                arrived
                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                  : "bg-[#EAF3FD] text-[#1769D2] border-[#BFE0FF]"
              }`}
            >
              <CheckCircle2 className="w-3 h-3" />
              {arrived ? tr("Unit Positioned") : tr("Arriving")}
            </span>
          </div>
          <div className="text-sm font-bold text-[#102B50]">{tr("North American & Cross-Border Lanes")}</div>
          <p className="text-xs text-[#202B38]/70 mt-1">
            {tr("Live milestone tracking, EPA CO₂ analytics, and digital POD verification.")}
          </p>
        </div>
      </div>
    </div>
  );
}
