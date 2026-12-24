"use client";

import React, { useEffect, useState } from "react";
import { SkipForward } from "lucide-react";
import { useSiteConfig } from "@/components/SiteConfigProvider";

const SESSION_KEY = "turan_intro_shown_v1";

/**
 * Zero-flash, pure-GPU 5-second corporate Intro Splash.
 * Pre-paint activation is handled by the synchronous <head> check (html.tu-intro-lock)
 * so the original company logo renders at 0ms before any homepage frame paints.
 */
export default function IntroSplash() {
  const { siteConfig } = useSiteConfig();
  const [exiting, setExiting] = useState(false);
  const introLogo =
    siteConfig.brandAssets?.introLogoUrl || siteConfig.logoUrl || "/images/turan-union-logo.jpg";

  useEffect(() => {
    const html = document.documentElement;
    if (!html.classList.contains("tu-intro-lock")) {
      return;
    }

    try {
      sessionStorage.setItem(SESSION_KEY, "1");
    } catch {
      // ignore storage restriction
    }

    const reducedMotion =
      typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;

    const startedAt = (window as unknown as { __turanIntroAt?: number }).__turanIntroAt || Date.now();
    const elapsed = Math.max(0, Date.now() - startedAt);
    const targetFade = reducedMotion ? 1600 : 4400;
    const targetTotal = reducedMotion ? 1950 : 5000;

    const fadeMs = Math.max(150, targetFade - elapsed);
    const totalMs = Math.max(450, targetTotal - elapsed);

    const fadeTimer = setTimeout(() => {
      setExiting(true);
    }, fadeMs);

    const endTimer = setTimeout(() => {
      html.classList.remove("tu-intro-lock");
      setExiting(false);
    }, totalMs);

    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(endTimer);
    };
  }, []);

  function handleSkip() {
    try {
      sessionStorage.setItem(SESSION_KEY, "1");
    } catch {
      // ignore
    }
    setExiting(true);
    setTimeout(() => {
      document.documentElement.classList.remove("tu-intro-lock");
      setExiting(false);
    }, 280);
  }

  return (
    <div
      id="turan-intro-splash"
      role="dialog"
      aria-label="Welcome to Turan Union Logistics Inc."
      className={`fixed inset-0 z-[100] bg-white flex-col items-center justify-center px-5 py-8 overflow-hidden select-none transition-[opacity,transform] duration-600 ease-out ${
        exiting ? "opacity-0 scale-[1.015] pointer-events-none" : "opacity-100 scale-100"
      }`}
    >
      {/* Pre-softened Pure Radial Gradients (Zero expensive CSS filter: blur() GPU lag) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 -left-28 w-80 h-80 sm:w-[460px] sm:h-[460px] rounded-full"
        style={{
          background: "radial-gradient(circle, rgba(69,165,255,0.16) 0%, rgba(23,105,210,0.06) 42%, transparent 72%)",
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-28 -right-28 w-80 h-80 sm:w-[460px] sm:h-[460px] rounded-full"
        style={{
          background: "radial-gradient(circle, rgba(23,105,210,0.15) 0%, rgba(69,165,255,0.05) 42%, transparent 72%)",
        }}
      />

      {/* Skip Intro Button */}
      <button
        id="turan-intro-skip"
        type="button"
        onClick={handleSkip}
        className="tu-intro-skip-btn absolute top-4 right-4 sm:top-7 sm:right-8 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#F4F8FC] hover:bg-[#EAF3FD] border border-[#D4E4F7] text-[#102B50] text-xs font-bold tracking-wide shadow-xs transition-colors hover:border-[#45A5FF] cursor-pointer"
      >
        <span>Skip Intro</span>
        <SkipForward className="w-3.5 h-3.5 text-[#1769D2]" />
      </button>

      {/* Center Stage: Original Logo + Soft Blue Halo + Welcome Message */}
      <div className="relative z-10 flex flex-col items-center text-center max-w-2xl w-full">
        <div className="relative flex items-center justify-center">
          <div
            aria-hidden="true"
            className="intro-halo-glow pointer-events-none absolute -inset-8 rounded-full"
            style={{
              background:
                "radial-gradient(ellipse at center, rgba(69,165,255,0.28) 0%, rgba(23,105,210,0.10) 52%, transparent 74%)",
            }}
          />

          <div className="tu-logo-plaque intro-logo-enter relative overflow-hidden rounded-2xl bg-white px-5 py-4 sm:px-7 sm:py-5 border border-[#DCE8F5] shadow-[0_18px_48px_rgba(16,43,80,0.12)]">
            <img
              src={introLogo}
              alt={siteConfig.brandName || "Turan Union Logistics Inc."}
              className="tu-brand-logo-img w-[240px] sm:w-[360px] md:w-[440px] h-auto object-contain block relative z-10 select-none"
              loading="eager"
              decoding="async"
              fetchPriority="high"
            />
            <div
              aria-hidden="true"
              className="intro-light-sweep pointer-events-none absolute inset-y-0 left-0 w-1/3 z-20"
              style={{
                background:
                  "linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(69,165,255,0.14) 50%, rgba(255,255,255,0) 100%)",
              }}
            />
          </div>
        </div>

        <div
          aria-hidden="true"
          className="intro-line-expand mt-7 mb-4 h-[2px] w-44 sm:w-60 rounded-full"
          style={{
            background: "linear-gradient(90deg, transparent 0%, #45A5FF 25%, #1769D2 50%, #45A5FF 75%, transparent 100%)",
          }}
        />

        <p className="intro-welcome-reveal text-xs sm:text-sm md:text-base font-extrabold uppercase text-[#102B50] tracking-[0.16em] sm:tracking-[0.2em] px-2">
          WELCOME TO TURAN UNION LOGISTICS INC.
        </p>

        <div className="tu-intro-progress-track mt-6 w-40 sm:w-52 h-1 rounded-full bg-[#EAF2FB] overflow-hidden">
          <div
            className="intro-progress-bar h-full w-full rounded-full"
            style={{ background: "linear-gradient(90deg, #102B50 0%, #1769D2 55%, #45A5FF 100%)" }}
          />
        </div>
      </div>
    </div>
  );
}
