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

import { getServerSiteConfig } from "@/lib/site-config-server";

export interface CorporateLogoAsset {
  dataUri: string;
  format: "JPEG" | "PNG";
}

function readPdfCompatibleLogoFile(filePath: string): CorporateLogoAsset | null {
  try {
    if (!fs.existsSync(filePath)) return null;
    const buf = fs.readFileSync(filePath);
    if (buf.length < 12) return null;
    if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
      return { dataUri: `data:image/jpeg;base64,${buf.toString("base64")}`, format: "JPEG" };
    }
    if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
      return { dataUri: `data:image/png;base64,${buf.toString("base64")}`, format: "PNG" };
    }
    return null;
  } catch {
    return null;
  }
}

export function getCorporateLogoAsset(): CorporateLogoAsset | null {
  const cfg = getServerSiteConfig();
  const configured = cfg.brandAssets?.pdfLogoUrl || cfg.logoUrl || "/images/turan-union-logo.jpg";

  let candidatePath: string | null = null;
  if (configured.startsWith("/api/brand-assets/")) {
    const file = path.basename(configured.slice("/api/brand-assets/".length).split("?")[0]);
    const brandDir = path.resolve(process.cwd(), "data", "uploads", "brand");
    const resolved = path.resolve(brandDir, file);
    if (resolved.startsWith(brandDir + path.sep)) candidatePath = resolved;
  } else if (configured.startsWith("/images/")) {
    const file = path.basename(configured.slice("/images/".length).split("?")[0]);
    const pubDir = path.resolve(process.cwd(), "public", "images");
    const resolved = path.resolve(pubDir, file);
    if (resolved.startsWith(pubDir + path.sep)) candidatePath = resolved;
  }

  if (candidatePath) {
    const custom = readPdfCompatibleLogoFile(candidatePath);
    if (custom) return custom;
  }

  return readPdfCompatibleLogoFile(path.join(process.cwd(), "public", "images", "turan-union-logo.jpg"));
}

export function getCorporateLogoDataUri(): string | null {
  return getCorporateLogoAsset()?.dataUri || null;
}
