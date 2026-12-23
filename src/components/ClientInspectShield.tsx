"use client";

import React, { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { ShieldAlert } from "lucide-react";
import { useFeatureControls } from "@/components/FeatureControlProvider";
import { useLanguage } from "@/components/LanguageProvider";

/**
 * Public Visitor Inspection Deterrent & Source Shield.
 * - Exempts /ops/* (Super Admin Control Center) so administrators retain full tooling.
 * - Controlled via Super Admin feature control key `sec_inspect_shield` (ON by default).
 * - Blocks right-click context menu, F12, Ctrl/Cmd+Shift+I/J/C, Ctrl+U (View Source),
 *   Ctrl+S (Save HTML), and image drag-saving without interrupting form inputs.
 */
export default function ClientInspectShield() {
  const pathname = usePathname() || "/";
  const { isEnabled } = useFeatureControls();
  const { lang } = useLanguage();
  const [noticeVisible, setNoticeVisible] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const consoleWarnedRef = useRef(false);

  const isAdminRoute = pathname.startsWith("/ops/");
  const shieldActive = !isAdminRoute && isEnabled("sec_inspect_shield");

  useEffect(() => {
    if (!shieldActive) return;

    if (!consoleWarnedRef.current) {
      consoleWarnedRef.current = true;
      try {
        console.log(
          "%cDUR / STOP — TURAN UNION LOGISTICS SECURITY",
          "color:#ffffff;background:#102B50;font-size:15px;font-weight:800;padding:8px 14px;border-radius:6px;"
        );
        console.log(
          "%cBu alan yalnızca yetkili sistem mühendisleri içindir. Ziyaretçiler için inceleme ve kaynak görüntüleme kısıtlanmıştır.",
          "color:#1769D2;font-size:12px;font-weight:600;"
        );
      } catch {
        // non-fatal
      }
    }

    const triggerNotice = () => {
      setNoticeVisible(true);
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => setNoticeVisible(false), 3200);
    };

    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault();
      triggerNotice();
      return false;
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      const key = (e.key || "").toUpperCase();
      const hasCtrlOrCmd = e.ctrlKey || e.metaKey;

      const blocked =
        e.key === "F12" ||
        e.keyCode === 123 ||
        (hasCtrlOrCmd && e.shiftKey && (key === "I" || key === "J" || key === "C" || key === "K")) ||
        (e.metaKey && e.altKey && (key === "I" || key === "J" || key === "C" || key === "U")) ||
        (hasCtrlOrCmd && (key === "U" || key === "S"));

      if (blocked) {
        e.preventDefault();
        e.stopPropagation();
        triggerNotice();
        return false;
      }
      return true;
    };

    const handleDragStart = (e: DragEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "IMG" || target.closest("a"))) {
        e.preventDefault();
      }
    };

    window.addEventListener("contextmenu", handleContextMenu, { capture: true });
    window.addEventListener("keydown", handleKeyDown, { capture: true });
    window.addEventListener("dragstart", handleDragStart, { capture: true });

    return () => {
      window.removeEventListener("contextmenu", handleContextMenu, { capture: true });
      window.removeEventListener("keydown", handleKeyDown, { capture: true });
      window.removeEventListener("dragstart", handleDragStart, { capture: true });
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [shieldActive]);

  if (!shieldActive || !noticeVisible) return null;

  const text =
    lang === "tr"
      ? "Güvenlik Politikası: İnceleme (Inspect) ve kaynak görüntüleme ziyaretçilere kapalıdır."
      : lang === "ru"
        ? "Политика безопасности: Инспектирование кода и просмотр исходников отключены."
        : "Security Policy: Developer inspection & source shortcuts are disabled for visitors.";

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-5 left-1/2 -translate-x-1/2 z-[120] px-4 py-2.5 rounded-2xl bg-[#102B50] border border-[#45A5FF]/50 text-white text-xs font-bold shadow-2xl flex items-center gap-2 pointer-events-none"
    >
      <ShieldAlert className="w-4 h-4 text-[#45A5FF] shrink-0" />
      <span>{text}</span>
    </div>
  );
}
