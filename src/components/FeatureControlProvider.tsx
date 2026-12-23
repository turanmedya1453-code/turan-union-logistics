"use client";

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { Wrench, Lock } from "lucide-react";
import {
  DEFAULT_FEATURE_CONTROLS,
  DEFAULT_MAINTENANCE_MESSAGE,
  type FeatureControlItem,
} from "@/lib/feature-controls-defaults";

interface FeatureControlContextValue {
  controlsMap: Record<string, FeatureControlItem>;
  controlsList: FeatureControlItem[];
  isEnabled: (controlKey: string | null | undefined) => boolean;
  getControl: (controlKey: string | null | undefined) => FeatureControlItem | null;
  refreshControls: () => Promise<void>;
  broadcastControls: (nextList?: FeatureControlItem[]) => void;
}

const DEFAULT_LIST: FeatureControlItem[] = DEFAULT_FEATURE_CONTROLS.map((c) => ({
  ...c,
  is_enabled: c.default_enabled !== false,
  maintenance_message: c.default_maintenance_message || DEFAULT_MAINTENANCE_MESSAGE,
  updated_by: null,
  updated_at: "",
}));

const DEFAULT_MAP: Record<string, FeatureControlItem> = Object.fromEntries(
  DEFAULT_LIST.map((c) => [c.control_key, c])
);

const FeatureControlContext = createContext<FeatureControlContextValue>({
  controlsMap: DEFAULT_MAP,
  controlsList: DEFAULT_LIST,
  isEnabled: () => true,
  getControl: () => null,
  refreshControls: async () => {},
  broadcastControls: () => {},
});

const CHANNEL_NAME = "turan_feature_controls_v1";

export function FeatureControlProvider({ children }: { children: React.ReactNode }) {
  const [controlsList, setControlsList] = useState<FeatureControlItem[]>(DEFAULT_LIST);
  const [controlsMap, setControlsMap] = useState<Record<string, FeatureControlItem>>(DEFAULT_MAP);
  const channelRef = useRef<BroadcastChannel | null>(null);

  const applyList = useCallback((list: FeatureControlItem[]) => {
    setControlsList(list);
    const nextMap: Record<string, FeatureControlItem> = { ...DEFAULT_MAP };
    for (const item of list) {
      nextMap[item.control_key] = item;
    }
    setControlsMap(nextMap);
  }, []);

  const refreshControls = useCallback(async () => {
    try {
      const res = await fetch("/api/feature-controls", { cache: "no-store" });
      if (!res.ok) return;
      const json = (await res.json()) as { controls?: FeatureControlItem[] };
      if (Array.isArray(json.controls) && json.controls.length > 0) {
        applyList(json.controls);
      }
    } catch {
      // keep last known state on transient network drop
    }
  }, [applyList]);

  const broadcastControls = useCallback(
    (nextList?: FeatureControlItem[]) => {
      if (nextList && nextList.length > 0) {
        applyList(nextList);
      }
      if (channelRef.current) {
        try {
          channelRef.current.postMessage({ type: "refresh", controls: nextList || null, ts: Date.now() });
        } catch {
          // ignore
        }
      }
    },
    [applyList]
  );

  useEffect(() => {
    refreshControls();

    if (typeof window !== "undefined" && "BroadcastChannel" in window) {
      try {
        const ch = new BroadcastChannel(CHANNEL_NAME);
        channelRef.current = ch;
        ch.onmessage = (ev) => {
          if (ev?.data?.controls && Array.isArray(ev.data.controls)) {
            applyList(ev.data.controls as FeatureControlItem[]);
          } else {
            refreshControls();
          }
        };
      } catch {
        // unsupported
      }
    }

    const interval = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        refreshControls();
      }
    }, 2500);

    const onVisible = () => {
      if (document.visibilityState === "visible") refreshControls();
    };
    window.addEventListener("focus", refreshControls);
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", refreshControls);
      document.removeEventListener("visibilitychange", onVisible);
      if (channelRef.current) {
        channelRef.current.close();
        channelRef.current = null;
      }
    };
  }, [applyList, refreshControls]);

  const getControl = useCallback(
    (controlKey: string | null | undefined) => {
      if (!controlKey) return null;
      return controlsMap[controlKey] || null;
    },
    [controlsMap]
  );

  const isEnabled = useCallback(
    (controlKey: string | null | undefined) => {
      if (!controlKey) return true;
      const item = controlsMap[controlKey];
      return item ? item.is_enabled : true;
    },
    [controlsMap]
  );

  return (
    <FeatureControlContext.Provider
      value={{
        controlsMap,
        controlsList,
        isEnabled,
        getControl,
        refreshControls,
        broadcastControls,
      }}
    >
      {children}
    </FeatureControlContext.Provider>
  );
}

export function useFeatureControls() {
  return useContext(FeatureControlContext);
}

interface FeatureGateProps {
  controlKey: string;
  children: React.ReactNode;
  variant?: "inline" | "card" | "compact";
  className?: string;
}

export function FeatureGate({ controlKey, children, variant = "inline", className = "" }: FeatureGateProps) {
  const { getControl } = useFeatureControls();
  const ctrl = getControl(controlKey);

  if (!ctrl || ctrl.is_enabled) {
    return <>{children}</>;
  }

  const msg = ctrl.maintenance_message || DEFAULT_MAINTENANCE_MESSAGE;

  if (variant === "compact") {
    return (
      <div
        className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-amber-50/95 border border-amber-200 text-amber-900 text-xs font-semibold select-none cursor-not-allowed ${className}`}
        title={msg}
        aria-disabled="true"
      >
        <Lock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
        <span>{msg}</span>
      </div>
    );
  }

  if (variant === "card") {
    return (
      <div
        className={`rounded-2xl p-6 bg-[#F4F8FC] border border-amber-200/90 text-center flex flex-col items-center justify-center gap-3 select-none ${className}`}
        aria-disabled="true"
      >
        <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-600">
          <Wrench className="w-5 h-5" />
        </div>
        <div className="text-xs font-extrabold uppercase tracking-wider text-[#102B50]">{ctrl.label}</div>
        <p className="text-xs sm:text-sm font-semibold text-amber-900 max-w-md leading-relaxed">{msg}</p>
      </div>
    );
  }

  return (
    <div
      className={`rounded-2xl px-4 py-3 bg-amber-50/90 border border-amber-200 text-amber-900 text-xs font-semibold flex items-center gap-2.5 select-none shadow-xs ${className}`}
      aria-disabled="true"
    >
      <Wrench className="w-4 h-4 text-amber-600 shrink-0" />
      <span>{msg}</span>
    </div>
  );
}
