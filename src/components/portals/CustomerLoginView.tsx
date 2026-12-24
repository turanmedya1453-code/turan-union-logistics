"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Lock, Mail, Building2, User, Phone, ArrowRight, AlertCircle } from "lucide-react";
import { LanguageSwitcher, useLanguage } from "@/components/LanguageProvider";
import { useSiteConfig } from "@/components/SiteConfigProvider";

export default function CustomerLoginView({ portalToken }: { portalToken: string }) {
  const router = useRouter();
  const { tr } = useLanguage();
  const { siteConfig } = useSiteConfig();
  const customerLogo =
    siteConfig.brandAssets?.customerPortalLogoUrl || siteConfig.logoUrl || "/images/turan-union-logo.jpg";
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [phone, setPhone] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const endpoint = mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const payload =
        mode === "login"
          ? { email, password, portal: "customer", portalToken }
          : { name, email, password, companyName, phone, portalToken, website_url: honeypot };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || "Authentication failed.");
        setLoading(false);
        return;
      }
      router.refresh();
    } catch {
      setError("Network error during sign in.");
      setLoading(false);
    }
  }

  return (
    <div className="bg-[#F4F8FC] min-h-[82vh] py-14 px-6 flex flex-col items-center justify-center">
      <div className="mb-4">
        <LanguageSwitcher />
      </div>
      <div className="w-full max-w-md enterprise-card rounded-3xl p-8">
        <div className="text-center mb-6">
          <img
            src={customerLogo}
            alt={siteConfig.brandName || "Turan Union Logistics Inc"}
            className="tu-brand-logo-img h-14 w-auto max-w-[230px] object-contain mx-auto mb-3 rounded-xl bg-white px-3 py-1.5 border border-[#E2ECF7] shadow-xs"
          />
          <div className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#1769D2]">
            {tr("AES-256-GCM Verified Gateway")}
          </div>
          <h1 className="text-2xl font-extrabold text-[#102B50] mt-2">
            {mode === "login" ? tr("Shipper Sign In") : tr("Create Shipper Account")}
          </h1>
        </div>

        <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#F4F8FC] border border-[#E2ECF7] mb-6">
          <button type="button" onClick={() => { setMode("login"); setError(""); }} className={`py-2 rounded-lg text-xs font-bold transition-colors ${mode === "login" ? "bg-white text-[#102B50] shadow-xs" : "text-[#202B38]/65"}`}>
            {tr("Sign In")}
          </button>
          <button type="button" onClick={() => { setMode("register"); setError(""); }} className={`py-2 rounded-lg text-xs font-bold transition-colors ${mode === "register" ? "bg-white text-[#102B50] shadow-xs" : "text-[#202B38]/65"}`}>
            {tr("Register Company")}
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <input type="text" tabIndex={-1} value={honeypot} onChange={(e) => setHoneypot(e.target.value)} className="hidden" aria-hidden="true" />
          {mode === "register" && (
            <>
              <div className="relative">
                <User className="w-4 h-4 text-[#1769D2] absolute left-3.5 top-3" />
                <input required type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Alex Morgan" className="w-full pl-10 pr-3.5 py-2.5 text-sm rounded-xl border border-[#D4E4F7]" />
              </div>
              <div className="relative">
                <Building2 className="w-4 h-4 text-[#1769D2] absolute left-3.5 top-3" />
                <input required type="text" value={companyName} onChange={(e) => setCompanyName(e.target.value)} placeholder="Company LLC" className="w-full pl-10 pr-3.5 py-2.5 text-sm rounded-xl border border-[#D4E4F7]" />
              </div>
              <div className="relative">
                <Phone className="w-4 h-4 text-[#1769D2] absolute left-3.5 top-3" />
                <input required type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+1 (312) 555-0188" className="w-full pl-10 pr-3.5 py-2.5 text-sm rounded-xl border border-[#D4E4F7]" />
              </div>
            </>
          )}

          <div className="relative">
            <Mail className="w-4 h-4 text-[#1769D2] absolute left-3.5 top-3" />
            <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="logistics@company.com" className="w-full pl-10 pr-3.5 py-2.5 text-sm rounded-xl border border-[#D4E4F7]" />
          </div>
          <div className="relative">
            <Lock className="w-4 h-4 text-[#1769D2] absolute left-3.5 top-3" />
            <input required type="password" minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" className="w-full pl-10 pr-3.5 py-2.5 text-sm rounded-xl border border-[#D4E4F7]" />
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              {error}
            </div>
          )}

          <button type="submit" disabled={loading} className="w-full py-3 rounded-xl blue-accent-gradient text-white text-sm font-bold shadow-sm flex items-center justify-center gap-2 hover:opacity-95 disabled:opacity-60">
            {loading ? "..." : mode === "login" ? tr("Enter Customer Portal") : tr("Create Account")}
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
