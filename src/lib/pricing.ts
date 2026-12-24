export interface CorridorSpec {
  id: string;
  origin: string;
  destination: string;
  distanceMiles: number;
  baseHours: number;
  originCoords: [number, number];
  destCoords: [number, number];
  checkpoints: Array<{ name: string; coords: [number, number]; etaHourOffset: number }>;
  disruptionFeedStatus: string;
}

export const ROUTE_CORRIDORS: CorridorSpec[] = [
  {
    id: "chi-dal",
    origin: "Chicago, IL",
    destination: "Dallas, TX",
    distanceMiles: 967,
    baseHours: 16.5,
    originCoords: [41.8781, -87.6298],
    destCoords: [32.7767, -96.797],
    checkpoints: [
      { name: "Chicago Consolidation Terminal", coords: [41.8781, -87.6298], etaHourOffset: 0 },
      { name: "Bloomington I-55 Weigh Station", coords: [40.4842, -88.9937], etaHourOffset: 2.5 },
      { name: "St. Louis Distribution Relay", coords: [38.627, -90.1994], etaHourOffset: 5.5 },
      { name: "Tulsa Interstate Corridor", coords: [36.154, -95.9928], etaHourOffset: 12 },
      { name: "Dallas Metro Freight Hub", coords: [32.7767, -96.797], etaHourOffset: 16.5 },
    ],
    disruptionFeedStatus: "Adapter ready — connect DOT/NOAA feed for live weather & corridor alerts",
  },
  {
    id: "lax-phx",
    origin: "Los Angeles, CA",
    destination: "Phoenix, AZ",
    distanceMiles: 372,
    baseHours: 6.5,
    originCoords: [34.0522, -118.2437],
    destCoords: [33.4484, -112.074],
    checkpoints: [
      { name: "Los Angeles Metro Terminal", coords: [34.0522, -118.2437], etaHourOffset: 0 },
      { name: "Inland Empire Cross-Dock", coords: [34.0633, -117.6509], etaHourOffset: 1.5 },
      { name: "Blythe Inspection Corridor", coords: [33.6103, -114.5964], etaHourOffset: 4.2 },
      { name: "Phoenix Distribution Hub", coords: [33.4484, -112.074], etaHourOffset: 6.5 },
    ],
    disruptionFeedStatus: "Adapter ready — connect Caltrans/ADOT feed for live corridor status",
  },
  {
    id: "det-clt",
    origin: "Detroit, MI",
    destination: "Charlotte, NC",
    distanceMiles: 631,
    baseHours: 11.0,
    originCoords: [42.3314, -83.0458],
    destCoords: [35.2271, -80.8431],
    checkpoints: [
      { name: "Detroit Midwest Terminal", coords: [42.3314, -83.0458], etaHourOffset: 0 },
      { name: "Cincinnati I-75 Relay Hub", coords: [39.1031, -84.512], etaHourOffset: 4.2 },
      { name: "Knoxville Interstate Checkpoint", coords: [35.9606, -83.9207], etaHourOffset: 8.1 },
      { name: "Charlotte Southeast Gateway", coords: [35.2271, -80.8431], etaHourOffset: 11.0 },
    ],
    disruptionFeedStatus: "Adapter ready — connect I-75/I-77 US DOT feed for live corridor metrics",
  },
  {
    id: "atl-ewr",
    origin: "Atlanta, GA",
    destination: "Newark, NJ",
    distanceMiles: 866,
    baseHours: 14.5,
    originCoords: [33.749, -84.388],
    destCoords: [40.7357, -74.1724],
    checkpoints: [
      { name: "Atlanta Southeast Gateway", coords: [33.749, -84.388], etaHourOffset: 0 },
      { name: "Charlotte I-85 Hub", coords: [35.2271, -80.8431], etaHourOffset: 4.0 },
      { name: "Richmond Distribution Relay", coords: [37.5407, -77.436], etaHourOffset: 9.0 },
      { name: "Port Newark Maritime Terminal", coords: [40.7357, -74.1724], etaHourOffset: 14.5 },
    ],
    disruptionFeedStatus: "Adapter ready — connect I-95 corridor telemetry for live alerts",
  },
  {
    id: "sea-den",
    origin: "Seattle, WA",
    destination: "Denver, CO",
    distanceMiles: 1318,
    baseHours: 22.0,
    originCoords: [47.6062, -122.3321],
    destCoords: [39.7392, -104.9903],
    checkpoints: [
      { name: "Port of Seattle Intermodal Yard", coords: [47.6062, -122.3321], etaHourOffset: 0 },
      { name: "Boise Mountain Pass Relay", coords: [43.615, -116.2023], etaHourOffset: 8.5 },
      { name: "Salt Lake City Hub", coords: [40.7608, -111.891], etaHourOffset: 13.5 },
      { name: "Denver Front Range Terminal", coords: [39.7392, -104.9903], etaHourOffset: 22.0 },
    ],
    disruptionFeedStatus: "Adapter ready — connect mountain pass chain-law API for winter alerts",
  },
  {
    id: "hou-mia",
    origin: "Houston, TX",
    destination: "Miami, FL",
    distanceMiles: 1188,
    baseHours: 19.5,
    originCoords: [29.7604, -95.3698],
    destCoords: [25.7617, -80.1918],
    checkpoints: [
      { name: "Houston Energy Corridor Yard", coords: [29.7604, -95.3698], etaHourOffset: 0 },
      { name: "New Orleans I-10 Relay", coords: [29.9511, -90.0715], etaHourOffset: 5.8 },
      { name: "Jacksonville Interstate Hub", coords: [30.3322, -81.6557], etaHourOffset: 14.0 },
      { name: "Miami Distribution Terminal", coords: [25.7617, -80.1918], etaHourOffset: 19.5 },
    ],
    disruptionFeedStatus: "Adapter ready — connect I-10/I-95 Gulf & Florida DOT corridor feed",
  },
];

