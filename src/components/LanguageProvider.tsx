"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { Globe } from "lucide-react";
import { translateString, type Lang } from "@/lib/i18n";

interface LanguageContextValue {
  lang: Lang;
  setLang: (next: Lang) => void;
  tr: (text: string) => string;
}

const LanguageContext = createContext<LanguageContextValue>({
  lang: "en",
  setLang: () => {},
  tr: (text) => text,
});

const STORAGE_KEY = "tu_lang";

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  // Always starts in English ("en") on initial open, then syncs saved preference if switched
  const [lang, setLangState] = useState<Lang>("en");

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === "tr" || saved === "ru" || saved === "en") {
        setLangState(saved);
        document.documentElement.lang = saved;
      }
    } catch {
      // ignore storage issues
    }
  }, []);

  function setLang(next: Lang) {
    setLangState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
      document.documentElement.lang = next;
    } catch {
      // ignore
    }
  }

  const tr = (text: string) => translateString(text, lang);

  return (
    <LanguageContext.Provider value={{ lang, setLang, tr }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}

export function T({ children }: { children: string }) {
  const { tr } = useLanguage();
  return <>{tr(children)}</>;
}

export function LanguageSwitcher({ compact = false }: { compact?: boolean }) {
  const { lang, setLang } = useLanguage();
  const options: Array<{ code: Lang; label: string; title: string }> = [
    { code: "en", label: "EN", title: "English" },
    { code: "tr", label: "TR", title: "Türkçe" },
    { code: "ru", label: "RU", title: "Русский" },
  ];

  return (
    <div
      className={`inline-flex items-center gap-1 rounded-xl bg-[#F4F8FC] border border-[#D4E4F7] p-0.5 ${
        compact ? "text-[11px]" : "text-xs"
      }`}
      role="group"
      aria-label="Language Selector"
    >
      <Globe className="w-3.5 h-3.5 text-[#1769D2] ml-1.5 mr-0.5 hidden sm:block" />
      {options.map((opt) => (
        <button
          key={opt.code}
          type="button"
          title={opt.title}
          onClick={() => setLang(opt.code)}
          className={`px-2 py-1 rounded-lg font-bold transition-all ${
            lang === opt.code
              ? "bg-[#1769D2] text-white shadow-xs"
              : "text-[#102B50] hover:bg-white"
          }`}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}
