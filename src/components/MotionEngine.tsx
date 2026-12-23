"use client";

import React, { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Wrench } from "lucide-react";
import { useFeatureControls } from "@/components/FeatureControlProvider";
import { DEFAULT_MAINTENANCE_MESSAGE, resolveRouteControlKeyForPathname } from "@/lib/feature-controls-defaults";

export function MotionEngine({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [scrollPct, setScrollPct] = useState(0);
  const { getControl } = useFeatureControls();

  // Smooth top scroll progress bar
  useEffect(() => {
    let raf = 0;
    const updateScroll = () => {
      raf = 0;
      const doc = document.documentElement;
      const max = doc.scrollHeight - window.innerHeight;
      const pct = max > 0 ? Math.min(100, Math.max(0, (window.scrollY / max) * 100)) : 0;
      setScrollPct(pct);
    };

    const onScroll = () => {
      if (!raf) {
        raf = window.requestAnimationFrame(updateScroll);
      }
    };

    updateScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      if (raf) window.cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [pathname]);

  // Global tactile ripple & shockwave on any button, link, or interactive card click
  useEffect(() => {
    if (typeof window === "undefined") return;
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    if (reduced) return;

    const handlePointerDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      const target = e.target as HTMLElement | null;
      if (!target) return;

      const interactive = target.closest(
        'button, a, [role="button"], summary, .enterprise-card, input[type="submit"], input[type="button"]'
      ) as HTMLElement | null;

      if (!interactive) return;

      // 1. Floating shockwave ring at pointer position
      const ring = document.createElement("span");
      ring.className = "tu-pointer-ring";
      ring.style.left = `${e.clientX}px`;
      ring.style.top = `${e.clientY}px`;
      document.body.appendChild(ring);
      window.setTimeout(() => {
        ring.remove();
      }, 520);

      // 2. Contained water-ripple inside buttons / rounded links
      const isContainedButton =
        interactive.tagName === "BUTTON" ||
        interactive.className.includes("rounded-") ||
        interactive.getAttribute("role") === "button";

      if (isContainedButton) {
        const rect = interactive.getBoundingClientRect();
        if (rect.width > 12 && rect.height > 12) {
          const computedPos = window.getComputedStyle(interactive).position;
          if (computedPos === "static") {
            interactive.style.position = "relative";
          }
          if (!interactive.dataset.tuOverflowSet) {
            const ov = window.getComputedStyle(interactive).overflow;
            if (ov === "visible") {
              interactive.style.overflow = "hidden";
            }
            interactive.dataset.tuOverflowSet = "1";
          }

          const ripple = document.createElement("span");
          const size = Math.max(rect.width, rect.height) * 1.45;
          const isDarkBg =
            interactive.className.includes("gradient") ||
            interactive.className.includes("bg-[#102B50]") ||
            interactive.className.includes("bg-[#1769D2]") ||
            interactive.className.includes("text-white");

          ripple.className = isDarkBg ? "tu-ripple tu-ripple-light" : "tu-ripple tu-ripple-blue";
          ripple.style.width = `${size}px`;
          ripple.style.height = `${size}px`;
          ripple.style.left = `${e.clientX - rect.left - size / 2}px`;
          ripple.style.top = `${e.clientY - rect.top - size / 2}px`;
          interactive.appendChild(ripple);
          window.setTimeout(() => {
            ripple.remove();
          }, 600);
        }
      }
    };

    document.addEventListener("pointerdown", handlePointerDown, { passive: true });
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
    };
  }, []);

  const routeControlKey = resolveRouteControlKeyForPathname(pathname);
  const routeControl = getControl(routeControlKey);
  const isRouteBlocked = Boolean(routeControl && !routeControl.is_enabled);

  return (
    <>
      <div
        aria-hidden="true"
        className="fixed top-0 left-0 right-0 h-[3px] z-50 pointer-events-none bg-transparent"
      >
        <div
          className="h-full bg-gradient-to-r from-[#102B50] via-[#1769D2] to-[#45A5FF] shadow-[0_0_10px_rgba(69,165,255,0.65)] transition-[width] duration-100 ease-out"
          style={{ width: `${scrollPct}%` }}
        />
      </div>

      <div key={pathname} className="animate-page-enter flex-1 flex flex-col">
        {isRouteBlocked && routeControl ? (
          <div className="flex-1 bg-[#F4F8FC] flex items-center justify-center px-6 py-20">
            <div className="max-w-lg w-full enterprise-card rounded-3xl p-8 text-center space-y-4 bg-white">
              <div className="w-14 h-14 rounded-2xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center mx-auto">
                <Wrench className="w-7 h-7" />
              </div>
              <div className="text-xs font-extrabold uppercase tracking-wider text-[#1769D2]">
                {routeControl.label}
              </div>
              <p className="text-base font-bold text-[#102B50] leading-relaxed">
                {routeControl.maintenance_message || DEFAULT_MAINTENANCE_MESSAGE}
              </p>
            </div>
          </div>
        ) : (
          children
        )}
      </div>
    </>
  );
}
