import { getDb } from "@/lib/db";
import { decryptField, encryptField } from "@/lib/crypto";

export interface TelegramConfigSnapshot {
  adminBotToken: string;
  publicBotToken: string;
  adminChatId: string;
  notificationsEnabled: boolean;
  adminBotUsername: string;
  publicBotUsername: string;
}

function getSetting(key: string): string | null {
  try {
    const db = getDb();
    const row = db.prepare("SELECT value FROM system_settings WHERE key = ?").get(key) as { value: string } | undefined;
    return row?.value ?? null;
  } catch {
    return null;
  }
}

function setSetting(key: string, value: string): void {
  const db = getDb();
  db.prepare("INSERT OR REPLACE INTO system_settings (key, value, updated_at) VALUES (?, ?, datetime('now'))").run(key, value);
}

export function getTelegramConfig(): TelegramConfigSnapshot {
  const envAdminTok = process.env.TELEGRAM_ADMIN_BOT_TOKEN?.trim() || "";
  const envPubTok = process.env.TELEGRAM_PUBLIC_BOT_TOKEN?.trim() || "";
  const envAdminId = process.env.TELEGRAM_ADMIN_CHAT_ID?.trim() || "";

  let dbAdminTok = "";
  let dbPubTok = "";
  try {
    const encAdm = getSetting("telegram_admin_bot_token_enc");
    if (encAdm) dbAdminTok = decryptField(encAdm) || "";
  } catch {
    dbAdminTok = "";
  }
  try {
    const encPub = getSetting("telegram_public_bot_token_enc");
    if (encPub) dbPubTok = decryptField(encPub) || "";
  } catch {
    dbPubTok = "";
  }

  const dbAdminId = getSetting("telegram_admin_chat_id") || "";
  const enabledFlag = getSetting("telegram_notifications_enabled");

  return {
    adminBotToken: dbAdminTok || envAdminTok,
    publicBotToken: dbPubTok || envPubTok,
    adminChatId: dbAdminId || envAdminId,
    notificationsEnabled: enabledFlag !== "0",
    adminBotUsername: getSetting("telegram_admin_bot_username") || "@Turanunionlogistics_bot",
    publicBotUsername: getSetting("telegram_public_bot_username") || "@TuranUnionPortal_bot",
  };
}

export function saveTelegramConfig(input: {
  adminBotToken?: string;
  publicBotToken?: string;
  adminChatId?: string;
  notificationsEnabled?: boolean;
}): TelegramConfigSnapshot {
  if (input.adminBotToken !== undefined) {
    const trimmed = input.adminBotToken.trim();
    if (trimmed) {
      setSetting("telegram_admin_bot_token_enc", encryptField(trimmed));
    } else if (input.adminBotToken === "") {
      setSetting("telegram_admin_bot_token_enc", "");
    }
  }
  if (input.publicBotToken !== undefined) {
    const trimmed = input.publicBotToken.trim();
    if (trimmed) {
      setSetting("telegram_public_bot_token_enc", encryptField(trimmed));
    } else if (input.publicBotToken === "") {
      setSetting("telegram_public_bot_token_enc", "");
    }
  }
  if (input.adminChatId !== undefined) {
    setSetting("telegram_admin_chat_id", input.adminChatId.trim());
  }
  if (typeof input.notificationsEnabled === "boolean") {
    setSetting("telegram_notifications_enabled", input.notificationsEnabled ? "1" : "0");
  }
  return getTelegramConfig();
}

export function updateTelegramBotUsernames(adminUsername?: string, publicUsername?: string): void {
  if (adminUsername) setSetting("telegram_admin_bot_username", adminUsername.startsWith("@") ? adminUsername : `@${adminUsername}`);
  if (publicUsername) setSetting("telegram_public_bot_username", publicUsername.startsWith("@") ? publicUsername : `@${publicUsername}`);
}

