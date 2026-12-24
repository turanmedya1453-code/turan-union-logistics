import { NextRequest, NextResponse } from "next/server";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { calculateFreightQuote, type PricingRuleConfig } from "@/lib/pricing";
import { getCorporateLogoAsset, registerCorporatePdfFont } from "@/lib/pdf-helper";
import { enforceApiSecurityGuard } from "@/lib/security";
import { readBoundedJsonBody, withApiHandler } from "@/lib/api-handler";

const pdfSchema = z.object({
  quoteNumber: z.string().optional(),
  contactName: z.string().min(1).default("Valued Shipper"),
  contactEmail: z.string().default("Turanunion.logisticsinc@gmail.com"),
  contactCompany: z.string().optional().default("Enterprise Client"),
  origin: z.string().min(2),
  destination: z.string().min(2),
  distanceMiles: z.coerce.number().min(50).max(10000),
  weightLbs: z.coerce.number().min(100).max(48000),
  dimensions: z.string().optional().default("48x40x60 in"),
  equipmentType: z.enum(["dry_van", "reefer", "flatbed", "ltl_pallet", "sprinter"]).default("dry_van"),
  cargoType: z.enum(["general", "refrigerated", "hazmat", "high_value", "oversized"]).default("general"),
  urgency: z.enum(["standard", "express", "priority"]).default("standard"),
});

