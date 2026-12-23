import { getDb } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { recordAuditLog, recordSecurityAlert } from "@/lib/auth";
import { encryptPortalRouteToken, hashToken, type PortalScope } from "@/lib/crypto";
import { buildLiveAnalyticsSnapshot } from "@/lib/analytics-server";
import { buildAdminExportReport, type ReportDataset } from "@/lib/admin-reports";
import { listFeatureControls, seedDefaultFeatureControls } from "@/lib/feature-controls";
import { calculateFreightQuote, type PricingRuleConfig } from "@/lib/pricing";
import {
  escapeTgHtml,
  getTelegramConfig,
  isAuthorizedAdminTelegramId,
  notifyAdminTelegram,
  tgApiCall,
  tgSendDocument,
  updateTelegramBotUsernames,
} from "@/lib/telegram-config";

export interface TelegramUser {
  id: number;
  username?: string;
  first_name?: string;
  last_name?: string;
}

export interface TelegramMessage {
  message_id: number;
  from?: TelegramUser;
  chat: { id: number; type: string };
  text?: string;
  caption?: string;
  photo?: Array<{ file_id: string; width: number; height: number; file_size?: number }>;
}

export interface TelegramCallbackQuery {
  id: string;
  from: TelegramUser;
  message?: TelegramMessage;
  data?: string;
}

export interface TelegramUpdate {
  update_id: number;
  message?: TelegramMessage;
  callback_query?: TelegramCallbackQuery;
}

const ADMIN_MAIN_KB = [
  [
    { text: "📊 Canlı Özet", callback_data: "adm:ozet" },
    { text: "📄 PDF Raporlar", callback_data: "adm:raporlar" },
  ],
  [
    { text: "🎛️ Buton Kontrol", callback_data: "adm:durum" },
    { text: "🛡️ Güvenlik / IP", callback_data: "adm:engeller" },
  ],
  [
    { text: "💰 Teklifler", callback_data: "adm:teklifler" },
    { text: "👷 Başvurular", callback_data: "adm:basvurular" },
  ],
  [
    { text: "🚛 Truck İlanları", callback_data: "adm:ilanlar" },
    { text: "🔑 Şifreli Linkler", callback_data: "adm:links" },
  ],
];

async function sendMsg(
  token: string,
  chatId: number | string,
  htmlText: string,
  inlineKeyboard?: Array<Array<{ text: string; callback_data?: string; url?: string }>>
) {
  return tgApiCall(token, "sendMessage", {
    chat_id: chatId,
    text: htmlText,
    parse_mode: "HTML",
    disable_web_page_preview: true,
    ...(inlineKeyboard ? { reply_markup: { inline_keyboard: inlineKeyboard } } : {}),
  });
}

function buildAdminSummaryHtml(): string {
  const db = getDb();
  const analytics = buildLiveAnalyticsSnapshot();
  const shipTotal = (db.prepare("SELECT COUNT(*) c FROM shipments").get() as { c: number }).c;
  const shipActive = (db.prepare("SELECT COUNT(*) c FROM shipments WHERE status != 'Delivered'").get() as { c: number }).c;
  const quoteSubmitted = (db.prepare("SELECT COUNT(*) c FROM quotes WHERE status = 'submitted'").get() as { c: number }).c;
  const appsNew = (db.prepare("SELECT COUNT(*) c FROM driver_applications WHERE status = 'new'").get() as { c: number }).c;
  const inqNew = (db.prepare("SELECT COUNT(*) c FROM inquiries WHERE status = 'new'").get() as { c: number }).c;
  const alertsOpen = (db.prepare("SELECT COUNT(*) c FROM security_alerts WHERE resolved = 0").get() as { c: number }).c;
  const blockedCount = (db.prepare("SELECT COUNT(*) c FROM blocked_ips").get() as { c: number }).c;

  return [
    "<b>📊 TURAN UNION — CANLI KOMUTA ÖZETİ</b>",
    "",
    `🟢 <b>Aktif Ziyaretçi (Canlı):</b> ${analytics.summary.activeVisitorsCount}`,
    `👥 <b>Tekil Ziyaretçi / Oturum:</b> ${analytics.summary.totalUniqueVisitors} / ${analytics.summary.totalSessions}`,
    `🚚 <b>Sevkiyatlar:</b> ${shipActive} Aktif / ${shipTotal} Toplam`,
    `💰 <b>Bekleyen Teklifler:</b> ${quoteSubmitted}`,
    `👷 <b>Yeni Şoför Başvurusu:</b> ${appsNew}`,
    `📩 <b>Yeni Müşteri Talebi:</b> ${inqNew}`,
    `🛡️ <b>Açık Güvenlik Uyarısı / Engelli IP:</b> ${alertsOpen} / ${blockedCount}`,
    "",
    `<i>Son Güncelleme: ${new Date().toISOString().slice(0, 19).replace("T", " ")} UTC</i>`,
  ].join("\n");
}

function buildAdminReportMenu() {
  return {
    text: "<b>📄 PDF &amp; EXCEL RAPOR MERKEZİ</b>\nİndirmek istediğiniz raporu seçin veya <code>/rapor visitors</code> yazın:",
    kb: [
      [
        { text: "👥 Ziyaretçiler (.pdf)", callback_data: "adm:pdf:visitors" },
        { text: "🚚 Sevkiyatlar (.pdf)", callback_data: "adm:pdf:shipments" },
      ],
      [
        { text: "📈 Web Analitik (.pdf)", callback_data: "adm:pdf:analytics" },
        { text: "💰 Teklifler (.pdf)", callback_data: "adm:pdf:quotes" },
      ],
      [
        { text: "🧾 Faturalar (.pdf)", callback_data: "adm:pdf:invoices" },
        { text: "🛡️ Güvenlik (.pdf)", callback_data: "adm:pdf:security" },
      ],
      [{ text: "⬅️ Ana Menü", callback_data: "adm:menu" }],
    ],
  };
}

