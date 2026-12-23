export interface ServiceItem {
  slug: string;
  title: string;
  shortTitle: string;
  tagline: string;
  description: string;
  image: string;
  sla: string;
  capacity: string;
  coverage: string;
  idealFor: string[];
  features: string[];
  equipment: string[];
}

export const SERVICES_CATALOG: ServiceItem[] = [
  {
    slug: "full-truckload",
    title: "Full Truckload (FTL)",
    shortTitle: "Full Truckload",
    tagline: "Dedicated 53-foot capacity with direct point-to-point transit and zero intermediate re-handling.",
    description:
      "Our flagship Full Truckload service provides exclusive trailer capacity for high-volume commercial freight across North America. Every tractor is equipped with dual-mode ELD telematics, seal verification, and proactive dispatch monitoring.",
    image: "/images/hero-semi-truck.jpg",
    sla: "99.4% Target On-Time Dock Delivery",
    capacity: "Up to 45,000 lbs / 26–30 standard pallets",
    coverage: "All 48 Continental US States & Canada",
    idealFor: [
      "Manufacturing & industrial machinery",
      "Retail distribution center replenishment",
      "High-value palletized commercial goods",
      "Time-sensitive dock appointment schedules",
    ],
    features: [
      "Direct origin-to-destination routing with zero cross-dock transfers",
      "Air-ride suspension 53' dry vans & temperature-controlled reefers",
      "Digital Bill of Lading (BOL) & automated Proof of Delivery (POD)",
      "24/7 dispatch escalation & carrier API tracking webhooks",
    ],
    equipment: ["53ft Air-Ride Dry Van", "53ft Multi-Temp Reefer", "48ft / 53ft Flatbed & Step-Deck"],
  },
  {
    slug: "less-than-truckload",
    title: "Less Than Truckload (LTL)",
    shortTitle: "Less Than Truckload",
    tagline: "Cost-optimized consolidated freight for shipments from 1 to 12 pallets.",
    description:
      "Move partial truckloads without paying for unused trailer space. Our regional hub-and-spoke LTL consolidation network pairs intelligent freight class rating with disciplined transit windows and low-claims handling.",
    image: "/images/warehouse-distribution.jpg",
    sla: "1–5 Business Days Regional & National",
    capacity: "150 lbs – 15,000 lbs (1–12 pallets)",
    coverage: "Major US Metro Terminals & Regional Corridors",
    idealFor: [
      "Wholesale B2B replenishment orders",
      "E-commerce & omnichannel inventory balancing",
      "Spare parts, switchgear, and packaged components",
    ],
    features: [
      "Palletized barcode verification at every hub scan",
      "Liftgate, inside delivery, and appointment scheduling options",
      "Transparent NMFC class calculation and volume LTL tiering",
      "Consolidated billing & automated customer portal reporting",
    ],
    equipment: ["28ft Pup Trailers", "53ft Consolidated Linehaul", "Liftgate Straight Trucks"],
  },
  {
    slug: "cross-border",
    title: "Cross-Border Transportation",
    shortTitle: "Cross-Border",
    tagline: "Seamless US–Canada–Mexico freight corridors backed by pre-cleared customs orchestration.",
    description:
      "Navigate North American international borders without customs bottlenecks. We coordinate ACE/ACI e-manifests, bonded carrier authority, and bilingual dispatch teams across Detroit–Windsor, Laredo–Monterrey, and Pacific Northwest gateways.",
    image: "/images/cross-border-corridor.jpg",
    sla: "Pre-Cleared Customs Manifests Before Port Arrival",
    capacity: "FTL, LTL & Temperature-Controlled Cross-Border",
    coverage: "USA ↔ Canada & USA ↔ Mexico Major Ports",
    idealFor: [
      "Automotive Tier-1 & Tier-2 cross-border supply chains",
      "USMCA industrial manufacturing",
      "Pharmaceutical & cold-chain medical imports/exports",
    ],
    features: [
      "Automated ACE (US), ACI (Canada), and Carta Porte coordination",
      "C-TPAT & PIP security-aligned operating procedures",
      "Dedicated Laredo, El Paso, Detroit, and Buffalo relay yards",
      "Centralized customs commercial invoice storage in Document Center",
    ],
    equipment: ["53ft Dry Van (C-TPAT Spec)", "Dual-Temp Reefer", "Bonded Cross-Border Tractors"],
  },
  {
    slug: "international-freight",
    title: "International Freight",
    shortTitle: "International Freight",
    tagline: "Integrated port drayage, ocean/air multimodal coordination, and inland final delivery.",
    description:
      "Bridge global manufacturing centers to inland North American distribution facilities under a single accountable logistics partner. We synchronize port container drayage, transloading, and long-haul inland distribution.",
    image: "/images/fleet-terminal.png".replace(".png", ".jpg"),
    sla: "Port-to-Door Coordinated Milestones",
    capacity: "20ft / 40ft / 40ft HC Container Drayage & Transload",
    coverage: "LA/Long Beach, Newark, Savannah, Houston & Global Partners",
    idealFor: [
      "Importers & exporters requiring unified port-to-warehouse execution",
      "Container deconsolidation & domestic FTL transloading",
      "Multimodal air-to-ground expedited handoffs",
    ],
    features: [
      "Zero-demurrage port appointment scheduling & chassis management",
      "Cross-dock container devanning into 53ft domestic trailers",
      "Incoterms advisory & international trade compliance documentation",
      "Unified tracking across port release and inland highway transit",
    ],
    equipment: ["20ft/40ft Tri-Axle Chassis", "53ft Transload Dry Vans", "Bonded Port Tractors"],
  },
  {
    slug: "expedited-shipping",
    title: "Expedited Shipping",
    shortTitle: "Expedited Shipping",
    tagline: "Team-driver non-stop hot-shot & air-ride freight for mission-critical deadlines.",
    description:
      "When line-down penalties or urgent medical/aerospace deliveries leave zero margin for delay, Turan Union deploys dedicated dual-driver sleeper teams and sprinter units that roll continuously within hours of dispatch confirmation.",
    image: "/images/hero-semi-truck.jpg",
    sla: "Sub-90-Minute Dispatch Confirmation",
    capacity: "Sprinter Vans (3,500 lbs) to Team 53ft Tractors (44,000 lbs)",
    coverage: "24/7/365 Continuous Continental Operations",
    idealFor: [
      "Automotive & aerospace line-down emergencies",
      "Time-critical hospital & clinical trial deliveries",
      "High-security product launches & trade show freight",
    ],
    features: [
      "Dual-CDL team drivers maximizing legal HOS continuous mileage",
      "Direct nonstop routing with proactive weather & traffic re-routing",
      "Real-time milestone pings & instant digital signature POD",
      "Priority dispatch desk with named operations coordinator",
    ],
    equipment: ["Team-Crewed Sleeper Tractors", "26ft Air-Ride Box Trucks", "High-Roof Cargo Sprinters"],
  },
  {
    slug: "dedicated-fleet",
    title: "Dedicated Fleet Services",
    shortTitle: "Dedicated Fleet",
    tagline: "Private-fleet capacity, reliability, and branding without capital depreciation or HR risk.",
    description:
      "Lock in guaranteed tractors, trailers, and vetted CDL-A drivers exclusively committed to your network. We assume fleet maintenance, DOT compliance, insurance, and driver recruitment while operating to your exact SOPs.",
    image: "/images/fleet-terminal.jpg",
    sla: "Guaranteed Daily Tractor & Driver Availability",
    capacity: "Custom 5 to 100+ Unit Dedicated Deployments",
    coverage: "Custom Regional Loops & Multi-Plant Shuttle Networks",
    idealFor: [
      "High-frequency plant-to-DC shuttle lanes",
      "Private retail store-delivery networks",
      "Shippers facing volatile spot-market capacity swings",
    ],
    features: [
      "Fixed predictable per-mile & weekly contract economics",
      "Custom trailer pooling & drop-and-hook yard velocity",
      "Full KPI scorecarding in your Smart Customer Portal",
      "Optional co-branded equipment & uniformed fleet drivers",
    ],
    equipment: ["Custom-Spec Class-8 Tractors", "Pooled 53ft Trailers", "Yard Spotter Tractors"],
  },
  {
    slug: "warehousing-distribution",
    title: "Warehousing & Distribution",
    shortTitle: "Warehousing",
    tagline: "High-bay strategic fulfillment, cross-docking, and inventory visibility at key freight gateways.",
    description:
      "Position inventory closer to end customers across our clean, high-security distribution facilities. Our WMS-ready cross-docking and pick-and-pack infrastructure accelerates order cycle times while cutting total outbound freight miles.",
    image: "/images/warehouse-distribution.jpg",
    sla: "Same-Day Cross-Dock & Order Turnaround",
    capacity: "Pallet Racking, Bulk Floor & Temp-Controlled Bays",
    coverage: "Chicago, Dallas, Newark, Los Angeles & Detroit Hubs",
    idealFor: [
      "Import transloading & regional buffer inventory",
      "Retail compliance labeling, kitting & pallet reconfiguration",
      "Seasonal surge storage paired with FTL/LTL distribution",
    ],
    features: [
      "24/7 video surveillance, access control & fire suppression",
      "Real-time SKU lot/serial inventory & EDI/API order sync",
      "High-velocity cross-docking directly from drayage to outbound linehaul",
      "Temperature-monitored storage zones for sensitive cargo",
    ],
    equipment: ["High-Bay Selective Racking", "Electric Reach Forklifts", "Dock Levelers & Yard Seals"],
  },
  {
    slug: "last-mile-delivery",
    title: "Last-Mile Delivery",
    shortTitle: "Last-Mile Delivery",
    tagline: "Precision urban final-mile distribution with scheduled dock windows and instant digital POD.",
    description:
      "Deliver the final leg with enterprise polish. Our agile box-truck and liftgate fleet executes commercial B2B drops, white-glove jobsite deliveries, and multi-stop metro routes with photo confirmation and digital recipient signatures.",
    image: "/images/last-mile-delivery.jpg",
    sla: "Precision 2-Hour Commercial Delivery Windows",
    capacity: "Liftgate Box Trucks & Urban Sprinter Fleet",
    coverage: "Top 35 North American Metro Statistical Areas",
    idealFor: [
      "Commercial construction & healthcare facility deliveries",
      "Retail store backroom replenishment",
      "High-touch office, IT & medical equipment installations",
    ],
    features: [
      "Mobile driver app capture of geo-stamped photos & recipient signature",
      "Two-person white-glove & inside-placement options",
      "Automated pre-arrival SMS/email ETA notifications",
      "Instant POD upload to Customer Portal within seconds of drop",
    ],
    equipment: ["26ft Liftgate Box Trucks", "Pallet Jacks & Strapping", "Urban Delivery Vans"],
  },
];

export function getServiceBySlug(slug: string): ServiceItem | undefined {
  return SERVICES_CATALOG.find((s) => s.slug === slug);
}
