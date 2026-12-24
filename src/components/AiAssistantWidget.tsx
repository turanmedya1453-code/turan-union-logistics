"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Bot, Send, X, Sparkles, Loader2, Wrench, Lock, ArrowRight, ThumbsUp, ThumbsDown } from "lucide-react";
import { usePathname } from "next/navigation";
import { useLanguage } from "@/components/LanguageProvider";
import { useFeatureControls } from "@/components/FeatureControlProvider";
import { DEFAULT_MAINTENANCE_MESSAGE } from "@/lib/feature-controls-defaults";

interface ChatMsg {
  role: "assistant" | "user";
  text: string;
  mode?: string;
  cta?: { label: string; href: string } | null;
  logId?: number;
  feedback?: "up" | "down";
}

export default function AiAssistantWidget() {
  const pathname = usePathname();
  const { tr, lang } = useLanguage();
  const { getControl } = useFeatureControls();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMsg[]>([]);

  if (pathname?.startsWith("/ops/")) {
    return null;
  }

  const aiCtrl = getControl("btn_ai_assistant");
  if (aiCtrl && !aiCtrl.is_enabled) {
    return (
      <div className="fixed bottom-3 right-3 sm:bottom-5 sm:right-5 z-50 max-w-[calc(100vw-24px)] sm:max-w-xs">
        <div
          className="flex items-center gap-2.5 px-4 py-3 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 shadow-lg text-xs font-semibold cursor-not-allowed"
          aria-disabled="true"
        >
          <Wrench className="w-4 h-4 text-amber-600 shrink-0" />
          <div>
            <div className="font-bold flex items-center gap-1 text-[#102B50]">
              <Lock className="w-3 h-3 text-amber-600" /> {tr("AI Logistics Assistant")}
            </div>
            <div className="text-[11px] mt-0.5 leading-snug">
              {aiCtrl.maintenance_message || DEFAULT_MAINTENANCE_MESSAGE}
            </div>
          </div>
        </div>
      </div>
    );
  }

  const welcomeText =
    lang === "tr"
      ? "Turan Union Yapay Zeka Lojistik Asistanı'na hoş geldiniz. Yalnızca ABD içi 48 eyalette verdiğimiz taşımacılık hizmetleri, navlun fiyat tahmini, satılık tır envanteri, şoför başvurusu veya kargo takibi hakkında sorabilirsiniz."
      : lang === "ru"
        ? "Добро пожаловать в ИИ-ассистент Turan Union (перевозки только по США). Спрашивайте о расчёте фрахта, тягачах на продажу, вакансиях CDL-A или отслеживании груза."
        : "Welcome to Turan Union AI Logistics Assistant. Ask me about US domestic freight rates, 48-state coverage, active Trucks for Sale, CDL-A driver careers, or active shipment tracking.";

  const quickPrompts =
    lang === "tr"
      ? ["1200 mil, 30000 lb fiyat", "Satılık çekici tır var mı?", "Şoför iş başvurusu", "İletişim bilgileri"]
      : lang === "ru"
        ? ["950 миль 30000 lbs цена", "Грузовики на продажу", "Вакансия водителя", "Контакты"]
        : ["Estimate 950 miles, 32,000 lbs", "Trucks for sale", "CDL-A Driver Apply", "Contact dispatch"];

  const displayedMessages = messages.length > 0 ? messages : [{ role: "assistant" as const, text: welcomeText }];

  async function sendMessage(textToSend?: string) {
    const content = (textToSend ?? input).trim();
    if (!content || loading) return;

    const baseHistory = messages.length ? messages : [{ role: "assistant" as const, text: welcomeText }];
    setMessages([...baseHistory, { role: "user" as const, text: content }]);
    if (!textToSend) setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/ai-assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: content,
          lang,
          history: baseHistory.slice(-4).map((m) => ({ role: m.role, text: m.text })),
        }),
      });
      const data = (await res.json()) as {
        reply?: string;
        mode?: string;
        cta?: { label: string; href: string } | null;
        logId?: number;
        error?: string;
      };
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: data.reply || data.error || "Unable to process request.",
          mode: data.mode,
          cta: data.cta ?? null,
          logId: data.logId,
        },
      ]);
    } catch {
      setMessages((prev) => [...prev, { role: "assistant", text: "Connection interrupted. Please try again." }]);
    } finally {
      setLoading(false);
    }
  }

  async function sendFeedback(idx: number, logId: number, helpful: boolean) {
    setMessages((prev) =>
      prev.map((m, i) => (i === idx ? { ...m, feedback: helpful ? "up" : "down" } : m))
    );
    try {
      await fetch("/api/ai-assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ feedbackLogId: logId, helpful }),
      });
    } catch {
      // ignore telemetry failure
    }
  }

  return (
    <div className="fixed bottom-3 right-3 sm:bottom-5 sm:right-5 z-50 max-w-[calc(100vw-24px)]">
      {open ? (
        <div className="w-[calc(100vw-24px)] sm:w-[400px] bg-white border border-[#D4E4F7] rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[82vh] sm:max-h-[560px]">
          <div className="blue-accent-gradient px-4 py-3.5 text-white flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-white/15 flex items-center justify-center">
                <Bot className="w-4 h-4 text-white" />
              </div>
              <div>
                <div className="text-sm font-bold leading-tight">{tr("AI Logistics Assistant")}</div>
                <div className="text-[11px] text-white/80 flex items-center gap-1">
                  <Sparkles className="w-3 h-3" /> {tr("24/7 Freight & Route Advisory")}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="p-1.5 rounded-lg hover:bg-white/15 transition-colors"
              aria-label="Close AI Assistant"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#F4F8FC]">
            {displayedMessages.map((m, i) => (
              <div key={i} className={`flex flex-col ${m.role === "user" ? "items-end" : "items-start"}`}>
                <div
                  className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-line ${
                    m.role === "user"
                      ? "bg-[#1769D2] text-white rounded-br-sm"
                      : "bg-white border border-[#E2ECF7] text-[#202B38] rounded-bl-sm shadow-xs"
                  }`}
                >
                  {m.text}
                  {m.cta && (
                    <div className="mt-2.5 pt-2 border-t border-[#E2ECF7]">
                      <Link
                        href={m.cta.href}
                        onClick={() => setOpen(false)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#F4F8FC] hover:bg-[#EAF3FD] text-[#1769D2] font-bold text-[11px]"
                      >
                        <span>{tr(m.cta.label)}</span>
                        <ArrowRight className="w-3 h-3" />
                      </Link>
                    </div>
                  )}
                </div>
                {m.role === "assistant" && m.logId && m.logId > 0 && (
                  <div className="flex items-center gap-1.5 mt-1 ml-1">
                    <button
                      type="button"
                      onClick={() => sendFeedback(i, m.logId!, true)}
                      className={`p-1 rounded hover:bg-[#E4F0FC] transition-colors ${
                        m.feedback === "up" ? "text-emerald-600" : "text-[#202B38]/40"
                      }`}
                      title="Helpful"
                    >
                      <ThumbsUp className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => sendFeedback(i, m.logId!, false)}
                      className={`p-1 rounded hover:bg-red-50 transition-colors ${
                        m.feedback === "down" ? "text-red-500" : "text-[#202B38]/40"
                      }`}
                      title="Needs Training"
                    >
                      <ThumbsDown className="w-3 h-3" />
                    </button>
                  </div>
                )}
              </div>
            ))}
            {loading && (
              <div className="flex justify-start">
                <div className="bg-white border border-[#E2ECF7] rounded-2xl px-3.5 py-2.5 text-xs text-[#1769D2] flex items-center gap-2">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  {lang === "tr" ? "Lojistik parametreleri analiz ediliyor..." : lang === "ru" ? "Анализ параметров..." : "Analyzing logistics parameters..."}
                </div>
              </div>
            )}
          </div>

          <div className="px-3 py-2 bg-white border-t border-[#E2ECF7] flex gap-1.5 overflow-x-auto">
            {quickPrompts.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => sendMessage(q)}
                className="text-[11px] px-2.5 py-1 rounded-full bg-[#F4F8FC] hover:bg-[#E4F0FC] text-[#102B50] font-medium whitespace-nowrap border border-[#DCE8F5]"
              >
                {q}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="p-3 bg-white border-t border-[#E2ECF7] flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={tr("Ask about shipping, rates, or tracking...")}
              className="flex-1 text-xs px-3 py-2.5 rounded-xl border border-[#D4E4F7] focus:outline-none focus:border-[#1769D2] text-[#202B38]"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="p-2.5 rounded-xl bg-[#1769D2] hover:bg-[#102B50] text-white disabled:opacity-50 transition-colors"
              aria-label="Send message"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label={tr("AI Logistics Assistant")}
          className="group flex items-center justify-center gap-2 w-12 h-12 sm:w-auto sm:h-auto sm:px-4 sm:py-2.5 rounded-full bg-[#102B50] border border-[#45A5FF]/45 text-white shadow-[0_12px_30px_rgba(5,14,29,0.45)] hover:border-[#45A5FF] hover:bg-[#1769D2] transition-all"
        >
          <Bot className="w-5 h-5 text-[#45A5FF] group-hover:text-white transition-colors shrink-0" />
          <span className="hidden sm:inline text-xs font-bold tracking-wide pr-0.5">{tr("AI Logistics Assistant")}</span>
        </button>
      )}
    </div>
  );
}