function rotateScopeLink(scope: PortalScope): string {
  const db = getDb();
  const nextKeyId = `v${Date.now()}${Math.floor(Math.random() * 100)}`;
  const issued = encryptPortalRouteToken(scope, nextKeyId);

  const map: Record<PortalScope, { hashKey: string; keyIdKey: string; prefix: string }> = {
    "turan-ops-admin": { hashKey: "admin_route_token_hash", keyIdKey: "admin_route_key_id", prefix: "/ops/" },
    "turan-driver-portal": { hashKey: "driver_route_token_hash", keyIdKey: "driver_route_key_id", prefix: "/drv/" },
    "turan-customer-portal": { hashKey: "customer_route_token_hash", keyIdKey: "customer_route_key_id", prefix: "/cli/" },
  };
  const cfg = map[scope];
  db.prepare("INSERT OR REPLACE INTO system_settings (key, value, updated_at) VALUES (?, ?, datetime('now'))").run(cfg.hashKey, hashToken(issued.token));
  db.prepare("INSERT OR REPLACE INTO system_settings (key, value, updated_at) VALUES (?, ?, datetime('now'))").run(cfg.keyIdKey, nextKeyId);
  return `${cfg.prefix}${issued.token}`;
}

export async function handleAdminTelegramUpdate(update: TelegramUpdate, overrideToken?: string, overrideAdminChatId?: string): Promise<string> {
  ensureSeeded();
  seedDefaultFeatureControls();
  const cfg = getTelegramConfig();
  const token = overrideToken || cfg.adminBotToken;
  const allowedId = (overrideAdminChatId || cfg.adminChatId || "").trim();

  const msg = update.message;
  const cb = update.callback_query;
  const sender = msg?.from || cb?.from;
  const chatId = msg?.chat.id || cb?.message?.chat.id;

  if (!sender || !chatId) return "ignored_empty";

  // STRICT ALLOWLIST: Reject any unauthorized Telegram user (supports multiple Admin / Owner IDs)
  if (!isAuthorizedAdminTelegramId(sender.id, allowedId)) {
    recordSecurityAlert({
      severity: "critical",
      alertType: "TELEGRAM_ADMIN_UNAUTHORIZED",
      ipAddress: `tg:${sender.id}`,
      path: "telegram:@Turanunionlogistics_bot",
      details: `Unauthorized Telegram user (${sender.username || sender.first_name || "unknown"}, id=${sender.id}) attempted admin bot access.`,
    });
    if (cb && token) {
      await tgApiCall(token, "answerCallbackQuery", { callback_query_id: cb.id, text: "Yetkisiz erişim engellendi.", show_alert: true });
    }
    return "unauthorized_blocked";
  }

  const db = getDb();
  const actorTag = `telegram:@${sender.username || sender.id}`;

  // Handle Inline Callback Button Actions
  if (cb?.data) {
    const data = cb.data;
    if (token) await tgApiCall(token, "answerCallbackQuery", { callback_query_id: cb.id });

    if (data === "adm:menu") {
      await sendMsg(token, chatId, "<b>🎛️ TURAN UNION — SUPER ADMIN BOT</b>\nKomut veya buton seçin:", ADMIN_MAIN_KB);
      return "menu";
    }
    if (data === "adm:ozet") {
      await sendMsg(token, chatId, buildAdminSummaryHtml(), ADMIN_MAIN_KB);
      return "ozet";
    }
    if (data === "adm:raporlar") {
      const m = buildAdminReportMenu();
      await sendMsg(token, chatId, m.text, m.kb);
      return "raporlar";
    }
    if (data.startsWith("adm:pdf:")) {
      const ds = data.replace("adm:pdf:", "") as ReportDataset;
      const report = buildAdminExportReport({ dataset: ds, format: "pdf", actorEmail: actorTag, lang: "tr" });
      recordAuditLog({ actorEmail: actorTag, action: "TELEGRAM_EXPORT_PDF", targetType: ds, ipAddress: `tg:${sender.id}` });
      await tgSendDocument({
        token,
        chatId,
        filename: report.filename,
        buffer: report.buffer,
        contentType: report.contentType,
        caption: `📄 Turan Union — ${ds.toUpperCase()} PDF Raporu`,
      });
      return `pdf:${ds}`;
    }
    if (data === "adm:durum") {
      const controls = listFeatureControls();
      const rows = controls.slice(0, 14).map((c) => [
        {
          text: `${c.is_enabled ? "✅ AÇIK" : "⛔ KAPALI"} · ${c.label}`,
          callback_data: `adm:toggle:${c.control_key}`,
        },
      ]);
      rows.push([{ text: "⬅️ Ana Menü", callback_data: "adm:menu" }]);
      await sendMsg(token, chatId, "<b>🎛️ BUTON &amp; ÖZELLİK KONTROLÜ (AÇ/KAPAT)</b>\nDeğiştirmek için dokunun (site anında güncellenir):", rows);
      return "durum";
    }
    if (data.startsWith("adm:toggle:")) {
      const key = data.replace("adm:toggle:", "");
      const row = db.prepare("SELECT is_enabled, label FROM feature_controls WHERE control_key = ?").get(key) as
        | { is_enabled: number; label: string }
        | undefined;
      if (row) {
        const nextVal = row.is_enabled === 1 ? 0 : 1;
        db.prepare("UPDATE feature_controls SET is_enabled = ?, updated_by = ?, updated_at = datetime('now') WHERE control_key = ?").run(
          nextVal,
          actorTag,
          key
        );
        recordAuditLog({ actorEmail: actorTag, action: "TELEGRAM_TOGGLE_FEATURE", targetType: "feature_controls", targetId: key, details: { enabled: nextVal === 1 }, ipAddress: `tg:${sender.id}` });
        await sendMsg(
          token,
          chatId,
          `${nextVal === 1 ? "✅" : "⛔"} <b>${escapeTgHtml(row.label)}</b> (<code>${escapeTgHtml(key)}</code>) artık <b>${nextVal === 1 ? "AÇIK" : "BAKIM MODUNDA"}</b>.`,
          [[{ text: "🎛️ Listeye Dön", callback_data: "adm:durum" }, { text: "⬅️ Ana Menü", callback_data: "adm:menu" }]]
        );
      }
      return `toggle:${key}`;
    }
    if (data === "adm:engeller") {
      const blocked = db.prepare("SELECT ip_address, reason, created_at FROM blocked_ips ORDER BY created_at DESC LIMIT 10").all() as Array<{
        ip_address: string;
        reason: string;
        created_at: string;
      }>;
      if (blocked.length === 0) {
        await sendMsg(token, chatId, "🛡️ Şu anda engellenmiş IP adresi bulunmuyor.", ADMIN_MAIN_KB);
        return "engeller_empty";
      }
      const text = blocked.map((b) => `🚫 <code>${escapeTgHtml(b.ip_address)}</code> — ${escapeTgHtml(b.reason)}`).join("\n");
      const kb = blocked.map((b) => [{ text: `🔓 Engeli Kaldır: ${b.ip_address}`, callback_data: `adm:unblock:${b.ip_address}` }]);
      kb.push([{ text: "⬅️ Ana Menü", callback_data: "adm:menu" }]);
      await sendMsg(token, chatId, `<b>🛡️ ENGELLENEN IP ADRESLERİ</b>\n\n${text}`, kb);
      return "engeller";
    }
    if (data.startsWith("adm:unblock:")) {
      const ipToUnblock = data.replace("adm:unblock:", "");
      db.prepare("DELETE FROM blocked_ips WHERE ip_address = ?").run(ipToUnblock);
      recordAuditLog({ actorEmail: actorTag, action: "TELEGRAM_UNBLOCK_IP", targetType: "blocked_ips", targetId: ipToUnblock, ipAddress: `tg:${sender.id}` });
      await sendMsg(token, chatId, `✅ <code>${escapeTgHtml(ipToUnblock)}</code> IP adresinin engeli kaldırıldı.`, ADMIN_MAIN_KB);
      return `unblock:${ipToUnblock}`;
    }
    if (data === "adm:teklifler") {
      const quotes = db.prepare("SELECT id, quote_number, contact_name, origin, destination, estimated_cost, status FROM quotes ORDER BY id DESC LIMIT 6").all() as Array<{
        id: number;
        quote_number: string;
        contact_name: string;
        origin: string;
        destination: string;
        estimated_cost: number;
        status: string;
      }>;
      if (quotes.length === 0) {
        await sendMsg(token, chatId, "💰 Henüz kayıtlı teklif yok.", ADMIN_MAIN_KB);
        return "teklifler_empty";
      }
      const lines = quotes.map(
        (q) => `• <b>${escapeTgHtml(q.quote_number)}</b> (${escapeTgHtml(q.status)}) — ${escapeTgHtml(q.contact_name)} | ${escapeTgHtml(q.origin)} → ${escapeTgHtml(q.destination)} | <b>$${Number(q.estimated_cost).toFixed(2)}</b>`
      );
      const kb = quotes
        .filter((q) => q.status === "submitted")
        .slice(0, 4)
        .map((q) => [{ text: `✅ Onayla: ${q.quote_number}`, callback_data: `adm:approve_quote:${q.id}` }]);
      kb.push([{ text: "📄 Teklifler PDF", callback_data: "adm:pdf:quotes" }, { text: "⬅️ Ana Menü", callback_data: "adm:menu" }]);
      await sendMsg(token, chatId, `<b>💰 SON NAVLUN TEKLİFLERİ</b>\n\n${lines.join("\n")}`, kb);
      return "teklifler";
    }
    if (data.startsWith("adm:approve_quote:")) {
      const qid = Number(data.replace("adm:approve_quote:", ""));
      db.prepare("UPDATE quotes SET status = 'approved' WHERE id = ?").run(qid);
      recordAuditLog({ actorEmail: actorTag, action: "TELEGRAM_APPROVE_QUOTE", targetType: "quotes", targetId: qid, ipAddress: `tg:${sender.id}` });
      await sendMsg(token, chatId, `✅ Teklif #${qid} onaylandı.`, ADMIN_MAIN_KB);
      return `approve_quote:${qid}`;
    }
    if (data === "adm:basvurular") {
      const apps = db.prepare("SELECT full_name, cdl_class, home_state, phone, status FROM driver_applications ORDER BY id DESC LIMIT 5").all() as Array<Record<string, unknown>>;
      const inqs = db.prepare("SELECT name, source_page, phone, message FROM inquiries ORDER BY id DESC LIMIT 5").all() as Array<Record<string, unknown>>;
      const txt = [
        "<b>👷 SON ŞOFÖR BAŞVURULARI</b>",
        ...(apps.length ? apps.map((a) => `• ${escapeTgHtml(a.full_name)} (${escapeTgHtml(a.cdl_class)}, ${escapeTgHtml(a.home_state)}) · ${escapeTgHtml(a.phone)}`) : ["Yok"]),
        "",
        "<b>📩 SON MÜŞTERİ TALEPLERİ</b>",
        ...(inqs.length ? inqs.map((i) => `• <b>${escapeTgHtml(i.name)}</b> [${escapeTgHtml(i.source_page)}]: ${escapeTgHtml(String(i.message).slice(0, 70))}`) : ["Yok"]),
      ].join("\n");
      await sendMsg(token, chatId, txt, ADMIN_MAIN_KB);
      return "basvurular";
    }
    if (data === "adm:ilanlar") {
      const trucks = db.prepare("SELECT id, title, price_usd, status FROM truck_listings ORDER BY id DESC LIMIT 6").all() as Array<{
        id: number;
        title: string;
        price_usd: number;
        status: string;
      }>;
      if (trucks.length === 0) {
        await sendMsg(token, chatId, "🚛 Henüz kayıtlı truck ilanı yok.", ADMIN_MAIN_KB);
        return "ilanlar_empty";
      }
      const txt = trucks.map((t) => `• #${t.id} <b>${escapeTgHtml(t.title)}</b> — $${Number(t.price_usd).toLocaleString("en-US")} [${escapeTgHtml(t.status)}]`).join("\n");
      const kb = trucks.slice(0, 4).map((t) => [
        {
          text: t.status === "active" ? `🏷️ Satıldı Yap (#${t.id})` : `✅ Aktif Et (#${t.id})`,
          callback_data: `adm:truck_status:${t.id}:${t.status === "active" ? "sold" : "active"}`,
        },
      ]);
      kb.push([{ text: "⬅️ Ana Menü", callback_data: "adm:menu" }]);
      await sendMsg(token, chatId, `<b>🚛 TRUCKS FOR SALE YÖNETİMİ</b>\n\n${txt}`, kb);
      return "ilanlar";
    }
    if (data.startsWith("adm:truck_status:")) {
      const [, , tidStr, newStatus] = data.split(":");
      const tid = Number(tidStr);
      if (newStatus === "active" || newStatus === "sold" || newStatus === "pending") {
        db.prepare("UPDATE truck_listings SET status = ?, updated_at = datetime('now') WHERE id = ?").run(newStatus, tid);
        recordAuditLog({ actorEmail: actorTag, action: "TELEGRAM_TRUCK_STATUS", targetType: "truck_listings", targetId: tid, details: { status: newStatus }, ipAddress: `tg:${sender.id}` });
        await sendMsg(token, chatId, `✅ İlan #${tid} durumu <b>${newStatus.toUpperCase()}</b> olarak güncellendi.`, ADMIN_MAIN_KB);
      }
      return `truck_status:${tid}`;
    }
    if (data === "adm:links") {
      await sendMsg(
        token,
        chatId,
        "<b>🔑 ŞİFRELİ PORTAL LİNKİ YÖNETİMİ</b>\nYeni kriptografik link üretmek istediğiniz portalı seçin (önceki link otomatik iptal olur):",
        [
          [{ text: "🛡️ Yeni Admin Linki Üret", callback_data: "adm:rot:turan-ops-admin" }],
          [
            { text: "🚚 Yeni Sürücü Linki", callback_data: "adm:rot:turan-driver-portal" },
            { text: "📦 Yeni Müşteri Linki", callback_data: "adm:rot:turan-customer-portal" },
          ],
          [{ text: "⬅️ Ana Menü", callback_data: "adm:menu" }],
        ]
      );
      return "links";
    }
    if (data.startsWith("adm:rot:")) {
      const scope = data.replace("adm:rot:", "") as PortalScope;
      const newPath = rotateScopeLink(scope);
      const baseUrl =
        process.env.APP_PUBLIC_URL?.replace(/\/+$/, "") ||
        (process.env.NODE_ENV === "production"
          ? "https://turan-union-web-production.up.railway.app"
          : "http://localhost:3000");
      recordAuditLog({ actorEmail: actorTag, action: "TELEGRAM_ROTATE_LINK", targetType: scope, ipAddress: `tg:${sender.id}` });
      await sendMsg(
        token,
        chatId,
        `🔑 <b>Yeni ${escapeTgHtml(scope)} Linki Üretildi:</b>\n<code>${baseUrl}${escapeTgHtml(newPath)}</code>\n\n⚠️ <i>Güvenlik için bu mesajı kullandıktan sonra sohbetten silin.</i>`,
        ADMIN_MAIN_KB
      );
      return `rot:${scope}`;
    }
  }

  // Handle Slash Text Commands
  const text = (msg?.text || "").trim();
  const cmd = text.split(/\s+/)[0].toLowerCase();

  if (cmd === "/start" || cmd === "/menu" || cmd === "/yardim") {
    await sendMsg(
      token,
      chatId,
      [
        "<b>🏛️ TURAN UNION — SUPER ADMIN KOMUTA MERKEZİ</b>",
        "Tüm site, analitik, sevkiyat, PDF rapor ve güvenlik kontrolleri elinizin altında.",
        "",
        "<b>Hızlı Komutlar:</b>",
        "• /ozet — Anlık ziyaretçi, sevkiyat ve güvenlik özeti",
        "• /rapor visitors — Ziyaretçi PDF raporu indir",
        "• /rapor shipments — Sevkiyat PDF raporu indir",
        "• /durum — Buton &amp; özellik ON/OFF yönetimi",
        "• /engeller — WAF IP engellerini yönet",
        "• /teklifler · /basvurular · /ilanlar",
        "• /yenilink admin — Kriptografik gizli admin linki yenile",
      ].join("\n"),
      ADMIN_MAIN_KB
    );
    return "cmd_start";
  }

  if (cmd === "/ozet") {
    await sendMsg(token, chatId, buildAdminSummaryHtml(), ADMIN_MAIN_KB);
    return "cmd_ozet";
  }

  if (cmd === "/rapor") {
    const parts = text.split(/\s+/);
    const arg = (parts[1] || "").toLowerCase();
    const fmt = (parts[2] || "").toLowerCase() === "xlsx" ? "xlsx" : "pdf";
    const valid: ReportDataset[] = ["visitors", "shipments", "analytics", "quotes", "invoices", "security"];
    if (valid.includes(arg as ReportDataset)) {
      const ds = arg as ReportDataset;
      const report = buildAdminExportReport({ dataset: ds, format: fmt, actorEmail: actorTag, lang: "tr" });
      recordAuditLog({ actorEmail: actorTag, action: "TELEGRAM_EXPORT_REPORT", targetType: ds, details: { format: fmt }, ipAddress: `tg:${sender.id}` });
      await tgSendDocument({
        token,
        chatId,
        filename: report.filename,
        buffer: report.buffer,
        contentType: report.contentType,
        caption: `📄 Turan Union — ${ds.toUpperCase()} (${fmt.toUpperCase()})`,
      });
      return `cmd_rapor:${ds}`;
    }
    const m = buildAdminReportMenu();
    await sendMsg(token, chatId, m.text, m.kb);
    return "cmd_rapor_menu";
  }

  if (cmd === "/durum") {
    return handleAdminTelegramUpdate({ update_id: update.update_id, callback_query: { id: "cmd", from: sender, message: msg, data: "adm:durum" } }, token, allowedId);
  }
  if (cmd === "/engeller") {
    return handleAdminTelegramUpdate({ update_id: update.update_id, callback_query: { id: "cmd", from: sender, message: msg, data: "adm:engeller" } }, token, allowedId);
  }
  if (cmd === "/teklifler") {
    return handleAdminTelegramUpdate({ update_id: update.update_id, callback_query: { id: "cmd", from: sender, message: msg, data: "adm:teklifler" } }, token, allowedId);
  }
  if (cmd === "/basvurular") {
    return handleAdminTelegramUpdate({ update_id: update.update_id, callback_query: { id: "cmd", from: sender, message: msg, data: "adm:basvurular" } }, token, allowedId);
  }
  if (cmd === "/ilanlar") {
    return handleAdminTelegramUpdate({ update_id: update.update_id, callback_query: { id: "cmd", from: sender, message: msg, data: "adm:ilanlar" } }, token, allowedId);
  }
  if (cmd === "/yenilink") {
    const scopeArg = (text.split(/\s+/)[1] || "").toLowerCase();
    const scope: PortalScope =
      scopeArg === "driver" ? "turan-driver-portal" : scopeArg === "customer" ? "turan-customer-portal" : "turan-ops-admin";
    return handleAdminTelegramUpdate({ update_id: update.update_id, callback_query: { id: "cmd", from: sender, message: msg, data: `adm:rot:${scope}` } }, token, allowedId);
  }

  await sendMsg(token, chatId, "Komut anlaşılamadı. Menü için /menu yazabilirsiniz.", ADMIN_MAIN_KB);
  return "cmd_unknown";
}

