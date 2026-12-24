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
    tagline: "Dedicated 53-foot capacity with direct point-to-point US transit and zero intermediate re-handling.",
    description:
      "Our flagship Full Truckload service provides exclusive trailer capacity for high-volume commercial freight across the United States. Every tractor is equipped with dual-mode ELD telematics, seal verification, and proactive dispatch monitoring.",
    image: "/images/hero-semi-truck.jpg",
    sla: "99.4% Target On-Time Dock Delivery",
    capacity: "Up to 45,000 lbs / 26–30 standard pallets",
    coverage: "All 48 Continental US States",
    idealFor: [
      "US manufacturing & industrial machinery",
      "Retail distribution center replenishment",
      "High-value palletized commercial goods",
      "Time-sensitive dock appointment schedules",
    ],
    features: [
      "Direct origin-to-destination US routing with zero cross-dock transfers",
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
    tagline: "Cost-optimized consolidated US freight for shipments from 1 to 12 pallets.",
    description:
      "Move partial truckloads across the US without paying for unused trailer space. Our regional hub-and-spoke LTL consolidation network pairs intelligent freight class rating with disciplined transit windows and low-claims handling.",
    image: "/images/warehouse-distribution.jpg",
    sla: "1–5 Business Days Regional & National USA",
    capacity: "150 lbs – 15,000 lbs (1–12 pallets)",
    coverage: "Major US Metro Terminals & Interstate Corridors",
    idealFor: [
      "Wholesale B2B replenishment orders",
      "E-commerce & omnichannel inventory balancing",
      "Spare parts, switchgear, and packaged components",
    ],
    features: [
      "Palletized barcode verification at every US hub scan",
      "Liftgate, inside delivery, and appointment scheduling options",
      "Transparent NMFC class calculation and volume LTL tiering",
      "Consolidated billing & automated customer portal reporting",
    ],
    equipment: ["28ft Pup Trailers", "53ft Consolidated Linehaul", "Liftgate Straight Trucks"],
  },
  {
    slug: "temperature-controlled",
    title: "Temperature-Controlled Reefer Freight",
    shortTitle: "Cold-Chain Reefer",
    tagline: "Multi-zone refrigerated & frozen US highway corridors with continuous thermal telemetry.",
    description:
      "Protect sensitive pharmaceuticals, biologics, fresh produce, and specialty foods across all 48 continental US states. Our late-model 53ft multi-temp reefer units maintain strict -20°F to +70°F tolerances with 24/7 probe monitoring.",
    image: "/images/reefer-cold-chain.jpg",
    sla: "24/7 Continuous Thermal & Reefer Compliance",
    capacity: "Up to 44,000 lbs Dual-Zone Temperature-Controlled",
    coverage: "All 48 Continental US States",
    idealFor: [
      "Food, beverage & agricultural cold-chain lanes",
      "US healthcare, biologics & pharmaceutical distribution",
      "Temperature-sensitive industrial & chemical products",
    ],
    features: [
      "Two-way cellular reefer telemetry & thermal excursion alerts",
      "Pre-cooled trailer verification and FSMA sanitation logs",
      "Direct interstate dry/frozen split-compartment capability",
      "Automated temperature charts archived in your Document Center",
    ],
    equipment: ["53ft Multi-Temp Reefer", "Thermoking Smart-Telemetry Trailers", "Air-Ride Sleeper Tractors"],
  },
  {
    slug: "flatbed-heavy-haul",
    title: "Flatbed & Step-Deck Freight",
    shortTitle: "Flatbed & Heavy Haul",
    tagline: "Open-deck 48ft & 53ft US interstate capacity for construction, steel, and industrial equipment.",
    description:
      "Move over-dimensional machinery, steel coils, lumber, and commercial building supplies safely across domestic US highways. Our experienced flatbed drivers handle heavy-duty tarping, chain securement, and state-by-state permit coordination.",
    image: "/images/cross-border-corridor.jpg",
    sla: "Strict DOT Securement & Zero-Damage Focus",
    capacity: "Up to 48,000 lbs Legal Open-Deck Payload",
    coverage: "All 48 Continental US States",
    idealFor: [
      "Heavy construction & industrial machinery",
      "Structural steel, lumber & piping materials",
      "Craned factory components requiring side/top loading",
    ],
    features: [
      "Heavy-duty 4ft, 6ft, and 8ft lumber/steel tarps & coil racks",
      "Compliant DOT chain, binder, and edge-protector securement",
      "Real-time checkpoint tracking along primary US corridors",
      "Dedicated US flatbed dispatchers for permit & escort routing",
    ],
    equipment: ["48ft / 53ft Aluminum Flatbeds", "53ft Step-Deck Trailers", "Heavy-Spec Sleeper Tractors"],
  },
  {
    slug: "expedited-shipping",
    title: "Expedited Shipping",
    shortTitle: "Expedited Shipping",
    tagline: "Team-driver non-stop US hot-shot & air-ride freight for mission-critical deadlines.",
    description:
      "When line-down penalties or urgent US hospital/aerospace deliveries leave zero margin for delay, Turan Union deploys dedicated dual-driver sleeper teams and sprinter units that roll continuously within hours of dispatch confirmation.",
    image: "/images/hero-semi-truck.jpg",
    sla: "Sub-90-Minute Dispatch Confirmation",
    capacity: "Sprinter Vans (3,500 lbs) to Team 53ft Tractors (44,000 lbs)",
    coverage: "24/7/365 Continuous Continental US Operations",
    idealFor: [
      "Automotive & aerospace line-down emergencies",
      "Time-critical hospital & clinical trial deliveries",
      "High-security product launches & US trade show freight",
    ],
    features: [
      "Dual-CDL team drivers maximizing legal HOS continuous mileage",
      "Direct nonstop US interstate routing with proactive weather re-routing",
      "Real-time milestone pings & instant digital signature POD",
      "Priority US dispatch desk with named operations coordinator",
    ],
    equipment: ["Team-Crewed Sleeper Tractors", "26ft Air-Ride Box Trucks", "High-Roof Cargo Sprinters"],
  },
  {
    slug: "dedicated-fleet",
    title: "Dedicated Fleet Services",
    shortTitle: "Dedicated Fleet",
    tagline: "Private-fleet US capacity, reliability, and branding without capital depreciation or HR risk.",
    description:
      "Lock in guaranteed tractors, trailers, and vetted CDL-A drivers exclusively committed to your US network. We assume fleet maintenance, DOT compliance, insurance, and driver recruitment while operating to your exact SOPs.",
    image: "/images/fleet-terminal.jpg",
    sla: "Guaranteed Daily Tractor & Driver Availability",
    capacity: "Custom 5 to 100+ Unit Dedicated Deployments",
    coverage: "Custom US Regional Loops & Multi-Plant Shuttle Networks",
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
    tagline: "High-bay strategic fulfillment, cross-docking, and inventory visibility at key US freight hubs.",
    description:
      "Position inventory closer to end customers across our clean, high-security US distribution facilities. Our WMS-ready cross-docking and pick-and-pack infrastructure accelerates order cycle times while cutting total outbound freight miles.",
    image: "/images/warehouse-distribution.jpg",
    sla: "Same-Day Cross-Dock & Order Turnaround",
    capacity: "Pallet Racking, Bulk Floor & Temp-Controlled Bays",
    coverage: "Chicago, Dallas, Newark, Los Angeles & Atlanta US Hubs",
    idealFor: [
      "Domestic US freight consolidation & regional buffer inventory",
      "Retail compliance labeling, kitting & pallet reconfiguration",
      "Seasonal surge storage paired with US FTL/LTL distribution",
    ],
    features: [
      "24/7 video surveillance, access control & fire suppression",
      "Real-time SKU lot/serial inventory & EDI/API order sync",
      "High-velocity cross-docking directly into outbound interstate linehaul",
      "Temperature-monitored storage zones for sensitive cargo",
    ],
    equipment: ["High-Bay Selective Racking", "Electric Reach Forklifts", "Dock Levelers & Yard Seals"],
  },
  {
    slug: "last-mile-delivery",
    title: "Last-Mile Delivery",
    shortTitle: "Last-Mile Delivery",
    tagline: "Precision urban US final-mile distribution with scheduled dock windows and instant digital POD.",
    description:
      "Deliver the final leg with enterprise polish. Our agile box-truck and liftgate fleet executes commercial B2B drops, white-glove jobsite deliveries, and multi-stop US metro routes with photo confirmation and digital recipient signatures.",
    image: "/images/last-mile-delivery.jpg",
    sla: "Precision 2-Hour Commercial Delivery Windows",
    capacity: "Liftgate Box Trucks & Urban Sprinter Fleet",
    coverage: "Top 35 US Metro Statistical Areas",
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
