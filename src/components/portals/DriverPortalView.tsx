"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Truck, MapPin, Camera, PenTool, AlertTriangle, CheckCircle2, LogOut, Navigation, Eraser } from "lucide-react";
import { LanguageSwitcher, useLanguage } from "@/components/LanguageProvider";

interface DriverData {
  driver: { id: number; license_number: string; unit_number: string | null; location_consent: number; location_lat: number | null; location_lng: number | null };
  deliveries: Array<{ id: number; tracking_number: string; customer_company: string | null; status: string; origin_city: string; origin_state: string; dest_city: string; dest_state: string; current_location: string; weight_lbs: number; estimated_delivery: string }>;
}

export default function DriverPortalView() {
  const router = useRouter();
  const { tr } = useLanguage();
  const [data, setData] = useState<DriverData | null>(null);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState("");
  const [nextStatus, setNextStatus] = useState("In Transit");
  const [currentLoc, setCurrentLoc] = useState("");
  const [statusNotes, setStatusNotes] = useState("");
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [drawing, setDrawing] = useState(false);
  const [recipientName, setRecipientName] = useState("");
  const [photoDataUrl, setPhotoDataUrl] = useState<string | null>(null);
  const [podNotes, setPodNotes] = useState("");
  const [issueText, setIssueText] = useState("");

  async function loadDriverData() {
    setLoading(true);
    const res = await fetch("/api/driver/portal");
    if (res.status === 401) {
      router.refresh();
      return;
    }
    const json = (await res.json()) as DriverData;
    setData(json);
    if (json.deliveries.length > 0 && !selectedId) {
      setSelectedId(json.deliveries[0].id);
      setCurrentLoc(json.deliveries[0].current_location);
      setNextStatus(json.deliveries[0].status === "Pending" ? "Picked Up" : json.deliveries[0].status);
    }
    setLoading(false);
  }

  useEffect(() => {
    loadDriverData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const activeLoad = data?.deliveries.find((d) => d.id === selectedId) || data?.deliveries[0] || null;

  function getCanvasPos(e: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return { x: ((e.clientX - rect.left) / rect.width) * canvas.width, y: ((e.clientY - rect.top) / rect.height) * canvas.height };
  }

  function startDraw(e: React.PointerEvent<HTMLCanvasElement>) {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    const { x, y } = getCanvasPos(e);
    ctx.strokeStyle = "#102B50";
    ctx.lineWidth = 2.5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x, y);
    setDrawing(true);
  }

  function moveDraw(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!drawing) return;
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    const { x, y } = getCanvasPos(e);
    ctx.lineTo(x, y);
    ctx.stroke();
  }

  function clearSignature() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.getContext("2d")?.clearRect(0, 0, canvas.width, canvas.height);
  }

  async function submitStatusUpdate(e: React.FormEvent) {
    e.preventDefault();
    if (!activeLoad) return;
    const res = await fetch("/api/driver/portal", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "update_status", shipmentId: activeLoad.id, status: nextStatus, location: currentLoc || activeLoad.current_location, notes: statusNotes }),
    });
    if (res.ok) {
      setFeedback(`${activeLoad.tracking_number} → ${nextStatus}`);
      setStatusNotes("");
      loadDriverData();
    }
  }

  async function submitPod(e: React.FormEvent) {
    e.preventDefault();
    if (!activeLoad || !canvasRef.current || !recipientName.trim()) return;
    const signatureDataUrl = canvasRef.current.toDataURL("image/png");
    const res = await fetch("/api/driver/portal", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "submit_pod", shipmentId: activeLoad.id, recipientName, signatureDataUrl, photoDataUrl, notes: podNotes }),
    });
    if (res.ok) {
      setFeedback(`POD archived: ${activeLoad.tracking_number}`);
      setRecipientName("");
      setPhotoDataUrl(null);
      setPodNotes("");
      clearSignature();
      loadDriverData();
    }
  }

  async function submitIssue(e: React.FormEvent) {
    e.preventDefault();
    if (!activeLoad || !issueText.trim()) return;
    const res = await fetch("/api/driver/portal", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "report_issue", shipmentId: activeLoad.id, issueText, location: currentLoc || activeLoad.current_location }),
    });
    if (res.ok) {
      setFeedback(`Exception logged: ${activeLoad.tracking_number}`);
      setIssueText("");
      loadDriverData();
    }
  }

  function requestLocationShare() {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(async (pos) => {
      const res = await fetch("/api/driver/portal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "share_location", locationConsent: true, lat: pos.coords.latitude, lng: pos.coords.longitude }),
      });
      if (res.ok) {
        setFeedback("GPS updated.");
        loadDriverData();
      }
    });
  }

  async function revokeLocationShare() {
    await fetch("/api/driver/portal", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "revoke_location" }) });
    setFeedback("GPS paused.");
    loadDriverData();
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.refresh();
  }

  if (loading || !data) return <div className="min-h-[70vh] flex items-center justify-center text-sm text-[#102B50]">Loading...</div>;

  return (
    <div className="bg-[#F4F8FC] min-h-screen py-6 px-4 sm:px-6">
      <div className="max-w-3xl mx-auto space-y-5">
        <div className="enterprise-card rounded-2xl p-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#1769D2]">{data.driver.unit_number || "Unit"} · {data.driver.license_number}</div>
            <h1 className="text-xl font-extrabold text-[#102B50]">{tr("Driver Dispatch Console")}</h1>
          </div>
          <div className="flex items-center gap-2">
            <LanguageSwitcher compact />
            <button type="button" onClick={logout} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-[#D4E4F7] text-xs font-bold text-[#102B50]">
              <LogOut className="w-3.5 h-3.5" /> {tr("Sign Out")}
            </button>
          </div>
        </div>

        {feedback && (
          <div className="p-3.5 rounded-xl bg-white border border-[#1769D2]/40 text-xs font-semibold text-[#102B50] flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#1769D2] shrink-0" /> {feedback}
          </div>
        )}

        <div className="enterprise-card rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="text-xs font-bold text-[#102B50] flex items-center gap-1.5"><Navigation className="w-4 h-4 text-[#1769D2]" /> {tr("Permission-Gated GPS Location Sharing")}</div>
            <p className="text-[11px] text-[#202B38]/70 mt-1">
              {data.driver.location_consent === 1 ? `${data.driver.location_lat?.toFixed(4)}, ${data.driver.location_lng?.toFixed(4)}` : "Paused"}
            </p>
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={requestLocationShare} className="px-4 py-2 rounded-xl bg-[#1769D2] text-white text-xs font-bold">{tr("Share GPS Ping")}</button>
            {data.driver.location_consent === 1 && (
              <button type="button" onClick={revokeLocationShare} className="px-3.5 py-2 rounded-xl border border-[#D4E4F7] bg-white text-xs font-bold text-[#102B50]">{tr("Pause")}</button>
            )}
          </div>
        </div>

        <div className="enterprise-card rounded-2xl p-5">
          <h2 className="text-sm font-bold text-[#102B50] mb-3 flex items-center gap-2"><Truck className="w-4 h-4 text-[#1769D2]" /> ({data.deliveries.length})</h2>
          <div className="space-y-2.5">
            {data.deliveries.map((load) => (
              <button key={load.id} type="button" onClick={() => { setSelectedId(load.id); setCurrentLoc(load.current_location); }} className={`w-full text-left p-4 rounded-xl border ${activeLoad?.id === load.id ? "bg-[#F4F8FC] border-[#1769D2]" : "bg-white border-[#E2ECF7]"}`}>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-extrabold text-[#102B50]">{load.tracking_number}</span>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#EAF3FD] text-[#1769D2] text-[11px] font-bold">{tr(load.status)}</span>
                </div>
                <div className="text-xs font-semibold text-[#102B50] mt-1">{load.origin_city}, {load.origin_state} → {load.dest_city}, {load.dest_state}</div>
              </button>
            ))}
          </div>
        </div>

        {activeLoad && (
          <>
            <form onSubmit={submitStatusUpdate} className="enterprise-card rounded-2xl p-5 space-y-3">
              <h3 className="text-sm font-bold text-[#102B50] flex items-center gap-2"><MapPin className="w-4 h-4 text-[#1769D2]" /> #{activeLoad.tracking_number}</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <select value={nextStatus} onChange={(e) => setNextStatus(e.target.value)} className="px-3.5 py-2.5 text-sm rounded-xl border border-[#D4E4F7] bg-white">
                  {["Picked Up", "In Transit", "At Distribution Center", "Out for Delivery", "Delivered"].map((st) => (
                    <option key={st} value={st}>{tr(st)}</option>
                  ))}
                </select>
                <input required type="text" value={currentLoc} onChange={(e) => setCurrentLoc(e.target.value)} className="px-3.5 py-2.5 text-sm rounded-xl border border-[#D4E4F7]" />
              </div>
              <input type="text" value={statusNotes} onChange={(e) => setStatusNotes(e.target.value)} placeholder="Notes" className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#D4E4F7]" />
              <button type="submit" className="w-full py-3 rounded-xl bg-[#102B50] text-white text-xs font-bold">{tr("Save Status Checkpoint")}</button>
            </form>

            <form onSubmit={submitPod} className="enterprise-card rounded-2xl p-5 space-y-4">
              <h3 className="text-sm font-bold text-[#102B50] flex items-center gap-2"><PenTool className="w-4 h-4 text-[#1769D2]" /> {tr("Digital Delivery Signature & Photo POD")}</h3>
              <input required type="text" value={recipientName} onChange={(e) => setRecipientName(e.target.value)} placeholder="Recipient Full Name *" className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#D4E4F7]" />
              <div>
                <div className="flex items-center justify-between text-xs font-semibold text-[#102B50] mb-1.5">
                  <span>Signature *</span>
                  <button type="button" onClick={clearSignature} className="inline-flex items-center gap-1 text-[#1769D2]"><Eraser className="w-3.5 h-3.5" /> Clear</button>
                </div>
                <canvas ref={canvasRef} width={520} height={160} onPointerDown={startDraw} onPointerMove={moveDraw} onPointerUp={() => setDrawing(false)} onPointerLeave={() => setDrawing(false)} className="w-full h-40 bg-[#F9FCFF] border border-dashed border-[#9AC4F0] rounded-xl touch-none cursor-crosshair" />
              </div>
              <div className="flex items-center gap-2 text-xs font-semibold text-[#102B50]"><Camera className="w-3.5 h-3.5 text-[#1769D2]" /><input type="file" accept="image/*" capture="environment" onChange={(e) => { const file = e.target.files?.[0]; if (!file) return; const reader = new FileReader(); reader.onload = () => setPhotoDataUrl(String(reader.result || "")); reader.readAsDataURL(file); }} /></div>
              <input type="text" value={podNotes} onChange={(e) => setPodNotes(e.target.value)} placeholder="POD Notes" className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#D4E4F7]" />
              <button type="submit" className="w-full py-3 rounded-xl blue-accent-gradient text-white text-xs font-bold">{tr("Submit Signed Proof of Delivery")}</button>
            </form>

            <form onSubmit={submitIssue} className="enterprise-card rounded-2xl p-5 space-y-3">
              <h3 className="text-sm font-bold text-[#102B50] flex items-center gap-2"><AlertTriangle className="w-4 h-4 text-amber-600" /> {tr("Report Delay or Corridor Issue")}</h3>
              <textarea required rows={2} value={issueText} onChange={(e) => setIssueText(e.target.value)} className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#D4E4F7]" />
              <button type="submit" className="px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold">{tr("Send Exception Alert to Dispatch")}</button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
