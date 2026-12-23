"use client";

import React, { useState } from "react";
import { Send, ShieldCheck, CheckCircle2, AlertTriangle, Bot, Sparkles } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";

export interface TelegramAdminStatus {
  adminBotConfigured: boolean;
  publicBotConfigured: boolean;
  adminBotMasked: string;
  publicBotMasked: string;
  adminChatId: string;
  notificationsEnabled: boolean;
  adminBotUsername: string;
  publicBotUsername: string;
}

interface AdminTelegramTabProps {
  role: "admin" | "dispatcher";
  telegramStatus?: TelegramAdminStatus;
  postAction: (payload: Record<string, unknown>, msg: string) => Promise<unknown>;
}

export default function AdminTelegramTab({ role, telegramStatus, postAction }: AdminTelegramTabProps) {
  const { lang } = useLanguage();
  const [adminBotToken, setAdminBotToken] = useState("");
  const [publicBotToken, setPublicBotToken] = useState("");
  const [adminChatId, setAdminChatId] = useState(telegramStatus?.adminChatId || "");
  const [notificationsEnabled, setNotificationsEnabled] = useState(telegramStatus?.notificationsEnabled ?? true);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{
    adminBot?: { ok: boolean; username?: string; error?: string };
    publicBot?: { ok: boolean; username?: string; error?: string };
    alertSent?: boolean;
  } | null>(null);

  const t = (en: string, trText: string, ruText: string) =>
    lang === "tr" ? trText : lang === "ru" ? ruText : en;

  if (role !== "admin") {
    return (
      <div className="enterprise-card rounded-2xl p-8 text-center text-xs text-[#202B38]/70 bg-white">
        {t("Super Admin privileges required for Telegram Bot controls.", "Telegram Bot ayarlarına yalnızca Super Admin erişebilir.", "Требуются права Super Admin.")}
      </div>
    );
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const payload: Record<string, unknown> = {
      action: "save_telegram_config",
      adminChatId: adminChatId.trim(),
      notificationsEnabled,
    };
    if (adminBotToken.trim()) payload.adminBotToken = adminBotToken.trim();
    if (publicBotToken.trim()) payload.publicBotToken = publicBotToken.trim();

    await postAction(payload, t("Telegram Bot configuration encrypted & saved.", "Telegram Bot ayarları şifrelenerek kaydedildi.", "Настройки Telegram бота сохранены."));
    setAdminBotToken("");
    setPublicBotToken("");
  }

  async function handleTestBots() {
    setTesting(true);
    try {
      const res = (await postAction(
        { action: "test_telegram_bots" },
        t("Telegram bot connectivity test completed.", "Telegram bot bağlantı testi tamamlandı.", "Проверка Telegram ботов завершена.")
      )) as typeof testResult;
      if (res) setTestResult(res);
    } finally {
      setTesting(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="enterprise-card rounded-2xl p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4 border-[#1769D2]/25">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl blue-accent-gradient text-white flex items-center justify-center shrink-0 shadow-sm">
            <Bot className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-lg font-extrabold text-[#102B50]">
              {t("Telegram Command & Portal Bots", "Telegram Komuta & Portal Bot Merkezi", "Центр Telegram ботов")}
            </h2>
            <p className="text-xs text-[#202B38]/70 mt-0.5">
              {t(
                "Encrypted token storage (AES-256-GCM) with strict Chat ID allowlist, PDF reports, ON/OFF controls, and driver field updates.",
                "AES-256-GCM şifreli token saklama, katı Admin ID koruması, PDF raporlar, buton ON/OFF ve şoför saha bildirimleri.",
                "Шифрованное хранение токенов и полный контроль через Telegram."
              )}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleTestBots}
          disabled={testing}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#102B50] text-white text-xs font-bold hover:bg-[#1769D2] transition-colors disabled:opacity-60"
        >
          <Send className="w-3.5 h-3.5" />
          {testing ? t("Testing...", "Test Ediliyor...", "Проверка...") : t("Test Connection & Send Alert", "Bağlantıyı Test Et & Mesaj At", "Проверить ботов")}
        </button>
      </div>

      {/* Bot Status Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="enterprise-card rounded-2xl p-5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold uppercase tracking-wider text-[#1769D2]">
              1. Admin Command Bot
            </span>
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                telegramStatus?.adminBotConfigured ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"
              }`}
            >
              {telegramStatus?.adminBotConfigured ? <CheckCircle2 className="w-3 h-3" /> : <AlertTriangle className="w-3 h-3" />}
              {telegramStatus?.adminBotConfigured ? t("Token Configured", "Token Kayıtlı", "Настроен") : t("Token Needed", "Token Bekleniyor", "Требуется токен")}
            </span>
          </div>
          <div className="text-base font-extrabold text-[#102B50] font-mono">
            {telegramStatus?.adminBotUsername || "@Turanunionlogistics_bot"}
          </div>
          <div className="text-xs text-[#202B38]/70 font-mono">
            Token: {telegramStatus?.adminBotMasked || "—"}
          </div>
          <p className="text-[11px] text-[#202B38]/65 pt-1">
            {t(
              "Commands: /ozet, /rapor visitors|shipments|quotes, /durum, /engeller, /teklifler, /basvurular, /ilanlar, /yenilink",
              "Komutlar: /ozet, /rapor visitors|shipments|quotes, /durum, /engeller, /teklifler, /basvurular, /ilanlar, /yenilink",
              "Команды: /ozet, /rapor, /durum, /engeller, /teklifler, /basvurular, /ilanlar, /yenilink"
            )}
          </p>
        </div>

        <div className="enterprise-card rounded-2xl p-5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold uppercase tracking-wider text-[#1769D2]">
              2. Customer &amp; Driver Portal Bot
            </span>
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                telegramStatus?.publicBotConfigured ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"
              }`}
            >
              {telegramStatus?.publicBotConfigured ? <CheckCircle2 className="w-3 h-3" /> : <AlertTriangle className="w-3 h-3" />}
              {telegramStatus?.publicBotConfigured ? t("Token Configured", "Token Kayıtlı", "Настроен") : t("Token Needed", "Token Bekleniyor", "Требуется токен")}
            </span>
          </div>
          <div className="text-base font-extrabold text-[#102B50] font-mono">
            {telegramStatus?.publicBotUsername || "@TuranUnionPortal_bot"}
          </div>
          <div className="text-xs text-[#202B38]/70 font-mono">
            Token: {telegramStatus?.publicBotMasked || "—"}
          </div>
          <p className="text-[11px] text-[#202B38]/65 pt-1">
            {t(
              "Commands: /takip <TRK>, /teklif, /ilanlar, /sofor <email> <CDL>, /gorevlerim + Driver POD Photos",
              "Komutlar: /takip <TRK>, /teklif, /ilanlar, /sofor <eposta> <ehliyet>, /gorevlerim + Teslimat Fotoğrafı",
              "Команды: /takip, /teklif, /ilanlar, /sofor, /gorevlerim + фото POD"
            )}
          </p>
        </div>
      </div>

      {testResult && (
        <div className="p-4 rounded-2xl bg-[#F4F8FC] border border-[#DCE8F5] text-xs space-y-1.5">
          <div className="font-bold text-[#102B50] flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-[#1769D2]" /> Live Telegram API Diagnostics
          </div>
          <div>
            Admin Bot:{" "}
            {testResult.adminBot?.ok ? (
              <span className="font-bold text-emerald-700">CONNECTED ({testResult.adminBot.username})</span>
            ) : (
              <span className="font-bold text-red-600">{testResult.adminBot?.error || "Disconnected"}</span>
            )}
          </div>
          <div>
            Portal Bot:{" "}
            {testResult.publicBot?.ok ? (
              <span className="font-bold text-emerald-700">CONNECTED ({testResult.publicBot.username})</span>
            ) : (
              <span className="font-bold text-red-600">{testResult.publicBot?.error || "Disconnected"}</span>
            )}
          </div>
          {testResult.alertSent && <div className="text-emerald-700 font-semibold">✅ Test alert dispatched to Admin Chat ID.</div>}
        </div>
      )}

      {/* Configuration Form */}
      <form onSubmit={handleSave} className="enterprise-card rounded-2xl p-5 sm:p-6 space-y-4">
        <h3 className="text-sm font-extrabold text-[#102B50] flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-[#1769D2]" />
          {t("Configure Bot Tokens & Authorized Admin Chat ID", "Bot Token & Yetkili Admin Chat ID Ayarları", "Настройка токенов и Admin ID")}
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div>
            <label className="block font-bold text-[#102B50] mb-1">
              Admin Command Bot HTTP API Token (@Turanunionlogistics_bot)
            </label>
            <input
              type="password"
              value={adminBotToken}
              onChange={(e) => setAdminBotToken(e.target.value)}
              placeholder={telegramStatus?.adminBotConfigured ? "Leave blank to keep existing encrypted token" : "e.g. 789123456:AAF..."}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#D4E4F7] font-mono"
            />
          </div>

          <div>
            <label className="block font-bold text-[#102B50] mb-1">
              Portal Bot HTTP API Token (@TuranUnionPortal_bot)
            </label>
            <input
              type="password"
              value={publicBotToken}
              onChange={(e) => setPublicBotToken(e.target.value)}
              placeholder={telegramStatus?.publicBotConfigured ? "Leave blank to keep existing encrypted token" : "e.g. 799456123:AAH..."}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#D4E4F7] font-mono"
            />
          </div>

          <div>
            <label className="block font-bold text-[#102B50] mb-1">
              {t("Authorized Super Admin / Owner Chat IDs (comma-separated)", "Yetkili Super Admin & Şirket Sahibi Chat ID'leri (virgülle ayırın)", "ID администраторов / владельца (через запятую)")}
            </label>
            <input
              type="text"
              value={adminChatId}
              onChange={(e) => setAdminChatId(e.target.value)}
              placeholder="e.g. 713237521, 987654321"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#D4E4F7] font-mono"
            />
          </div>

          <div className="flex items-end">
            <label className="inline-flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-[#F4F8FC] border border-[#DCE8F5] font-bold text-[#102B50] cursor-pointer w-full">
              <input
                type="checkbox"
                checked={notificationsEnabled}
                onChange={(e) => setNotificationsEnabled(e.target.checked)}
                className="accent-[#1769D2]"
              />
              {t("Enable Real-Time Admin Push Notifications", "Anlık Telegram Admin Bildirimlerini Aktifleştir", "Включить уведомления")}
            </label>
          </div>
        </div>

        <button type="submit" className="px-5 py-2.5 rounded-xl bg-[#1769D2] text-white text-xs font-bold hover:bg-[#102B50] transition-colors">
          {t("Encrypt & Save Bot Settings", "Şifreleyerek Kaydet", "Сохранить настройки")}
        </button>
      </form>
    </div>
  );
}
