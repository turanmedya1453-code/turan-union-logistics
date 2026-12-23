"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Search,
  Package,
  MapPin,
  Clock,
  Truck,
  ShieldAlert,
  CheckCircle2,
  UserCheck,
  Radio,
  Lock,
} from "lucide-react";
import RouteMap from "@/components/RouteMap";
import { ROUTE_CORRIDORS } from "@/lib/pricing";
import { useLanguage } from "@/components/LanguageProvider";
import { FeatureGate } from "@/components/FeatureControlProvider";

const STATUS_STEPS = [
  "Pending",
  "Picked Up",
  "In Transit",
  "At Distribution Center",
  "Out for Delivery",
  "Delivered",
] as const;

interface TrackingResponse {
  shipment: {
    id: number;
    trackingNumber: string;
    serviceType: string;
    status: string;
    originCity: string;
    originState: string;
    originCountry: string;
    originLat: number;
    originLng: number;
    destCity: string;
    destState: string;
    destCountry: string;
    destLat: number;
    destLng: number;
    currentLocation: string;
    currentLat: number;
    currentLng: number;
    weightLbs: number;
    cargoType: string;
    distanceMiles: number;
    estimatedDelivery: string;
    actualDelivery: string | null;
    dataSource: string;
    updatedAt: string;
    authorizedDetails: {
      customerCompany: string | null;
      driverName: string | null;
      driverPhone: string | null;
      truckUnit: string | null;
      truckModel: string | null;
      truckEquipment: string | null;
    } | null;
  };
  events: Array<{
    id: number;
    status: string;
    location: string;
    notes: string;
    created_at: string;
  }>;
  isAuthorizedForCarrierDetails: boolean;
}

interface SampleSummary {
  tracking_number: string;
  service_type: string;
  status: string;
  origin_city: string;
  origin_state: string;
  dest_city: string;
  dest_state: string;
}

