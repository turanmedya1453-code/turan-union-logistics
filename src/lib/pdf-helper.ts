import fs from "node:fs";
import path from "node:path";
import type { jsPDF } from "jspdf";

let cachedNormalB64: string | null = null;
let cachedBoldB64: string | null = null;

function loadFontPair(): { normal: string | null; bold: string | null } {
  if (cachedNormalB64 && cachedBoldB64) {
    return { normal: cachedNormalB64, bold: cachedBoldB64 };
  }

  const candidateNormal = [
    path.join(process.cwd(), "src", "assets", "fonts", "Arial.ttf"),
    "C:\\Windows\\Fonts\\arial.ttf",
    "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
  ];
  const candidateBold = [
    path.join(process.cwd(), "src", "assets", "fonts", "Arial-Bold.ttf"),
    "C:\\Windows\\Fonts\\arialbd.ttf",
    "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
  ];

  for (const p of candidateNormal) {
    if (fs.existsSync(p)) {
      cachedNormalB64 = fs.readFileSync(p).toString("base64");
      break;
    }
  }
  for (const p of candidateBold) {
    if (fs.existsSync(p)) {
      cachedBoldB64 = fs.readFileSync(p).toString("base64");
      break;
    }
  }

  return { normal: cachedNormalB64, bold: cachedBoldB64 };
}

/**
 * Registers embedded Unicode-capable TrueType fonts (Turkish, Cyrillic, Latin) on jsPDF.
 * Prevents character corruption such as garbled s-cedilla, g-breve, dotted-I, em-dash, or Cyrillic.
 */
export function registerCorporatePdfFont(doc: jsPDF): string {
  const { normal, bold } = loadFontPair();
  if (!normal) {
    doc.setFont("helvetica", "normal");
    return "helvetica";
  }
  doc.addFileToVFS("TuranSans-Regular.ttf", normal);
  doc.addFont("TuranSans-Regular.ttf", "TuranSans", "normal");
  if (bold) {
    doc.addFileToVFS("TuranSans-Bold.ttf", bold);
    doc.addFont("TuranSans-Bold.ttf", "TuranSans", "bold");
  }
  doc.setFont("TuranSans", "normal");
  return "TuranSans";
}

export function formatPdfTimestamp(val: unknown): string {
  if (!val) return "—";
  const raw = String(val).trim();
  const normalized = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(raw)
    ? raw.replace(" ", "T") + "Z"
    : raw;
  const d = new Date(normalized);
  if (Number.isNaN(d.getTime())) return raw;
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())} UTC`;
}

export function formatPdfDuration(sec: unknown, lang = "en"): string {
  const s = Math.max(0, Math.round(Number(sec || 0)));
  const uSec = lang === "tr" ? "sn" : lang === "ru" ? "сек" : "s";
  const uMin = lang === "tr" ? "dk" : lang === "ru" ? "м" : "m";
  if (s < 60) return `${s} ${uSec}`;
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}${uMin} ${rem}${uSec}`;
}

export function formatMoneyUsd(val: unknown): string {
  const num = Number(val || 0);
  if (!Number.isFinite(num)) return "$0.00";
  return `$${num.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

let cachedLogoDataUri: string | null | undefined;

export function getCorporateLogoDataUri(): string | null {
  if (cachedLogoDataUri !== undefined) return cachedLogoDataUri;
  const p = path.join(process.cwd(), "public", "images", "turan-union-logo.jpg");
  if (fs.existsSync(p)) {
    cachedLogoDataUri = `data:image/jpeg;base64,${fs.readFileSync(p).toString("base64")}`;
  } else {
    cachedLogoDataUri = null;
  }
  return cachedLogoDataUri;
}