export async function tgApiCall<T = Record<string, unknown>>(
  token: string,
  method: string,
  payload?: Record<string, unknown>,
  timeoutMs = 15000
): Promise<{ ok: boolean; result?: T; description?: string }> {
  if (!token) return { ok: false, description: "Bot token missing" };
  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload ?? {}),
      signal: AbortSignal.timeout(timeoutMs),
    });
    const json = (await res.json()) as { ok: boolean; result?: T; description?: string };
    return json;
  } catch (err) {
    return { ok: false, description: err instanceof Error ? err.message : "Telegram API network error" };
  }
}

export async function tgSendDocument(opts: {
  token: string;
  chatId: string | number;
  filename: string;
  buffer: Buffer;
  contentType: string;
  caption?: string;
}): Promise<{ ok: boolean; description?: string }> {
  if (!opts.token || !opts.chatId) return { ok: false, description: "Missing token or chatId" };
  try {
    const form = new FormData();
    form.append("chat_id", String(opts.chatId));
    if (opts.caption) form.append("caption", opts.caption.slice(0, 1024));
    form.append("document", new Blob([new Uint8Array(opts.buffer)], { type: opts.contentType }), opts.filename);

    const res = await fetch(`https://api.telegram.org/bot${opts.token}/sendDocument`, {
      method: "POST",
      body: form,
      signal: AbortSignal.timeout(20000),
    });
    return (await res.json()) as { ok: boolean; description?: string };
  } catch (err) {
    return { ok: false, description: err instanceof Error ? err.message : "Document upload error" };
  }
}

export function maskSecretToken(tok: string): string {
  if (!tok) return "";
  if (tok.length <= 12) return "••••••••";
  return `${tok.slice(0, 6)}••••••${tok.slice(-6)}`;
}

export function escapeTgHtml(str: unknown): string {
  return String(str ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

export function parseAdminChatIds(raw: string): string[] {
  if (!raw) return [];
  const items = raw
    .split(/[\s,;]+/)
    .map((s) => s.trim())
    .filter((s) => /^-?\d{4,20}$/.test(s));
  return Array.from(new Set(items));
}

export function isAuthorizedAdminTelegramId(userId: number | string, rawAllowlist?: string): boolean {
  const target = String(userId).trim();
  if (!target) return false;
  const list = parseAdminChatIds(rawAllowlist ?? getTelegramConfig().adminChatId);
  return list.includes(target);
}

/**
 * Non-blocking push alert to ALL configured Super Admin & Company Owner Telegram accounts.
 */
export function notifyAdminTelegram(
  htmlText: string,
  inlineKeyboard?: Array<Array<{ text: string; callback_data?: string; url?: string }>>
): void {
  try {
    const cfg = getTelegramConfig();
    const chatIds = parseAdminChatIds(cfg.adminChatId);
    if (!cfg.notificationsEnabled || !cfg.adminBotToken || chatIds.length === 0) return;
    for (const cid of chatIds) {
      void tgApiCall(cfg.adminBotToken, "sendMessage", {
        chat_id: cid,
        text: htmlText,
        parse_mode: "HTML",
        ...(inlineKeyboard ? { reply_markup: { inline_keyboard: inlineKeyboard } } : {}),
      }).then((res) => {
        if (!res.ok) {
          console.error("TG_NOTIFY_ADMIN_ERROR:", cid, res.description || "unknown");
        }
      });
    }
  } catch {
    // non-fatal alert path
  }
}

/**
 * Non-blocking push alert to a Telegram-linked Driver.
 */
export function notifyDriverTelegram(driverId: number, htmlText: string): void {
  try {
    const cfg = getTelegramConfig();
    if (!cfg.publicBotToken) return;
    const db = getDb();
    const row = db.prepare("SELECT telegram_chat_id FROM drivers WHERE id = ?").get(driverId) as
      | { telegram_chat_id: string | null }
      | undefined;
    if (!row?.telegram_chat_id) return;
    void tgApiCall(cfg.publicBotToken, "sendMessage", {
      chat_id: row.telegram_chat_id,
      text: htmlText,
      parse_mode: "HTML",
    });
  } catch {
    // non-fatal
  }
}
