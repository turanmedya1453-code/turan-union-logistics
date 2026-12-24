import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";
import {
  getClientIp,
  getSessionFromRequest,
  getStoredIdempotency,
  hasRole,
  recordAuditLog,
  saveIdempotencyResult,
  verifyEncryptedAdminRouteToken,
} from "@/lib/auth";
import { readBoundedJsonBody, withApiHandler } from "@/lib/api-handler";
import { encryptField, encryptPortalRouteToken, hashPassword, hashToken } from "@/lib/crypto";
import { enforceApiSecurityGuard } from "@/lib/security";
import { buildOtpAuthUri, generateBackupCodes, generateBase32Secret } from "@/lib/totp";
import { mergeSiteConfig, sanitizeBrandAssetUrl } from "@/lib/seed-defaults";
import { getServerSiteConfig } from "@/lib/site-config-server";
import { isValidPhotoUrl, queryTruckListings } from "@/lib/truck-listings";
import {
  DEFAULT_MAINTENANCE_MESSAGE,
  listFeatureControls,
  seedDefaultFeatureControls,
} from "@/lib/feature-controls";
import { buildLiveAnalyticsSnapshot, repairUnknownGeoSessions } from "@/lib/analytics-server";
import { getTelegramConfig, maskSecretToken, parseAdminChatIds, saveTelegramConfig, tgApiCall } from "@/lib/telegram-config";
import { ensureTelegramPollingStarted, verifyAndSyncBotUsernames } from "@/lib/telegram-bot-runner";
import {
  generateAiAssistantReply,
  listAiChatLogs,
  listAiKnowledge,
  type AiChatLogEntry,
  type AiKnowledgeEntry,
} from "@/lib/ai-engine";

