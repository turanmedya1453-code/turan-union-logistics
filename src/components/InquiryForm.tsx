"use client";

import React, { useState } from "react";
import { Send, CheckCircle2, AlertCircle } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import { FeatureGate } from "@/components/FeatureControlProvider";

interface InquiryFormProps {
  sourcePage: string;
  serviceSlug?: string;
  title?: string;
  subtitle?: string;
}

export default function InquiryForm({
  sourcePage,
  serviceSlug,
  title = "Request Freight Consultation",
  subtitle = "Speak directly with our enterprise dispatch & pricing engineers.",
}: InquiryFormProps) {
  const { tr, lang } = useLanguage();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [company, setCompany] = useState("");
  const [message, setMessage] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const [status, setStatus] = useState<"idle" | "submitting" | "success" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus("submitting");
    setErrorMsg("");

    try {
      const idemKey =
        typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
      const resolvedSource =
        sourcePage || (typeof window !== "undefined" ? window.location.pathname : "/contact");
      const res = await fetch("/api/inquiries", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": idemKey,
        },
        body: JSON.stringify({
          sourcePage: resolvedSource,
          serviceSlug,
          name,
          email,
          phone,
          company,
          message,
          website_url: honeypot,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        setStatus("error");
        setErrorMsg(data.error || "Submission failed.");
        return;
      }
      setStatus("success");
      setName("");
      setEmail("");
      setPhone("");
      setCompany("");
      setMessage("");
    } catch {
      setStatus("error");
      setErrorMsg("Network error. Please retry.");
    }
  }

  return (
    <div className="enterprise-card rounded-2xl p-6 sm:p-8">
      <h3 className="text-xl font-bold text-[#102B50]">{tr(title)}</h3>
      <p className="text-sm text-[#202B38]/75 mt-1 mb-6">{tr(subtitle)}</p>

      {status === "success" ? (
        <div className="p-5 rounded-xl bg-[#F4F8FC] border border-[#1769D2]/30 flex items-start gap-3">
          <CheckCircle2 className="w-5 h-5 text-[#1769D2] shrink-0 mt-0.5" />
          <div>
            <div className="text-sm font-bold text-[#102B50]">
              {lang === "tr" ? "Talebiniz Dispeç Masasına İletildi" : lang === "ru" ? "Запрос передан диспетчерской" : "Inquiry Logged with Dispatch Desk"}
            </div>
            <p className="text-xs text-[#202B38]/75 mt-1">
              {lang === "tr"
                ? "Talebiniz kurumsal CRM kuyruğumuza kaydedildi. Uzman koordinatörümüz en kısa sürede dönüş yapacaktır."
                : lang === "ru"
                  ? "Ваш запрос сохранён в корпоративной CRM-системе. Координатор свяжется с вами в ближайшее время."
                  : "Your request has been recorded in our enterprise CRM queue. A coordinator will respond promptly."}
            </p>
            <button type="button" onClick={() => setStatus("idle")} className="mt-3 text-xs font-semibold text-[#1769D2] hover:underline">
              {lang === "tr" ? "Yeni talep gönder" : lang === "ru" ? "Отправить ещё один запрос" : "Submit another inquiry"}
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <input type="text" tabIndex={-1} autoComplete="off" value={honeypot} onChange={(e) => setHoneypot(e.target.value)} className="hidden" aria-hidden="true" />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#102B50] mb-1.5">
                {lang === "tr" ? "Ad Soyad *" : lang === "ru" ? "Полное имя *" : "Full Name *"}
              </label>
              <input required type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Jordan Mercer" className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#D4E4F7] focus:outline-none focus:border-[#1769D2]" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#102B50] mb-1.5">
                {lang === "tr" ? "İş E-postası *" : lang === "ru" ? "Рабочий e-mail *" : "Work Email *"}
              </label>
              <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="j.mercer@company.com" className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#D4E4F7] focus:outline-none focus:border-[#1769D2]" />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#102B50] mb-1.5">
                {lang === "tr" ? "Şirket" : lang === "ru" ? "Компания" : "Company"}
              </label>
              <input type="text" value={company} onChange={(e) => setCompany(e.target.value)} placeholder="Enterprise Manufacturing Corp" className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#D4E4F7] focus:outline-none focus:border-[#1769D2]" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#102B50] mb-1.5">
                {lang === "tr" ? "Telefon" : lang === "ru" ? "Телефон" : "Phone"}
              </label>
              <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+1 (571) 622-6216" className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#D4E4F7] focus:outline-none focus:border-[#1769D2]" />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#102B50] mb-1.5">
              {lang === "tr" ? "Hat, Yük Miktarı ve Gereksinimler *" : lang === "ru" ? "Маршрут, объём груза и требования *" : "Lane, Freight Volume & Requirements *"}
            </label>
            <textarea
              required
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={
                lang === "tr"
                  ? "Çıkış/varış, palet sayısı veya ağırlık, ekipman tipi ve hedef tarih..."
                  : lang === "ru"
                    ? "Откуда/куда, количество паллет или вес, тип фуры и сроки..."
                    : "Origin/destination, pallet count or weight, equipment type (Dry Van, Reefer, Flatbed), and target schedule..."
              }
              className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#D4E4F7] focus:outline-none focus:border-[#1769D2]"
            />
          </div>

          {status === "error" && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              {errorMsg}
            </div>
          )}

          <FeatureGate controlKey="btn_inquiry_submit">
            <button
              type="submit"
              disabled={status === "submitting"}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#1769D2] hover:bg-[#102B50] text-white text-sm font-semibold shadow-sm transition-colors disabled:opacity-60"
            >
              <Send className="w-4 h-4" />
              {status === "submitting" ? (lang === "tr" ? "Gönderiliyor..." : lang === "ru" ? "Отправка..." : "Submitting...") : tr("Send Dispatch Inquiry")}
            </button>
          </FeatureGate>
        </form>
      )}
    </div>
  );
}
