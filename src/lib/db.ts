import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";

const DATA_DIR = path.join(process.cwd(), "data");
const DB_PATH = process.env.DATABASE_PATH
  ? path.resolve(process.cwd(), process.env.DATABASE_PATH)
  : path.join(DATA_DIR, "turan-logistics.db");

declare global {
  // eslint-disable-next-line no-var
  var __turanDb: DatabaseSync | undefined;
  // eslint-disable-next-line no-var
  var __turanDbInitialized: boolean | undefined;
}

export function getDb(): DatabaseSync {
  if (!globalThis.__turanDb) {
    const dir = path.dirname(DB_PATH);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    const db = new DatabaseSync(DB_PATH);
    db.exec("PRAGMA journal_mode = WAL;");
    db.exec("PRAGMA synchronous = NORMAL;");
    db.exec("PRAGMA busy_timeout = 5000;");
    db.exec("PRAGMA foreign_keys = ON;");
    globalThis.__turanDb = db;
  }

  if (!globalThis.__turanDbInitialized) {
    initSchema(globalThis.__turanDb);
    globalThis.__turanDbInitialized = true;
  }

  return globalThis.__turanDb;
}

function initSchema(db: DatabaseSync): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      name TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('admin', 'dispatcher', 'customer', 'driver')),
      company_name TEXT,
      phone TEXT,
      status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active', 'suspended')),
      permissions_json TEXT NOT NULL DEFAULT '[]',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS customers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER UNIQUE,
      company_name TEXT NOT NULL,
      account_code TEXT NOT NULL UNIQUE,
      billing_address TEXT,
      tax_id TEXT,
      credit_limit REAL NOT NULL DEFAULT 50000,
      primary_contact TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS trucks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      unit_number TEXT NOT NULL UNIQUE,
      make_model TEXT NOT NULL,
      year INTEGER NOT NULL,
      vin TEXT NOT NULL UNIQUE,
      license_plate TEXT NOT NULL,
      equipment_type TEXT NOT NULL,
      capacity_lbs INTEGER NOT NULL DEFAULT 45000,
      eld_device_id TEXT,
      status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active', 'maintenance', 'idle')),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS drivers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER UNIQUE,
      license_number TEXT NOT NULL,
      license_state TEXT NOT NULL,
      truck_id INTEGER,
      phone TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'available' CHECK(status IN ('available', 'on_route', 'off_duty')),
      location_lat REAL,
      location_lng REAL,
      location_consent INTEGER NOT NULL DEFAULT 0,
      last_ping_at TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (truck_id) REFERENCES trucks(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS shipments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      tracking_number TEXT NOT NULL UNIQUE,
      customer_id INTEGER,
      driver_id INTEGER,
      truck_id INTEGER,
      service_type TEXT NOT NULL,
      status TEXT NOT NULL CHECK(status IN ('Pending', 'Picked Up', 'In Transit', 'At Distribution Center', 'Out for Delivery', 'Delivered')),
      origin_city TEXT NOT NULL,
      origin_state TEXT NOT NULL,
      origin_country TEXT NOT NULL DEFAULT 'USA',
      origin_lat REAL NOT NULL,
      origin_lng REAL NOT NULL,
      dest_city TEXT NOT NULL,
      dest_state TEXT NOT NULL,
      dest_country TEXT NOT NULL DEFAULT 'USA',
      dest_lat REAL NOT NULL,
      dest_lng REAL NOT NULL,
      current_location TEXT NOT NULL,
      current_lat REAL NOT NULL,
      current_lng REAL NOT NULL,
      weight_lbs INTEGER NOT NULL,
      cargo_type TEXT NOT NULL,
      distance_miles INTEGER NOT NULL,
      estimated_delivery TEXT NOT NULL,
      actual_delivery TEXT,
      data_source TEXT NOT NULL DEFAULT 'sample_integration_ready',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE SET NULL,
      FOREIGN KEY (driver_id) REFERENCES drivers(id) ON DELETE SET NULL,
      FOREIGN KEY (truck_id) REFERENCES trucks(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS shipment_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      shipment_id INTEGER NOT NULL,
      status TEXT NOT NULL,
      location TEXT NOT NULL,
      notes TEXT,
      lat REAL,
      lng REAL,
      recorded_by TEXT NOT NULL DEFAULT 'system',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (shipment_id) REFERENCES shipments(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS delivery_confirmations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      shipment_id INTEGER NOT NULL,
      driver_id INTEGER NOT NULL,
      recipient_name TEXT NOT NULL,
      signature_data_url TEXT,
      photo_data_url TEXT,
      notes TEXT,
      issue_reported TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (shipment_id) REFERENCES shipments(id) ON DELETE CASCADE,
      FOREIGN KEY (driver_id) REFERENCES drivers(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS quotes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      quote_number TEXT NOT NULL UNIQUE,
      customer_id INTEGER,
      contact_name TEXT NOT NULL,
      contact_email TEXT NOT NULL,
      contact_company TEXT,
      origin TEXT NOT NULL,
      destination TEXT NOT NULL,
      service_tier TEXT NOT NULL CHECK(service_tier IN ('standard', 'express', 'priority')),
      equipment_type TEXT NOT NULL,
      cargo_type TEXT NOT NULL,
      weight_lbs INTEGER NOT NULL,
      distance_miles INTEGER NOT NULL,
      dimensions TEXT,
      estimated_cost REAL NOT NULL,
      co2_kg REAL NOT NULL,
      status TEXT NOT NULL DEFAULT 'submitted' CHECK(status IN ('draft', 'submitted', 'approved', 'converted')),
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS invoices (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      invoice_number TEXT NOT NULL UNIQUE,
      customer_id INTEGER NOT NULL,
      shipment_id INTEGER,
      amount_usd REAL NOT NULL,
      status TEXT NOT NULL DEFAULT 'unpaid' CHECK(status IN ('unpaid', 'paid', 'overdue')),
      due_date TEXT NOT NULL,
      issued_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE,
      FOREIGN KEY (shipment_id) REFERENCES shipments(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS documents (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_id INTEGER,
      shipment_id INTEGER,
      doc_type TEXT NOT NULL CHECK(doc_type IN ('BOL', 'POD', 'Invoice', 'Customs', 'Insurance')),
      title TEXT NOT NULL,
      file_name TEXT NOT NULL,
      mime_type TEXT NOT NULL DEFAULT 'application/pdf',
      content_base64 TEXT,
      uploaded_by TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE SET NULL,
      FOREIGN KEY (shipment_id) REFERENCES shipments(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS inquiries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      source_page TEXT NOT NULL,
      service_slug TEXT,
      crm_category TEXT NOT NULL DEFAULT 'contact_message',
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT,
      company TEXT,
      message TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'new' CHECK(status IN ('new', 'contacted', 'qualified', 'closed')),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS driver_applications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      full_name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT NOT NULL,
      cdl_class TEXT NOT NULL,
      years_experience INTEGER NOT NULL,
      home_state TEXT NOT NULL,
      message TEXT,
      source_page TEXT NOT NULL DEFAULT '/careers/driver',
      status TEXT NOT NULL DEFAULT 'new' CHECK(status IN ('new', 'reviewing', 'approved', 'archived')),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS truck_sell_requests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      seller_name TEXT NOT NULL,
      seller_email TEXT NOT NULL,
      seller_phone TEXT NOT NULL,
      company_name TEXT,
      make TEXT NOT NULL,
      model TEXT NOT NULL,
      year INTEGER NOT NULL,
      mileage INTEGER NOT NULL,
      asking_price_usd REAL NOT NULL,
      location TEXT NOT NULL,
      vin TEXT,
      engine TEXT,
      transmission TEXT,
      fuel_type TEXT NOT NULL DEFAULT 'Diesel',
      condition_notes TEXT NOT NULL,
      source_page TEXT NOT NULL DEFAULT '/trucks-for-sale',
      status TEXT NOT NULL DEFAULT 'new' CHECK(status IN ('new', 'reviewing', 'listed', 'purchased', 'archived')),
      linked_listing_id INTEGER,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (linked_listing_id) REFERENCES truck_listings(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS blog_posts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      excerpt TEXT NOT NULL,
      content TEXT NOT NULL,
      image_url TEXT NOT NULL,
      author TEXT NOT NULL,
      published INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS pricing_rules (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      rule_key TEXT NOT NULL UNIQUE,
      label TEXT NOT NULL,
      base_rate_per_mile REAL NOT NULL,
      min_charge REAL NOT NULL,
      fuel_surcharge_pct REAL NOT NULL,
      express_multiplier REAL NOT NULL,
      priority_multiplier REAL NOT NULL,
      reefer_surcharge_pct REAL NOT NULL,
      hazmat_surcharge_pct REAL NOT NULL,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS analytics_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      event_type TEXT NOT NULL,
      path TEXT NOT NULL,
      metadata_json TEXT,
      ip_hash TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      actor_user_id INTEGER,
      actor_email TEXT NOT NULL,
      action TEXT NOT NULL,
      target_type TEXT NOT NULL,
      target_id TEXT,
      details_json TEXT,
      ip_address TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS system_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- SUPER ADMIN TABLES: Full Site Control, Live Visitor Intelligence & Security Center
    CREATE TABLE IF NOT EXISTS site_config (
      key TEXT PRIMARY KEY,
      value_json TEXT NOT NULL,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS managed_services (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      short_title TEXT NOT NULL,
      tagline TEXT NOT NULL,
      description TEXT NOT NULL,
      image TEXT NOT NULL,
      sla TEXT NOT NULL,
      capacity TEXT NOT NULL,
      coverage TEXT NOT NULL,
      ideal_for_json TEXT NOT NULL DEFAULT '[]',
      features_json TEXT NOT NULL DEFAULT '[]',
      equipment_json TEXT NOT NULL DEFAULT '[]',
      active INTEGER NOT NULL DEFAULT 1,
      sort_order INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS campaigns (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      badge_text TEXT NOT NULL,
      description TEXT NOT NULL,
      cta_label TEXT NOT NULL,
      cta_href TEXT NOT NULL,
      discount_pct REAL NOT NULL DEFAULT 0,
      active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS custom_pages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      subtitle TEXT NOT NULL,
      hero_image TEXT NOT NULL DEFAULT '/images/hero-semi-truck.jpg',
      body_content TEXT NOT NULL,
      cta_label TEXT,
      cta_href TEXT,
      show_in_nav INTEGER NOT NULL DEFAULT 1,
      published INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS visitors (
      visitor_id TEXT PRIMARY KEY,
      fingerprint_hash TEXT,
      ip_address TEXT NOT NULL,
      ip_version TEXT NOT NULL DEFAULT 'IPv4',
      country TEXT NOT NULL DEFAULT 'Unknown',
      city TEXT NOT NULL DEFAULT 'Unknown',
      region TEXT,
      isp TEXT,
      approx_lat REAL,
      approx_lng REAL,
      geo_source TEXT NOT NULL DEFAULT 'local_network',
      device_type TEXT NOT NULL DEFAULT 'Desktop',
      browser TEXT NOT NULL DEFAULT 'Unknown',
      browser_version TEXT,
      os TEXT NOT NULL DEFAULT 'Unknown',
      screen_resolution TEXT,
      first_seen_at TEXT NOT NULL,
      last_seen_at TEXT NOT NULL,
      total_sessions INTEGER NOT NULL DEFAULT 1,
      total_page_views INTEGER NOT NULL DEFAULT 0,
      total_clicks INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS visitor_sessions (
      session_id TEXT PRIMARY KEY,
      visitor_id TEXT NOT NULL,
      user_id INTEGER,
      ip_address TEXT NOT NULL,
      ip_version TEXT NOT NULL DEFAULT 'IPv4',
      country TEXT NOT NULL DEFAULT 'Unknown',
      city TEXT NOT NULL DEFAULT 'Unknown',
      region TEXT,
      isp TEXT,
      approx_lat REAL,
      approx_lng REAL,
      geo_source TEXT NOT NULL DEFAULT 'timezone_fallback',
      device_type TEXT NOT NULL DEFAULT 'Desktop',
      browser TEXT NOT NULL DEFAULT 'Unknown',
      browser_version TEXT,
      os TEXT NOT NULL DEFAULT 'Unknown',
      screen_resolution TEXT,
      fingerprint_hash TEXT,
      referrer TEXT NOT NULL DEFAULT 'Direct',
      utm_source TEXT,
      is_returning INTEGER NOT NULL DEFAULT 0,
      entry_path TEXT NOT NULL DEFAULT '/',
      current_path TEXT NOT NULL DEFAULT '/',
      exit_path TEXT,
      last_action TEXT NOT NULL DEFAULT 'page_view',
      is_active INTEGER NOT NULL DEFAULT 1,
      page_views_count INTEGER NOT NULL DEFAULT 1,
      clicks_count INTEGER NOT NULL DEFAULT 0,
      total_duration_sec INTEGER NOT NULL DEFAULT 0,
      started_at TEXT NOT NULL DEFAULT (datetime('now')),
      last_seen_at TEXT NOT NULL DEFAULT (datetime('now')),
      ended_at TEXT
    );

    CREATE TABLE IF NOT EXISTS visitor_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      session_id TEXT NOT NULL,
      visitor_id TEXT NOT NULL,
      event_type TEXT NOT NULL CHECK(event_type IN ('session_start', 'page_view', 'page_leave', 'button_click', 'heartbeat', 'form_start', 'form_submit', 'session_end')),
      path TEXT NOT NULL,
      from_path TEXT,
      service_slug TEXT,
      element_label TEXT,
      duration_sec INTEGER NOT NULL DEFAULT 0,
      metadata_json TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (session_id) REFERENCES visitor_sessions(session_id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS auth_sessions (
      jti TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL,
      email TEXT NOT NULL,
      role TEXT NOT NULL,
      ip_address TEXT NOT NULL,
      user_agent TEXT,
      revoked INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      expires_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS security_alerts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      severity TEXT NOT NULL CHECK(severity IN ('low', 'medium', 'high', 'critical')),
      alert_type TEXT NOT NULL,
      ip_address TEXT NOT NULL,
      path TEXT,
      details TEXT NOT NULL,
      resolved INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS blocked_ips (
      ip_address TEXT PRIMARY KEY,
      reason TEXT NOT NULL,
      blocked_by TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS admin_ip_allowlist (
      ip_address TEXT PRIMARY KEY,
      label TEXT NOT NULL,
      added_by TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS truck_listings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      make TEXT NOT NULL,
      model TEXT NOT NULL,
      year INTEGER NOT NULL,
      mileage INTEGER NOT NULL,
      engine TEXT NOT NULL,
      transmission TEXT NOT NULL,
      fuel_type TEXT NOT NULL,
      location TEXT NOT NULL,
      price_usd REAL NOT NULL,
      vin TEXT,
      sleeper_type TEXT,
      axle_config TEXT,
      horsepower INTEGER,
      exterior_color TEXT,
      description TEXT NOT NULL,
      photos_json TEXT NOT NULL DEFAULT '[]',
      status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active', 'sold', 'pending')),
      featured INTEGER NOT NULL DEFAULT 0,
      published INTEGER NOT NULL DEFAULT 1,
      seller_name TEXT NOT NULL DEFAULT 'Turan Union Fleet Sales Desk',
      seller_phone TEXT NOT NULL DEFAULT '+1 (571) 622-6216',
      seller_email TEXT NOT NULL DEFAULT 'Turanunion.logisticsinc@gmail.com',
      created_by TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS feature_controls (
      control_key TEXT PRIMARY KEY,
      label TEXT NOT NULL,
      category TEXT NOT NULL,
      description TEXT NOT NULL,
      route_path TEXT,
      is_enabled INTEGER NOT NULL DEFAULT 1,
      maintenance_message TEXT NOT NULL DEFAULT 'Bu alan üzerinde güncellemeler devam etmektedir. Lütfen daha sonra tekrar deneyiniz.',
      sort_order INTEGER NOT NULL DEFAULT 0,
      updated_by TEXT,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  // Safe idempotent column migrations for existing databases (2FA + Lockout)
  const userCols = db.prepare("PRAGMA table_info(users)").all() as Array<{ name: string }>;
  const colNames = new Set(userCols.map((c) => c.name));
  if (!colNames.has("totp_secret_enc")) db.exec("ALTER TABLE users ADD COLUMN totp_secret_enc TEXT;");
  if (!colNames.has("totp_enabled")) db.exec("ALTER TABLE users ADD COLUMN totp_enabled INTEGER NOT NULL DEFAULT 0;");
  if (!colNames.has("backup_codes_hash_json")) db.exec("ALTER TABLE users ADD COLUMN backup_codes_hash_json TEXT;");
  if (!colNames.has("static_2fa_hash")) db.exec("ALTER TABLE users ADD COLUMN static_2fa_hash TEXT;");
  if (!colNames.has("failed_login_count")) db.exec("ALTER TABLE users ADD COLUMN failed_login_count INTEGER NOT NULL DEFAULT 0;");
  if (!colNames.has("locked_until")) db.exec("ALTER TABLE users ADD COLUMN locked_until TEXT;");

  // Safe idempotent column migrations for visitor_sessions
  const vsCols = new Set(
    (db.prepare("PRAGMA table_info(visitor_sessions)").all() as Array<{ name: string }>).map((c) => c.name)
  );
  if (!vsCols.has("ip_version")) db.exec("ALTER TABLE visitor_sessions ADD COLUMN ip_version TEXT NOT NULL DEFAULT 'IPv4';");
  if (!vsCols.has("region")) db.exec("ALTER TABLE visitor_sessions ADD COLUMN region TEXT;");
  if (!vsCols.has("isp")) db.exec("ALTER TABLE visitor_sessions ADD COLUMN isp TEXT;");
  if (!vsCols.has("approx_lat")) db.exec("ALTER TABLE visitor_sessions ADD COLUMN approx_lat REAL;");
  if (!vsCols.has("approx_lng")) db.exec("ALTER TABLE visitor_sessions ADD COLUMN approx_lng REAL;");
  if (!vsCols.has("browser_version")) db.exec("ALTER TABLE visitor_sessions ADD COLUMN browser_version TEXT;");
  if (!vsCols.has("screen_resolution")) db.exec("ALTER TABLE visitor_sessions ADD COLUMN screen_resolution TEXT;");
  if (!vsCols.has("fingerprint_hash")) db.exec("ALTER TABLE visitor_sessions ADD COLUMN fingerprint_hash TEXT;");
  if (!vsCols.has("entry_path")) db.exec("ALTER TABLE visitor_sessions ADD COLUMN entry_path TEXT NOT NULL DEFAULT '/';");
  if (!vsCols.has("exit_path")) db.exec("ALTER TABLE visitor_sessions ADD COLUMN exit_path TEXT;");
  if (!vsCols.has("last_action")) db.exec("ALTER TABLE visitor_sessions ADD COLUMN last_action TEXT NOT NULL DEFAULT 'page_view';");
  if (!vsCols.has("is_active")) db.exec("ALTER TABLE visitor_sessions ADD COLUMN is_active INTEGER NOT NULL DEFAULT 0;");
  if (!vsCols.has("ended_at")) db.exec("ALTER TABLE visitor_sessions ADD COLUMN ended_at TEXT;");

  // Migrate legacy visitor_events table if CHECK constraint lacks session_start / form_submit / session_end
  const veMaster = db.prepare("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'visitor_events'").get() as
    | { sql: string }
    | undefined;
  if (veMaster && !veMaster.sql.includes("form_submit")) {
    db.exec(`
      PRAGMA foreign_keys = OFF;
      CREATE TABLE visitor_events_v2 (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        session_id TEXT NOT NULL,
        visitor_id TEXT NOT NULL,
        event_type TEXT NOT NULL CHECK(event_type IN ('session_start', 'page_view', 'page_leave', 'button_click', 'heartbeat', 'form_start', 'form_submit', 'session_end')),
        path TEXT NOT NULL,
        from_path TEXT,
        service_slug TEXT,
        element_label TEXT,
        duration_sec INTEGER NOT NULL DEFAULT 0,
        metadata_json TEXT,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        FOREIGN KEY (session_id) REFERENCES visitor_sessions(session_id) ON DELETE CASCADE
      );
      INSERT INTO visitor_events_v2 (id, session_id, visitor_id, event_type, path, element_label, duration_sec, metadata_json, created_at)
      SELECT id, session_id, visitor_id, event_type, path, element_label, duration_sec, metadata_json, created_at FROM visitor_events;
      DROP TABLE visitor_events;
      ALTER TABLE visitor_events_v2 RENAME TO visitor_events;
      PRAGMA foreign_keys = ON;
    `);
  }

  // Safe idempotent column migration for Telegram-linked driver alerts
  const drvCols = new Set(
    (db.prepare("PRAGMA table_info(drivers)").all() as Array<{ name: string }>).map((c) => c.name)
  );
  if (!drvCols.has("telegram_chat_id")) db.exec("ALTER TABLE drivers ADD COLUMN telegram_chat_id TEXT;");

  // Safe idempotent column migrations for unified Enterprise CRM categorization & source tracking
  const inqCols = new Set(
    (db.prepare("PRAGMA table_info(inquiries)").all() as Array<{ name: string }>).map((c) => c.name)
  );
  if (!inqCols.has("crm_category")) {
    db.exec("ALTER TABLE inquiries ADD COLUMN crm_category TEXT NOT NULL DEFAULT 'contact_message';");
  }
  db.exec(`
    UPDATE inquiries SET crm_category = 'truck_buy_inquiry'
    WHERE lower(source_page) = 'truck-sales'
       OR lower(source_page) LIKE 'trucks-for-sale%'
       OR lower(source_page) LIKE '/trucks-for-sale%';
  `);
  db.exec(`
    UPDATE inquiries SET crm_category = 'service_inquiry'
    WHERE crm_category != 'truck_buy_inquiry'
      AND ((service_slug IS NOT NULL AND trim(service_slug) != '') OR lower(source_page) LIKE 'service%' OR lower(source_page) LIKE '/services%');
  `);

  const appCols = new Set(
    (db.prepare("PRAGMA table_info(driver_applications)").all() as Array<{ name: string }>).map((c) => c.name)
  );
  if (!appCols.has("source_page")) {
    db.exec("ALTER TABLE driver_applications ADD COLUMN source_page TEXT NOT NULL DEFAULT '/careers/driver';");
  }

  const quoteCols = new Set(
    (db.prepare("PRAGMA table_info(quotes)").all() as Array<{ name: string }>).map((c) => c.name)
  );
  if (!quoteCols.has("contact_phone")) db.exec("ALTER TABLE quotes ADD COLUMN contact_phone TEXT;");
  if (!quoteCols.has("source_page")) db.exec("ALTER TABLE quotes ADD COLUMN source_page TEXT NOT NULL DEFAULT '/quote';");
  if (!quoteCols.has("notes")) db.exec("ALTER TABLE quotes ADD COLUMN notes TEXT;");

  // Helpful indexes for real-time visitor analytics & CRM queries
  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_inquiries_cat_created ON inquiries(crm_category, created_at);
    CREATE INDEX IF NOT EXISTS idx_driver_apps_created ON driver_applications(created_at);
    CREATE INDEX IF NOT EXISTS idx_truck_sell_created ON truck_sell_requests(created_at);
    CREATE INDEX IF NOT EXISTS idx_vs_visitor_id ON visitor_sessions(visitor_id);
    CREATE INDEX IF NOT EXISTS idx_vs_active_last_seen ON visitor_sessions(is_active, last_seen_at);
    CREATE INDEX IF NOT EXISTS idx_ve_session_id ON visitor_events(session_id);
    CREATE INDEX IF NOT EXISTS idx_ve_created_at ON visitor_events(created_at);
    CREATE INDEX IF NOT EXISTS idx_shipments_customer ON shipments(customer_id);
    CREATE INDEX IF NOT EXISTS idx_shipments_driver ON shipments(driver_id);
    CREATE INDEX IF NOT EXISTS idx_shipments_status ON shipments(status);
    CREATE INDEX IF NOT EXISTS idx_ship_events_sid ON shipment_events(shipment_id);
    CREATE INDEX IF NOT EXISTS idx_quotes_customer ON quotes(customer_id);
    CREATE INDEX IF NOT EXISTS idx_quotes_status ON quotes(status);
    CREATE INDEX IF NOT EXISTS idx_invoices_customer ON invoices(customer_id);
    CREATE INDEX IF NOT EXISTS idx_docs_customer ON documents(customer_id);
    CREATE INDEX IF NOT EXISTS idx_auth_sessions_active ON auth_sessions(expires_at, revoked);
    CREATE INDEX IF NOT EXISTS idx_sec_alerts_resolved ON security_alerts(resolved, id);

    CREATE TABLE IF NOT EXISTS rate_limits (
      bucket_key TEXT PRIMARY KEY,
      count INTEGER NOT NULL,
      reset_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS idempotency_keys (
      idem_key TEXT PRIMARY KEY,
      route TEXT NOT NULL,
      status_code INTEGER NOT NULL,
      response_json TEXT NOT NULL,
      expires_at TEXT NOT NULL DEFAULT (datetime('now', '+24 hours'))
    );

    CREATE TABLE IF NOT EXISTS ai_knowledge_base (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      topic_key TEXT NOT NULL UNIQUE,
      category TEXT NOT NULL DEFAULT 'general',
      keywords TEXT NOT NULL,
      question_en TEXT NOT NULL,
      question_tr TEXT NOT NULL,
      question_ru TEXT NOT NULL,
      answer_en TEXT NOT NULL,
      answer_tr TEXT NOT NULL,
      answer_ru TEXT NOT NULL,
      cta_label TEXT,
      cta_href TEXT,
      priority INTEGER NOT NULL DEFAULT 50,
      is_active INTEGER NOT NULL DEFAULT 1,
      hit_count INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS ai_chat_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      lang TEXT NOT NULL DEFAULT 'en',
      user_message TEXT NOT NULL,
      bot_reply TEXT NOT NULL,
      matched_topic TEXT,
      response_mode TEXT NOT NULL DEFAULT 'turan_ai_engine',
      was_helpful INTEGER,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_ai_chat_created ON ai_chat_logs(created_at);
  `);
}