function guardAdmin(req: NextRequest, token: string) {
  if (!verifyEncryptedAdminRouteToken(token)) {
    return { error: NextResponse.json({ error: "Not found" }, { status: 404 }) };
  }
  const session = getSessionFromRequest(req);
  if (!hasRole(session, ["admin", "dispatcher"])) {
    return { error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  }
  return { session: session! };
}

export async function GET(req: NextRequest, context: { params: Promise<{ token: string }> }) {
  return withApiHandler("GET /api/ops/[token]/overview", req, async () => {
  const guardErr = enforceApiSecurityGuard(req, { maxPerMin: 120, isAdminRoute: true });
  if (guardErr) return guardErr;

  const { token } = await context.params;
  const auth = guardAdmin(req, token);
  if (auth.error) return auth.error;

  const db = getDb();
  const countryFilter = req.nextUrl.searchParams.get("country")?.trim() || "";
  const pageFilter = req.nextUrl.searchParams.get("page")?.trim() || "";
  const dateFrom = req.nextUrl.searchParams.get("dateFrom")?.trim() || "";
  const dateTo = req.nextUrl.searchParams.get("dateTo")?.trim() || "";

  const shipments = db
    .prepare(`
      SELECT s.*, c.company_name as customer_company, u.name as driver_name, t.unit_number as truck_unit
      FROM shipments s
      LEFT JOIN customers c ON s.customer_id = c.id
      LEFT JOIN drivers d ON s.driver_id = d.id
      LEFT JOIN users u ON d.user_id = u.id
      LEFT JOIN trucks t ON s.truck_id = t.id
      ORDER BY s.id DESC
      LIMIT 300
    `)
    .all();

  const customers = db
    .prepare(`
      SELECT c.*, u.email, u.status as account_status
      FROM customers c
      LEFT JOIN users u ON c.user_id = u.id
      ORDER BY c.id DESC
      LIMIT 300
    `)
    .all();

  const drivers = db
    .prepare(`
      SELECT d.*, u.name, u.email, u.status as account_status, t.unit_number
      FROM drivers d
      JOIN users u ON d.user_id = u.id
      LEFT JOIN trucks t ON d.truck_id = t.id
      ORDER BY d.id DESC
      LIMIT 300
    `)
    .all();

  const trucks = db.prepare("SELECT * FROM trucks ORDER BY id DESC LIMIT 300").all();
  const quotes = db.prepare("SELECT * FROM quotes ORDER BY id DESC LIMIT 300").all();
  const invoices = db
    .prepare(`
      SELECT i.*, c.company_name, s.tracking_number
      FROM invoices i
      LEFT JOIN customers c ON i.customer_id = c.id
      LEFT JOIN shipments s ON i.shipment_id = s.id
      ORDER BY i.id DESC
      LIMIT 300
    `)
    .all();
  const documents = db
    .prepare("SELECT id, customer_id, shipment_id, doc_type, title, file_name, uploaded_by, created_at FROM documents ORDER BY id DESC LIMIT 300")
    .all();
  const inquiries = db.prepare("SELECT * FROM inquiries ORDER BY id DESC LIMIT 300").all();
  const applications = db.prepare("SELECT * FROM driver_applications ORDER BY id DESC LIMIT 300").all();
  const truckSellRequests = db.prepare("SELECT * FROM truck_sell_requests ORDER BY id DESC LIMIT 300").all();
  const blogPosts = db.prepare("SELECT * FROM blog_posts ORDER BY id DESC LIMIT 300").all();
  const users = db
    .prepare("SELECT id, email, name, role, company_name, phone, status, permissions_json, created_at FROM users ORDER BY id DESC")
    .all();
  const pricingRules = db.prepare("SELECT * FROM pricing_rules WHERE rule_key = 'default_north_america'").get();
  const auditLogs = db.prepare("SELECT * FROM audit_logs ORDER BY id DESC LIMIT 100").all();
  const analyticsSummary = db
    .prepare("SELECT event_type, path, COUNT(*) as total FROM analytics_events GROUP BY event_type, path ORDER BY total DESC LIMIT 20")
    .all();

  // Super Admin Site Config, Services, Campaigns, Custom Pages
  const siteConfig = getServerSiteConfig();
  const managedServices = db.prepare("SELECT * FROM managed_services ORDER BY sort_order ASC, id ASC").all();
  const campaigns = db.prepare("SELECT * FROM campaigns ORDER BY id DESC").all();
  const customPages = db.prepare("SELECT * FROM custom_pages ORDER BY id DESC").all();

  const isSuperAdmin = auth.session.role === "admin";
  if (isSuperAdmin) {
    await repairUnknownGeoSessions();
  }
  const analyticsSnapshot = isSuperAdmin
    ? buildLiveAnalyticsSnapshot({
        country: countryFilter || undefined,
        page: pageFilter || undefined,
        dateFrom: dateFrom || undefined,
        dateTo: dateTo || undefined,
      })
    : {
        summary: {
          activeVisitorsCount: 0,
          activeSessionsCount: 0,
          totalUniqueVisitors: 0,
          totalSessions: 0,
          formStarts: 0,
          formSubmits: 0,
          conversionRatePct: 0,
        },
        activeVisitors: [],
        visitorSessions: [],
        uniqueVisitorsList: [],
        visitorEvents: [],
        topPages: [],
        topButtons: [],
        serviceInterest: [],
        navigationFlows: [],
        trafficSources: [],
        dailyTraffic: [],
        weeklyTraffic: [],
        monthlyTraffic: [],
      };

  // Security Center
  const authSessions = db
    .prepare("SELECT * FROM auth_sessions ORDER BY created_at DESC LIMIT 80")
    .all();
  const securityAlerts = db
    .prepare("SELECT * FROM security_alerts ORDER BY resolved ASC, id DESC LIMIT 80")
    .all();
  const blockedIps = db
    .prepare("SELECT * FROM blocked_ips ORDER BY created_at DESC")
    .all();
  const adminIpAllowlist = db
    .prepare("SELECT * FROM admin_ip_allowlist ORDER BY created_at DESC")
    .all();

  const truckListings = queryTruckListings({ includeUnpublished: true });
  seedDefaultFeatureControls();
  const featureControls = listFeatureControls();
  const aiKnowledge: AiKnowledgeEntry[] = listAiKnowledge();
  const aiChatLogs: AiChatLogEntry[] = listAiChatLogs(60);

  const tgCfg = auth.session.role === "admin" ? getTelegramConfig() : null;
  const telegramStatus = tgCfg
    ? {
        adminBotConfigured: Boolean(tgCfg.adminBotToken),
        publicBotConfigured: Boolean(tgCfg.publicBotToken),
        adminBotMasked: maskSecretToken(tgCfg.adminBotToken),
        publicBotMasked: maskSecretToken(tgCfg.publicBotToken),
        adminChatId: tgCfg.adminChatId,
        notificationsEnabled: tgCfg.notificationsEnabled,
        adminBotUsername: tgCfg.adminBotUsername,
        publicBotUsername: tgCfg.publicBotUsername,
      }
    : undefined;

  return NextResponse.json({
    session: auth.session,
    shipments,
    customers,
    drivers,
    trucks,
    truckListings,
    featureControls,
    quotes,
    invoices,
    documents,
    inquiries,
    applications,
    truckSellRequests,
    blogPosts,
    users,
    pricingRules,
    auditLogs,
    analyticsSummary,
    siteConfig,
    managedServices,
    campaigns,
    customPages,
    analyticsSummaryData: analyticsSnapshot.summary,
    visitorSessions: analyticsSnapshot.visitorSessions,
    activeVisitors: analyticsSnapshot.activeVisitors,
    uniqueVisitorsList: analyticsSnapshot.uniqueVisitorsList,
    visitorEvents: analyticsSnapshot.visitorEvents,
    topPages: analyticsSnapshot.topPages,
    topButtons: analyticsSnapshot.topButtons,
    serviceInterest: analyticsSnapshot.serviceInterest,
    navigationFlows: analyticsSnapshot.navigationFlows,
    trafficSources: analyticsSnapshot.trafficSources,
    dailyTraffic: analyticsSnapshot.dailyTraffic,
    weeklyTraffic: analyticsSnapshot.weeklyTraffic,
    monthlyTraffic: analyticsSnapshot.monthlyTraffic,
    authSessions,
    securityAlerts,
    blockedIps,
    adminIpAllowlist,
    telegramStatus,
    aiKnowledge,
    aiChatLogs,
  });
  });
}

const adminActionSchema = z.discriminatedUnion("action", [
  // Site CMS & Design
  z.object({
    action: z.literal("save_site_config"),
    config: z.record(z.unknown()),
  }),
  z.object({
    action: z.literal("upsert_service"),
    id: z.coerce.number().optional(),
    slug: z.string().min(2),
    title: z.string().min(2),
    shortTitle: z.string().min(2),
    tagline: z.string().min(4),
    description: z.string().min(10),
    image: z.string().default("/images/hero-semi-truck.jpg"),
    sla: z.string().default("99.4% Target SLA"),
    capacity: z.string().default("Up to 45,000 lbs"),
    coverage: z.string().default("All 48 US States"),
    active: z.boolean().default(true),
  }),
  z.object({
    action: z.literal("delete_service"),
    id: z.coerce.number(),
  }),
  z.object({
    action: z.literal("update_service_image"),
    serviceId: z.coerce.number().int().positive(),
    image: z.string().min(2).max(500),
  }),
  z.object({
    action: z.literal("upsert_campaign"),
    id: z.coerce.number().optional(),
    title: z.string().min(2),
    badgeText: z.string().min(1),
    description: z.string().min(4),
    ctaLabel: z.string().min(1),
    ctaHref: z.string().min(1),
    discountPct: z.coerce.number().min(0).max(80).default(0),
    active: z.boolean().default(true),
  }),
  z.object({
    action: z.literal("delete_campaign"),
    id: z.coerce.number(),
  }),
  z.object({
    action: z.literal("upsert_custom_page"),
    id: z.coerce.number().optional(),
    slug: z.string().min(2).max(80),
    title: z.string().min(2).max(160),
    subtitle: z.string().min(2).max(300),
    heroImage: z.string().default("/images/hero-semi-truck.jpg"),
    bodyContent: z.string().min(10),
    ctaLabel: z.string().optional(),
    ctaHref: z.string().optional(),
    showInNav: z.boolean().default(true),
    published: z.boolean().default(true),
  }),
  z.object({
    action: z.literal("delete_custom_page"),
    id: z.coerce.number(),
  }),

  // Shipments & Fleet
  z.object({
    action: z.literal("create_shipment"),
    customerId: z.coerce.number().optional().nullable(),
    driverId: z.coerce.number().optional().nullable(),
    truckId: z.coerce.number().optional().nullable(),
    serviceType: z.string().min(2),
    status: z.enum(["Pending", "Picked Up", "In Transit", "At Distribution Center", "Out for Delivery", "Delivered"]),
    originCity: z.string().min(2),
    originState: z.string().min(2),
    destCity: z.string().min(2),
    destState: z.string().min(2),
    weightLbs: z.coerce.number().min(100),
    cargoType: z.string().min(2),
    distanceMiles: z.coerce.number().min(10),
    estimatedDelivery: z.string().min(4),
  }),
  z.object({
    action: z.literal("update_shipment"),
    shipmentId: z.coerce.number(),
    status: z.enum(["Pending", "Picked Up", "In Transit", "At Distribution Center", "Out for Delivery", "Delivered"]),
    currentLocation: z.string().min(2),
    driverId: z.coerce.number().optional().nullable(),
    truckId: z.coerce.number().optional().nullable(),
    notes: z.string().optional(),
  }),
  z.object({
    action: z.literal("create_truck"),
    unitNumber: z.string().min(2),
    makeModel: z.string().min(2),
    year: z.coerce.number().min(2005).max(2030),
    vin: z.string().min(6),
    licensePlate: z.string().min(2),
    equipmentType: z.string().min(2),
    eldDeviceId: z.string().optional(),
  }),
  z.object({
    action: z.literal("update_truck_status"),
    truckId: z.coerce.number(),
    status: z.enum(["active", "maintenance", "idle"]),
  }),
  z.object({
    action: z.literal("assign_driver_truck"),
    driverId: z.coerce.number(),
    truckId: z.coerce.number().nullable(),
    status: z.enum(["available", "on_route", "off_duty"]),
  }),

  // Quotes, Inquiries, Invoices, CMS, Pricing
  z.object({
    action: z.literal("update_quote_status"),
    quoteId: z.coerce.number(),
    status: z.enum(["draft", "submitted", "approved", "converted"]),
  }),
  z.object({
    action: z.literal("update_inquiry_status"),
    inquiryId: z.coerce.number(),
    status: z.enum(["new", "contacted", "qualified", "closed"]),
  }),
  z.object({
    action: z.literal("update_application_status"),
    applicationId: z.coerce.number(),
    status: z.enum(["new", "reviewing", "approved", "archived"]),
  }),
  z.object({
    action: z.literal("create_invoice"),
    customerId: z.coerce.number(),
    shipmentId: z.coerce.number().optional().nullable(),
    amountUsd: z.coerce.number().positive(),
    dueDate: z.string().min(4),
  }),
  z.object({
    action: z.literal("update_invoice_status"),
    invoiceId: z.coerce.number(),
    status: z.enum(["unpaid", "paid", "overdue"]),
  }),
  z.object({
    action: z.literal("save_pricing_rules"),
    baseRatePerMile: z.coerce.number().positive(),
    minCharge: z.coerce.number().positive(),
    fuelSurchargePct: z.coerce.number().min(0).max(100),
    expressMultiplier: z.coerce.number().min(1).max(5),
    priorityMultiplier: z.coerce.number().min(1).max(6),
    reeferSurchargePct: z.coerce.number().min(0).max(100),
    hazmatSurchargePct: z.coerce.number().min(0).max(100),
  }),
  z.object({
    action: z.literal("create_blog_post"),
    title: z.string().min(5).max(180),
    category: z.string().min(2).max(50),
    excerpt: z.string().min(10).max(400),
    content: z.string().min(20).max(8000),
    imageUrl: z.string().default("/images/hero-semi-truck.jpg"),
  }),
  z.object({
    action: z.literal("toggle_blog_publish"),
    postId: z.coerce.number(),
    published: z.boolean(),
  }),
  z.object({
    action: z.literal("delete_blog_post"),
    postId: z.coerce.number(),
  }),

  // Users, Security & Crypto Links
  z.object({
    action: z.literal("update_user_role"),
    userId: z.coerce.number(),
    role: z.enum(["admin", "dispatcher", "customer", "driver"]),
    status: z.enum(["active", "suspended"]),
    name: z.string().min(2).optional(),
  }),
  z.object({
    action: z.literal("delete_user"),
    userId: z.coerce.number(),
  }),
  z.object({
    action: z.literal("create_user"),
    name: z.string().min(2),
    email: z.string().email(),
    password: z.string().min(8),
    role: z.enum(["admin", "dispatcher", "customer", "driver"]),
    companyName: z.string().optional(),
    phone: z.string().optional(),
  }),
  z.object({
    action: z.literal("revoke_auth_session"),
    jti: z.string().min(4),
  }),
  z.object({
    action: z.literal("block_ip"),
    ipAddress: z.string().min(3),
    reason: z.string().min(2).default("Manual Super Admin block"),
  }),
  z.object({
    action: z.literal("unblock_ip"),
    ipAddress: z.string().min(3),
  }),
  z.object({
    action: z.literal("resolve_security_alert"),
    alertId: z.coerce.number(),
  }),
  z.object({ action: z.literal("rotate_admin_link") }),
  z.object({ action: z.literal("rotate_driver_link") }),
  z.object({ action: z.literal("rotate_customer_link") }),
  z.object({
    action: z.literal("add_allowlist_ip"),
    ipAddress: z.string().min(3),
    label: z.string().min(2).default("Authorized Office"),
  }),
  z.object({
    action: z.literal("remove_allowlist_ip"),
    ipAddress: z.string().min(3),
  }),
  z.object({
    action: z.literal("rotate_2fa_secret"),
  }),

  // Truck Sales Listings Management
  z.object({
    action: z.literal("create_truck_listing"),
    title: z.string().max(160).optional(),
    make: z.string().min(2).max(80),
    model: z.string().min(1).max(80),
    year: z.coerce.number().int().min(1985).max(2030),
    mileage: z.coerce.number().int().min(0).max(5_000_000),
    engine: z.string().min(2).max(120),
    transmission: z.string().min(2).max(120),
    fuelType: z.string().min(2).max(60),
    location: z.string().min(2).max(120),
    priceUsd: z.coerce.number().min(0).max(5_000_000),
    vin: z.string().max(40).optional(),
    sleeperType: z.string().max(80).optional(),
    axleConfig: z.string().max(60).optional(),
    horsepower: z.coerce.number().int().min(0).max(2000).optional(),
    exteriorColor: z.string().max(60).optional(),
    description: z.string().min(5).max(4000),
    photos: z.array(z.string()).max(12).default([]),
    status: z.enum(["active", "sold", "pending"]).default("active"),
    featured: z.boolean().default(false),
    published: z.boolean().default(true),
    sellerName: z.string().max(100).optional(),
    sellerPhone: z.string().max(40).optional(),
    sellerEmail: z.string().email().optional(),
  }),
  z.object({
    action: z.literal("update_truck_listing"),
    listingId: z.coerce.number().int().positive(),
    title: z.string().max(160).optional(),
    make: z.string().min(2).max(80),
    model: z.string().min(1).max(80),
    year: z.coerce.number().int().min(1985).max(2030),
    mileage: z.coerce.number().int().min(0).max(5_000_000),
    engine: z.string().min(2).max(120),
    transmission: z.string().min(2).max(120),
    fuelType: z.string().min(2).max(60),
    location: z.string().min(2).max(120),
    priceUsd: z.coerce.number().min(0).max(5_000_000),
    vin: z.string().max(40).optional(),
    sleeperType: z.string().max(80).optional(),
    axleConfig: z.string().max(60).optional(),
    horsepower: z.coerce.number().int().min(0).max(2000).optional(),
    exteriorColor: z.string().max(60).optional(),
    description: z.string().min(5).max(4000),
    photos: z.array(z.string()).max(12).default([]),
    status: z.enum(["active", "sold", "pending"]).default("active"),
    featured: z.boolean().default(false),
    published: z.boolean().default(true),
    sellerName: z.string().max(100).optional(),
    sellerPhone: z.string().max(40).optional(),
    sellerEmail: z.string().email().optional(),
  }),
  z.object({
    action: z.literal("update_truck_listing_meta"),
    listingId: z.coerce.number().int().positive(),
    status: z.enum(["active", "sold", "pending"]).optional(),
    featured: z.boolean().optional(),
    published: z.boolean().optional(),
  }),
  z.object({
    action: z.literal("delete_truck_listing"),
    listingId: z.coerce.number().int().positive(),
  }),
  z.object({
    action: z.literal("update_truck_sell_status"),
    sellRequestId: z.coerce.number().int().positive(),
    status: z.enum(["new", "reviewing", "listed", "purchased", "archived"]),
  }),

  // Button & Feature Management System (Super Admin ONLY)
  z.object({
    action: z.literal("toggle_feature_control"),
    controlKey: z.string().min(2).max(80),
    isEnabled: z.boolean(),
  }),
  z.object({
    action: z.literal("save_feature_control"),
    controlKey: z.string().min(2).max(80),
    label: z.string().min(2).max(160),
    category: z.enum(["navigation", "hero", "services", "tools"]),
    description: z.string().min(2).max(500),
    routePath: z.string().max(120).nullable().optional(),
    isEnabled: z.boolean(),
    maintenanceMessage: z.string().min(5).max(500),
  }),
  z.object({
    action: z.literal("create_feature_control"),
    controlKey: z.string().min(2).max(80),
    label: z.string().min(2).max(160),
    category: z.enum(["navigation", "hero", "services", "tools"]).default("tools"),
    description: z.string().min(2).max(500),
    routePath: z.string().max(120).nullable().optional(),
    maintenanceMessage: z.string().max(500).optional(),
  }),
  z.object({
    action: z.literal("delete_feature_control"),
    controlKey: z.string().min(2).max(80),
  }),

  // Telegram Command & Portal Bot Configuration (Super Admin ONLY)
  z.object({
    action: z.literal("save_telegram_config"),
    adminBotToken: z.string().max(200).optional(),
    publicBotToken: z.string().max(200).optional(),
    adminChatId: z.string().max(60).optional(),
    notificationsEnabled: z.boolean().optional(),
  }),
  z.object({
    action: z.literal("test_telegram_bots"),
  }),

  // AI Logistics Assistant Knowledge & Training Center (Super Admin ONLY)
  z.object({
    action: z.literal("upsert_ai_knowledge"),
    id: z.coerce.number().int().positive().optional(),
    topicKey: z.string().min(2).max(80),
    category: z.string().min(2).max(40).default("company_policy"),
    keywords: z.string().min(2).max(500),
    questionEn: z.string().min(2).max(400),
    questionTr: z.string().min(2).max(400),
    questionRu: z.string().min(2).max(400),
    answerEn: z.string().min(2).max(2000),
    answerTr: z.string().min(2).max(2000),
    answerRu: z.string().min(2).max(2000),
    ctaLabel: z.string().max(80).optional(),
    ctaHref: z.string().max(160).optional(),
    priority: z.coerce.number().int().min(1).max(100).default(80),
    isActive: z.boolean().default(true),
  }),
  z.object({
    action: z.literal("toggle_ai_knowledge"),
    id: z.coerce.number().int().positive(),
    isActive: z.boolean(),
  }),
  z.object({
    action: z.literal("delete_ai_knowledge"),
    id: z.coerce.number().int().positive(),
  }),
  z.object({
    action: z.literal("test_ai_prompt"),
    message: z.string().min(1).max(1000),
    lang: z.enum(["en", "tr", "ru"]).optional(),
  }),
]);

export async function POST(req: NextRequest, context: { params: Promise<{ token: string }> }) {
  return withApiHandler("POST /api/ops/[token]/overview", req, async () => {
  const bounded = await readBoundedJsonBody(req, 524_288);
  if (!bounded.ok) return bounded.response;

  const guardErr = enforceApiSecurityGuard(req, { maxPerMin: 90, inspectBodyText: bounded.rawText, isAdminRoute: true });
  if (guardErr) return guardErr;

  const { token } = await context.params;
  const auth = guardAdmin(req, token);
  if (auth.error) return auth.error;

  const parsed = adminActionSchema.safeParse(bounded.data);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid admin action" }, { status: 400 });
  }

  const db = getDb();
  const ip = getClientIp(req);
  const d = parsed.data;

  // --- SITE CMS ACTIONS ---
  if (d.action === "save_site_config") {
    const normalized = mergeSiteConfig(d.config);
    db.prepare("INSERT OR REPLACE INTO site_config (key, value_json, updated_at) VALUES ('main', ?, datetime('now'))").run(
      JSON.stringify(normalized)
    );
    recordAuditLog({
      actorUserId: auth.session.uid,
      actorEmail: auth.session.email,
      action: "UPDATE_SITE_CONFIG",
      targetType: "site_config",
      targetId: "main",
      ipAddress: ip,
    });
    return NextResponse.json({ ok: true, siteConfig: normalized });
  }

  if (d.action === "update_service_image") {
    const cleanImg = sanitizeBrandAssetUrl(d.image, "/images/hero-semi-truck.jpg") || "/images/hero-semi-truck.jpg";
    db.prepare("UPDATE managed_services SET image = ?, updated_at = datetime('now') WHERE id = ?").run(
      cleanImg,
      d.serviceId
    );
    recordAuditLog({
      actorUserId: auth.session.uid,
      actorEmail: auth.session.email,
      action: "UPDATE_SERVICE_IMAGE",
      targetType: "service",
      targetId: String(d.serviceId),
      details: { image: cleanImg },
      ipAddress: ip,
    });
    return NextResponse.json({ ok: true });
  }

  if (d.action === "upsert_service") {
    const cleanSlug = d.slug.toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-|-$/g, "");
    if (d.id) {
      db.prepare(`
        UPDATE managed_services
        SET slug = ?, title = ?, short_title = ?, tagline = ?, description = ?, image = ?, sla = ?, capacity = ?, coverage = ?, active = ?, updated_at = datetime('now')
        WHERE id = ?
      `).run(cleanSlug, d.title, d.shortTitle, d.tagline, d.description, d.image, d.sla, d.capacity, d.coverage, d.active ? 1 : 0, d.id);
    } else {
      db.prepare(`
        INSERT INTO managed_services (slug, title, short_title, tagline, description, image, sla, capacity, coverage, ideal_for_json, features_json, equipment_json, active)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, '["Commercial Supply Chains"]', '["24/7 Dispatch Support"]', '["53ft Air-Ride Equipment"]', ?)
      `).run(cleanSlug, d.title, d.shortTitle, d.tagline, d.description, d.image, d.sla, d.capacity, d.coverage, d.active ? 1 : 0);
    }
    recordAuditLog({ actorUserId: auth.session.uid, actorEmail: auth.session.email, action: "UPSERT_SERVICE", targetType: "service", targetId: cleanSlug, ipAddress: ip });
    return NextResponse.json({ ok: true });
  }

  if (d.action === "delete_service") {
    db.prepare("DELETE FROM managed_services WHERE id = ?").run(d.id);
    recordAuditLog({ actorUserId: auth.session.uid, actorEmail: auth.session.email, action: "DELETE_SERVICE", targetType: "service", targetId: d.id, ipAddress: ip });
    return NextResponse.json({ ok: true });
  }

  if (d.action === "upsert_campaign") {
    if (d.id) {
      db.prepare("UPDATE campaigns SET title = ?, badge_text = ?, description = ?, cta_label = ?, cta_href = ?, discount_pct = ?, active = ? WHERE id = ?").run(
        d.title, d.badgeText, d.description, d.ctaLabel, d.ctaHref, d.discountPct, d.active ? 1 : 0, d.id
      );
    } else {
      db.prepare("INSERT INTO campaigns (title, badge_text, description, cta_label, cta_href, discount_pct, active) VALUES (?, ?, ?, ?, ?, ?, ?)").run(
        d.title, d.badgeText, d.description, d.ctaLabel, d.ctaHref, d.discountPct, d.active ? 1 : 0
      );
    }
    recordAuditLog({ actorUserId: auth.session.uid, actorEmail: auth.session.email, action: "UPSERT_CAMPAIGN", targetType: "campaign", targetId: d.title, ipAddress: ip });
    return NextResponse.json({ ok: true });
  }

  if (d.action === "delete_campaign") {
    db.prepare("DELETE FROM campaigns WHERE id = ?").run(d.id);
    return NextResponse.json({ ok: true });
  }

  if (d.action === "upsert_custom_page") {
    const cleanSlug = d.slug.toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-|-$/g, "");
    if (d.id) {
      db.prepare(`
        UPDATE custom_pages SET slug = ?, title = ?, subtitle = ?, hero_image = ?, body_content = ?, cta_label = ?, cta_href = ?, show_in_nav = ?, published = ?, updated_at = datetime('now')
        WHERE id = ?
      `).run(cleanSlug, d.title, d.subtitle, d.heroImage, d.bodyContent, d.ctaLabel || null, d.ctaHref || null, d.showInNav ? 1 : 0, d.published ? 1 : 0, d.id);
    } else {
      db.prepare(`
        INSERT INTO custom_pages (slug, title, subtitle, hero_image, body_content, cta_label, cta_href, show_in_nav, published)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(cleanSlug, d.title, d.subtitle, d.heroImage, d.bodyContent, d.ctaLabel || null, d.ctaHref || null, d.showInNav ? 1 : 0, d.published ? 1 : 0);
    }
    recordAuditLog({ actorUserId: auth.session.uid, actorEmail: auth.session.email, action: "UPSERT_CUSTOM_PAGE", targetType: "custom_page", targetId: cleanSlug, ipAddress: ip });
    return NextResponse.json({ ok: true, slug: cleanSlug });
  }

  if (d.action === "delete_custom_page") {
    db.prepare("DELETE FROM custom_pages WHERE id = ?").run(d.id);
    return NextResponse.json({ ok: true });
  }

  // --- SHIPMENTS & FLEET ---
  if (d.action === "create_shipment") {
    const idemKey = req.headers.get("idempotency-key");
    if (idemKey) {
      const cached = getStoredIdempotency(idemKey, "POST:/api/ops/overview:create_shipment");
      if (cached) return NextResponse.json(cached.payload, { status: cached.statusCode });
    }
    const tn = `TU-2026-${Math.floor(10000 + Math.random() * 89999)}`;
    const res = db
      .prepare(`
        INSERT INTO shipments (
          tracking_number, customer_id, driver_id, truck_id, service_type, status,
          origin_city, origin_state, origin_country, origin_lat, origin_lng,
          dest_city, dest_state, dest_country, dest_lat, dest_lng,
          current_location, current_lat, current_lng,
          weight_lbs, cargo_type, distance_miles, estimated_delivery, data_source
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'USA', 41.8781, -87.6298, ?, ?, 'USA', 32.7767, -96.7970, ?, 41.8781, -87.6298, ?, ?, ?, ?, 'admin_dispatch')
      `)
      .run(
        tn, d.customerId || null, d.driverId || null, d.truckId || null, d.serviceType, d.status,
        d.originCity, d.originState, d.destCity, d.destState, `${d.originCity}, ${d.originState} Dispatch Terminal`,
        d.weightLbs, d.cargoType, d.distanceMiles, d.estimatedDelivery
      );
    db.prepare("INSERT INTO shipment_events (shipment_id, status, location, notes, recorded_by) VALUES (?, ?, ?, ?, ?)").run(
      Number(res.lastInsertRowid), d.status, `${d.originCity}, ${d.originState}`, "Shipment created by Super Admin", auth.session.email
    );
    recordAuditLog({ actorUserId: auth.session.uid, actorEmail: auth.session.email, action: "CREATE_SHIPMENT", targetType: "shipment", targetId: tn, ipAddress: ip });
    const out = { ok: true, trackingNumber: tn };
    saveIdempotencyResult(idemKey, "POST:/api/ops/overview:create_shipment", 200, out);
    return NextResponse.json(out);
  }

  if (d.action === "update_shipment") {
    db.prepare("UPDATE shipments SET status = ?, current_location = ?, driver_id = ?, truck_id = ?, updated_at = datetime('now') WHERE id = ?").run(
      d.status, d.currentLocation, d.driverId || null, d.truckId || null, d.shipmentId
    );
    db.prepare("INSERT INTO shipment_events (shipment_id, status, location, notes, recorded_by) VALUES (?, ?, ?, ?, ?)").run(
      d.shipmentId, d.status, d.currentLocation, d.notes || "Updated by Super Admin", auth.session.email
    );
    recordAuditLog({ actorUserId: auth.session.uid, actorEmail: auth.session.email, action: "UPDATE_SHIPMENT", targetType: "shipment", targetId: d.shipmentId, ipAddress: ip });
    return NextResponse.json({ ok: true });
  }

  if (d.action === "create_truck") {
    db.prepare("INSERT INTO trucks (unit_number, make_model, year, vin, license_plate, equipment_type, eld_device_id, status) VALUES (?, ?, ?, ?, ?, ?, ?, 'active')").run(
      d.unitNumber, d.makeModel, d.year, d.vin, d.licensePlate, d.equipmentType, d.eldDeviceId || null
    );
    recordAuditLog({ actorUserId: auth.session.uid, actorEmail: auth.session.email, action: "CREATE_TRUCK", targetType: "truck", targetId: d.unitNumber, ipAddress: ip });
    return NextResponse.json({ ok: true });
  }

  if (d.action === "update_truck_status") {
    db.prepare("UPDATE trucks SET status = ? WHERE id = ?").run(d.status, d.truckId);
    return NextResponse.json({ ok: true });
  }

  if (d.action === "assign_driver_truck") {
    db.prepare("UPDATE drivers SET truck_id = ?, status = ? WHERE id = ?").run(d.truckId, d.status, d.driverId);
    return NextResponse.json({ ok: true });
  }

  // --- QUOTES, INVOICES, LEADS, CMS, PRICING ---
  if (d.action === "update_quote_status") {
    db.prepare("UPDATE quotes SET status = ? WHERE id = ?").run(d.status, d.quoteId);
    recordAuditLog({ actorUserId: auth.session.uid, actorEmail: auth.session.email, action: "CRM_UPDATE_QUOTE_STATUS", targetType: "quote", targetId: String(d.quoteId), details: { status: d.status }, ipAddress: ip });
    return NextResponse.json({ ok: true });
  }
  if (d.action === "update_inquiry_status") {
    db.prepare("UPDATE inquiries SET status = ? WHERE id = ?").run(d.status, d.inquiryId);
    recordAuditLog({ actorUserId: auth.session.uid, actorEmail: auth.session.email, action: "CRM_UPDATE_INQUIRY_STATUS", targetType: "inquiry", targetId: String(d.inquiryId), details: { status: d.status }, ipAddress: ip });
    return NextResponse.json({ ok: true });
  }
  if (d.action === "update_application_status") {
    db.prepare("UPDATE driver_applications SET status = ? WHERE id = ?").run(d.status, d.applicationId);
    recordAuditLog({ actorUserId: auth.session.uid, actorEmail: auth.session.email, action: "CRM_UPDATE_DRIVER_APPLICATION", targetType: "driver_application", targetId: String(d.applicationId), details: { status: d.status }, ipAddress: ip });
    return NextResponse.json({ ok: true });
  }
  if (d.action === "update_truck_sell_status") {
    db.prepare("UPDATE truck_sell_requests SET status = ? WHERE id = ?").run(d.status, d.sellRequestId);
    recordAuditLog({ actorUserId: auth.session.uid, actorEmail: auth.session.email, action: "CRM_UPDATE_TRUCK_SELL_STATUS", targetType: "truck_sell_request", targetId: String(d.sellRequestId), details: { status: d.status }, ipAddress: ip });
    return NextResponse.json({ ok: true });
  }
  if (d.action === "create_invoice") {
    const idemKey = req.headers.get("idempotency-key");
    if (idemKey) {
      const cached = getStoredIdempotency(idemKey, "POST:/api/ops/overview:create_invoice");
      if (cached) return NextResponse.json(cached.payload, { status: cached.statusCode });
    }
    const invNum = `INV-2026-${Math.floor(1000 + Math.random() * 8999)}`;
    db.prepare("INSERT INTO invoices (invoice_number, customer_id, shipment_id, amount_usd, status, due_date) VALUES (?, ?, ?, ?, 'unpaid', ?)").run(
      invNum, d.customerId, d.shipmentId || null, d.amountUsd, d.dueDate
    );
    const out = { ok: true, invoiceNumber: invNum };
    saveIdempotencyResult(idemKey, "POST:/api/ops/overview:create_invoice", 200, out);
    return NextResponse.json(out);
  }
  if (d.action === "update_invoice_status") {
    db.prepare("UPDATE invoices SET status = ? WHERE id = ?").run(d.status, d.invoiceId);
    return NextResponse.json({ ok: true });
  }
  if (d.action === "save_pricing_rules") {
    db.prepare(`
      UPDATE pricing_rules SET base_rate_per_mile = ?, min_charge = ?, fuel_surcharge_pct = ?, express_multiplier = ?, priority_multiplier = ?, reefer_surcharge_pct = ?, hazmat_surcharge_pct = ?, updated_at = datetime('now')
      WHERE rule_key = 'default_north_america'
    `).run(d.baseRatePerMile, d.minCharge, d.fuelSurchargePct, d.expressMultiplier, d.priorityMultiplier, d.reeferSurchargePct, d.hazmatSurchargePct);
    recordAuditLog({ actorUserId: auth.session.uid, actorEmail: auth.session.email, action: "UPDATE_PRICING_RULES", targetType: "pricing_rules", targetId: "default_north_america", ipAddress: ip });
    return NextResponse.json({ ok: true });
  }
  if (d.action === "create_blog_post") {
    const slug = `${d.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}-${Math.floor(100 + Math.random() * 899)}`;
    db.prepare("INSERT INTO blog_posts (slug, title, category, excerpt, content, image_url, author, published) VALUES (?, ?, ?, ?, ?, ?, ?, 1)").run(
      slug, d.title.trim(), d.category.trim(), d.excerpt.trim(), d.content.trim(), d.imageUrl, auth.session.name
    );
    return NextResponse.json({ ok: true, slug });
  }
  if (d.action === "toggle_blog_publish") {
    db.prepare("UPDATE blog_posts SET published = ? WHERE id = ?").run(d.published ? 1 : 0, d.postId);
    return NextResponse.json({ ok: true });
  }
  if (d.action === "delete_blog_post") {
    db.prepare("DELETE FROM blog_posts WHERE id = ?").run(d.postId);
    return NextResponse.json({ ok: true });
  }

  // --- USERS, SECURITY & LINKS ---
  if (d.action === "update_user_role") {
    if (auth.session.role !== "admin") return NextResponse.json({ error: "Admin role required." }, { status: 403 });
    if (d.name) {
      db.prepare("UPDATE users SET role = ?, status = ?, name = ? WHERE id = ?").run(d.role, d.status, d.name.trim(), d.userId);
    } else {
      db.prepare("UPDATE users SET role = ?, status = ? WHERE id = ?").run(d.role, d.status, d.userId);
    }
    recordAuditLog({ actorUserId: auth.session.uid, actorEmail: auth.session.email, action: "UPDATE_USER_ROLE", targetType: "user", targetId: d.userId, details: { role: d.role, status: d.status }, ipAddress: ip });
    return NextResponse.json({ ok: true });
  }
  if (d.action === "delete_user") {
    if (auth.session.role !== "admin") return NextResponse.json({ error: "Admin role required." }, { status: 403 });
    if (d.userId === auth.session.uid) return NextResponse.json({ error: "Cannot delete your own active admin account." }, { status: 400 });
    db.prepare("DELETE FROM users WHERE id = ?").run(d.userId);
    recordAuditLog({ actorUserId: auth.session.uid, actorEmail: auth.session.email, action: "DELETE_USER", targetType: "user", targetId: d.userId, ipAddress: ip });
    return NextResponse.json({ ok: true });
  }
  if (d.action === "create_user") {
    if (auth.session.role !== "admin") return NextResponse.json({ error: "Admin role required." }, { status: 403 });
    const exists = db.prepare("SELECT id FROM users WHERE lower(email) = lower(?)").get(d.email.trim());
    if (exists) return NextResponse.json({ error: "Email already exists." }, { status: 409 });
    const uRes = db.prepare("INSERT INTO users (email, password_hash, name, role, company_name, phone, status) VALUES (?, ?, ?, ?, ?, ?, 'active')").run(
      d.email.trim().toLowerCase(), hashPassword(d.password), d.name.trim(), d.role, d.companyName || "Turan Union", d.phone || ""
    );
    const uid = Number(uRes.lastInsertRowid);
    if (d.role === "customer") {
      db.prepare("INSERT INTO customers (user_id, company_name, account_code, primary_contact) VALUES (?, ?, ?, ?)").run(uid, d.companyName || d.name, `TU-CUST-${1050 + uid}`, d.name);
    } else if (d.role === "driver") {
      db.prepare("INSERT INTO drivers (user_id, license_number, license_state, phone) VALUES (?, ?, ?, ?)").run(uid, `CDL-A-${100000 + uid}`, "IL", d.phone || "+1 (312) 555-0100");
    }
    recordAuditLog({ actorUserId: auth.session.uid, actorEmail: auth.session.email, action: "CREATE_USER", targetType: "user", targetId: uid, ipAddress: ip });
    return NextResponse.json({ ok: true });
  }

  if (d.action === "revoke_auth_session") {
    db.prepare("UPDATE auth_sessions SET revoked = 1 WHERE jti = ?").run(d.jti);
    recordAuditLog({ actorUserId: auth.session.uid, actorEmail: auth.session.email, action: "REVOKE_AUTH_SESSION", targetType: "auth_session", targetId: d.jti, ipAddress: ip });
    return NextResponse.json({ ok: true });
  }

  if (d.action === "block_ip") {
    db.prepare("INSERT OR REPLACE INTO blocked_ips (ip_address, reason, blocked_by) VALUES (?, ?, ?)").run(d.ipAddress.trim(), d.reason, auth.session.email);
    recordAuditLog({ actorUserId: auth.session.uid, actorEmail: auth.session.email, action: "BLOCK_IP", targetType: "ip", targetId: d.ipAddress, ipAddress: ip });
    return NextResponse.json({ ok: true });
  }

  if (d.action === "unblock_ip") {
    db.prepare("DELETE FROM blocked_ips WHERE ip_address = ?").run(d.ipAddress.trim());
    recordAuditLog({ actorUserId: auth.session.uid, actorEmail: auth.session.email, action: "UNBLOCK_IP", targetType: "ip", targetId: d.ipAddress, ipAddress: ip });
    return NextResponse.json({ ok: true });
  }

  if (d.action === "resolve_security_alert") {
    db.prepare("UPDATE security_alerts SET resolved = 1 WHERE id = ?").run(d.alertId);
    return NextResponse.json({ ok: true });
  }

  if (d.action === "rotate_admin_link") {
    if (auth.session.role !== "admin") return NextResponse.json({ error: "Admin required." }, { status: 403 });
    const nextKeyId = `v${Date.now()}`;
    const { token: newToken, tokenHash } = encryptPortalRouteToken("turan-ops-admin", nextKeyId);
    db.prepare("INSERT OR REPLACE INTO system_settings (key, value, updated_at) VALUES ('admin_route_token_hash', ?, datetime('now'))").run(tokenHash);
    db.prepare("INSERT OR REPLACE INTO system_settings (key, value, updated_at) VALUES ('admin_route_key_id', ?, datetime('now'))").run(nextKeyId);
    recordAuditLog({ actorUserId: auth.session.uid, actorEmail: auth.session.email, action: "ROTATE_ADMIN_ROUTE", targetType: "system_settings", targetId: nextKeyId, ipAddress: ip });
    return NextResponse.json({ ok: true, newAdminPath: `/ops/${newToken}` });
  }

  if (d.action === "rotate_driver_link") {
    if (auth.session.role !== "admin") return NextResponse.json({ error: "Admin required." }, { status: 403 });
    const nextKeyId = `v${Date.now()}`;
    const { token: newToken, tokenHash } = encryptPortalRouteToken("turan-driver-portal", nextKeyId);
    db.prepare("INSERT OR REPLACE INTO system_settings (key, value, updated_at) VALUES ('driver_route_token_hash', ?, datetime('now'))").run(tokenHash);
    db.prepare("INSERT OR REPLACE INTO system_settings (key, value, updated_at) VALUES ('driver_route_key_id', ?, datetime('now'))").run(nextKeyId);
    recordAuditLog({ actorUserId: auth.session.uid, actorEmail: auth.session.email, action: "ROTATE_DRIVER_ROUTE", targetType: "system_settings", targetId: nextKeyId, ipAddress: ip });
    return NextResponse.json({ ok: true, newDriverPath: `/drv/${newToken}` });
  }

  if (d.action === "rotate_customer_link") {
    if (auth.session.role !== "admin") return NextResponse.json({ error: "Admin required." }, { status: 403 });
    const nextKeyId = `v${Date.now()}`;
    const { token: newToken, tokenHash } = encryptPortalRouteToken("turan-customer-portal", nextKeyId);
    db.prepare("INSERT OR REPLACE INTO system_settings (key, value, updated_at) VALUES ('customer_route_token_hash', ?, datetime('now'))").run(tokenHash);
    db.prepare("INSERT OR REPLACE INTO system_settings (key, value, updated_at) VALUES ('customer_route_key_id', ?, datetime('now'))").run(nextKeyId);
    recordAuditLog({ actorUserId: auth.session.uid, actorEmail: auth.session.email, action: "ROTATE_CUSTOMER_ROUTE", targetType: "system_settings", targetId: nextKeyId, ipAddress: ip });
    return NextResponse.json({ ok: true, newCustomerPath: `/cli/${newToken}` });
  }

  if (d.action === "add_allowlist_ip") {
    if (auth.session.role !== "admin") return NextResponse.json({ error: "Admin required." }, { status: 403 });
    db.prepare("INSERT OR REPLACE INTO admin_ip_allowlist (ip_address, label, added_by) VALUES (?, ?, ?)").run(
      d.ipAddress.trim(), d.label.trim(), auth.session.email
    );
    recordAuditLog({ actorUserId: auth.session.uid, actorEmail: auth.session.email, action: "ADD_ADMIN_IP_ALLOWLIST", targetType: "ip", targetId: d.ipAddress, ipAddress: ip });
    return NextResponse.json({ ok: true });
  }

  if (d.action === "remove_allowlist_ip") {
    if (auth.session.role !== "admin") return NextResponse.json({ error: "Admin required." }, { status: 403 });
    db.prepare("DELETE FROM admin_ip_allowlist WHERE ip_address = ?").run(d.ipAddress.trim());
    recordAuditLog({ actorUserId: auth.session.uid, actorEmail: auth.session.email, action: "REMOVE_ADMIN_IP_ALLOWLIST", targetType: "ip", targetId: d.ipAddress, ipAddress: ip });
    return NextResponse.json({ ok: true });
  }

  if (d.action === "rotate_2fa_secret") {
    const secret = generateBase32Secret(20);
    const backups = generateBackupCodes(8);
    const hashes = backups.map((c) => hashToken(c));
    db.prepare("UPDATE users SET totp_secret_enc = ?, totp_enabled = 1, backup_codes_hash_json = ? WHERE id = ?").run(
      encryptField(secret),
      JSON.stringify(hashes),
      auth.session.uid
    );
    recordAuditLog({ actorUserId: auth.session.uid, actorEmail: auth.session.email, action: "ROTATE_2FA_SECRET", targetType: "user", targetId: auth.session.uid, ipAddress: ip });
    return NextResponse.json({
      ok: true,
      totpSecret: secret,
      otpAuthUri: buildOtpAuthUri(auth.session.email, secret),
      backupCodes: backups,
    });
  }

  // --- TRUCK SALES LISTINGS MANAGEMENT ---
  if (d.action === "create_truck_listing") {
    const cleanPhotos = d.photos.filter((p) => isValidPhotoUrl(p));
    const displayTitle = d.title?.trim() || `${d.year} ${d.make.trim()} ${d.model.trim()}`;
    const baseSlug = `${d.year}-${d.make}-${d.model}`
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    const slug = `${baseSlug || "truck"}-${Math.floor(1000 + Math.random() * 8999)}`;

    const res = db
      .prepare(`
        INSERT INTO truck_listings (
          slug, title, make, model, year, mileage, engine, transmission, fuel_type,
          location, price_usd, vin, sleeper_type, axle_config, horsepower, exterior_color,
          description, photos_json, status, featured, published,
          seller_name, seller_phone, seller_email, created_by
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .run(
        slug,
        displayTitle,
        d.make.trim(),
        d.model.trim(),
        d.year,
        d.mileage,
        d.engine.trim(),
        d.transmission.trim(),
        d.fuelType.trim(),
        d.location.trim(),
        d.priceUsd,
        d.vin?.trim() || null,
        d.sleeperType?.trim() || null,
        d.axleConfig?.trim() || null,
        d.horsepower ?? null,
        d.exteriorColor?.trim() || null,
        d.description.trim(),
        JSON.stringify(cleanPhotos),
        d.status,
        d.featured ? 1 : 0,
        d.published ? 1 : 0,
        d.sellerName?.trim() || "Turan Union Fleet Sales Desk",
        d.sellerPhone?.trim() || "+1 (312) 555-0190",
        d.sellerEmail?.trim() || "sales@turanunion.com",
        auth.session.email
      );

    recordAuditLog({
      actorUserId: auth.session.uid,
      actorEmail: auth.session.email,
      action: "CREATE_TRUCK_LISTING",
      targetType: "truck_listing",
      targetId: slug,
      details: { make: d.make, model: d.model, year: d.year, priceUsd: d.priceUsd },
      ipAddress: ip,
    });
    return NextResponse.json({ ok: true, id: Number(res.lastInsertRowid), slug });
  }

  if (d.action === "update_truck_listing") {
    const cleanPhotos = d.photos.filter((p) => isValidPhotoUrl(p));
    const displayTitle = d.title?.trim() || `${d.year} ${d.make.trim()} ${d.model.trim()}`;
    db.prepare(`
      UPDATE truck_listings
      SET title = ?, make = ?, model = ?, year = ?, mileage = ?, engine = ?, transmission = ?,
          fuel_type = ?, location = ?, price_usd = ?, vin = ?, sleeper_type = ?, axle_config = ?,
          horsepower = ?, exterior_color = ?, description = ?, photos_json = ?, status = ?,
          featured = ?, published = ?, seller_name = ?, seller_phone = ?, seller_email = ?,
          updated_at = datetime('now')
      WHERE id = ?
    `).run(
      displayTitle,
      d.make.trim(),
      d.model.trim(),
      d.year,
      d.mileage,
      d.engine.trim(),
      d.transmission.trim(),
      d.fuelType.trim(),
      d.location.trim(),
      d.priceUsd,
      d.vin?.trim() || null,
      d.sleeperType?.trim() || null,
      d.axleConfig?.trim() || null,
      d.horsepower ?? null,
      d.exteriorColor?.trim() || null,
      d.description.trim(),
      JSON.stringify(cleanPhotos),
      d.status,
      d.featured ? 1 : 0,
      d.published ? 1 : 0,
      d.sellerName?.trim() || "Turan Union Fleet Sales Desk",
      d.sellerPhone?.trim() || "+1 (312) 555-0190",
      d.sellerEmail?.trim() || "sales@turanunion.com",
      d.listingId
    );
    recordAuditLog({
      actorUserId: auth.session.uid,
      actorEmail: auth.session.email,
      action: "UPDATE_TRUCK_LISTING",
      targetType: "truck_listing",
      targetId: String(d.listingId),
      details: { make: d.make, model: d.model, status: d.status, published: d.published },
      ipAddress: ip,
    });
    return NextResponse.json({ ok: true });
  }

  if (d.action === "update_truck_listing_meta") {
    const existing = db.prepare("SELECT status, featured, published FROM truck_listings WHERE id = ?").get(d.listingId) as
      | { status: string; featured: number; published: number }
      | undefined;
    if (!existing) {
      return NextResponse.json({ error: "Listing not found." }, { status: 404 });
    }
    const nextStatus = d.status ?? existing.status;
    const nextFeatured = d.featured !== undefined ? (d.featured ? 1 : 0) : existing.featured;
    const nextPublished = d.published !== undefined ? (d.published ? 1 : 0) : existing.published;
    db.prepare(`
      UPDATE truck_listings
      SET status = ?, featured = ?, published = ?, updated_at = datetime('now')
      WHERE id = ?
    `).run(nextStatus, nextFeatured, nextPublished, d.listingId);
    recordAuditLog({
      actorUserId: auth.session.uid,
      actorEmail: auth.session.email,
      action: "UPDATE_TRUCK_LISTING_META",
      targetType: "truck_listing",
      targetId: String(d.listingId),
      details: { status: nextStatus, featured: nextFeatured, published: nextPublished },
      ipAddress: ip,
    });
    return NextResponse.json({ ok: true });
  }

  if (d.action === "delete_truck_listing") {
    db.prepare("DELETE FROM truck_listings WHERE id = ?").run(d.listingId);
    recordAuditLog({
      actorUserId: auth.session.uid,
      actorEmail: auth.session.email,
      action: "DELETE_TRUCK_LISTING",
      targetType: "truck_listing",
      targetId: String(d.listingId),
      ipAddress: ip,
    });
    return NextResponse.json({ ok: true });
  }

  // --- BUTTON & FEATURE MANAGEMENT SYSTEM (SUPER ADMIN ONLY) ---
  if (d.action === "toggle_feature_control") {
    if (auth.session.role !== "admin") {
      return NextResponse.json({ error: "Super Admin privileges required." }, { status: 403 });
    }
    const res = db
      .prepare(`
        UPDATE feature_controls
        SET is_enabled = ?, updated_by = ?, updated_at = datetime('now')
        WHERE control_key = ?
      `)
      .run(d.isEnabled ? 1 : 0, auth.session.email, d.controlKey.trim());
    if (res.changes === 0) {
      return NextResponse.json({ error: "Feature control key not found." }, { status: 404 });
    }
    recordAuditLog({
      actorUserId: auth.session.uid,
      actorEmail: auth.session.email,
      action: d.isEnabled ? "ENABLE_FEATURE_CONTROL" : "DISABLE_FEATURE_CONTROL",
      targetType: "feature_control",
      targetId: d.controlKey,
      details: { isEnabled: d.isEnabled },
      ipAddress: ip,
    });
    return NextResponse.json({ ok: true, featureControls: listFeatureControls() });
  }

  if (d.action === "save_feature_control") {
    if (auth.session.role !== "admin") {
      return NextResponse.json({ error: "Super Admin privileges required." }, { status: 403 });
    }
    db.prepare(`
      UPDATE feature_controls
      SET label = ?, category = ?, description = ?, route_path = ?, is_enabled = ?,
          maintenance_message = ?, updated_by = ?, updated_at = datetime('now')
      WHERE control_key = ?
    `).run(
      d.label.trim(),
      d.category,
      d.description.trim(),
      d.routePath?.trim() || null,
      d.isEnabled ? 1 : 0,
      d.maintenanceMessage.trim(),
      auth.session.email,
      d.controlKey.trim()
    );
    recordAuditLog({
      actorUserId: auth.session.uid,
      actorEmail: auth.session.email,
      action: "SAVE_FEATURE_CONTROL",
      targetType: "feature_control",
      targetId: d.controlKey,
      details: { isEnabled: d.isEnabled },
      ipAddress: ip,
    });
    return NextResponse.json({ ok: true, featureControls: listFeatureControls() });
  }

  if (d.action === "create_feature_control") {
    if (auth.session.role !== "admin") {
      return NextResponse.json({ error: "Super Admin privileges required." }, { status: 403 });
    }
    const cleanKey = d.controlKey.trim().toLowerCase().replace(/[^a-z0-9_]+/g, "_");
    const exists = db.prepare("SELECT control_key FROM feature_controls WHERE control_key = ?").get(cleanKey);
    if (exists) {
      return NextResponse.json({ error: "Control key already exists." }, { status: 409 });
    }
    db.prepare(`
      INSERT INTO feature_controls (
        control_key, label, category, description, route_path, is_enabled, maintenance_message, sort_order, updated_by
      ) VALUES (?, ?, ?, ?, ?, 1, ?, 999, ?)
    `).run(
      cleanKey,
      d.label.trim(),
      d.category,
      d.description.trim(),
      d.routePath?.trim() || null,
      d.maintenanceMessage?.trim() || DEFAULT_MAINTENANCE_MESSAGE,
      auth.session.email
    );
    recordAuditLog({
      actorUserId: auth.session.uid,
      actorEmail: auth.session.email,
      action: "CREATE_FEATURE_CONTROL",
      targetType: "feature_control",
      targetId: cleanKey,
      ipAddress: ip,
    });
    return NextResponse.json({ ok: true, controlKey: cleanKey, featureControls: listFeatureControls() });
  }

  if (d.action === "delete_feature_control") {
    if (auth.session.role !== "admin") {
      return NextResponse.json({ error: "Super Admin privileges required." }, { status: 403 });
    }
    db.prepare("DELETE FROM feature_controls WHERE control_key = ?").run(d.controlKey.trim());
    recordAuditLog({
      actorUserId: auth.session.uid,
      actorEmail: auth.session.email,
      action: "DELETE_FEATURE_CONTROL",
      targetType: "feature_control",
      targetId: d.controlKey,
      ipAddress: ip,
    });
    return NextResponse.json({ ok: true, featureControls: listFeatureControls() });
  }

  if (d.action === "save_telegram_config") {
    if (auth.session.role !== "admin") {
      return NextResponse.json({ error: "Super Admin privileges required." }, { status: 403 });
    }
    const updated = saveTelegramConfig({
      adminBotToken: d.adminBotToken,
      publicBotToken: d.publicBotToken,
      adminChatId: d.adminChatId,
      notificationsEnabled: d.notificationsEnabled,
    });
    ensureTelegramPollingStarted();
    await verifyAndSyncBotUsernames();
    recordAuditLog({
      actorUserId: auth.session.uid,
      actorEmail: auth.session.email,
      action: "SAVE_TELEGRAM_CONFIG",
      targetType: "system_settings",
      details: {
        adminBotConfigured: Boolean(updated.adminBotToken),
        publicBotConfigured: Boolean(updated.publicBotToken),
        adminChatId: updated.adminChatId,
      },
      ipAddress: ip,
    });
    return NextResponse.json({ ok: true });
  }

  if (d.action === "test_telegram_bots") {
    if (auth.session.role !== "admin") {
      return NextResponse.json({ error: "Super Admin privileges required." }, { status: 403 });
    }
    ensureTelegramPollingStarted();
    const diag = await verifyAndSyncBotUsernames();
    const cfg = getTelegramConfig();
    const chatIds = parseAdminChatIds(cfg.adminChatId);
    let sentCount = 0;
    if (diag.adminBot.ok && cfg.adminBotToken && chatIds.length > 0) {
      const results = await Promise.all(
        chatIds.map((cid) =>
          tgApiCall(cfg.adminBotToken, "sendMessage", {
            chat_id: cid,
            text: "✅ <b>Turan Union Logistics:</b> Telegram Super Admin &amp; Yönetim bağlantısı başarıyla doğrulandı!",
            parse_mode: "HTML",
          })
        )
      );
      sentCount = results.filter((r) => r.ok).length;
    }
    return NextResponse.json({ ok: true, ...diag, alertSent: sentCount > 0, sentCount });
  }

  if (d.action === "upsert_ai_knowledge") {
    if (auth.session.role !== "admin") {
      return NextResponse.json({ error: "Super Admin privileges required." }, { status: 403 });
    }
    const cleanKey = d.topicKey.trim().toLowerCase().replace(/[^a-z0-9_]+/g, "_");
    if (d.id) {
      db.prepare(`
        UPDATE ai_knowledge_base
        SET topic_key = ?, category = ?, keywords = ?, question_en = ?, question_tr = ?, question_ru = ?,
            answer_en = ?, answer_tr = ?, answer_ru = ?, cta_label = ?, cta_href = ?, priority = ?, is_active = ?,
            updated_at = datetime('now')
        WHERE id = ?
      `).run(
        cleanKey,
        d.category,
        d.keywords.trim(),
        d.questionEn.trim(),
        d.questionTr.trim(),
        d.questionRu.trim(),
        d.answerEn.trim(),
        d.answerTr.trim(),
        d.answerRu.trim(),
        d.ctaLabel?.trim() || null,
        d.ctaHref?.trim() || null,
        d.priority,
        d.isActive ? 1 : 0,
        d.id
      );
    } else {
      db.prepare(`
        INSERT INTO ai_knowledge_base (
          topic_key, category, keywords, question_en, question_tr, question_ru,
          answer_en, answer_tr, answer_ru, cta_label, cta_href, priority, is_active
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(topic_key) DO UPDATE SET
          category = excluded.category,
          keywords = excluded.keywords,
          question_en = excluded.question_en,
          question_tr = excluded.question_tr,
          question_ru = excluded.question_ru,
          answer_en = excluded.answer_en,
          answer_tr = excluded.answer_tr,
          answer_ru = excluded.answer_ru,
          cta_label = excluded.cta_label,
          cta_href = excluded.cta_href,
          priority = excluded.priority,
          is_active = excluded.is_active,
          updated_at = datetime('now')
      `).run(
        cleanKey,
        d.category,
        d.keywords.trim(),
        d.questionEn.trim(),
        d.questionTr.trim(),
        d.questionRu.trim(),
        d.answerEn.trim(),
        d.answerTr.trim(),
        d.answerRu.trim(),
        d.ctaLabel?.trim() || null,
        d.ctaHref?.trim() || null,
        d.priority,
        d.isActive ? 1 : 0
      );
    }
    recordAuditLog({
      actorUserId: auth.session.uid,
      actorEmail: auth.session.email,
      action: "UPSERT_AI_KNOWLEDGE",
      targetType: "ai_knowledge_base",
      targetId: cleanKey,
      ipAddress: ip,
    });
    return NextResponse.json({ ok: true, aiKnowledge: listAiKnowledge() });
  }

  if (d.action === "toggle_ai_knowledge") {
    if (auth.session.role !== "admin") {
      return NextResponse.json({ error: "Super Admin privileges required." }, { status: 403 });
    }
    db.prepare("UPDATE ai_knowledge_base SET is_active = ?, updated_at = datetime('now') WHERE id = ?").run(
      d.isActive ? 1 : 0,
      d.id
    );
    return NextResponse.json({ ok: true, aiKnowledge: listAiKnowledge() });
  }

  if (d.action === "delete_ai_knowledge") {
    if (auth.session.role !== "admin") {
      return NextResponse.json({ error: "Super Admin privileges required." }, { status: 403 });
    }
    db.prepare("DELETE FROM ai_knowledge_base WHERE id = ?").run(d.id);
    return NextResponse.json({ ok: true, aiKnowledge: listAiKnowledge() });
  }

  if (d.action === "test_ai_prompt") {
    const sim = await generateAiAssistantReply({
      message: d.message,
      uiLang: d.lang,
      skipLogging: true,
    });
    return NextResponse.json({ ok: true, ...sim });
  }

  return NextResponse.json({ error: "Unsupported action" }, { status: 400 });
  });
}
