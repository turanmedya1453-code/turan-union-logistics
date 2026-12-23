import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const DATA_DIR = path.join(process.cwd(), "data");
const KEY_FILE = path.join(DATA_DIR, ".runtime-keys.json");

interface RuntimeKeys {
  adminPortalSecret: string;
  authSessionSecret: string;
  gpsWebhookSecret: string;
  adminKeyId: string;
}

let cachedKeys: RuntimeKeys | null = null;

function ensureRuntimeKeys(): RuntimeKeys {
  if (cachedKeys) return cachedKeys;

  const envAdmin = process.env.ADMIN_PORTAL_SECRET;
  const envAuth = process.env.AUTH_SESSION_SECRET;
  const envGps = process.env.GPS_WEBHOOK_SECRET;
  const envKeyId = process.env.ADMIN_PORTAL_KEY_ID;

  if (envAdmin && envAdmin.length >= 32 && envAuth && envAuth.length >= 32) {
    cachedKeys = {
      adminPortalSecret: envAdmin,
      authSessionSecret: envAuth,
      gpsWebhookSecret: envGps || crypto.createHash("sha256").update(envAdmin).digest("hex"),
      adminKeyId: envKeyId || "v1",
    };
    return cachedKeys;
  }

  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }

  if (fs.existsSync(KEY_FILE)) {
    const raw = fs.readFileSync(KEY_FILE, "utf8");
    cachedKeys = JSON.parse(raw) as RuntimeKeys;
    return cachedKeys;
  }

  const generated: RuntimeKeys = {
    adminPortalSecret: crypto.randomBytes(32).toString("hex"),
    authSessionSecret: crypto.randomBytes(32).toString("hex"),
    gpsWebhookSecret: crypto.randomBytes(24).toString("hex"),
    adminKeyId: "v1",
  };
  fs.writeFileSync(KEY_FILE, JSON.stringify(generated, null, 2), { mode: 0o600 });
  cachedKeys = generated;
  return cachedKeys;
}

export function getSecrets(): RuntimeKeys {
  return ensureRuntimeKeys();
}

// Pure alphanumeric Base62 alphabet (numbers + letters only: 0-9, A-Z, a-z)
const BASE62 = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";

function encodeBase62(buf: Buffer): string {
  if (buf.length === 0) return "";
  let num = BigInt("0x" + buf.toString("hex"));
  let out = "";
  while (num > 0n) {
    const rem = Number(num % 62n);
    out = BASE62[rem] + out;
    num = num / 62n;
  }
  // Preserve leading zero bytes as '0'
  for (let i = 0; i < buf.length && buf[i] === 0; i++) {
    out = "0" + out;
  }
  return out;
}

function decodeBase62(str: string): Buffer | null {
  if (!str || !/^[0-9A-Za-z]+$/.test(str)) return null;
  let leadingZeros = 0;
  while (leadingZeros < str.length && str[leadingZeros] === "0") {
    leadingZeros += 1;
  }
  let num = 0n;
  for (let i = leadingZeros; i < str.length; i++) {
    const idx = BASE62.indexOf(str[i]);
    if (idx === -1) return null;
    num = num * 62n + BigInt(idx);
  }
  let hex = num === 0n ? "" : num.toString(16);
  if (hex.length % 2 !== 0) hex = "0" + hex;
  const bytes = hex ? Buffer.from(hex, "hex") : Buffer.alloc(0);
  if (leadingZeros > 0) {
    return Buffer.concat([Buffer.alloc(leadingZeros, 0), bytes]);
  }
  return bytes;
}

export type PortalScope = "turan-ops-admin" | "turan-driver-portal" | "turan-customer-portal";

function derivePortalAesKey(scope: PortalScope, secret: string): Buffer {
  return crypto.createHash("sha256").update(`turan-portal-aes:${scope}:${secret}`).digest();
}

export interface PortalRoutePayload {
  scope: PortalScope;
  keyId: string;
  issuedAt: number;
  nonce: string;
}

/**
 * Generates an AES-256-GCM encrypted route token using pure alphanumeric Base62 (letters + digits only).
 */
export function encryptPortalRouteToken(
  scope: PortalScope,
  keyId?: string
): { token: string; tokenHash: string; keyId: string } {
  const keys = ensureRuntimeKeys();
  const activeKeyId = keyId || keys.adminKeyId;
  const payload: PortalRoutePayload = {
    scope,
    keyId: activeKeyId,
    issuedAt: Date.now(),
    nonce: crypto.randomBytes(8).toString("hex"),
  };

  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", derivePortalAesKey(scope, keys.adminPortalSecret), iv);
  const ciphertext = Buffer.concat([cipher.update(JSON.stringify(payload), "utf8"), cipher.final()]);
  const authTag = cipher.getAuthTag();

  const packed = Buffer.concat([iv, authTag, ciphertext]);
  const token = encodeBase62(packed);
  const tokenHash = hashToken(token);

  return { token, tokenHash, keyId: activeKeyId };
}