const PORTAL_MAIN_KB = [
  [
    { text: "📦 Kargo Takip", callback_data: "pub:takip_help" },
    { text: "🧮 Navlun Hesapla", callback_data: "pub:teklif_help" },
  ],
  [
    { text: "🚛 Satılık Trucklar", callback_data: "pub:ilanlar" },
    { text: "👷 Şoför Portalı", callback_data: "pub:sofor_help" },
  ],
];

export async function handlePublicTelegramUpdate(update: TelegramUpdate, overrideToken?: string): Promise<string> {
  ensureSeeded();
  const cfg = getTelegramConfig();
  const token = overrideToken || cfg.publicBotToken;
  const db = getDb();

  const msg = update.message;
  const cb = update.callback_query;
  const sender = msg?.from || cb?.from;
  const chatId = msg?.chat.id || cb?.message?.chat.id;
  if (!sender || !chatId) return "ignored_empty";

  if (cb?.data) {
    if (token) await tgApiCall(token, "answerCallbackQuery", { callback_query_id: cb.id });
    const data = cb.data;

    if (data === "pub:menu") {
      await sendMsg(token, chatId, "<b>🚛 TURAN UNION LOGISTICS PORTALI</b>\nSize nasıl yardımcı olabiliriz?", PORTAL_MAIN_KB);
      return "pub_menu";
    }
    if (data === "pub:takip_help") {
      await sendMsg(
        token,
        chatId,
        "📦 <b>Kargo Takip:</b>\nDoğrudan takip numaranızı yazın veya şu şekilde gönderin:\n<code>/takip TU-2026-XXXXX</code>"
      );
      return "pub_takip_help";
    }
    if (data === "pub:teklif_help") {
      await sendMsg(
        token,
        chatId,
        "🧮 <b>Hızlı Navlun Hesaplama:</b>\nŞu formatta yazın (Ağırlık lbs, Mesafe mil):\n<code>/teklif Chicago, IL | Dallas, TX | 34000 | 967</code>"
      );
      return "pub_teklif_help";
    }
    if (data === "pub:sofor_help") {
      await sendMsg(
        token,
        chatId,
        "👷 <b>Şoför Hesabı Bağlama &amp; Görevler:</b>\n1) Hesabınızı bağlayın:\n<code>/sofor eposta@turanunion.com EHLIYET_NO</code>\n2) Atanan seferlerinizi görmek için: <code>/gorevlerim</code>\n3) Teslimat fotoğrafını (POD) doğrudan bu sohbete gönderebilirsiniz."
      );
      return "pub_sofor_help";
    }
    if (data === "pub:ilanlar") {
      const trucks = db
        .prepare("SELECT id, title, brand, model, year, mileage, price_usd, location FROM truck_listings WHERE published = 1 AND status = 'active' ORDER BY featured DESC, id DESC LIMIT 5")
        .all() as Array<Record<string, unknown>>;
      if (trucks.length === 0) {
        await sendMsg(token, chatId, "🚛 Şu anda yayında aktif satılık truck ilanı bulunmuyor.", PORTAL_MAIN_KB);
        return "pub_ilanlar_empty";
      }
      const txt = trucks
        .map(
          (t) =>
            `🚛 <b>#${t.id} ${escapeTgHtml(t.title)}</b>\n   ${escapeTgHtml(t.brand)} ${escapeTgHtml(t.model)} (${t.year}) · ${Number(t.mileage || 0).toLocaleString("en-US")} mi\n   📍 ${escapeTgHtml(t.location)} · 💰 <b>$${Number(t.price_usd || 0).toLocaleString("en-US")}</b>`
        )
        .join("\n\n");
      const kb = trucks.slice(0, 4).map((t) => [{ text: `📩 Bilgi Al (#${t.id})`, callback_data: `pub:ask_truck:${t.id}` }]);
      kb.push([{ text: "⬅️ Menü", callback_data: "pub:menu" }]);
      await sendMsg(token, chatId, `<b>🚛 SATILIK TRUCKLAR (TRUCKS FOR SALE)</b>\n\n${txt}`, kb);
      return "pub_ilanlar";
    }
    if (data.startsWith("pub:ask_truck:")) {
      const tid = Number(data.replace("pub:ask_truck:", ""));
      const truck = db.prepare("SELECT title, price_usd FROM truck_listings WHERE id = ?").get(tid) as { title: string; price_usd: number } | undefined;
      if (truck) {
        const senderName = `${sender.first_name || "Telegram"} ${sender.last_name || ""}`.trim();
        db.prepare(`
          INSERT INTO inquiries (source_page, service_slug, name, email, company, message, status)
          VALUES ('telegram_portal', 'trucks-for-sale', ?, ?, 'Telegram Client', ?, 'new')
        `).run(senderName, `tg_${sender.id}@telegram.local`, `Requested info via Telegram for Truck #${tid}: ${truck.title} ($${truck.price_usd})`);
        notifyAdminTelegram(
          `🚛 <b>YENİ TRUCK İLAN TALEBİ (Telegram)</b>\n<b>İlan:</b> #${tid} ${escapeTgHtml(truck.title)}\n<b>Kullanıcı:</b> ${escapeTgHtml(senderName)} (@${escapeTgHtml(sender.username || sender.id)})`
        );
        await sendMsg(token, chatId, `✅ <b>${escapeTgHtml(truck.title)}</b> için talebiniz satış ekibimize iletildi. Size Telegram veya site üzerinden dönüş yapılacaktır.`, PORTAL_MAIN_KB);
      }
      return `pub_ask_truck:${tid}`;
    }
    if (data.startsWith("pub:drv_status:")) {
      const parts = data.split(":");
      const shipId = Number(parts[2]);
      const newStatus = parts.slice(3).join(":");
      const driver = db.prepare("SELECT d.id, u.name FROM drivers d LEFT JOIN users u ON d.user_id = u.id WHERE d.telegram_chat_id = ?").get(String(chatId)) as
        | { id: number; name: string }
        | undefined;
      if (!driver) {
        await sendMsg(token, chatId, "⛔ Önce /sofor komutuyla şoför hesabınızı doğrulayın.");
        return "drv_unlinked";
      }
      const ship = db.prepare("SELECT id, tracking_number, current_location FROM shipments WHERE id = ? AND driver_id = ?").get(shipId, driver.id) as
        | { id: number; tracking_number: string; current_location: string }
        | undefined;
      if (!ship) {
        await sendMsg(token, chatId, "⛔ Bu sevkiyat size atanmamış.");
        return "drv_not_assigned";
      }
      db.prepare("UPDATE shipments SET status = ?, actual_delivery = CASE WHEN ? = 'Delivered' THEN datetime('now') ELSE actual_delivery END, updated_at = datetime('now') WHERE id = ?").run(
        newStatus,
        newStatus,
        ship.id
      );
      db.prepare("INSERT INTO shipment_events (shipment_id, status, location, notes, recorded_by) VALUES (?, ?, ?, ?, ?)").run(
        ship.id,
        newStatus,
        ship.current_location || "En Route",
        `Updated via Telegram by Driver ${driver.name}`,
        `tg_driver:${driver.id}`
      );
      notifyAdminTelegram(
        `🚚 <b>ŞOFÖR SEVKİYAT DURUMU GÜNCELLEDİ</b>\n<b>Sevkiyat:</b> ${escapeTgHtml(ship.tracking_number)}\n<b>Şoför:</b> ${escapeTgHtml(driver.name)}\n<b>Yeni Durum:</b> <b>${escapeTgHtml(newStatus)}</b>`
      );
      await sendMsg(token, chatId, `✅ <b>${escapeTgHtml(ship.tracking_number)}</b> durumu <b>${escapeTgHtml(newStatus)}</b> olarak güncellendi!`);
      return `drv_status:${ship.tracking_number}:${newStatus}`;
    }
    if (data.startsWith("pub:drv_delay:")) {
      const shipId = Number(data.replace("pub:drv_delay:", ""));
      const driver = db.prepare("SELECT d.id, u.name FROM drivers d LEFT JOIN users u ON d.user_id = u.id WHERE d.telegram_chat_id = ?").get(String(chatId)) as
        | { id: number; name: string }
        | undefined;
      if (driver) {
        const ship = db.prepare("SELECT id, tracking_number FROM shipments WHERE id = ? AND driver_id = ?").get(shipId, driver.id) as
          | { id: number; tracking_number: string }
          | undefined;
        if (ship) {
          db.prepare("INSERT INTO delivery_confirmations (shipment_id, driver_id, recipient_name, notes, issue_reported) VALUES (?, ?, ?, ?, ?)").run(
            ship.id,
            driver.id,
            driver.name,
            "Telegram field delay alert",
            "Driver reported route/traffic/dock delay via Telegram"
          );
          notifyAdminTelegram(
            `⚠️ <b>ŞOFÖR GECİKME BİLDİRİMİ!</b>\n<b>Sevkiyat:</b> ${escapeTgHtml(ship.tracking_number)}\n<b>Şoför:</b> ${escapeTgHtml(driver.name)}`
          );
          await sendMsg(token, chatId, `⚠️ <b>${escapeTgHtml(ship.tracking_number)}</b> için gecikme bildirimi merkeze iletildi.`);
        }
      }
      return `drv_delay:${shipId}`;
    }
  }

  // Handle Linked Driver POD Photo Upload
  if (msg?.photo && msg.photo.length > 0) {
    const driver = db.prepare("SELECT d.id, u.name FROM drivers d LEFT JOIN users u ON d.user_id = u.id WHERE d.telegram_chat_id = ?").get(String(chatId)) as
      | { id: number; name: string }
      | undefined;
    if (!driver) {
      await sendMsg(token, chatId, "Fotoğraf yüklemek için önce /sofor komutuyla sürücü hesabınızı bağlayın.");
      return "photo_unlinked";
    }
    const activeShip = db.prepare("SELECT id, tracking_number FROM shipments WHERE driver_id = ? ORDER BY CASE WHEN status != 'Delivered' THEN 0 ELSE 1 END, id DESC LIMIT 1").get(driver.id) as
      | { id: number; tracking_number: string }
      | undefined;
    if (!activeShip) {
      await sendMsg(token, chatId, "Üzerinize atanmış aktif bir sevkiyat bulunamadı.");
      return "photo_no_shipment";
    }
    const bestPhoto = msg.photo[msg.photo.length - 1];
    db.prepare("INSERT INTO delivery_confirmations (shipment_id, driver_id, recipient_name, notes, photo_data_url) VALUES (?, ?, ?, ?, ?)").run(
      activeShip.id,
      driver.id,
      msg.caption || "Telegram POD Photo",
      `Uploaded via Telegram by ${driver.name}`,
      `telegram_file:${bestPhoto.file_id}`
    );
    notifyAdminTelegram(
      `📸 <b>ŞOFÖR TESLİMAT FOTOĞRAFI (POD) YÜKLEDİ</b>\n<b>Sevkiyat:</b> ${escapeTgHtml(activeShip.tracking_number)}\n<b>Şoför:</b> ${escapeTgHtml(driver.name)}`
    );
    await sendMsg(token, chatId, `📸 Teslimat fotoğrafı <b>${escapeTgHtml(activeShip.tracking_number)}</b> sevkiyatına kaydedildi ve merkeze bildirildi!`);
    return "driver_photo_saved";
  }

  const text = (msg?.text || "").trim();
  const parts = text.split(/\s+/);
  const cmd = parts[0].toLowerCase();

  if (cmd === "/start" || cmd === "/menu") {
    await sendMsg(
      token,
      chatId,
      "<b>🚛 TURAN UNION LOGISTICS — MÜŞTERİ &amp; ŞOFÖR PORTALI</b>\n\nKargo takip numaranızı (örn: <code>TU-2026-XXXXX</code>) doğrudan yazabilir veya aşağıdaki menüyü kullanabilirsiniz:",
      PORTAL_MAIN_KB
    );
    return "pub_start";
  }

  if (cmd === "/ilanlar") {
    return handlePublicTelegramUpdate({ update_id: update.update_id, callback_query: { id: "cmd", from: sender, message: msg, data: "pub:ilanlar" } }, token);
  }

  // Tracking lookup either by `/takip TU-...` or bare tracking ID `TU-2026-...`
  if (cmd === "/takip" || /^TU-\d{4}-\d{3,8}$/i.test(text)) {
    const trk = (cmd === "/takip" ? parts[1] || "" : text).trim().toUpperCase();
    if (!trk) {
      await sendMsg(token, chatId, "Örnek kullanım: <code>/takip TU-2026-XXXXX</code>");
      return "takip_usage";
    }
    const ship = db
      .prepare(`
        SELECT tracking_number, service_type, status, origin_city, origin_state, dest_city, dest_state, current_location, estimated_delivery, actual_delivery
        FROM shipments WHERE upper(tracking_number) = ?
      `)
      .get(trk) as Record<string, unknown> | undefined;
    if (!ship) {
      await sendMsg(token, chatId, `❌ <code>${escapeTgHtml(trk)}</code> numaralı sevkiyat bulunamadı.`);
      return "takip_not_found";
    }
    await sendMsg(
      token,
      chatId,
      [
        `📦 <b>KARGO TAKİP: ${escapeTgHtml(ship.tracking_number)}</b>`,
        `🚦 <b>Durum:</b> ${escapeTgHtml(ship.status)}`,
        `📍 <b>Güzergah:</b> ${escapeTgHtml(ship.origin_city)}, ${escapeTgHtml(ship.origin_state)} → ${escapeTgHtml(ship.dest_city)}, ${escapeTgHtml(ship.dest_state)}`,
        `🛰️ <b>Son Konum:</b> ${escapeTgHtml(ship.current_location)}`,
        `⏱️ <b>Tahmini Teslim:</b> ${escapeTgHtml(ship.actual_delivery || ship.estimated_delivery)}`,
      ].join("\n"),
      PORTAL_MAIN_KB
    );
    return `takip_found:${trk}`;
  }

  if (cmd === "/teklif") {
    const rawArgs = text.replace(/^\/teklif\s*/i, "");
    const segs = rawArgs.split("|").map((s) => s.trim());
    if (segs.length < 4 || !Number(segs[2]) || !Number(segs[3])) {
      await sendMsg(token, chatId, "Doğru format:\n<code>/teklif Chicago, IL | Dallas, TX | 34000 | 967</code>");
      return "teklif_usage";
    }
    const rules = db.prepare("SELECT * FROM pricing_rules WHERE rule_key = 'default_north_america'").get() as unknown as PricingRuleConfig;
    const quoteRes = calculateFreightQuote(
      {
        weightLbs: Math.max(100, Math.min(48000, Number(segs[2]))),
        distanceMiles: Math.max(50, Math.min(10000, Number(segs[3]))),
        equipmentType: "dry_van",
        cargoType: "general",
        urgency: "standard",
      },
      rules
    );
    const lines = quoteRes.comparisons.map((c) => `• <b>${escapeTgHtml(c.label)}</b> (${escapeTgHtml(c.transitDays)}): <b>$${c.estimatedCost.toFixed(2)}</b>`);
    await sendMsg(
      token,
      chatId,
      [
        `🧮 <b>NAVLUN FİYAT TAHMİNİ</b>`,
        `📍 ${escapeTgHtml(segs[0])} → ${escapeTgHtml(segs[1])} (${segs[3]} mi, ${segs[2]} lbs)`,
        "",
        ...lines,
        "",
        `🌿 Tahmini CO₂: ${quoteRes.co2Breakdown.standardCo2Kg} kg`,
        "",
        `⚠️ <b>ÖNEMLİ FİYAT BİLGİLENDİRMESİ!</b>`,
        `<b>GÖSTERİLEN FİYATLAR TAHMİNİDİR VE EN GÜNCEL PİYASA FİYATLARINI YANSITMAYABİLİR. NİHAİ FİYAT YALNIZCA ŞİRKETİMİZİN YETKİLİ TEMSİLCİLERİ TARAFINDAN ONAYLANDIKTAN SONRA KESİNLEŞİR.</b>`,
        `📞 +1 571 622 6216 | ✉️ Turanunion.logisticsinc@gmail.com`,
      ].join("\n"),
      PORTAL_MAIN_KB
    );
    return "teklif_calc";
  }

  if (cmd === "/sofor") {
    const email = (parts[1] || "").trim().toLowerCase();
    const license = (parts[2] || "").trim().toUpperCase();
    if (!email || !license) {
      await sendMsg(token, chatId, "Kullanım: <code>/sofor driver@turanunion.com CDL-IL-984120</code>");
      return "sofor_usage";
    }
    const drv = db
      .prepare("SELECT d.id, u.name FROM drivers d JOIN users u ON d.user_id = u.id WHERE lower(u.email) = ? AND upper(d.license_number) = ?")
      .get(email, license) as { id: number; name: string } | undefined;
    if (!drv) {
      await sendMsg(token, chatId, "❌ E-posta veya ehliyet numarası eşleşmedi.");
      return "sofor_failed";
    }
    db.prepare("UPDATE drivers SET telegram_chat_id = ? WHERE id = ?").run(String(chatId), drv.id);
    await sendMsg(token, chatId, `✅ Hoş geldiniz <b>${escapeTgHtml(drv.name)}</b>! Sürücü hesabınız bağlandı.\nSeferleriniz için /gorevlerim yazın.`);
    return `sofor_linked:${drv.id}`;
  }

  if (cmd === "/gorevlerim") {
    const drv = db.prepare("SELECT id, user_id FROM drivers WHERE telegram_chat_id = ?").get(String(chatId)) as { id: number; user_id: number } | undefined;
    if (!drv) {
      await sendMsg(token, chatId, "⛔ Önce /sofor komutuyla sürücü hesabınızı doğrulayın.");
      return "gorevler_unlinked";
    }
    const ships = db
      .prepare("SELECT id, tracking_number, status, origin_city, dest_city, estimated_delivery FROM shipments WHERE driver_id = ? ORDER BY id DESC LIMIT 4")
      .all(drv.id) as Array<{ id: number; tracking_number: string; status: string; origin_city: string; dest_city: string; estimated_delivery: string }>;
    if (ships.length === 0) {
      await sendMsg(token, chatId, "Şu anda üzerinize atanmış sefer bulunmuyor.");
      return "gorevler_empty";
    }
    for (const s of ships) {
      await sendMsg(
        token,
        chatId,
        `🚚 <b>${escapeTgHtml(s.tracking_number)}</b> [${escapeTgHtml(s.status)}]\n📍 ${escapeTgHtml(s.origin_city)} → ${escapeTgHtml(s.dest_city)} · ETA: ${escapeTgHtml(s.estimated_delivery)}`,
        [
          [
            { text: "📦 Picked Up", callback_data: `pub:drv_status:${s.id}:Picked Up` },
            { text: "🛣️ In Transit", callback_data: `pub:drv_status:${s.id}:In Transit` },
          ],
          [
            { text: "✅ Delivered", callback_data: `pub:drv_status:${s.id}:Delivered` },
            { text: "⚠️ Gecikme Bildir", callback_data: `pub:drv_delay:${s.id}` },
          ],
        ]
      );
    }
    return "gorevler_sent";
  }

  await sendMsg(token, chatId, "Yardım ve menü için /start yazabilir veya takip numaranızı (örn: <code>TU-2026-XXXXX</code>) gönderebilirsiniz.", PORTAL_MAIN_KB);
  return "pub_fallback";
}