export interface PricingRuleConfig {
  base_rate_per_mile: number;
  min_charge: number;
  fuel_surcharge_pct: number;
  express_multiplier: number;
  priority_multiplier: number;
  reefer_surcharge_pct: number;
  hazmat_surcharge_pct: number;
}

export interface FreightCalculationInput {
  distanceMiles: number;
  weightLbs: number;
  equipmentType: "dry_van" | "reefer" | "flatbed" | "ltl_pallet" | "sprinter";
  cargoType: "general" | "refrigerated" | "hazmat" | "high_value" | "oversized";
  urgency: "standard" | "express" | "priority";
}

export interface TierBreakdown {
  tier: "standard" | "express" | "priority";
  label: string;
  estimatedCost: number;
  linehaulCost: number;
  fuelSurcharge: number;
  equipmentSurcharge: number;
  transitDays: string;
  co2Kg: number;
  optimizedCo2Kg: number;
}

export function calculateFreightQuote(
  input: FreightCalculationInput,
  rules: PricingRuleConfig
): {
  selected: TierBreakdown;
  comparisons: TierBreakdown[];
  co2Breakdown: {
    standardCo2Kg: number;
    optimizedCo2Kg: number;
    savingsKg: number;
    savingsPct: number;
    treesEquivalent: number;
    recommendations: string[];
  };
} {
  const miles = Math.max(50, Math.min(10000, input.distanceMiles));
  const weight = Math.max(100, Math.min(48000, input.weightLbs));

  // Weight factor scales linearly for LTL vs full truckload
  const weightFactor =
    input.equipmentType === "ltl_pallet"
      ? Math.max(0.32, Math.min(0.95, weight / 28000))
      : input.equipmentType === "sprinter"
        ? 0.62
        : 0.92 + (weight / 45000) * 0.18;

  const baseLinehaul = Math.max(rules.min_charge, miles * rules.base_rate_per_mile * weightFactor);
  const fuelSurchargeBase = baseLinehaul * (rules.fuel_surcharge_pct / 100);

  let equipmentPct = 0;
  if (input.equipmentType === "reefer" || input.cargoType === "refrigerated") {
    equipmentPct += rules.reefer_surcharge_pct;
  }
  if (input.cargoType === "hazmat") {
    equipmentPct += rules.hazmat_surcharge_pct;
  }
  if (input.equipmentType === "flatbed" || input.cargoType === "oversized") {
    equipmentPct += 12;
  }
  if (input.cargoType === "high_value") {
    equipmentPct += 8;
  }

  const equipmentSurchargeBase = baseLinehaul * (equipmentPct / 100);

  // EPA SmartWay average Class 8 heavy-duty truck factor ~161.8 g CO2 per ton-mile (0.1618 kg / short-ton-mile)
  const shortTons = weight / 2000;
  const standardCo2Kg = Number((miles * shortTons * 0.1618).toFixed(1));
  const optimizedCo2Kg = Number((standardCo2Kg * 0.84).toFixed(1)); // 16% savings via aerodynamic/route optimization

  const baseDays = Math.max(1, Math.ceil(miles / 520));

  const buildTier = (
    tier: "standard" | "express" | "priority",
    label: string,
    mult: number,
    daysText: string,
    co2Factor: number
  ): TierBreakdown => {
    const linehaul = Number((baseLinehaul * mult).toFixed(2));
    const fuel = Number((fuelSurchargeBase * mult).toFixed(2));
    const equip = Number((equipmentSurchargeBase * mult).toFixed(2));
    return {
      tier,
      label,
      estimatedCost: Number((linehaul + fuel + equip).toFixed(2)),
      linehaulCost: linehaul,
      fuelSurcharge: fuel,
      equipmentSurcharge: equip,
      transitDays: daysText,
      co2Kg: Number((standardCo2Kg * co2Factor).toFixed(1)),
      optimizedCo2Kg: Number((optimizedCo2Kg * co2Factor).toFixed(1)),
    };
  };

  const standard = buildTier("standard", "Standard Freight", 1.0, `${baseDays + 1}–${baseDays + 2} business days`, 1.0);
  const express = buildTier(
    "express",
    "Express Direct",
    rules.express_multiplier,
    `${Math.max(1, baseDays)} business day${baseDays > 1 ? "s" : ""}`,
    1.04
  );
  const priority = buildTier(
    "priority",
    "Priority Team Expedited",
    rules.priority_multiplier,
    `Guaranteed ${Math.max(12, Math.round(miles / 60))}–${Math.max(18, Math.round(miles / 50))} hrs`,
    1.08
  );

  const comparisons = [standard, express, priority];
  const selected = comparisons.find((c) => c.tier === input.urgency) ?? standard;

  const savingsKg = Number((standardCo2Kg - optimizedCo2Kg).toFixed(1));
  return {
    selected,
    comparisons,
    co2Breakdown: {
      standardCo2Kg,
      optimizedCo2Kg,
      savingsKg,
      savingsPct: 16,
      treesEquivalent: Math.max(1, Math.round(savingsKg / 21.7)),
      recommendations: [
        "Consolidate partial loads into LTL/FTL multi-stop corridor dispatch (-12% empty miles)",
        "Assign SmartWay aerodynamic Class-8 tractors with trailer skirts (-6% fuel burn)",
        "Select rail-intermodal hybrid on lanes > 1,000 miles where delivery windows allow (-38% CO₂)",
      ],
    },
  };
}
