"use client";

import React, { useState } from "react";
import { BrainCircuit, Plus, Sparkles, CheckCircle2, AlertTriangle, Trash2, Send } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import type { AiChatLogEntry, AiKnowledgeEntry } from "@/lib/ai-engine";

interface Props {
  knowledge: AiKnowledgeEntry[];
  chatLogs: AiChatLogEntry[];
  postAction: (payload: Record<string, unknown>, successMsg: string) => Promise<Record<string, unknown> | null>;
}

const EMPTY_FORM = {
  id: undefined as number | undefined,
  topicKey: "",
  category: "company_policy",
  keywords: "",
  questionEn: "",
  questionTr: "",
  questionRu: "",
  answerEn: "",
  answerTr: "",
  answerRu: "",
  ctaLabel: "",
  ctaHref: "",
  priority: 80,
  isActive: true,
};

export default function AdminAiTrainingTab({ knowledge, chatLogs, postAction }: Props) {
  const { lang } = useLanguage();
  const [form, setForm] = useState(EMPTY_FORM);
  const [testPrompt, setTestPrompt] = useState("");
  const [testResult, setTestResult] = useState<{
    reply: string;
    mode: string;
    matchedTopic: string | null;
    lang: string;
    cta?: { label: string; href: string } | null;
  } | null>(null);
  const [testing, setTesting] = useState(false);

  const unansweredCount = chatLogs.filter((l) => l.matched_topic === "unanswered" || l.was_helpful === -1).length;

  async function handleSaveRule(e: React.FormEvent) {
    e.preventDefault();
    const res = await postAction(
      {
        action: "upsert_ai_knowledge",
        ...form,
      },
      lang === "tr" ? "AI bilgi kuralı kaydedildi." : "AI training rule saved."
    );
    if (res) {
      setForm(EMPTY_FORM);
    }
  }

  async function handleRunTest(e: React.FormEvent) {
    e.preventDefault();
    if (!testPrompt.trim()) return;
    setTesting(true);
    try {
      const res = await postAction(
        {
          action: "test_ai_prompt",
          message: testPrompt.trim(),
          lang,
        },
        lang === "tr" ? "Canlı AI testi çalıştırıldı." : "AI sandbox test complete."
      );
      if (res && typeof res.reply === "string") {
        setTestResult({
          reply: res.reply,
          mode: String(res.mode || ""),
          matchedTopic: (res.matchedTopic as string | null) ?? null,
          lang: String(res.lang || lang),
          cta: (res.cta as { label: string; href: string } | null) ?? null,
        });
      }
    } finally {
      setTesting(false);
    }
  }

  function loadForEdit(item: AiKnowledgeEntry) {
    setForm({
      id: item.id,
      topicKey: item.topic_key,
      category: item.category,
      keywords: item.keywords,
      questionEn: item.question_en,
      questionTr: item.question_tr,
      questionRu: item.question_ru,
      answerEn: item.answer_en,
      answerTr: item.answer_tr,
      answerRu: item.answer_ru,
      ctaLabel: item.cta_label || "",
      ctaHref: item.cta_href || "",
      priority: item.priority,
      isActive: Boolean(item.is_active),
    });
  }

  function teachFromLog(log: AiChatLogEntry) {
    const cleanSlug = log.user_message
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_|_$/g, "")
      .slice(0, 28);
    setForm({
      ...EMPTY_FORM,
      topicKey: `custom_${cleanSlug || Date.now()}`,
      category: "company_policy",
      keywords: log.user_message
        .toLowerCase()
        .split(/\s+/)
        .filter((w) => w.length >= 3)
        .slice(0, 6)
        .join(", "),
      questionEn: log.user_message,
      questionTr: log.user_message,
      questionRu: log.user_message,
    });
  }

  return (
    <div className="space-y-6">
      {/* Live AI Test Sandbox */}
      <div className="enterprise-card rounded-2xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <BrainCircuit className="w-5 h-5 text-[#1769D2]" />
            <div>
              <h2 className="text-base font-bold text-[#102B50]">
                {lang === "tr" ? "AI Lojistik Asistanı Eğitim & Test Merkezi" : "AI Logistics Assistant Training Center"}
              </h2>
              <p className="text-xs text-[#202B38]/70">
                {lang === "tr"
                  ? "Asistana yeni şirket kuralları öğretin, ziyaretçi sorularını görün ve canlı test edin."
                  : "Train company Q&A rules across EN/TR/RU, review visitor chats, and test live routing."}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 text-xs font-bold">
            <span className="px-3 py-1 rounded-full bg-[#F4F8FC] border border-[#DCE8F5] text-[#102B50]">
              {knowledge.length} {lang === "tr" ? "Eğitim Kuralı" : "Trained Rules"}
            </span>
            <span
              className={`px-3 py-1 rounded-full border ${
                unansweredCount > 0 ? "bg-amber-50 border-amber-200 text-amber-800" : "bg-emerald-50 border-emerald-200 text-emerald-700"
              }`}
            >
              {unansweredCount} {lang === "tr" ? "Eğitim Bekleyen Soru" : "Needs Training"}
            </span>
          </div>
        </div>

        <form onSubmit={handleRunTest} className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            value={testPrompt}
            onChange={(e) => setTestPrompt(e.target.value)}
            placeholder={
              lang === "tr"
                ? "Asistanı test et (örn: Şoför maaşları ne kadar? veya 1200 mil frigo fiyat)"
                : "Test prompt in EN/TR/RU (e.g. Estimate 950 miles 32000 lbs reefer)"
            }
            className="flex-1 px-4 py-2.5 rounded-xl border border-[#D4E4F7] text-xs bg-white"
          />
          <button
            type="submit"
            disabled={testing || !testPrompt.trim()}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#1769D2] text-white text-xs font-bold disabled:opacity-50"
          >
            <Send className="w-3.5 h-3.5" />
            {lang === "tr" ? "Canlı Test Et" : "Run Sandbox Test"}
          </button>
        </form>

        {testResult && (
          <div className="p-4 rounded-xl bg-[#F4F8FC] border border-[#DCE8F5] text-xs space-y-2">
            <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
              <span className="px-2 py-0.5 rounded bg-[#102B50] text-white font-bold">{testResult.mode}</span>
              <span className="px-2 py-0.5 rounded bg-white border border-[#DCE8F5] text-[#1769D2]">
                topic: {testResult.matchedTopic || "none"}
              </span>
              <span className="px-2 py-0.5 rounded bg-white border border-[#DCE8F5] text-[#102B50]">
                lang: {testResult.lang}
              </span>
            </div>
            <div className="whitespace-pre-line text-[#202B38] leading-relaxed">{testResult.reply}</div>
          </div>
        )}
      </div>

      {/* Form + Knowledge List */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 enterprise-card rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#102B50] flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#1769D2]" />
              {form.id ? (lang === "tr" ? "Kuralı Düzenle" : "Edit Training Rule") : lang === "tr" ? "Yeni Bilgi Öğret" : "Teach New Rule"}
            </h3>
            {form.id && (
              <button
                type="button"
                onClick={() => setForm(EMPTY_FORM)}
                className="text-xs font-semibold text-[#1769D2] hover:underline"
              >
                {lang === "tr" ? "Yeni Kurala Geç" : "New Rule"}
              </button>
            )}
          </div>

          <form onSubmit={handleSaveRule} className="space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="font-semibold text-[#102B50] block mb-1">Topic Key</label>
                <input
                  required
                  type="text"
                  value={form.topicKey}
                  onChange={(e) => setForm({ ...form, topicKey: e.target.value })}
                  placeholder="driver_pay_cpm"
                  className="w-full px-3 py-2 rounded-xl border border-[#D4E4F7]"
                />
              </div>
              <div>
                <label className="font-semibold text-[#102B50] block mb-1">Category & Priority</label>
                <div className="flex gap-1.5">
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="flex-1 px-2 py-2 rounded-xl border border-[#D4E4F7]"
                  >
                    <option value="company_policy">company_policy</option>
                    <option value="driver_careers">driver_careers</option>
                    <option value="pricing">pricing</option>
                    <option value="truck_sales">truck_sales</option>
                    <option value="customs">customs</option>
                    <option value="general">general</option>
                  </select>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={form.priority}
                    onChange={(e) => setForm({ ...form, priority: Number(e.target.value) })}
                    className="w-16 px-2 py-2 rounded-xl border border-[#D4E4F7] text-center"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="font-semibold text-[#102B50] block mb-1">
                {lang === "tr" ? "Tetikleyici Kelimeler (virgülle ayırın)" : "Trigger Keywords (comma-separated)"}
              </label>
              <input
                required
                type="text"
                value={form.keywords}
                onChange={(e) => setForm({ ...form, keywords: e.target.value })}
                placeholder="maas, cpm, mile pay, driver salary, зарплата"
                className="w-full px-3 py-2 rounded-xl border border-[#D4E4F7]"
              />
            </div>

            <div>
              <label className="font-semibold text-[#102B50] block mb-1">Türkçe Soru & Cevap</label>
              <input
                required
                type="text"
                value={form.questionTr}
                onChange={(e) => setForm({ ...form, questionTr: e.target.value })}
                placeholder="Örnek soru (TR)"
                className="w-full px-3 py-2 rounded-xl border border-[#D4E4F7] mb-1.5"
              />
              <textarea
                required
                rows={2}
                value={form.answerTr}
                onChange={(e) => setForm({ ...form, answerTr: e.target.value })}
                placeholder="Asistanın vereceği net Türkçe cevap"
                className="w-full px-3 py-2 rounded-xl border border-[#D4E4F7]"
              />
            </div>

            <div>
              <label className="font-semibold text-[#102B50] block mb-1">English Question & Answer</label>
              <input
                required
                type="text"
                value={form.questionEn}
                onChange={(e) => setForm({ ...form, questionEn: e.target.value })}
                placeholder="Sample question (EN)"
                className="w-full px-3 py-2 rounded-xl border border-[#D4E4F7] mb-1.5"
              />
              <textarea
                required
                rows={2}
                value={form.answerEn}
                onChange={(e) => setForm({ ...form, answerEn: e.target.value })}
                placeholder="Assistant answer in English"
                className="w-full px-3 py-2 rounded-xl border border-[#D4E4F7]"
              />
            </div>

            <div>
              <label className="font-semibold text-[#102B50] block mb-1">Русский вопрос и ответ</label>
              <input
                required
                type="text"
                value={form.questionRu}
                onChange={(e) => setForm({ ...form, questionRu: e.target.value })}
                placeholder="Пример вопроса (RU)"
                className="w-full px-3 py-2 rounded-xl border border-[#D4E4F7] mb-1.5"
              />
              <textarea
                required
                rows={2}
                value={form.answerRu}
                onChange={(e) => setForm({ ...form, answerRu: e.target.value })}
                placeholder="Ответ ассистента на русском"
                className="w-full px-3 py-2 rounded-xl border border-[#D4E4F7]"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="text"
                value={form.ctaLabel}
                onChange={(e) => setForm({ ...form, ctaLabel: e.target.value })}
                placeholder="CTA Label (optional)"
                className="px-3 py-2 rounded-xl border border-[#D4E4F7]"
              />
              <input
                type="text"
                value={form.ctaHref}
                onChange={(e) => setForm({ ...form, ctaHref: e.target.value })}
                placeholder="CTA Link (/careers/driver)"
                className="px-3 py-2 rounded-xl border border-[#D4E4F7]"
              />
            </div>

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-[#102B50] hover:bg-[#1769D2] text-white font-bold inline-flex items-center justify-center gap-2 transition-colors"
            >
              <Plus className="w-4 h-4" />
              {form.id ? (lang === "tr" ? "Eğitim Kuralını Güncelle" : "Update Rule") : lang === "tr" ? "AI Asistana Öğret & Kaydet" : "Save Training Rule"}
            </button>
          </form>
        </div>

        {/* Trained Knowledge Base & Recent Chat Logs */}
        <div className="lg:col-span-7 space-y-6">
          <div className="enterprise-card rounded-2xl p-6 space-y-3">
            <h3 className="text-sm font-bold text-[#102B50]">
              {lang === "tr" ? "Mevcut AI Bilgi Kuralları" : "Trained Knowledge Base"}
            </h3>
            <div className="space-y-2.5 max-h-[360px] overflow-y-auto pr-1">
              {knowledge.map((item) => (
                <div key={item.id} className="p-3.5 rounded-xl border border-[#E2ECF7] text-xs space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-[#1769D2]">{item.topic_key}</span>
                      <span className="px-2 py-0.5 rounded bg-[#F4F8FC] border border-[#DCE8F5] text-[10px] font-semibold">
                        {item.category} · P{item.priority}
                      </span>
                      <span className="text-[10px] text-[#202B38]/60">{item.hit_count} hits</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          postAction(
                            { action: "toggle_ai_knowledge", id: item.id, isActive: !Boolean(item.is_active) },
                            "Updated."
                          )
                        }
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          item.is_active ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {item.is_active ? "ACTIVE" : "PAUSED"}
                      </button>
                      <button
                        type="button"
                        onClick={() => loadForEdit(item)}
                        className="px-2 py-0.5 rounded bg-[#F4F8FC] text-[#1769D2] font-bold text-[10px]"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => postAction({ action: "delete_ai_knowledge", id: item.id }, "Rule deleted.")}
                        className="p-1 rounded bg-red-50 text-red-600"
                        title="Delete"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                  <div className="text-[11px] font-mono text-[#202B38]/65 truncate">Keywords: {item.keywords}</div>
                  <p className="text-[#202B38]/85 line-clamp-2">{lang === "tr" ? item.answer_tr : lang === "ru" ? item.answer_ru : item.answer_en}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="enterprise-card rounded-2xl p-6 space-y-3">
            <h3 className="text-sm font-bold text-[#102B50]">
              {lang === "tr" ? "Canlı Ziyaretçi Soruları (Eğitim Akışı)" : "Customer Chat Training Log"}
            </h3>
            <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
              {chatLogs.length === 0 ? (
                <p className="text-xs text-[#202B38]/60">No AI chat interactions recorded yet.</p>
              ) : (
                chatLogs.map((log) => {
                  const needsWork = log.matched_topic === "unanswered" || log.was_helpful === -1;
                  return (
                    <div
                      key={log.id}
                      className={`p-3 rounded-xl border text-xs space-y-1 ${
                        needsWork ? "border-amber-200 bg-amber-50/40" : "border-[#E2ECF7]"
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-bold text-[#102B50] inline-flex items-center gap-1.5">
                          {needsWork ? (
                            <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                          ) : (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          )}
                          &ldquo;{log.user_message}&rdquo;
                        </span>
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-white border border-[#DCE8F5]">
                            {log.matched_topic || log.response_mode}
                          </span>
                          <button
                            type="button"
                            onClick={() => teachFromLog(log)}
                            className="px-2 py-0.5 rounded bg-[#1769D2] text-white font-bold text-[10px]"
                          >
                            {lang === "tr" ? "Cevap Öğret" : "Teach"}
                          </button>
                        </div>
                      </div>
                      <p className="text-[11px] text-[#202B38]/75 line-clamp-2">{log.bot_reply}</p>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
