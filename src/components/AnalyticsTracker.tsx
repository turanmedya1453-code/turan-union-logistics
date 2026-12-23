"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

function getOrCreateId(storage: Storage, key: string): string {
  try {
    let val = storage.getItem(key);
    if (!val) {
      val = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
      storage.setItem(key, val);
    }
    return val;
  } catch {
    return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  }
}

function getScreenResolution(): string {
  if (typeof window === "undefined" || !window.screen) return "Unknown";
  return `${window.screen.width}x${window.screen.height}`;
}

function detectServiceSlug(path: string): string | undefined {
  if (path.startsWith("/services/")) return path.replace("/services/", "").split("/")[0] || undefined;
  if (path.startsWith("/trucks-for-sale/")) return "trucks-for-sale";
  if (path.startsWith("/quote")) return "freight-quote";
  if (path.startsWith("/tracking")) return "shipment-tracking";
  if (path.startsWith("/careers")) return "driver-careers";
  return undefined;
}

export default function AnalyticsTracker() {
  const pathname = usePathname();
  const lastSyncAtRef = useRef<number>(Date.now());
  const lastPathRef = useRef<string>("");
  const startedFormsRef = useRef<Set<HTMLFormElement>>(new Set());
  const sessionStartedRef = useRef<boolean>(false);
  const sentCloseRef = useRef<boolean>(false);

  function sendTelemetry(payload: Record<string, unknown>, useBeacon = false) {
    if (typeof window === "undefined") return;
    const visitorId = getOrCreateId(window.localStorage, "tu_vid");
    const sessionId = getOrCreateId(window.sessionStorage, "tu_sid");
    const params = new URLSearchParams(window.location.search);

    const body = JSON.stringify({
      visitorId,
      sessionId,
      referrer: document.referrer || "Direct",
      utmSource: params.get("utm_source") || undefined,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
      screenResolution: getScreenResolution(),
      ...payload,
    });

    if (useBeacon && navigator.sendBeacon) {
      const blob = new Blob([body], { type: "application/json" });
      navigator.sendBeacon("/api/analytics/collect", blob);
      return;
    }

    fetch("/api/analytics/collect", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      keepalive: useBeacon,
    }).catch(() => {});
  }

  function flushDwellDelta(eventType: "heartbeat" | "page_leave" | "session_end", targetPath: string, useBeacon = false) {
    const now = Date.now();
    const delta = Math.max(0, Math.min(300, Math.round((now - lastSyncAtRef.current) / 1000)));
    lastSyncAtRef.current = now;
    sendTelemetry(
      {
        eventType,
        path: targetPath,
        serviceSlug: detectServiceSlug(targetPath),
        durationSec: delta,
      },
      useBeacon
    );
  }

  useEffect(() => {
    if (!pathname || pathname.startsWith("/ops/")) return;

    let storedLastPath = "";
    try {
      storedLastPath = window.sessionStorage.getItem("tu_last_path") || "";
    } catch {
      storedLastPath = "";
    }

    const prevPath = lastPathRef.current || (storedLastPath !== pathname ? storedLastPath : "");
    if (lastPathRef.current && lastPathRef.current !== pathname) {
      flushDwellDelta("page_leave", lastPathRef.current, false);
    }

    lastPathRef.current = pathname;
    try {
      window.sessionStorage.setItem("tu_last_path", pathname);
    } catch {
      // ignore
    }
    lastSyncAtRef.current = Date.now();
    startedFormsRef.current = new Set();
    sentCloseRef.current = false;

    const alreadyBooted =
      sessionStartedRef.current ||
      (typeof window !== "undefined" && window.sessionStorage.getItem("tu_sid_booted") === "1");

    if (!alreadyBooted) {
      sessionStartedRef.current = true;
      try {
        window.sessionStorage.setItem("tu_sid_booted", "1");
      } catch {
        // ignore
      }
      sendTelemetry({
        eventType: "session_start",
        path: pathname,
        serviceSlug: detectServiceSlug(pathname),
      });
    }

    sendTelemetry({
      eventType: "page_view",
      path: pathname,
      fromPath: prevPath || undefined,
      serviceSlug: detectServiceSlug(pathname),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  useEffect(() => {
    if (!pathname || pathname.startsWith("/ops/")) return;

    // 1. Live heartbeat every 12 seconds with exact incremental delta (zero double-counting)
    const hb = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        flushDwellDelta("heartbeat", pathname, false);
      }
    }, 12_000);

    // 2. Click tracking across buttons & links
    const onClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      const actionable = target?.closest('button, a, [role="button"]') as HTMLElement | null;
      if (!actionable) return;
      const label = (actionable.getAttribute("aria-label") || actionable.innerText || "")
        .trim()
        .replace(/\s+/g, " ")
        .slice(0, 80);
      if (!label) return;
      sendTelemetry({
        eventType: "button_click",
        path: pathname,
        elementLabel: label,
        serviceSlug: detectServiceSlug(pathname),
      });
    };

    // 3. Form start & form completion conversion funnel tracking
    const getFormLabel = (form: HTMLFormElement) => {
      const explicit = form.getAttribute("id") || form.getAttribute("aria-label");
      if (explicit) return explicit.slice(0, 60);
      if (pathname.includes("/quote")) return "Quote Calculator";
      if (pathname.includes("/tracking")) return "Tracking Search";
      if (pathname.includes("/careers")) return "Driver Application";
      if (pathname.includes("/trucks-for-sale")) return "Truck Sales Inquiry";
      return `Form (${pathname})`;
    };

    const onFocusIn = (e: FocusEvent) => {
      const el = e.target as HTMLElement | null;
      const form = el?.closest("form") as HTMLFormElement | null;
      if (!form || startedFormsRef.current.has(form)) return;
      startedFormsRef.current.add(form);
      sendTelemetry({
        eventType: "form_start",
        path: pathname,
        elementLabel: getFormLabel(form),
        serviceSlug: detectServiceSlug(pathname),
      });
    };

    const onSubmit = (e: SubmitEvent) => {
      const form = e.target as HTMLFormElement | null;
      if (!form) return;
      sendTelemetry({
        eventType: "form_submit",
        path: pathname,
        elementLabel: getFormLabel(form),
        serviceSlug: detectServiceSlug(pathname),
      });
    };

    // 4. Visibility & Online recovery + Reliable Tab/Browser Close (pagehide + beforeunload)
    const onVisibility = () => {
      if (document.visibilityState === "hidden") {
        flushDwellDelta("page_leave", pathname, true);
      } else if (document.visibilityState === "visible") {
        sentCloseRef.current = false;
        lastSyncAtRef.current = Date.now();
        sendTelemetry({ eventType: "heartbeat", path: pathname, durationSec: 0 });
      }
    };

    const onOnline = () => {
      lastSyncAtRef.current = Date.now();
      sendTelemetry({ eventType: "heartbeat", path: pathname, durationSec: 0 });
    };

    const onSessionClose = () => {
      if (sentCloseRef.current) return;
      sentCloseRef.current = true;
      flushDwellDelta("session_end", pathname, true);
    };

    document.addEventListener("click", onClick);
    document.addEventListener("focusin", onFocusIn);
    document.addEventListener("submit", onSubmit);
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("online", onOnline);
    window.addEventListener("pagehide", onSessionClose);
    window.addEventListener("beforeunload", onSessionClose);

    return () => {
      window.clearInterval(hb);
      document.removeEventListener("click", onClick);
      document.removeEventListener("focusin", onFocusIn);
      document.removeEventListener("submit", onSubmit);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("online", onOnline);
      window.removeEventListener("pagehide", onSessionClose);
      window.removeEventListener("beforeunload", onSessionClose);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  return null;
}
