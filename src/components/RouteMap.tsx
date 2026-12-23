"use client";

import React, { useEffect, useState } from "react";
import { MapPin, Navigation, Flag, Radio } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";

interface RouteMapProps {
  originLabel: string;
  destLabel: string;
  currentLocation: string;
  originCoords: [number, number];
  destCoords: [number, number];
  currentCoords: [number, number];
  checkpoints?: Array<{ name: string; etaHourOffset?: number }>;
  dataSource?: string;
}

export default function RouteMap({
  originLabel,
  destLabel,
  currentLocation,
  originCoords,
  destCoords,
  currentCoords,
  checkpoints = [],
  dataSource,
}: RouteMapProps) {
  const { tr } = useLanguage();
  const lats = [originCoords[0], destCoords[0], currentCoords[0]];
  const lngs = [originCoords[1], destCoords[1], currentCoords[1]];
  const minLat = Math.min(...lats) - 2.2;
  const maxLat = Math.max(...lats) + 2.2;
  const minLng = Math.min(...lngs) - 3.5;
  const maxLng = Math.max(...lngs) + 3.5;

  const project = (lat: number, lng: number): [number, number] => {
    const x = 60 + ((lng - minLng) / Math.max(0.5, maxLng - minLng)) * 480;
    const y = 240 - ((lat - minLat) / Math.max(0.5, maxLat - minLat)) * 190;
    return [Math.round(x), Math.round(y)];
  };

  const [ox, oy] = project(originCoords[0], originCoords[1]);
  const [dx, dy] = project(destCoords[0], destCoords[1]);
  const [cx, cy] = project(currentCoords[0], currentCoords[1]);

  const midX = (ox + dx) / 2;
  const midY = (oy + dy) / 2 - 26;

  const ctrlX = (ox + cx) / 2;
  const ctrlY = (oy + cy) / 2 - 14;
  const [truckPos, setTruckPos] = useState<[number, number]>([ox, oy]);
  const [arrived, setArrived] = useState(false);

  useEffect(() => {
    let frameId: number;
    const start = performance.now();
    const duration = 1600;
    setArrived(false);

    const tick = (now: number) => {
      const rawT = Math.min(1, (now - start) / duration);
      const t = 1 - Math.pow(1 - rawT, 4);
      const x = (1 - t) * (1 - t) * ox + 2 * (1 - t) * t * ctrlX + t * t * cx;
      const y = (1 - t) * (1 - t) * oy + 2 * (1 - t) * t * ctrlY + t * t * cy;
      setTruckPos([x, y]);
      if (rawT < 1) {
        frameId = requestAnimationFrame(tick);
      } else {
        setArrived(true);
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [ox, oy, cx, cy, ctrlX, ctrlY]);

  return (
    <div className="bg-white border border-[#E2ECF7] rounded-2xl overflow-hidden shadow-xs">
      <div className="px-4 py-3 bg-[#F4F8FC] border-b border-[#E2ECF7] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-bold text-[#102B50]">
          <Navigation className="w-4 h-4 text-[#1769D2]" />
          {tr("Interactive Route Intelligence Map")}
        </div>
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-white border border-[#D4E4F7] text-[#1769D2]">
          <Radio className="w-3 h-3" />
          {dataSource === "live_eld_api"
            ? tr("Live ELD Telemetry Active")
            : dataSource === "driver_portal"
              ? tr("Driver Portal Verified")
              : tr("Integration-Ready Sample Route")}
        </span>
      </div>

      <div className="relative bg-gradient-to-br from-[#F9FCFF] via-[#F4F8FC] to-[#EAF2FB] p-3">
        <svg viewBox="0 0 600 280" className="w-full h-64 sm:h-72 select-none" role="img" aria-label={`Route from ${originLabel} to ${destLabel}`}>
          <defs>
            <pattern id="routeGrid" width="30" height="30" patternUnits="userSpaceOnUse">
              <path d="M 30 0 L 0 0 0 30" fill="none" stroke="#DCE8F5" strokeWidth="0.7" />
            </pattern>
            <linearGradient id="activeRouteGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#102B50" />
              <stop offset="60%" stopColor="#1769D2" />
              <stop offset="100%" stopColor="#45A5FF" />
            </linearGradient>
          </defs>
          <rect width="600" height="280" fill="url(#routeGrid)" rx="12" />

          <path d={`M ${ox} ${oy} Q ${midX} ${midY} ${dx} ${dy}`} fill="none" stroke="#B6D2F2" strokeWidth="3.5" strokeDasharray="7 6" />
          <path d={`M ${ox} ${oy} Q ${ctrlX} ${ctrlY} ${cx} ${cy}`} fill="none" stroke="url(#activeRouteGrad)" strokeWidth="4.5" strokeLinecap="round" className="animate-route-draw" />

          <circle cx={ox} cy={oy} r="7" fill="#102B50" stroke="#FFFFFF" strokeWidth="2.5" />
          <g transform={`translate(${ox}, ${oy - 14})`}>
            <rect x="-58" y="-22" width="116" height="20" rx="6" fill="#FFFFFF" stroke="#D4E4F7" />
            <text x="0" y="-9" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#102B50">
              {originLabel.slice(0, 18)}
            </text>
          </g>

          <circle cx={dx} cy={dy} r="7" fill="#1769D2" stroke="#FFFFFF" strokeWidth="2.5" />
          <g transform={`translate(${dx}, ${dy + 22})`}>
            <rect x="-58" y="-12" width="116" height="20" rx="6" fill="#FFFFFF" stroke="#D4E4F7" />
            <text x="0" y="1" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#1769D2">
              {destLabel.slice(0, 18)}
            </text>
          </g>

          <g transform={`translate(${truckPos[0]}, ${truckPos[1]})`}>
            <circle cx="0" cy="0" r="18" fill="#45A5FF" opacity={arrived ? 0.28 : 0.16} className={arrived ? "pulse-ring" : ""} />
            <circle cx="0" cy="0" r="11" fill="#1769D2" stroke="#FFFFFF" strokeWidth="2.5" />
            <rect x="-5.5" y="-3.5" width="7" height="5.5" rx="1" fill="#FFFFFF" />
            <rect x="2" y="-2" width="3.5" height="4" rx="0.8" fill="#BCE0FF" />
          </g>
        </svg>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 mt-2">
          <div className="bg-white/95 border border-[#E2ECF7] rounded-xl p-2.5 flex items-start gap-2">
            <MapPin className="w-4 h-4 text-[#102B50] shrink-0 mt-0.5" />
            <div className="min-w-0">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-[#202B38]/60">{tr("Origin")}</div>
              <div className="text-xs font-bold text-[#102B50] truncate">{originLabel}</div>
            </div>
          </div>
          <div className="bg-white/95 border border-[#45A5FF]/50 rounded-xl p-2.5 flex items-start gap-2">
            <Navigation className="w-4 h-4 text-[#1769D2] shrink-0 mt-0.5" />
            <div className="min-w-0">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-[#1769D2]">{tr("Active Waypoint")}</div>
              <div className="text-xs font-bold text-[#102B50] truncate">{currentLocation}</div>
            </div>
          </div>
          <div className="bg-white/95 border border-[#E2ECF7] rounded-xl p-2.5 flex items-start gap-2">
            <Flag className="w-4 h-4 text-[#1769D2] shrink-0 mt-0.5" />
            <div className="min-w-0">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-[#202B38]/60">{tr("Destination")}</div>
              <div className="text-xs font-bold text-[#102B50] truncate">{destLabel}</div>
            </div>
          </div>
        </div>

        {checkpoints.length > 0 && (
          <div className="mt-2.5 bg-white border border-[#E2ECF7] rounded-xl p-3">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#102B50] mb-2">{tr("Corridor Checkpoints")}</div>
            <div className="flex flex-wrap gap-2">
              {checkpoints.map((cp, idx) => (
                <span key={idx} className="inline-flex items-center gap-1.5 text-xs bg-[#F4F8FC] border border-[#E2ECF7] px-2.5 py-1 rounded-lg text-[#202B38]">
                  <span className="w-4 h-4 rounded-full bg-[#1769D2] text-white text-[10px] font-bold flex items-center justify-center">
                    {idx + 1}
                  </span>
                  {cp.name}
                  {typeof cp.etaHourOffset === "number" && (
                    <span className="text-[10px] text-[#1769D2] font-semibold">+{cp.etaHourOffset}h</span>
                  )}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
