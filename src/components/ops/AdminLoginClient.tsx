"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldAlert, Lock, Mail, KeyRound, ArrowRight, ShieldCheck } from "lucide-react";
import { LanguageSwitcher, useLanguage } from "@/components/LanguageProvider";
import { useSiteConfig } from "@/components/SiteConfigProvider";

export default function AdminLoginClient({ adminToken }: { adminToken: string }) {
  const router = useRouter();
  const { tr, lang } = useLanguage();
  const { siteConfig } = useSiteConfig();
  const adminLogo =
    siteConfig.brandAssets?.adminPortalLogoUrl || siteConfig.logoUrl || "/images/turan-union-logo.jpg";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [totpCode, setTotpCode] = useState("");
  const [needs2FA, setNeeds2FA] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          password,
          portal: "admin",
          adminToken,
          totpCode: totpCode.trim() || undefined,
        }),
      });
      const data = (await res.json()) as { error?: string; requires2FA?: boolean };
      if (!res.ok) {
        if (data.requires2FA) {
          setNeeds2FA(true);
        }
        setError(data.error || "Authentication rejected.");
        setLoading(false);
        return;
      }
      router.refresh();
    } catch {
      setError("Network error verifying credentials.");
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F4F8FC] flex flex-col items-center justify-center px-6 py-12">
      <div className="mb-4">
        <LanguageSwitcher />
      </div>
      <div className="w-full max-w-md enterprise-card rounded-3xl p-8">
        <div className="text-center mb-6">
          <img
            src={adminLogo}
            alt={siteConfig.brandName || "Turan Union Logistics Inc"}
            className="tu-brand-logo-img h-14 w-auto max-w-[230px] object-contain mx-auto mb-3 rounded-xl bg-white px-3 py-1.5 border border-[#E2ECF7] shadow-xs"
          />
          <div className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#1769D2]">
            {tr("AES-256-GCM Verified Gateway")} · 2FA TOTP
          </div>
          <h1 className="text-2xl font-extrabold text-[#102B50] mt-1">{tr("Operations Control Sign In")}</h1>
          <p className="text-xs text-[#202B38]/70 mt-1">
            {tr("Restricted administrative console. All sign-in attempts and actions are written to immutable audit logs.")}
          </p>
        </div>

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#102B50] mb-1">{tr("Administrator Login")}</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-[#1769D2] absolute left-3.5 top-3" />
              <input
                required
                type="text"
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Admin Login ID"
                className="w-full pl-10 pr-3.5 py-2.5 text-sm rounded-xl border border-[#D4E4F7]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#102B50] mb-1">{tr("Password")}</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#1769D2] absolute left-3.5 top-3" />
              <input
                required
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full pl-10 pr-3.5 py-2.5 text-sm rounded-xl border border-[#D4E4F7]"
              />
            </div>
          </div>

          {needs2FA && (
            <div className="p-4 rounded-2xl bg-[#F4F8FC] border border-[#1769D2]/40 space-y-2">
              <label className="block text-xs font-bold text-[#102B50] flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[#1769D2]" />
                {lang === "tr" ? "2FA Güvenlik Şifresi" : lang === "ru" ? "Пароль 2FA безопасности" : "2FA Security Passcode"}
              </label>
              <input
                required
                autoFocus
                type="password"
                value={totpCode}
                onChange={(e) => setTotpCode(e.target.value)}
                placeholder="••••••••••••"
                className="w-full px-3.5 py-2.5 text-sm font-mono tracking-wider rounded-xl border border-[#1769D2] bg-white text-center"
              />
            </div>
          )}

          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 shrink-0" />
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl blue-accent-gradient text-white text-sm font-bold shadow-sm flex items-center justify-center gap-2"
          >
            {loading ? tr("Verifying Session...") : tr("Authenticate & Enter Console")}
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
