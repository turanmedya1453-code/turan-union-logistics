"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Package, FileText, Upload, Download, BarChart3, Bell, LogOut, CheckCircle2, Truck, Receipt } from "lucide-react";
import { LanguageSwitcher, useLanguage } from "@/components/LanguageProvider";

interface CustomerPortalData {
  customer: { id: number; company_name: string; account_code: string; primary_contact: string };
  shipments: Array<{ id: number; tracking_number: string; service_type: string; status: string; origin_city: string; origin_state: string; dest_city: string; dest_state: string; current_location: string; estimated_delivery: string; driver_name: string | null; truck_unit: string | null }>;
  quotes: Array<{ id: number; quote_number: string; origin: string; destination: string; service_tier: string; estimated_cost: number; co2_kg: number; status: string }>;
  invoices: Array<{ id: number; invoice_number: string; tracking_number: string | null; amount_usd: number; status: string; due_date: string }>;
  documents: Array<{ id: number; doc_type: string; title: string; file_name: string; uploaded_by: string; created_at: string }>;
  performance: { totalShipments: number; activeCount: number; deliveredCount: number; deliverySuccessRate: number; avgDistanceMiles: number };
  notifications: Array<{ id: string; title: string; detail: string; timestamp: string }>;
}

export default function CustomerPortalView() {
  const router = useRouter();
  const { tr } = useLanguage();
  const [data, setData] = useState<CustomerPortalData | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"overview" | "documents" | "billing">("overview");
  const [docType, setDocType] = useState<"BOL" | "POD" | "Invoice" | "Customs" | "Insurance">("BOL");
  const [docTitle, setDocTitle] = useState("");
  const [docFile, setDocFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadMsg, setUploadMsg] = useState("");

  async function loadPortal() {
    setLoading(true);
    try {
      const res = await fetch("/api/customer/portal");
      if (res.status === 401) {
        router.refresh();
        return;
      }
      setData((await res.json()) as CustomerPortalData);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadPortal();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.refresh();
  }

  async function handleDocumentUpload(e: React.FormEvent) {
    e.preventDefault();
    if (!docFile || !docTitle.trim()) return;
    setUploading(true);
    setUploadMsg("");
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = String(reader.result || "");
      const base64 = dataUrl.includes(",") ? dataUrl.split(",")[1] : dataUrl;
      const res = await fetch("/api/customer/portal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ docType, title: docTitle.trim(), fileName: docFile.name, mimeType: docFile.type || "application/octet-stream", contentBase64: base64 }),
      });
      setUploading(false);
      if (res.ok) {
        setDocTitle("");
        setDocFile(null);
        setUploadMsg("Uploaded.");
        loadPortal();
      }
    };
    reader.readAsDataURL(docFile);
  }

  if (loading || !data) return <div className="min-h-[70vh] flex items-center justify-center text-sm text-[#102B50]">Loading...</div>;

  return (
    <div className="bg-[#F4F8FC] min-h-screen py-10">
      <div className="max-w-7xl mx-auto px-6 space-y-8">
        <div className="enterprise-card rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-[#1769D2]">#{data.customer.account_code} · {tr("Smart Customer Portal")}</div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#102B50] mt-1">{data.customer.company_name}</h1>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <LanguageSwitcher compact />
            <Link href="/quote" className="px-4 py-2.5 rounded-xl bg-[#1769D2] text-white text-xs font-bold">+ {tr("Get a Quote")}</Link>
            <button type="button" onClick={handleLogout} className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white border border-[#D4E4F7] text-xs font-bold text-[#102B50]">
              <LogOut className="w-3.5 h-3.5" /> {tr("Sign Out")}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="enterprise-card rounded-2xl p-5">
            <div className="text-xs font-bold text-[#1769D2] flex items-center justify-between">{tr("Delivery Success Rate")} <BarChart3 className="w-4 h-4" /></div>
            <div className="text-3xl font-extrabold text-[#102B50] mt-2">{data.performance.deliverySuccessRate}%</div>
          </div>
          <div className="enterprise-card rounded-2xl p-5">
            <div className="text-xs font-bold text-[#1769D2] flex items-center justify-between">{tr("Active Orders")} <Truck className="w-4 h-4" /></div>
            <div className="text-3xl font-extrabold text-[#102B50] mt-2">{data.performance.activeCount}</div>
          </div>
          <div className="enterprise-card rounded-2xl p-5">
            <div className="text-xs font-bold text-[#1769D2] flex items-center justify-between">{tr("Completed Deliveries")} <CheckCircle2 className="w-4 h-4" /></div>
            <div className="text-3xl font-extrabold text-[#102B50] mt-2">{data.performance.deliveredCount}</div>
          </div>
          <div className="enterprise-card rounded-2xl p-5">
            <div className="text-xs font-bold text-[#1769D2] flex items-center justify-between">{tr("Avg. Corridor Length")} <Package className="w-4 h-4" /></div>
            <div className="text-3xl font-extrabold text-[#102B50] mt-2">{data.performance.avgDistanceMiles} mi</div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            { id: "overview", label: tr("Active Orders & Performance") },
            { id: "documents", label: `${tr("Digital Document Center")} (${data.documents.length})` },
            { id: "billing", label: `${tr("Invoices")} & ${tr("Quotations")} (${data.quotes.length + data.invoices.length})` },
          ].map((t) => (
            <button key={t.id} type="button" onClick={() => setTab(t.id as typeof tab)} className={`px-4 py-2.5 rounded-xl text-xs font-bold ${tab === t.id ? "bg-[#102B50] text-white" : "bg-white border border-[#E2ECF7] text-[#102B50]"}`}>
              {t.label}
            </button>
          ))}
        </div>

        {tab === "overview" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-8 enterprise-card rounded-2xl p-4 sm:p-6 overflow-x-auto">
              <h2 className="text-lg font-bold text-[#102B50] mb-4">{tr("Shipment History & Active Loads")}</h2>
              <table className="w-full min-w-[600px] text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E2ECF7] text-[#202B38]/65">
                    <th className="pb-3">{tr("Tracking #")}</th>
                    <th className="pb-3">{tr("Lane")}</th>
                    <th className="pb-3">{tr("Status Control")}</th>
                    <th className="pb-3">ETA</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0F5FB]">
                  {data.shipments.map((s) => (
                    <tr key={s.id}>
                      <td className="py-3.5 font-bold text-[#1769D2]">
                        <Link href={`/tracking?number=${s.tracking_number}`} className="hover:underline">{s.tracking_number}</Link>
                      </td>
                      <td className="py-3.5">{s.origin_city}, {s.origin_state} → {s.dest_city}, {s.dest_state}</td>
                      <td className="py-3.5"><span className="px-2.5 py-1 rounded-full bg-[#EAF3FD] text-[#1769D2] font-bold text-[11px]">{tr(s.status)}</span></td>
                      <td className="py-3.5">{s.estimated_delivery}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="lg:col-span-4 enterprise-card rounded-2xl p-6">
              <h2 className="text-lg font-bold text-[#102B50] flex items-center gap-2 mb-4"><Bell className="w-4 h-4 text-[#1769D2]" /> {tr("Live Dispatch Notifications")}</h2>
              <div className="space-y-3">
                {data.notifications.map((n) => (
                  <div key={n.id} className="p-3.5 rounded-xl bg-[#F4F8FC] border border-[#DCE8F5]">
                    <div className="text-xs font-bold text-[#102B50]">{n.title}</div>
                    <div className="text-xs text-[#202B38]/75 mt-1">{n.detail}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === "documents" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 enterprise-card rounded-2xl p-6">
              <h2 className="text-lg font-bold text-[#102B50] mb-4 flex items-center gap-2"><FileText className="w-4 h-4 text-[#1769D2]" /> {tr("Digital Document Center")}</h2>
              <div className="space-y-3">
                {data.documents.map((doc) => (
                  <div key={doc.id} className="p-4 rounded-xl border border-[#E2ECF7] flex items-center justify-between gap-3">
                    <div>
                      <span className="px-2 py-0.5 rounded-md bg-[#F4F8FC] border border-[#DCE8F5] text-[10px] font-bold text-[#1769D2]">{doc.doc_type}</span>
                      <div className="text-sm font-bold text-[#102B50] mt-1">{doc.title}</div>
                    </div>
                    <a href={`/api/customer/documents/${doc.id}`} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#F4F8FC] hover:bg-[#1769D2] text-[#102B50] hover:text-white text-xs font-bold">
                      <Download className="w-3.5 h-3.5" /> {tr("Download")}
                    </a>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-5 enterprise-card rounded-2xl p-6">
              <h3 className="text-base font-bold text-[#102B50] flex items-center gap-2 mb-3"><Upload className="w-4 h-4 text-[#1769D2]" /> {tr("Upload Shipping Document")}</h3>
              <form onSubmit={handleDocumentUpload} className="space-y-4">
                <select value={docType} onChange={(e) => setDocType(e.target.value as typeof docType)} className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#D4E4F7] bg-white">
                  <option value="BOL">BOL</option>
                  <option value="Customs">Customs</option>
                  <option value="POD">POD</option>
                  <option value="Insurance">Insurance</option>
                  <option value="Invoice">Invoice</option>
                </select>
                <input required type="text" value={docTitle} onChange={(e) => setDocTitle(e.target.value)} placeholder="Title" className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#D4E4F7]" />
                <input required type="file" onChange={(e) => setDocFile(e.target.files?.[0] || null)} className="w-full text-xs text-[#202B38]" />
                {uploadMsg && <div className="text-xs font-semibold text-emerald-700">{uploadMsg}</div>}
                <button type="submit" disabled={uploading} className="w-full py-2.5 rounded-xl bg-[#1769D2] text-white text-xs font-bold">
                  {uploading ? "..." : tr("Upload to Document Center")}
                </button>
              </form>
            </div>
          </div>
        )}

        {tab === "billing" && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="enterprise-card rounded-2xl p-6">
              <h2 className="text-lg font-bold text-[#102B50] mb-4 flex items-center gap-2"><Receipt className="w-4 h-4 text-[#1769D2]" /> {tr("Invoices")}</h2>
              <div className="space-y-3">
                {data.invoices.map((inv) => (
                  <div key={inv.id} className="p-4 rounded-xl border border-[#E2ECF7] flex items-center justify-between">
                    <div>
                      <div className="text-sm font-bold text-[#102B50]">{inv.invoice_number}</div>
                      <div className="text-xs text-[#202B38]/65">{inv.due_date}</div>
                    </div>
                    <div className="text-sm font-extrabold text-[#102B50]">${inv.amount_usd.toFixed(2)}</div>
                  </div>
                ))}
              </div>
            </div>
            <div className="enterprise-card rounded-2xl p-6">
              <h2 className="text-lg font-bold text-[#102B50] mb-4">{tr("Saved Freight Quotes")}</h2>
              <div className="space-y-3">
                {data.quotes.map((q) => (
                  <div key={q.id} className="p-4 rounded-xl border border-[#E2ECF7] flex items-center justify-between">
                    <div>
                      <div className="text-sm font-bold text-[#102B50]">{q.quote_number}</div>
                      <div className="text-xs text-[#202B38]/70">{q.origin} → {q.destination}</div>
                    </div>
                    <div className="text-sm font-extrabold text-[#1769D2]">${q.estimated_cost.toFixed(2)}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
