"use client";

import React, { useEffect, useRef, useState } from "react";
import { RotateCcw, Play, CheckCircle2, Gauge, Navigation, ArrowUpRight, AlertOctagon } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import { useTheme } from "@/components/ThemeProvider";
import { useSiteConfig } from "@/components/SiteConfigProvider";
import { FeatureGate } from "@/components/FeatureControlProvider";

type TruckPhase = "approaching" | "braking" | "docked" | "cruising" | "departing" | "brakeTest";

export default function TruckCorridorAnimation() {
  const { tr } = useLanguage();
  const { theme } = useTheme();
  const { siteConfig } = useSiteConfig();
  const corridorLogo =
    siteConfig.brandAssets?.corridorTruckLogoUrl || siteConfig.logoUrl || "/images/turan-union-logo.jpg";
  const isDark = theme === "dark";
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [phase, setPhase] = useState<TruckPhase>("approaching");
  const [speedMph, setSpeedMph] = useState(65);
  const [runKey, setRunKey] = useState(0);
  const hasPlayedInitial = useRef(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && !hasPlayedInitial.current) {
          hasPlayedInitial.current = true;
          triggerArrival();
          obs.disconnect();
        }
      },
      { threshold: 0.25 }
    );
    obs.observe(el);
    return () => obs.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (phase === "cruising") {
      setSpeedMph(65);
      return;
    }

    if (phase === "departing") {
      setSpeedMph(14);
      const d1 = setTimeout(() => setSpeedMph(38), 650);
      const d2 = setTimeout(() => setSpeedMph(62), 1350);
      const d3 = setTimeout(() => {
        triggerArrival();
      }, 2250);
      return () => {
        clearTimeout(d1);
        clearTimeout(d2);
        clearTimeout(d3);
      };
    }

    if (phase === "brakeTest") {
      setSpeedMph(28);
      const b1 = setTimeout(() => setSpeedMph(6), 420);
      const b2 = setTimeout(() => {
        setSpeedMph(0);
        setPhase("docked");
      }, 1150);
      return () => {
        clearTimeout(b1);
        clearTimeout(b2);
      };
    }

    if (phase !== "approaching") return;

    setSpeedMph(65);
    const t1 = setTimeout(() => {
      setPhase("braking");
      setSpeedMph(34);
    }, 1350);
    const t2 = setTimeout(() => {
      setSpeedMph(11);
    }, 1900);
    const t3 = setTimeout(() => {
      setSpeedMph(0);
      setPhase("docked");
    }, 2650);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [phase, runKey]);

  function triggerArrival() {
    setRunKey((k) => k + 1);
    setPhase("approaching");
  }

  function triggerCruise() {
    setPhase("cruising");
  }

  function triggerDepart() {
    setRunKey((k) => k + 1);
    setPhase("departing");
  }

  function triggerBrakeTest() {
    setRunKey((k) => k + 1);
    setPhase("brakeTest");
  }

  const isMoving = phase === "cruising" || phase === "departing";
  const isArriving = phase === "approaching" || phase === "braking";
  const isDocked = phase === "docked";
  const isDeparting = phase === "departing";
  const isBrakeTest = phase === "brakeTest";

  const truckMotionClass = isDeparting
    ? "animate-truck-depart"
    : isBrakeTest
      ? "animate-truck-brake-test"
      : isArriving || isDocked
        ? "animate-truck-dock"
        : "";

  const wheelMotionClass = isMoving
    ? "animate-wheel-loop"
    : isBrakeTest
      ? "animate-wheel-stop"
      : isArriving || isDocked
        ? "animate-wheel-stop"
        : "";

  return (
    <section ref={containerRef} className="py-14 bg-white">
      <div className="max-w-7xl mx-auto px-6">
        <div className="enterprise-card rounded-3xl overflow-hidden bg-white border border-[#DCE8F5]">
          <div className="px-6 py-4 bg-[#F4F8FC] border-b border-[#E2ECF7] flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl blue-accent-gradient flex items-center justify-center text-white shadow-xs">
                <Navigation className="w-4 h-4" />
              </div>
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-[#1769D2]">
                  {tr("Precision Arrival & Dock Motion")}
                </div>
                <h3 className="text-base font-extrabold text-[#102B50]">
                  {tr("Class-8 Corridor Dispatch to Terminal Bay")}
                </h3>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white border border-[#D4E4F7] text-xs font-bold text-[#102B50]">
                <Gauge className="w-3.5 h-3.5 text-[#1769D2]" />
                <span className="font-mono w-14 text-right tabular-nums">{speedMph} mph</span>
              </div>

              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold transition-colors ${
                  isDocked
                    ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                    : phase === "braking" || isBrakeTest
                      ? "bg-amber-50 text-amber-700 border border-amber-200"
                      : "bg-[#EAF3FD] text-[#1769D2] border border-[#BFE0FF]"
                }`}
              >
                {isDocked && <CheckCircle2 className="w-3.5 h-3.5" />}
                {isDocked
                  ? tr("Arrived & Docked")
                  : isBrakeTest
                    ? tr("Brake Check Active")
                    : phase === "braking"
                      ? tr("Air-Braking...")
                      : isDeparting
                        ? tr("Departing Terminal")
                        : phase === "cruising"
                          ? tr("Highway Cruise")
                          : tr("Approaching Terminal")}
              </span>

              <FeatureGate controlKey="btn_corridor_controls" variant="compact">
                <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 w-full sm:w-auto">
                  <button
                    type="button"
                    onClick={triggerArrival}
                    className="btn-shimmer inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#102B50] hover:bg-[#1769D2] text-white text-xs font-bold shadow-xs"
                  >
                    <RotateCcw className="w-3.5 h-3.5 shrink-0" /> {tr("Replay Arrival")}
                  </button>
                  <button
                    type="button"
                    onClick={triggerCruise}
                    className={`inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold ${
                      phase === "cruising"
                        ? "bg-[#1769D2] text-white border-[#1769D2]"
                        : "bg-white border-[#CBDDF2] hover:bg-[#EAF2FB] text-[#102B50]"
                    }`}
                  >
                    <Play className={`w-3.5 h-3.5 shrink-0 ${phase === "cruising" ? "text-white" : "text-[#1769D2]"}`} /> {tr("Highway Cruise")}
                  </button>
                  <button
                    type="button"
                    onClick={triggerDepart}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-[#CBDDF2] hover:bg-[#EAF2FB] text-[#102B50] text-xs font-bold"
                  >
                    <ArrowUpRight className="w-3.5 h-3.5 shrink-0 text-[#1769D2]" /> {tr("Depart Hub")}
                  </button>
                  <button
                    type="button"
                    onClick={triggerBrakeTest}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-[#CBDDF2] hover:bg-amber-50 hover:border-amber-200 text-[#102B50] text-xs font-bold"
                  >
                    <AlertOctagon className="w-3.5 h-3.5 shrink-0 text-amber-600" /> {tr("Brake Test")}
                  </button>
                </div>
              </FeatureGate>
            </div>
          </div>

          <div
            className={`relative pt-4 sm:pt-6 pb-2 px-2 sm:px-8 overflow-hidden ${
              isDark
                ? "bg-gradient-to-b from-[#061226] via-[#091B38] to-[#0C2347]"
                : "bg-gradient-to-b from-[#FFFFFF] via-[#F8FBFF] to-[#F4F8FC]"
            }`}
          >
            <svg
              key={runKey}
              viewBox="0 0 960 210"
              className="w-full h-36 sm:h-52 select-none"
              role="img"
              aria-label="Animated American semi-truck arriving, braking, and docking at Turan Union terminal"
            >
              <defs>
                <linearGradient id="trailerGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#FFFFFF" />
                  <stop offset="100%" stopColor="#F1F6FC" />
                </linearGradient>
                <linearGradient id="cabBlueGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#102B50" />
                  <stop offset="100%" stopColor="#1769D2" />
                </linearGradient>
                <linearGradient id="headlightBeam" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#45A5FF" stopOpacity={isDark ? "0.68" : "0.42"} />
                  <stop offset="100%" stopColor="#45A5FF" stopOpacity="0" />
                </linearGradient>
              </defs>

              <g opacity="0.95">
                <rect x="745" y="42" width="185" height="114" rx="8" fill={isDark ? "#0B1E3D" : "#FFFFFF"} stroke={isDark ? "#28589C" : "#D4E4F7"} strokeWidth="1.5" />
                <rect x="745" y="42" width="185" height="20" rx="6" fill={isDark ? "#1769D2" : "#102B50"} />
                <text x="837" y="55" textAnchor="middle" fontSize="9" fontWeight="700" fill="#FFFFFF" letterSpacing="1.2">
                  TURAN HUB BAY 04
                </text>
                <rect x="766" y="76" width="66" height="80" rx="4" fill={isDark ? "#071429" : "#F4F8FC"} stroke={isDark ? "#234C87" : "#C7DCF4"} strokeWidth="1.2" />
                <line x1="766" y1="94" x2="832" y2="94" stroke={isDark ? "#1D3F70" : "#DCE8F5"} strokeWidth="1" />
                <line x1="766" y1="112" x2="832" y2="112" stroke={isDark ? "#1D3F70" : "#DCE8F5"} strokeWidth="1" />
                <line x1="766" y1="130" x2="832" y2="130" stroke={isDark ? "#1D3F70" : "#DCE8F5"} strokeWidth="1" />
                <circle
                  cx="756"
                  cy="76"
                  r="5"
                  fill={isDocked ? "#10B981" : phase === "braking" || isBrakeTest ? "#F59E0B" : "#45A5FF"}
                />
                {isDocked && (
                  <circle cx="756" cy="76" r="10" fill="#10B981" opacity="0.28" className="pulse-ring" />
                )}
                <rect x="850" y="76" width="62" height="26" rx="4" fill={isDark ? "#102B50" : "#EAF3FD"} stroke={isDark ? "#45A5FF" : "#D4E4F7"} strokeOpacity={isDark ? "0.45" : "1"} />
                <rect x="850" y="112" width="62" height="26" rx="4" fill={isDark ? "#102B50" : "#EAF3FD"} stroke={isDark ? "#45A5FF" : "#D4E4F7"} strokeOpacity={isDark ? "0.45" : "1"} />
              </g>

              <rect x="0" y="156" width="960" height="36" fill={isDark ? "#0D2448" : "#EDF3FA"} rx="6" />
              <line x1="0" y1="156" x2="960" y2="156" stroke={isDark ? "#2B5FA3" : "#C8DCF2"} strokeWidth="1.5" />
              <line
                x1="0"
                y1="174"
                x2="960"
                y2="174"
                stroke={isDark ? "#45A5FF" : "#9AC0EA"}
                strokeOpacity={isDark ? "0.65" : "1"}
                strokeWidth="2.5"
                strokeDasharray="24 24"
                className={isMoving ? "animate-lane-scroll" : ""}
              />
              <line x1="712" y1="152" x2="712" y2="188" stroke={isDark ? "#45A5FF" : "#1769D2"} strokeWidth="2" strokeDasharray="4 3" />

              <g transform="translate(225, 0)" className={truckMotionClass}>
                <g className={isMoving ? "animate-road-bounce" : ""}>
                  <ellipse cx="262" cy="158" rx="225" ry="6" fill="#102B50" opacity="0.1" />
                  <polygon points="484,126 575,112 575,148 484,136" fill="url(#headlightBeam)" />
                  <rect x="42" y="54" width="318" height="84" rx="6" fill="url(#trailerGrad)" stroke="#BFD5EE" strokeWidth="1.6" />
                  <path d="M 42 114 L 360 114 L 360 124 L 42 124 Z" fill="#1769D2" opacity="0.92" />
                  <path d="M 42 124 L 360 124 L 360 128 L 42 128 Z" fill="#45A5FF" />
                  <image
                    href={corridorLogo}
                    x="110"
                    y="58"
                    width="180"
                    height="53"
                    preserveAspectRatio="xMidYMid meet"
                  />
                  <rect x="135" y="138" width="142" height="10" rx="2" fill="#DCE8F5" stroke="#B6CFE9" />
                  <rect x="38" y="122" width="6" height="12" rx="2" fill="#EF4444" />
                  <circle
                    cx="38"
                    cy="128"
                    r="11"
                    fill="#EF4444"
                    opacity={phase === "braking" || isBrakeTest ? 0.55 : 0.08}
                    className={
                      isBrakeTest
                        ? "animate-brake-glow-instant"
                        : isArriving || isDocked
                          ? "animate-brake-glow"
                          : ""
                    }
                  />
                  {(isArriving || isDocked || isBrakeTest) && (
                    <g className={isBrakeTest ? "animate-air-puff-instant" : "animate-air-puff"}>
                      <circle cx="96" cy="144" r="6" fill="#BFE0FF" opacity="0.65" />
                      <circle cx="88" cy="140" r="4" fill="#E6F3FF" opacity="0.75" />
                    </g>
                  )}
                  <rect x="348" y="132" width="38" height="9" rx="2" fill="#202B38" />
                  <rect x="366" y="46" width="6" height="58" rx="2" fill="#94A3B8" />
                  <path d="M 366 46 Q 366 38 358 38" fill="none" stroke="#94A3B8" strokeWidth="4" strokeLinecap="round" />
                  <path
                    d="M 372 62 L 424 62 Q 436 62 442 78 L 452 96 L 478 102 Q 486 105 486 116 L 486 140 L 372 140 Z"
                    fill="url(#cabBlueGrad)"
                  />
                  <rect x="372" y="134" width="114" height="8" rx="2" fill="#E2ECF7" />
                  <rect x="382" y="132" width="34" height="14" rx="4" fill="#CBD5E1" stroke="#94A3B8" />
                  <path d="M 426 70 L 444 96 L 424 96 Z" fill="#BCE0FF" />
                  <rect x="386" y="72" width="28" height="22" rx="3" fill="#93C5FD" opacity="0.85" />
                  <rect x="479" y="110" width="7" height="22" rx="2" fill="#E2E8F0" />
                  <rect x="477" y="127" width="8" height="5" rx="2" fill="#45A5FF" />

                  {[72, 102, 344, 374, 464].map((wx) => (
                    <g key={wx} transform={`translate(${wx}, 148)`}>
                      <g className={wheelMotionClass}>
                        <circle cx="0" cy="0" r="12" fill="#1E293B" />
                        <circle cx="0" cy="0" r="6.5" fill="#E2ECF7" />
                        <circle cx="0" cy="0" r="2.2" fill="#102B50" />
                        <line x1="-5" y1="0" x2="5" y2="0" stroke="#102B50" strokeWidth="1.4" />
                        <line x1="0" y1="-5" x2="0" y2="5" stroke="#102B50" strokeWidth="1.4" />
                      </g>
                    </g>
                  ))}
                </g>
              </g>
            </svg>
          </div>
        </div>
      </div>
    </section>
  );
}