// Long-Polling Runtime Manager
const g = globalThis as typeof globalThis & {
  __turanTgPollerStarted?: boolean;
  __turanTgOffsets?: { admin: number; pub: number };
};

async function pollOneBot(kind: "admin" | "pub") {
  while (g.__turanTgPollerStarted) {
    const cfg = getTelegramConfig();
    const token = kind === "admin" ? cfg.adminBotToken : cfg.publicBotToken;
    if (!token) {
      await new Promise((r) => setTimeout(r, 8000));
      continue;
    }

    try {
      const offset = g.__turanTgOffsets?.[kind] || 0;
      const res = await tgApiCall<TelegramUpdate[]>(token, "getUpdates", { offset, timeout: 20, limit: 25 }, 25000);
      if (res.ok && Array.isArray(res.result)) {
        for (const upd of res.result) {
          if (g.__turanTgOffsets) {
            g.__turanTgOffsets[kind] = Math.max(g.__turanTgOffsets[kind], upd.update_id + 1);
          }
          if (kind === "admin") {
            await handleAdminTelegramUpdate(upd);
          } else {
            await handlePublicTelegramUpdate(upd);
          }
        }
      } else {
        await new Promise((r) => setTimeout(r, 5000));
      }
    } catch {
      await new Promise((r) => setTimeout(r, 5000));
    }
  }
}

