"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Compass, Lock, Mail, ArrowRight, AlertCircle } from "lucide-react";
import { LanguageSwitcher, useLanguage } from "@/components/LanguageProvider";
import { useSiteConfig } from "@/components/SiteConfigProvider";

export default function DriverLoginView({ portalToken }: { portalToken: string }) {
  const router = useRouter();
  const { tr } = useLanguage();
  const { siteConfig } = useSiteConfig();
  const driverLogo =
    siteConfig.brandAssets?.driverPortalLogoUrl || siteConfig.logoUrl || "/images/turan-union-logo.jpg";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, portal: "driver", portalToken }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || "Sign in failed.");
        setLoading(false);
        return;
      }
      router.refresh();
    } catch {
      setError("Network error during driver sign in.");
      setLoading(false);
    }
  }

  return (
    <div className="bg-[#F4F8FC] min-h-[82vh] py-12 px-5 flex flex-col items-center justify-center">
      <div className="mb-4">
        <LanguageSwitcher />
      </div>
      <div className="w-full max-w-md enterprise-card rounded-3xl p-7 sm:p-8">
        <div className="text-center mb-6">
          <img
            src={driverLogo}
            alt={siteConfig.brandName || "Turan Union Logistics Inc"}
            className="tu-brand-logo-img h-14 w-auto max-w-[230px] object-contain mx-auto mb-3 rounded-xl bg-white px-3 py-1.5 border border-[#E2ECF7] shadow-xs"
          />
          <div className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#1769D2]">
            {tr("AES-256-GCM Verified Gateway")}
          </div>
          <h1 className="text-2xl font-extrabold text-[#102B50] mt-1">{tr("Driver Mobile Portal")}</h1>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="relative">
            <Mail className="w-4 h-4 text-[#1769D2] absolute left-3.5 top-3" />
            <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="driver.kane@turanunion.com" className="w-full pl-10 pr-3.5 py-2.5 text-sm rounded-xl border border-[#D4E4F7]" />
          </div>
          <div className="relative">
            <Lock className="w-4 h-4 text-[#1769D2] absolute left-3.5 top-3" />
            <input required type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" className="w-full pl-10 pr-3.5 py-2.5 text-sm rounded-xl border border-[#D4E4F7]" />
          </div>
          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              {error}
            </div>
          )}
          <button type="submit" disabled={loading} className="w-full py-3 rounded-xl blue-accent-gradient text-white text-sm font-bold shadow-sm flex items-center justify-center gap-2">
            {loading ? "..." : tr("Open Driver Portal")} <ArrowRight className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