function TrackingContent() {
  const { tr, lang } = useLanguage();
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get("number") || "";

  const [query, setQuery] = useState(initialQuery);
  const [data, setData] = useState<TrackingResponse | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [selectedCorridorId, setSelectedCorridorId] = useState(ROUTE_CORRIDORS[0].id);

  async function lookup(num: string) {
    const clean = num.trim();
    if (!clean) return;
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/tracking?number=${encodeURIComponent(clean)}`);
      const json = (await res.json()) as TrackingResponse & { error?: string };
      if (!res.ok) {
        setData(null);
        setError(json.error || "Shipment not found.");
      } else {
        setData(json);
      }
    } catch {
      setError("Failed to query tracking API.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (initialQuery) lookup(initialQuery);
  }, [initialQuery]);

  const activeCorridor = ROUTE_CORRIDORS.find((c) => c.id === selectedCorridorId) || ROUTE_CORRIDORS[0];
  const currentStepIdx = data ? Math.max(0, STATUS_STEPS.indexOf(data.shipment.status as (typeof STATUS_STEPS)[number])) : 0;

  return (
    <div className="bg-white min-h-screen">
      <section className="bg-[#F4F8FC] border-b border-[#E2ECF7] py-12">
        <div className="max-w-7xl mx-auto px-6">
          <div className="max-w-3xl">
            <span className="text-xs font-bold uppercase tracking-[0.16em] text-[#1769D2]">
              {tr("Real-Time Integration-Ready Visibility")}
            </span>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-[#102B50] mt-2">
              {tr("Advanced Shipment Tracking & Route Intelligence")}
            </h1>
            <p className="text-sm text-[#202B38]/75 mt-2 leading-relaxed">
              {lang === "tr"
                ? "Canlı aşamaları, koridor rota telemetrisini ve yetkili taşıyıcı bilgilerini görmek için Turan Union takip numaranızı girin. Gerçek ELD/GPS akışı için kimlik doğrulamalı webhook (/api/integrations/gps-webhook) hazırdır."
                : lang === "ru"
                  ? "Введите трек-номер Turan Union для просмотра этапов, маршрутной телеметрии и данных перевозчика. Система готова к приёму живых данных ELD/GPS через /api/integrations/gps-webhook."
                  : "Enter your Turan Union tracking ID to inspect live milestones, corridor route telemetry, and authorized carrier information. Built with an authenticated Carrier ELD/GPS webhook (/api/integrations/gps-webhook) ready for live hardware integration."}
            </p>
          </div>

          <FeatureGate controlKey="btn_tracking_lookup" className="mt-6 max-w-2xl">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                lookup(query);
              }}
              className="bg-white p-2 rounded-2xl border border-[#D4E4F7] shadow-md flex flex-col sm:flex-row gap-2"
            >
              <div className="flex-1 flex items-center gap-2.5 px-3">
                <Search className="w-4 h-4 text-[#1769D2] shrink-0" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={tr("Enter Tracking ID (e.g. TU-2026-XXXXX)")}
                  className="w-full py-2.5 text-sm text-[#202B38] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="px-6 py-3 rounded-xl bg-[#1769D2] hover:bg-[#102B50] text-white text-sm font-semibold transition-colors disabled:opacity-60"
              >
                {loading ? (lang === "tr" ? "Aranıyor..." : lang === "ru" ? "Поиск..." : "Locating...") : tr("Track Load")}
              </button>
            </form>
          </FeatureGate>
        </div>
      </section>

      <section className="py-12 max-w-7xl mx-auto px-6 space-y-10">
        {!data && !error && !loading && (
          <div className="enterprise-card rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-[#F4F8FC] border border-[#DCE8F5] flex items-center justify-center text-[#1769D2] shrink-0">
                <Radio className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-[#102B50]">
                  {lang === "tr"
                    ? "Gerçek Zamanlı Kargo Takip Sistemi Hazır"
                    : lang === "ru"
                      ? "Система отслеживания грузов готова к работе"
                      : "Live Shipment Tracking Ready"}
                </h2>
                <p className="text-xs sm:text-sm text-[#202B38]/75 mt-1 leading-relaxed">
                  {lang === "tr"
                    ? "Dispeç ekibimiz tarafından size tanımlanan sevkiyat takip numarasını yukarıya girerek rota, kilometre taşı ve ELD/GPS güncellemelerini görüntüleyebilirsiniz. İletişim: +1 571 622 6216."
                    : lang === "ru"
                      ? "Введите номер отслеживания, выданный нашим диспетчером, для просмотра маршрута и статуса доставки. Телефон: +1 571 622 6216."
                      : "Enter the tracking number assigned by our dispatch desk above to view live corridor progress, milestones, and authorized carrier details. Dispatch Desk: +1 571 622 6216."}
                </p>
              </div>
            </div>
          </div>
        )}

        {error && (
          <div className="p-5 rounded-2xl bg-red-50 border border-red-200 text-sm text-red-700 flex items-center gap-3">
            <ShieldAlert className="w-5 h-5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {data && (
          <div className="space-y-8">
            <div className="p-4 rounded-2xl bg-[#F4F8FC] border border-[#CFE1F5] flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 text-xs text-[#102B50]">
                <Radio className="w-4 h-4 text-[#1769D2] shrink-0" />
                <span>
                  <strong>{lang === "tr" ? "Telemetri Kaynağı:" : lang === "ru" ? "Источник телеметрии:" : "Telemetry Source:"}</strong>{" "}
                  {data.shipment.dataSource === "live_eld_api"
                    ? tr("Live ELD Telemetry Active")
                    : data.shipment.dataSource === "driver_portal"
                      ? tr("Driver Portal Verified")
                      : lang === "tr"
                        ? "Entegrasyona Hazır Örnek Kayıt (canlı GPS/ELD API bağlantısı bekleniyor)"
                        : lang === "ru"
                          ? "Тестовая запись (ожидает подключения живого API GPS/ELD)"
                          : "Integration-Ready Sample Record (awaiting live GPS/ELD carrier API connection)"}
                </span>
              </div>
              <span className="text-xs font-semibold text-[#1769D2]">
                {lang === "tr" ? "Son Güncelleme:" : lang === "ru" ? "Обновлено:" : "Last Updated:"} {data.shipment.updatedAt}
              </span>
            </div>

            <div className="enterprise-card rounded-2xl p-6">
              <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-[#1769D2]">
                    {tr(data.shipment.serviceType)}
                  </div>
                  <h2 className="text-2xl font-extrabold text-[#102B50] mt-0.5">
                    #{data.shipment.trackingNumber}
                  </h2>
                </div>
                <span className="px-4 py-1.5 rounded-full text-xs font-bold bg-[#EAF3FD] text-[#1769D2] border border-[#BFE0FF]">
                  {tr(data.shipment.status)}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                {STATUS_STEPS.map((step, idx) => {
                  const completed = idx <= currentStepIdx;
                  const active = idx === currentStepIdx;
                  return (
                    <div
                      key={step}
                      className={`p-3 rounded-xl border text-xs transition-all ${
                        active
                          ? "bg-[#1769D2] text-white border-[#1769D2] shadow-md"
                          : completed
                            ? "bg-[#F4F8FC] text-[#102B50] border-[#B6D2F2]"
                            : "bg-white text-[#202B38]/45 border-[#E2ECF7]"
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-bold">0{idx + 1}</span>
                        {completed && <CheckCircle2 className="w-3.5 h-3.5" />}
                      </div>
                      <div className="font-semibold leading-tight">{tr(step)}</div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 space-y-6">
                <RouteMap
                  originLabel={`${data.shipment.originCity}, ${data.shipment.originState}`}
                  destLabel={`${data.shipment.destCity}, ${data.shipment.destState}`}
                  currentLocation={data.shipment.currentLocation}
                  originCoords={[data.shipment.originLat, data.shipment.originLng]}
                  destCoords={[data.shipment.destLat, data.shipment.destLng]}
                  currentCoords={[data.shipment.currentLat, data.shipment.currentLng]}
                  dataSource={data.shipment.dataSource}
                />

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="enterprise-card rounded-2xl p-4">
                    <div className="text-[11px] font-bold uppercase text-[#1769D2] flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5" /> {tr("Estimated Delivery")}
                    </div>
                    <div className="text-sm font-bold text-[#102B50] mt-1.5">{data.shipment.estimatedDelivery}</div>
                    {data.shipment.actualDelivery && (
                      <div className="text-xs text-emerald-700 font-semibold mt-1">
                        {tr("Delivered")}: {data.shipment.actualDelivery}
                      </div>
                    )}
                  </div>
                  <div className="enterprise-card rounded-2xl p-4">
                    <div className="text-[11px] font-bold uppercase text-[#1769D2] flex items-center gap-1.5">
                      <Package className="w-3.5 h-3.5" /> {tr("Cargo & Weight")}
                    </div>
                    <div className="text-sm font-bold text-[#102B50] mt-1.5">{data.shipment.weightLbs.toLocaleString()} lbs</div>
                    <div className="text-xs text-[#202B38]/70 mt-1 truncate">{data.shipment.cargoType}</div>
                  </div>
                  <div className="enterprise-card rounded-2xl p-4">
                    <div className="text-[11px] font-bold uppercase text-[#1769D2] flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5" /> {tr("Corridor Distance")}
                    </div>
                    <div className="text-sm font-bold text-[#102B50] mt-1.5">{data.shipment.distanceMiles.toLocaleString()} mi</div>
                    <div className="text-xs text-[#202B38]/70 mt-1">
                      {data.shipment.originCountry} → {data.shipment.destCountry}
                    </div>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-5 space-y-6">
                <div className="enterprise-card rounded-2xl p-6">
                  <h3 className="text-base font-bold text-[#102B50] mb-4">{tr("Shipment Progress Timeline")}</h3>
                  <div className="space-y-4">
                    {data.events.map((ev, i) => (
                      <div key={ev.id} className="relative pl-6 pb-4 border-l-2 border-[#DCE8F5] last:border-l-0 last:pb-0">
                        <span
                          className={`absolute -left-[7px] top-0.5 w-3 h-3 rounded-full border-2 border-white ${
                            i === data.events.length - 1 ? "bg-[#1769D2]" : "bg-[#102B50]"
                          }`}
                        />
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-[#102B50]">{tr(ev.status)}</span>
                          <span className="text-[11px] text-[#202B38]/60">{ev.created_at}</span>
                        </div>
                        <div className="text-xs font-semibold text-[#1769D2] mt-0.5">{ev.location}</div>
                        {ev.notes && <div className="text-xs text-[#202B38]/75 mt-1">{ev.notes}</div>}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="enterprise-card rounded-2xl p-6">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-base font-bold text-[#102B50] flex items-center gap-2">
                      <Truck className="w-4 h-4 text-[#1769D2]" />
                      {tr("Driver & Truck Assignment")}
                    </h3>
                    {data.isAuthorizedForCarrierDetails ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full">
                        <UserCheck className="w-3 h-3" /> {tr("Authorized")}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#102B50] bg-[#F4F8FC] px-2.5 py-0.5 rounded-full">
                        <Lock className="w-3 h-3" /> {tr("Protected")}
                      </span>
                    )}
                  </div>

                  {data.shipment.authorizedDetails ? (
                    <div className="space-y-2 text-xs">
                      <div className="flex justify-between py-1.5 border-b border-[#F0F5FB]">
                        <span className="text-[#202B38]/65">{lang === "tr" ? "Atanan Sürücü" : lang === "ru" ? "Назначенный водитель" : "Assigned Driver"}</span>
                        <span className="font-bold text-[#102B50]">{data.shipment.authorizedDetails.driverName || "—"}</span>
                      </div>
                      <div className="flex justify-between py-1.5 border-b border-[#F0F5FB]">
                        <span className="text-[#202B38]/65">{lang === "tr" ? "Çekici Birim #" : lang === "ru" ? "Тягач №" : "Tractor Unit #"}</span>
                        <span className="font-bold text-[#102B50]">{data.shipment.authorizedDetails.truckUnit || "—"}</span>
                      </div>
                      <div className="flex justify-between py-1.5 border-b border-[#F0F5FB]">
                        <span className="text-[#202B38]/65">{lang === "tr" ? "Araç Modeli" : lang === "ru" ? "Модель" : "Vehicle Model"}</span>
                        <span className="font-bold text-[#102B50]">{data.shipment.authorizedDetails.truckModel || "—"}</span>
                      </div>
                      <div className="flex justify-between py-1.5">
                        <span className="text-[#202B38]/65">{lang === "tr" ? "Ekipman" : lang === "ru" ? "Оборудование" : "Equipment"}</span>
                        <span className="font-bold text-[#102B50]">{data.shipment.authorizedDetails.truckEquipment || "—"}</span>
                      </div>
                    </div>
                  ) : (
                    <div className="p-4 rounded-xl bg-[#F4F8FC] border border-[#E2ECF7] text-xs text-[#202B38]/75 leading-relaxed">
                      {lang === "tr"
                        ? "Sürücü kimliği ve araç bilgileri güvenlik nedeniyle kısıtlıdır. Yetkili taşıyıcı detaylarını görmek için Müşteri Portalı üzerinden giriş yapın."
                        : lang === "ru"
                          ? "Данные водителя и тягача защищены. Войдите в Портал клиента как владелец груза, чтобы просмотреть детали."
                          : "Driver identity, phone contact, and tractor unit numbers are restricted for security. Sign in via the Customer Portal as the shipment owner to inspect authorized carrier details."}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="pt-8 border-t border-[#E2ECF7]">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#1769D2]">{tr("Corridor Planning Module")}</span>
              <h2 className="text-2xl font-extrabold text-[#102B50] mt-1">{tr("Interactive Route Intelligence")}</h2>
            </div>
            <select
              value={selectedCorridorId}
              onChange={(e) => setSelectedCorridorId(e.target.value)}
              className="px-4 py-2.5 rounded-xl border border-[#D4E4F7] bg-white text-sm font-semibold text-[#102B50] focus:outline-none focus:border-[#1769D2]"
            >
              {ROUTE_CORRIDORS.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.origin} → {c.destination} ({c.distanceMiles} mi)
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-8">
              <RouteMap
                originLabel={activeCorridor.origin}
                destLabel={activeCorridor.destination}
                currentLocation={activeCorridor.checkpoints[1]?.name || activeCorridor.origin}
                originCoords={activeCorridor.originCoords}
                destCoords={activeCorridor.destCoords}
                currentCoords={activeCorridor.checkpoints[1]?.coords || activeCorridor.originCoords}
                checkpoints={activeCorridor.checkpoints}
                dataSource="sample_integration_ready"
              />
            </div>
            <div className="lg:col-span-4 enterprise-card rounded-2xl p-6 space-y-4">
              <h3 className="text-base font-bold text-[#102B50]">{tr("Corridor Intelligence Brief")}</h3>
              <div className="space-y-2.5 text-xs">
                <div className="flex justify-between py-2 border-b border-[#F0F5FB]">
                  <span className="text-[#202B38]/65">{tr("Total Distance")}</span>
                  <span className="font-bold text-[#102B50]">{activeCorridor.distanceMiles.toLocaleString()} mi</span>
                </div>
                <div className="flex justify-between py-2 border-b border-[#F0F5FB]">
                  <span className="text-[#202B38]/65">{tr("Est. Drive Duration")}</span>
                  <span className="font-bold text-[#102B50]">{activeCorridor.baseHours} h</span>
                </div>
                <div className="flex justify-between py-2 border-b border-[#F0F5FB]">
                  <span className="text-[#202B38]/65">{tr("Checkpoints")}</span>
                  <span className="font-bold text-[#102B50]">{activeCorridor.checkpoints.length}</span>
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-[#F4F8FC] border border-[#E2ECF7] text-xs text-[#202B38]/80">
                <div className="font-bold text-[#102B50] mb-1">{tr("Disruption Feed Status")}</div>
                {activeCorridor.disruptionFeedStatus}
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

export default function TrackingPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-sm text-[#102B50]">Loading...</div>}>
      <TrackingContent />
    </Suspense>
  );
}