export function decryptPortalRouteToken(scope: PortalScope, token: string): PortalRoutePayload | null {
  if (!token || token.length < 40 || token.length > 512) return null;
  try {
    const keys = ensureRuntimeKeys();
    // Try pure alphanumeric Base62 first; fallback to base64url for legacy admin tokens
    let raw = decodeBase62(token);
    if (!raw && scope === "turan-ops-admin") {
      raw = Buffer.from(token, "base64url");
    }
    if (!raw || raw.length < 29) return null;

    const iv = raw.subarray(0, 12);
    const authTag = raw.subarray(12, 28);
    const ciphertext = raw.subarray(28);

    // Try scoped key first, then legacy admin key derivation for backward compatibility
    const candidateKeys = [derivePortalAesKey(scope, keys.adminPortalSecret)];
    if (scope === "turan-ops-admin") {
      candidateKeys.push(crypto.createHash("sha256").update(`turan-admin-aes-gcm:${keys.adminPortalSecret}`).digest());
    }

    for (const aesKey of candidateKeys) {
      try {
        const decipher = crypto.createDecipheriv("aes-256-gcm", aesKey, iv);
        decipher.setAuthTag(authTag);
        const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString("utf8");
        const parsed = JSON.parse(decrypted) as PortalRoutePayload;
        if (parsed.scope === scope && typeof parsed.keyId === "string") {
          return parsed;
        }
      } catch {
        // try next candidate key
      }
    }
    return null;
  } catch {
    return null;
  }
}

export function encryptAdminPortalToken(keyId?: string) {
  return encryptPortalRouteToken("turan-ops-admin", keyId);
}

export function decryptAdminPortalToken(token: string) {
  return decryptPortalRouteToken("turan-ops-admin", token);
}

export function hashToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

/**
 * Encrypts sensitive database fields (e.g. 2FA TOTP secrets, PII) using AES-256-GCM.
 */
export function encryptField(plaintext: string): string {
  const keys = ensureRuntimeKeys();
  const aesKey = crypto.createHash("sha256").update(`turan-field-enc:${keys.adminPortalSecret}`).digest();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", aesKey, iv);
  const enc = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), enc]).toString("base64");
}

export function decryptField(encoded: string): string | null {
  try {
    const keys = ensureRuntimeKeys();
    const raw = Buffer.from(encoded, "base64");
    if (raw.length < 29) return null;
    const iv = raw.subarray(0, 12);
    const tag = raw.subarray(12, 28);
    const data = raw.subarray(28);
    const aesKey = crypto.createHash("sha256").update(`turan-field-enc:${keys.adminPortalSecret}`).digest();
    const decipher = crypto.createDecipheriv("aes-256-gcm", aesKey, iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(data), decipher.final()]).toString("utf8");
  } catch {
    return null;
  }
}

export function timingSafeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  try {
    return crypto.timingSafeEqual(Buffer.from(a, "hex"), Buffer.from(b, "hex"));
  } catch {
    return false;
  }
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(":");
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const expected = Buffer.from(keyHex, "hex");
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

export interface SessionTokenPayload {
  uid: number;
  role: "admin" | "dispatcher" | "customer" | "driver";
  email: string;
  name: string;
  exp: number;
  jti: string;
}

export function signSessionToken(payload: Omit<SessionTokenPayload, "exp" | "jti">, ttlSeconds = 60 * 60 * 12): string {
  const keys = ensureRuntimeKeys();
  const fullPayload: SessionTokenPayload = {
    ...payload,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
    jti: crypto.randomBytes(12).toString("hex"),
  };
  const body = Buffer.from(JSON.stringify(fullPayload), "utf8").toString("base64url");
  const sig = crypto.createHmac("sha256", keys.authSessionSecret).update(body).digest("base64url");
  return `${body}.${sig}`;
}

export function verifySessionToken(token: string | undefined): SessionTokenPayload | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  try {
    const keys = ensureRuntimeKeys();
    const expectedSig = crypto.createHmac("sha256", keys.authSessionSecret).update(body).digest("base64url");
    const sigBuf = Buffer.from(sig);
    const expBuf = Buffer.from(expectedSig);
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return null;
    }
    const parsed = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as SessionTokenPayload;
    if (!parsed.uid || !parsed.role || parsed.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}