export async function POST(req: NextRequest) {
  return withApiHandler("POST /api/quotes/pdf", req, async () => {
    ensureSeeded();
    const bounded = await readBoundedJsonBody(req, 32_768);
    if (!bounded.ok) return bounded.response;

    const guardErr = enforceApiSecurityGuard(req, { maxPerMin: 20, inspectBodyText: bounded.rawText });
    if (guardErr) return guardErr;

    const parsed = pdfSchema.safeParse(bounded.data);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid quote parameters for PDF export." }, { status: 400 });
    }

  const db = getDb();
  const rules = db.prepare("SELECT * FROM pricing_rules WHERE rule_key = 'default_north_america'").get() as unknown as PricingRuleConfig;
  const calc = calculateFreightQuote(parsed.data, rules);
  const qNum = parsed.data.quoteNumber || `QT-2026-${Math.floor(1000 + Math.random() * 8999)}`;

  const doc = new jsPDF({ unit: "pt", format: "letter" });
  const fontName = registerCorporatePdfFont(doc);

  // Top Navy Corporate Banner
  doc.setFillColor(16, 43, 80); // #102B50
  doc.rect(0, 0, 612, 92, "F");
  const logoAsset = getCorporateLogoAsset();
  let titleX = 42;
  if (logoAsset) {
    doc.setFillColor(255, 255, 255);
    doc.roundedRect(42, 18, 138, 52, 5, 5, "F");
    doc.addImage(logoAsset.dataUri, logoAsset.format, 47, 22, 128, 44);
    titleX = 192;
  }
  doc.setTextColor(255, 255, 255);
  doc.setFont(fontName, "bold");
  doc.setFontSize(16);
  doc.text("TURAN UNION LOGISTICS INC", titleX, 42);
  doc.setFont(fontName, "normal");
  doc.setFontSize(8.5);
  doc.text("ENTERPRISE FREIGHT QUOTATION", titleX, 60);

  doc.setFont(fontName, "bold");
  doc.setFontSize(11);
  doc.text(`QUOTE #: ${qNum}`, 440, 42);
  doc.setFont(fontName, "normal");
  doc.setFontSize(9);
  doc.text(`Issued: ${new Date().toISOString().slice(0, 10)}`, 440, 58);
  doc.text("Valid for 14 Calendar Days", 440, 72);

  // Client & Route Info Boxes
  doc.setTextColor(32, 43, 56);
  doc.setFillColor(244, 248, 252);
  doc.roundedRect(42, 114, 255, 102, 4, 4, "F");
  doc.roundedRect(315, 114, 255, 102, 4, 4, "F");

  doc.setFont(fontName, "bold");
  doc.setFontSize(10);
  doc.text("PREPARED FOR", 56, 134);
  doc.text("CORRIDOR & CARGO SPECIFICATIONS", 329, 134);

  doc.setFont(fontName, "normal");
  doc.setFontSize(9.2);
  const compLines = doc.splitTextToSize(`Company: ${parsed.data.contactCompany || "Enterprise Shipper"}`, 228);
  doc.text(compLines.slice(0, 2), 56, 152);
  doc.text(doc.splitTextToSize(`Contact: ${parsed.data.contactName}`, 228).slice(0, 1), 56, 174);
  doc.text(doc.splitTextToSize(`Email: ${parsed.data.contactEmail}`, 228).slice(0, 1), 56, 192);

  const routeLines = doc.splitTextToSize(`Route: ${parsed.data.origin}  ->  ${parsed.data.destination}`, 228);
  doc.text(routeLines.slice(0, 2), 329, 152);
  doc.text(`Distance: ${parsed.data.distanceMiles.toLocaleString()} mi   |   Weight: ${parsed.data.weightLbs.toLocaleString()} lbs`, 329, 178);
  doc.text(`Equipment: ${parsed.data.equipmentType.replace("_", " ").toUpperCase()}   |   Cargo: ${parsed.data.cargoType.toUpperCase()}`, 329, 194);
  doc.text(doc.splitTextToSize(`Dimensions: ${parsed.data.dimensions}`, 228).slice(0, 1), 329, 208);

  // Tier Comparison Table
  autoTable(doc, {
    startY: 234,
    margin: { left: 42, right: 42 },
    head: [["Service Tier", "Est. Transit", "Linehaul", "Fuel Surcharge", "Equip/Spec", "Total Estimate (USD)"]],
    body: calc.comparisons.map((c) => [
      c.tier === calc.selected.tier ? `${c.label} (SELECTED)` : c.label,
      c.transitDays,
      `$${c.linehaulCost.toFixed(2)}`,
      `$${c.fuelSurcharge.toFixed(2)}`,
      `$${c.equipmentSurcharge.toFixed(2)}`,
      `$${c.estimatedCost.toFixed(2)}`,
    ]),
    headStyles: { font: fontName, fontStyle: "bold", fillColor: [23, 105, 210], textColor: 255, fontSize: 9 },
    bodyStyles: { font: fontName, fontSize: 9, textColor: [32, 43, 56] },
    alternateRowStyles: { fillColor: [244, 248, 252] },
  });

  const afterTableY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 370;

  // Carbon & Sustainability Summary
  doc.setFillColor(244, 248, 252);
  doc.roundedRect(42, afterTableY + 18, 528, 74, 4, 4, "F");
  doc.setFont(fontName, "bold");
  doc.setFontSize(10);
  doc.setTextColor(16, 43, 80);
  doc.text("CARBON FOOTPRINT & SUSTAINABILITY SUMMARY (EPA SMARTWAY FACTOR)", 56, afterTableY + 38);
  doc.setFont(fontName, "normal");
  doc.setFontSize(9.2);
  doc.setTextColor(32, 43, 56);
  doc.text(`Estimated Standard Emissions: ${calc.co2Breakdown.standardCo2Kg} kg CO2`, 56, afterTableY + 56);
  doc.text(
    `Aerodynamic / Route-Optimized Option: ${calc.co2Breakdown.optimizedCo2Kg} kg CO2 (Saves ${calc.co2Breakdown.savingsKg} kg / ${calc.co2Breakdown.savingsPct}%)`,
    56,
    afterTableY + 72
  );

  // Bold ALL-CAPS Official Pricing Notice immediately under estimate summary
  const warnY = afterTableY + 104;
  doc.setFillColor(254, 243, 199);
  doc.setDrawColor(245, 158, 11);
  doc.roundedRect(42, warnY, 528, 92, 4, 4, "FD");
  doc.setFont(fontName, "bold");
  doc.setFontSize(9.5);
  doc.setTextColor(120, 53, 15);
  doc.text("! IMPORTANT PRICING NOTICE / ONEMLI FIYAT BILGILENDIRMESI !", 56, warnY + 18);
  doc.setFontSize(8.2);
  doc.setTextColor(16, 43, 80);
  doc.text(
    "DISPLAYED PRICES ARE ESTIMATES ONLY AND MAY NOT REFLECT CURRENT MARKET RATES. FINAL FREIGHT RATES",
    56,
    warnY + 35
  );
  doc.text(
    "MUST BE CONFIRMED & APPROVED EXCLUSIVELY BY AUTHORIZED COMPANY REPRESENTATIVES.",
    56,
    warnY + 48
  );
  doc.setTextColor(120, 53, 15);
  doc.text(
    "OFFICIAL CONTACT: PHONE +1 571 622 6216  |  EMAIL: TURANUNION.LOGISTICSINC@GMAIL.COM",
    56,
    warnY + 68
  );

  // Footer
  doc.setDrawColor(210, 224, 240);
  doc.line(42, 735, 570, 735);
  doc.setFont(fontName, "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);
  doc.text("Turan Union Logistics  |  1912 Columbia Pike Apt 3, Arlington, VA 22204  |  +1 (571) 622-6216  |  Turanunion.logisticsinc@gmail.com", 42, 752);

  const arrayBuffer = doc.output("arraybuffer");
  return new NextResponse(Buffer.from(arrayBuffer), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="Turan-Union-Quote-${qNum}.pdf"`,
      "Cache-Control": "no-store",
    },
  });
  });
}
