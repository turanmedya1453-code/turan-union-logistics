"use client";

import React, { useEffect, useState } from "react";
import {
  Calculator,
  FileDown,
  Leaf,
  CheckCircle2,
  Sparkles,
  Scale,
  ArrowRight,
  Clock,
} from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import { FeatureGate } from "@/components/FeatureControlProvider";
import EstimatedPriceDisclaimer from "@/components/EstimatedPriceDisclaimer";

interface TierComparison {
  tier: "standard" | "express" | "priority";
  label: string;
  estimatedCost: number;
  linehaulCost: number;
  fuelSurcharge: number;
  equipmentSurcharge: number;
  transitDays: string;
  co2Kg: number;
  optimizedCo2Kg: number;
}

interface CalcResult {
  selected: TierComparison;
  comparisons: TierComparison[];
  co2Breakdown: {
    standardCo2Kg: number;
    optimizedCo2Kg: number;
    savingsKg: number;
    savingsPct: number;
    treesEquivalent: number;
    recommendations: string[];
  };
  savedQuoteNumber?: string | null;
}

export default function QuotePage() {
  const { tr, lang } = useLanguage();
  const [origin, setOrigin] = useState("Chicago, IL");
  const [destination, setDestination] = useState("Dallas, TX");
  const [distanceMiles, setDistanceMiles] = useState(967);
  const [weightLbs, setWeightLbs] = useState(32000);
  const [dimensions, setDimensions] = useState("48x40x60 in (16 pallets)");
  const [equipmentType, setEquipmentType] = useState<"dry_van" | "reefer" | "flatbed" | "ltl_pallet" | "sprinter">("dry_van");
  const [cargoType, setCargoType] = useState<"general" | "refrigerated" | "hazmat" | "high_value" | "oversized">("general");
  const [urgency, setUrgency] = useState<"standard" | "express" | "priority">("standard");

  const [contactName, setContactName] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [contactCompany, setContactCompany] = useState("");

  const [result, setResult] = useState<CalcResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function runCalculation(saveQuote = false) {
    setLoading(true);
    setError("");
    setMessage("");
    try {
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (saveQuote) {
        headers["Idempotency-Key"] =
          typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
            ? crypto.randomUUID()
            : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
      }
      const res = await fetch("/api/quotes/calculate", {
        method: "POST",
        headers,
        body: JSON.stringify({
          origin,
          destination,
          distanceMiles: Number(distanceMiles),
          weightLbs: Number(weightLbs),
          dimensions,
          equipmentType,
          cargoType,
          urgency,
          saveQuote,
          contactName,
          contactEmail,
          contactPhone,
          contactCompany,
          sourcePage: typeof window !== "undefined" ? window.location.pathname : "/quote",
        }),
      });
      const data = (await res.json()) as CalcResult & { error?: string };
      if (!res.ok) {
        setError(data.error || "Unable to calculate quote.");
      } else {
        setResult(data);
        if (data.savedQuoteNumber) {
          setMessage(`#${data.savedQuoteNumber}`);
        }
      }
    } catch {
      setError("Network error calculating freight quote.");
    } finally {
      setLoading(false);
    }
  }

  async function downloadPdf() {
    setPdfLoading(true);
    try {
      const res = await fetch("/api/quotes/pdf", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          quoteNumber: result?.savedQuoteNumber || undefined,
          contactName: contactName || "Enterprise Shipper",
          contactEmail: contactEmail || "Turanunion.logisticsinc@gmail.com",
          contactCompany: contactCompany || "Prospective Client",
          origin,
          destination,
          distanceMiles: Number(distanceMiles),
          weightLbs: Number(weightLbs),
          dimensions,
          equipmentType,
          cargoType,
          urgency,
        }),
      });
      if (!res.ok) throw new Error("PDF error");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `Turan-Union-Quote-${result?.savedQuoteNumber || "Draft"}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch {
      setError("Could not generate PDF quotation.");
    } finally {
      setPdfLoading(false);
    }
  }

  useEffect(() => {
    runCalculation(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="bg-white min-h-screen">
      <section className="bg-[#F4F8FC] border-b border-[#E2ECF7] py-12">
        <div className="max-w-7xl mx-auto px-6">
          <span className="text-xs font-bold uppercase tracking-[0.16em] text-[#1769D2]">
            {tr("Smart Pricing & Sustainability Engine")}
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-[#102B50] mt-2">
            {tr("Smart Freight Cost Calculator & PDF Quote Generator")}
          </h1>
        </div>
      </section>

      <section className="py-12 max-w-7xl mx-auto px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 enterprise-card rounded-2xl p-6 sm:p-8 space-y-6">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#F4F8FC] border border-[#DCE8F5] flex items-center justify-center text-[#1769D2]">
                <Calculator className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-[#102B50]">{tr("Shipment Specifications")}</h2>
                <p className="text-xs text-[#202B38]/65">{tr("Uses live configurable tariff rules from our database")}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#102B50] mb-1.5">{tr("Pickup Location")}</label>
                <input type="text" value={origin} onChange={(e) => setOrigin(e.target.value)} className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#D4E4F7]" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#102B50] mb-1.5">{tr("Destination")}</label>
                <input type="text" value={destination} onChange={(e) => setDestination(e.target.value)} className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#D4E4F7]" />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#102B50] mb-1.5">{tr("Distance (Miles)")}</label>
                <input type="number" min={50} max={10000} value={distanceMiles} onChange={(e) => setDistanceMiles(Number(e.target.value))} className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#D4E4F7]" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#102B50] mb-1.5">{tr("Weight (lbs)")}</label>
                <input type="number" min={100} max={48000} value={weightLbs} onChange={(e) => setWeightLbs(Number(e.target.value))} className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#D4E4F7]" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#102B50] mb-1.5">{tr("Dimensions / Pallets")}</label>
                <input type="text" value={dimensions} onChange={(e) => setDimensions(e.target.value)} className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#D4E4F7]" />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#102B50] mb-1.5">{tr("Equipment Type")}</label>
                <select value={equipmentType} onChange={(e) => setEquipmentType(e.target.value as typeof equipmentType)} className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#D4E4F7] bg-white">
                  <option value="dry_van">53&apos; Dry Van (FTL)</option>
                  <option value="reefer">53&apos; Refrigerated Reefer</option>
                  <option value="flatbed">48&apos;/53&apos; Flatbed</option>
                  <option value="ltl_pallet">LTL Consolidated Pallet</option>
                  <option value="sprinter">Expedited Cargo Sprinter</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#102B50] mb-1.5">{tr("Cargo Classification")}</label>
                <select value={cargoType} onChange={(e) => setCargoType(e.target.value as typeof cargoType)} className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#D4E4F7] bg-white">
                  <option value="general">{lang === "tr" ? "Genel Ticari Yük" : lang === "ru" ? "Обычный коммерческий груз" : "General Commercial Freight"}</option>
                  <option value="refrigerated">{lang === "tr" ? "Isı Kontrollü / Soğuk Zincir" : lang === "ru" ? "Холодовая цепь / Рефрижератор" : "Temperature-Controlled / Cold Chain"}</option>
                  <option value="high_value">{lang === "tr" ? "Yüksek Değerli / Hassas" : lang === "ru" ? "Высокоценный груз" : "High-Value / Precision Electronics"}</option>
                  <option value="oversized">{lang === "tr" ? "Makine / Gabari Dışı" : lang === "ru" ? "Негабарит / Оборудование" : "Machinery / Oversized"}</option>
                  <option value="hazmat">{lang === "tr" ? "Tehlikeli Madde (Hazmat)" : lang === "ru" ? "Опасный груз (Hazmat)" : "Regulated Hazmat"}</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#102B50] mb-2">{tr("Delivery Urgency Tier")}</label>
              <div className="grid grid-cols-3 gap-2.5">
                {(["standard", "express", "priority"] as const).map((tier) => (
                  <button
                    key={tier}
                    type="button"
                    onClick={() => setUrgency(tier)}
                    className={`py-2.5 px-3 rounded-xl text-xs font-bold capitalize border transition-all ${
                      urgency === tier ? "bg-[#1769D2] text-white border-[#1769D2] shadow-sm" : "bg-[#F4F8FC] text-[#102B50] border-[#DCE8F5]"
                    }`}
                  >
                    {tier}
                  </button>
                ))}
              </div>
            </div>

            <FeatureGate controlKey="btn_smart_calculator">
              <button
                type="button"
                onClick={() => runCalculation(false)}
                disabled={loading}
                className="w-full py-3 rounded-xl bg-[#102B50] hover:bg-[#1769D2] text-white text-sm font-bold transition-colors"
              >
                {loading ? "..." : tr("Update Instant Estimate & Tier Comparison")}
              </button>
            </FeatureGate>

            <div className="pt-5 border-t border-[#E2ECF7] space-y-4">
              <h3 className="text-sm font-bold text-[#102B50]">{tr("Submit Formal Quotation & Export Branded PDF")}</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <input type="text" value={contactName} onChange={(e) => setContactName(e.target.value)} placeholder={lang === "tr" ? "Ad Soyad *" : lang === "ru" ? "Имя *" : "Your Full Name *"} className="px-3.5 py-2.5 text-xs rounded-xl border border-[#D4E4F7]" />
                <input type="email" value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} placeholder={lang === "tr" ? "İş E-postası *" : lang === "ru" ? "E-mail *" : "Work Email *"} className="px-3.5 py-2.5 text-xs rounded-xl border border-[#D4E4F7]" />
                <input type="tel" value={contactPhone} onChange={(e) => setContactPhone(e.target.value)} placeholder={lang === "tr" ? "Telefon" : lang === "ru" ? "Телефон" : "Phone Number"} className="px-3.5 py-2.5 text-xs rounded-xl border border-[#D4E4F7]" />
                <input type="text" value={contactCompany} onChange={(e) => setContactCompany(e.target.value)} placeholder={lang === "tr" ? "Şirket Adı" : lang === "ru" ? "Компания" : "Company Name"} className="px-3.5 py-2.5 text-xs rounded-xl border border-[#D4E4F7]" />
              </div>

              {error && <div className="text-xs text-red-600 font-medium">{error}</div>}
              {message && (
                <div className="p-3 rounded-xl bg-[#F4F8FC] border border-[#1769D2]/30 text-xs font-semibold text-[#102B50] flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#1769D2]" />
                  {lang === "tr" ? `Teklif ${message} dispeç sistemine kaydedildi.` : lang === "ru" ? `Расчёт ${message} сохранён.` : `Quotation ${message} saved to dispatch pipeline.`}
                </div>
              )}

              <FeatureGate controlKey="btn_smart_calculator">
                <div className="flex flex-wrap gap-3">
                  <button type="button" onClick={() => runCalculation(true)} disabled={loading} className="inline-flex items-center gap-2 px-5 py-3 rounded-xl blue-accent-gradient text-white text-xs font-bold shadow-sm hover:opacity-95">
                    {tr("Save & Submit Quote Request")} <ArrowRight className="w-4 h-4" />
                  </button>
                  <button type="button" onClick={downloadPdf} disabled={pdfLoading} className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white border border-[#1769D2] text-[#1769D2] hover:bg-[#F4F8FC] text-xs font-bold transition-colors">
                    <FileDown className="w-4 h-4" />
                    {pdfLoading ? "PDF..." : tr("Download PDF Quotation")}
                  </button>
                </div>
              </FeatureGate>
            </div>
          </div>

          <div className="lg:col-span-5 space-y-6">
            {result && (
              <>
                <div className="rounded-2xl blue-accent-gradient p-6 text-white shadow-lg">
                  <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-white/80">
                    <span>{result.selected.label}</span>
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <div className="text-4xl font-extrabold mt-2">
                    ${result.selected.estimatedCost.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </div>
                  <div className="mt-2 flex items-center gap-2 text-xs text-white/90">
                    <Clock className="w-3.5 h-3.5" />
                    <strong>{result.selected.transitDays}</strong>
                  </div>
                  <div className="mt-4 pt-4 border-t border-white/20 grid grid-cols-3 gap-2 text-xs">
                    <div>
                      <div className="text-white/70">Linehaul</div>
                      <div className="font-bold">${result.selected.linehaulCost.toFixed(0)}</div>
                    </div>
                    <div>
                      <div className="text-white/70">Fuel</div>
                      <div className="font-bold">${result.selected.fuelSurcharge.toFixed(0)}</div>
                    </div>
                    <div>
                      <div className="text-white/70">Spec/Equip</div>
                      <div className="font-bold">${result.selected.equipmentSurcharge.toFixed(0)}</div>
                    </div>
                  </div>
                </div>

                <EstimatedPriceDisclaimer />

                <div className="enterprise-card rounded-2xl p-6">
                  <div className="flex items-center gap-2 mb-4">
                    <Scale className="w-4 h-4 text-[#1769D2]" />
                    <h3 className="text-base font-bold text-[#102B50]">{tr("Shipment Tier Comparison")}</h3>
                  </div>
                  <div className="space-y-3">
                    {result.comparisons.map((c) => (
                      <button
                        key={c.tier}
                        type="button"
                        onClick={() => setUrgency(c.tier)}
                        className={`w-full text-left p-4 rounded-xl border transition-all ${
                          urgency === c.tier ? "bg-[#F4F8FC] border-[#1769D2]" : "bg-white border-[#E2ECF7] hover:border-[#B6D2F2]"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-bold text-[#102B50]">{c.label}</span>
                          <span className="text-base font-extrabold text-[#1769D2]">
                            ${c.estimatedCost.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-xs text-[#202B38]/70 mt-1">
                          <span>{c.transitDays}</span>
                          <span>{c.co2Kg} kg CO₂</span>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                <div id="carbon" className="enterprise-card rounded-2xl p-6">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <Leaf className="w-4 h-4 text-emerald-600" />
                      <h3 className="text-base font-bold text-[#102B50]">{tr("Carbon Footprint Calculator")}</h3>
                    </div>
                    <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                      {tr("EPA SmartWay Factor")}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-3 my-4">
                    <div className="p-3.5 rounded-xl bg-[#F4F8FC] border border-[#E2ECF7]">
                      <div className="text-[11px] text-[#202B38]/65">{tr("Standard Freight CO₂")}</div>
                      <div className="text-xl font-extrabold text-[#102B50] mt-0.5">{result.co2Breakdown.standardCo2Kg} kg</div>
                    </div>
                    <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200">
                      <div className="text-[11px] text-emerald-800">{tr("Eco-Optimized Route")}</div>
                      <div className="text-xl font-extrabold text-emerald-700 mt-0.5">{result.co2Breakdown.optimizedCo2Kg} kg</div>
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
