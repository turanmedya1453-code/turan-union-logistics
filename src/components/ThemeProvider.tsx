"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";

export type ThemeMode = "light" | "dark";

interface ThemeContextValue {
  theme: ThemeMode;
  setTheme: (mode: ThemeMode) => void;
  toggleTheme: () => void;
}

const STORAGE_KEY = "turan_theme_v1";

const ThemeContext = createContext<ThemeContextValue>({
  theme: "dark",
  setTheme: () => {},
  toggleTheme: () => {},
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<ThemeMode>("dark");

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      const initial: ThemeMode = saved === "light" ? "light" : "dark";
      setThemeState(initial);
      document.documentElement.classList.toggle("tu-dark", initial === "dark");
    } catch {
      // ignore storage failure
    }
  }, []);

  const setTheme = (mode: ThemeMode) => {
    setThemeState(mode);
    try {
      localStorage.setItem(STORAGE_KEY, mode);
    } catch {
      // ignore
    }
    if (typeof document !== "undefined") {
      document.documentElement.classList.toggle("tu-dark", mode === "dark");
    }
  };

  const toggleTheme = () => setTheme(theme === "dark" ? "light" : "dark");

  return (
    <ThemeContext.Provider value={{ theme, setTheme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}

export function ThemeSwitcher({ compact = false }: { compact?: boolean }) {
  const { theme, toggleTheme } = useTheme();
  const { lang } = useLanguage();
  const isDark = theme === "dark";

  const label = isDark
    ? lang === "tr"
      ? "Gündüz"
      : lang === "ru"
        ? "День"
        : "Light"
    : lang === "tr"
      ? "Gece Modu"
      : lang === "ru"
        ? "Ночь"
        : "Night";

  return (
    <button
      id="turan-theme-toggle"
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? "Switch to light mode" : "Switch to luxury night mode"}
      title={isDark ? "Switch to Light Mode" : "Switch to Luxury Night Mode"}
      className={`inline-flex items-center gap-1.5 rounded-xl border text-xs font-bold transition-all cursor-pointer shrink-0 ${
        compact ? "px-2.5 py-1.5" : "px-3 py-1.5"
      } ${
        isDark
          ? "bg-[#0B1E3B] border-[#45A5FF]/55 text-[#7CC8FF] shadow-[0_0_16px_rgba(69,165,255,0.28)] hover:bg-[#102B50]"
          : "bg-white border-[#CBDDF2] text-[#102B50] hover:border-[#45A5FF] hover:bg-[#F4F8FC] shadow-2xs"
      }`}
    >
      {isDark ? (
        <Sun className="w-3.5 h-3.5 text-amber-300 shrink-0" />
      ) : (
        <Moon className="w-3.5 h-3.5 text-[#1769D2] shrink-0" />
      )}
      {!compact && <span className="whitespace-nowrap">{label}</span>}
    </button>
  );
}