export async function verifyAndSyncBotUsernames(): Promise<{
  adminBot: { ok: boolean; username?: string; error?: string };
  publicBot: { ok: boolean; username?: string; error?: string };
}> {
  const cfg = getTelegramConfig();
  type GetMeResult = { ok: boolean; result?: { username?: string }; description?: string };
  const unconfigured: GetMeResult = { ok: false, description: "Not configured" };
  const [aRes, pRes] = await Promise.all([
    cfg.adminBotToken ? tgApiCall<{ username?: string }>(cfg.adminBotToken, "getMe", {}, 5000) : Promise.resolve(unconfigured),
    cfg.publicBotToken ? tgApiCall<{ username?: string }>(cfg.publicBotToken, "getMe", {}, 5000) : Promise.resolve(unconfigured),
  ]);
  updateTelegramBotUsernames(aRes.result?.username, pRes.result?.username);
  return {
    adminBot: { ok: Boolean(aRes.ok), username: aRes.result?.username ? `@${aRes.result.username}` : cfg.adminBotUsername, error: aRes.ok ? undefined : aRes.description },
    publicBot: { ok: Boolean(pRes.ok), username: pRes.result?.username ? `@${pRes.result.username}` : cfg.publicBotUsername, error: pRes.ok ? undefined : pRes.description },
  };
}

export function ensureTelegramPollingStarted(): void {
  if (g.__turanTgPollerStarted) return;
  if (process.argv.some((a) => a.includes("build") || a.includes("typegen"))) return;
  g.__turanTgPollerStarted = true;
  g.__turanTgOffsets = { admin: 0, pub: 0 };
  void pollOneBot("admin");
  void pollOneBot("pub");
}
