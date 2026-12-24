import { getDb } from "./db";
import { encryptField, encryptPortalRouteToken, getSecrets, hashPassword, hashToken } from "./crypto";
import { SERVICES_CATALOG } from "./services-data";
import { DEFAULT_SITE_CONFIG } from "./seed-defaults";
import { generateBackupCodes, generateBase32Secret } from "./totp";
import { seedDefaultFeatureControls } from "./feature-controls";
export { DEFAULT_SITE_CONFIG };

declare global {
  // eslint-disable-next-line no-var
  var __turanSeeded: boolean | undefined;
}

export function ensureSeeded(): { initialAdminToken?: string } {
  if (globalThis.__turanSeeded) return {};
  const db = getDb();

  const existingAdmin = db.prepare("SELECT id FROM users WHERE role = 'admin' LIMIT 1").get();
  let initialAdminToken: string | undefined;

  if (!existingAdmin) {
    const insertUser = db.prepare(`
      INSERT INTO users (email, password_hash, name, role, company_name, phone, status, permissions_json)
      VALUES (?, ?, ?, ?, ?, ?, 'active', ?)
    `);

    const adminRes = insertUser.run(
      "AlishanTuranunion1453@@",
      hashPassword("AlishanTuranunion1944@@"),
      "Alishan (Super Admin)",
      "admin",
      "Turan Union Logistics",
      "+1 (571) 622-6216",
      JSON.stringify(["*"])
    );

    db.prepare(`INSERT INTO pricing_rules (rule_key, label, base_rate_per_mile, min_charge, fuel_surcharge_pct, express_multiplier, priority_multiplier, reefer_surcharge_pct, hazmat_surcharge_pct) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(
      "default_north_america", "US Nationwide Standard Tariff", 2.65, 650, 18.5, 1.28, 1.58, 16.0, 22.0
    );

    const insertBlog = db.prepare(`INSERT INTO blog_posts (slug, title, category, excerpt, content, image_url, author, published) VALUES (?, ?, ?, ?, ?, ?, ?, 1)`);
    insertBlog.run("us-interstate-capacity-readiness-2027", "Preparing US Supply Chains for Faster Coast-to-Coast Interstate Freight", "Operations", "How pre-scheduled dock windows, ELD telemetry, and dedicated US lane corridors reduce transit dwell times.", "Modern US interstate trucking depends on synchronized dispatch telemetry hours before a tractor reaches a distribution facility.", "/images/cross-border-corridor.jpg", "Turan Union Dispatch Operations Desk");
    insertBlog.run("reducing-scope-3-freight-emissions", "Measuring and Reducing Scope 3 Freight Emissions Without Slowing Transit", "Sustainability", "Practical steps enterprise shippers can take using route consolidation, aerodynamic tractors, and CO₂ telemetry.", "Supply chain leaders are increasingly required to quantify Scope 3 transportation emissions per ton-mile.", "/images/hero-semi-truck.jpg", "Turan Union Sustainability Team");
    insertBlog.run("cold-chain-integrity-reefer-telemetry", "Continuous Cold-Chain Integrity: Multi-Zone Reefer Telemetry Standards", "Cold Chain", "Ensuring uninterrupted thermal compliance for pharmaceuticals, biologics, and food distribution.", "Maintaining strict thermal bands across multi-day interstate routes demands continuous two-way trailer telemetry.", "/images/reefer-cold-chain.jpg", "Fleet Engineering Desk");

    db.prepare(`INSERT INTO audit_logs (actor_user_id, actor_email, action, target_type, target_id, details_json, ip_address) VALUES (?, ?, ?, ?, ?, ?, ?)`).run(
      adminRes.lastInsertRowid, "AlishanTuranunion1453@@", "SYSTEM_BOOTSTRAP", "database", "init", JSON.stringify({ note: "Production schema and clean enterprise defaults initialized" }), "127.0.0.1"
    );
  }

  // Seed Super Admin CMS tables idempotently (even on existing databases)
  const existingSiteCfg = db.prepare("SELECT key, value_json FROM site_config WHERE key = 'main'").get() as
    | { key: string; value_json: string }
    | undefined;
  if (!existingSiteCfg) {
    db.prepare("INSERT INTO site_config (key, value_json) VALUES (?, ?)").run("main", JSON.stringify(DEFAULT_SITE_CONFIG));
  } else {
    const navMigrated = db.prepare("SELECT value FROM system_settings WHERE key = 'nav_trucks_for_sale_v1'").get();
    if (!navMigrated) {
      try {
        const parsedCfg = JSON.parse(existingSiteCfg.value_json);
        const navItems = Array.isArray(parsedCfg.navItems) ? parsedCfg.navItems : DEFAULT_SITE_CONFIG.navItems;
        const hasSalesNav = navItems.some((item: { href?: string }) => item.href === "/trucks-for-sale");
        if (!hasSalesNav) {
          const fleetIdx = navItems.findIndex((item: { href?: string }) => item.href === "/fleet");
          const salesNavItem = { id: "trucks_for_sale", label: "Trucks for Sale", href: "/trucks-for-sale", visible: true };
          if (fleetIdx >= 0) {
            navItems.splice(fleetIdx + 1, 0, salesNavItem);
          } else {
            navItems.push(salesNavItem);
          }
          parsedCfg.navItems = navItems;
          db.prepare("UPDATE site_config SET value_json = ?, updated_at = datetime('now') WHERE key = 'main'").run(
            JSON.stringify(parsedCfg)
          );
        }
        db.prepare("INSERT OR REPLACE INTO system_settings (key, value, updated_at) VALUES ('nav_trucks_for_sale_v1', '1', datetime('now'))").run();
      } catch {
        // non-fatal
      }
    }
  }

  const svcCount = (db.prepare("SELECT COUNT(*) as c FROM managed_services").get() as { c: number }).c;
  if (svcCount === 0) {
    const insSvc = db.prepare(`
      INSERT INTO managed_services (slug, title, short_title, tagline, description, image, sla, capacity, coverage, ideal_for_json, features_json, equipment_json, active, sort_order)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
    `);
    SERVICES_CATALOG.forEach((s, idx) => {
      insSvc.run(
        s.slug, s.title, s.shortTitle, s.tagline, s.description, s.image, s.sla, s.capacity, s.coverage,
        JSON.stringify(s.idealFor), JSON.stringify(s.features), JSON.stringify(s.equipment), idx
      );
    });
  }

  const campCount = (db.prepare("SELECT COUNT(*) as c FROM campaigns").get() as { c: number }).c;
  if (campCount === 0) {
    db.prepare(`INSERT INTO campaigns (title, badge_text, description, cta_label, cta_href, discount_pct, active) VALUES (?, ?, ?, ?, ?, ?, 1)`).run(
      "Q1 Dedicated Corridor Capacity Program",
      "ENTERPRISE CAMPAIGN",
      "Lock in dedicated 53' Dry Van & US Interstate lane rates with priority dispatch SLA.",
      "Calculate Corridor Rate",
      "/quote",
      0
    );
  }

  // Idempotent migration converting existing live DB copy & services strictly to US-domestic only
  const usDomesticMigrated = db.prepare("SELECT value FROM system_settings WHERE key = 'migration_us_domestic_only_v1'").get();
  if (!usDomesticMigrated) {
    try {
      const siteRow = db.prepare("SELECT value_json FROM site_config WHERE key = 'main'").get() as
        | { value_json: string }
        | undefined;
      if (siteRow?.value_json) {
        const parsedCfg = JSON.parse(siteRow.value_json);
        let changed = false;
        if (parsedCfg?.hero?.subheadline === "Reliable Freight. Intelligent Logistics. Global Connections.") {
          parsedCfg.hero.subheadline = DEFAULT_SITE_CONFIG.hero.subheadline;
          changed = true;
        }
        if (
          typeof parsedCfg?.contact?.utilityNotice === "string" &&
          (/cross-border/i.test(parsedCfg.contact.utilityNotice) ||
            /north american/i.test(parsedCfg.contact.utilityNotice))
        ) {
          parsedCfg.contact.utilityNotice = DEFAULT_SITE_CONFIG.contact.utilityNotice;
          changed = true;
        }
        if (changed) {
          db.prepare("UPDATE site_config SET value_json = ?, updated_at = datetime('now') WHERE key = 'main'").run(
            JSON.stringify(parsedCfg)
          );
        }
      }

      const replaceServiceBySlug = (oldSlugs: string[], s: (typeof SERVICES_CATALOG)[number]) => {
        for (const oldSlug of oldSlugs) {
          const existing = db.prepare("SELECT id FROM managed_services WHERE slug = ?").get(oldSlug) as
            | { id: number }
            | undefined;
          if (existing) {
            db.prepare(`
              UPDATE managed_services
              SET slug = ?, title = ?, short_title = ?, tagline = ?, description = ?, image = ?, sla = ?, capacity = ?, coverage = ?, ideal_for_json = ?, features_json = ?, equipment_json = ?, updated_at = datetime('now')
              WHERE id = ?
            `).run(
              s.slug,
              s.title,
              s.shortTitle,
              s.tagline,
              s.description,
              s.image,
              s.sla,
              s.capacity,
              s.coverage,
              JSON.stringify(s.idealFor),
              JSON.stringify(s.features),
              JSON.stringify(s.equipment),
              existing.id
            );
            return;
          }
        }
      };

      const reeferSvc = SERVICES_CATALOG.find((s) => s.slug === "temperature-controlled");
      const flatbedSvc = SERVICES_CATALOG.find((s) => s.slug === "flatbed-heavy-haul");
      if (reeferSvc) replaceServiceBySlug(["cross-border", "cross-border-transportation"], reeferSvc);
      if (flatbedSvc) replaceServiceBySlug(["international-freight"], flatbedSvc);

      for (const slug of ["full-truckload", "less-than-truckload", "expedited-shipping", "dedicated-fleet", "warehousing-distribution", "last-mile-delivery"]) {
        const spec = SERVICES_CATALOG.find((s) => s.slug === slug);
        if (spec) {
          db.prepare(`
            UPDATE managed_services
            SET tagline = ?, description = ?, sla = ?, capacity = ?, coverage = ?, ideal_for_json = ?, features_json = ?, equipment_json = ?, updated_at = datetime('now')
            WHERE slug = ?
          `).run(
            spec.tagline,
            spec.description,
            spec.sla,
            spec.capacity,
            spec.coverage,
            JSON.stringify(spec.idealFor),
            JSON.stringify(spec.features),
            JSON.stringify(spec.equipment),
            slug
          );
        }
      }

      db.prepare(`
        UPDATE campaigns
        SET description = 'Lock in dedicated 53'' Dry Van & US Interstate lane rates with priority dispatch SLA.'
        WHERE description LIKE '%Cross-Border%' OR description LIKE '%cross-border%'
      `).run();

      db.prepare(`
        UPDATE blog_posts
        SET slug = 'us-interstate-capacity-readiness-2027',
            title = 'Preparing US Supply Chains for Faster Coast-to-Coast Interstate Freight',
            category = 'Operations',
            excerpt = 'How pre-scheduled dock windows, ELD telemetry, and dedicated US lane corridors reduce transit dwell times.',
            content = 'Modern US interstate trucking depends on synchronized dispatch telemetry hours before a tractor reaches a distribution facility.',
            author = 'Turan Union Dispatch Operations Desk'
        WHERE slug = 'cross-border-customs-readiness-2027'
      `).run();

      db.prepare(`
        UPDATE pricing_rules
        SET label = 'US Nationwide Standard Tariff'
        WHERE rule_key = 'default_north_america'
      `).run();

      db.prepare(`
        DELETE FROM ai_knowledge_base
        WHERE topic_key IN ('customs_cross_border', 'greeting_help', 'driver_careers', 'services_ftl_ltl')
      `).run();

      db.prepare(
        "INSERT OR REPLACE INTO system_settings (key, value, updated_at) VALUES ('migration_us_domestic_only_v1', '1', datetime('now'))"
      ).run();
    } catch {
      // non-fatal
    }
  }

  // Cryptographic portal route hashes
  const existingTokenHash = db.prepare("SELECT value FROM system_settings WHERE key = 'admin_route_token_hash'").get();
  if (!existingTokenHash) {
    const keys = getSecrets();
    const { token, tokenHash, keyId } = encryptPortalRouteToken("turan-ops-admin", keys.adminKeyId);
    db.prepare("INSERT OR REPLACE INTO system_settings (key, value, updated_at) VALUES (?, ?, datetime('now'))").run("admin_route_token_hash", tokenHash);
    db.prepare("INSERT OR REPLACE INTO system_settings (key, value, updated_at) VALUES (?, ?, datetime('now'))").run("admin_route_key_id", keyId);
    initialAdminToken = token;
  }

  const existingDrvHash = db.prepare("SELECT value FROM system_settings WHERE key = 'driver_route_token_hash'").get();
  if (!existingDrvHash) {
    const keys = getSecrets();
    const { tokenHash, keyId } = encryptPortalRouteToken("turan-driver-portal", keys.adminKeyId);
    db.prepare("INSERT OR REPLACE INTO system_settings (key, value, updated_at) VALUES (?, ?, datetime('now'))").run("driver_route_token_hash", tokenHash);
    db.prepare("INSERT OR REPLACE INTO system_settings (key, value, updated_at) VALUES (?, ?, datetime('now'))").run("driver_route_key_id", keyId);
  }

  const existingCliHash = db.prepare("SELECT value FROM system_settings WHERE key = 'customer_route_token_hash'").get();
  if (!existingCliHash) {
    const keys = getSecrets();
    const { tokenHash, keyId } = encryptPortalRouteToken("turan-customer-portal", keys.adminKeyId);
    db.prepare("INSERT OR REPLACE INTO system_settings (key, value, updated_at) VALUES (?, ?, datetime('now'))").run("customer_route_token_hash", tokenHash);
    db.prepare("INSERT OR REPLACE INTO system_settings (key, value, updated_at) VALUES (?, ?, datetime('now'))").run("customer_route_key_id", keyId);
  }

  // Provision encrypted 2FA TOTP secrets for admin/dispatcher accounts if missing
  const adminsWithout2fa = db
    .prepare("SELECT id, email FROM users WHERE role IN ('admin', 'dispatcher') AND (totp_secret_enc IS NULL OR totp_secret_enc = '')")
    .all() as Array<{ id: number; email: string }>;
  for (const adm of adminsWithout2fa) {
    const secret = generateBase32Secret(20);
    const backups = generateBackupCodes(8);
    const backupHashes = backups.map((c) => hashToken(c));
    db.prepare("UPDATE users SET totp_secret_enc = ?, totp_enabled = 1, backup_codes_hash_json = ?, static_2fa_hash = COALESCE(static_2fa_hash, ?) WHERE id = ?").run(
      encryptField(secret),
      JSON.stringify(backupHashes),
      hashPassword("Alishan2001"),
      adm.id
    );
  }

  globalThis.__turanSeeded = true;
  seedDefaultFeatureControls();
  return { initialAdminToken };
}
