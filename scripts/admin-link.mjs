import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

const DATA_DIR = path.join(process.cwd(), "data");
const KEY_FILE = path.join(DATA_DIR, ".runtime-keys.json");
const DB_PATH = process.env.DATABASE_PATH
  ? path.resolve(process.cwd(), process.env.DATABASE_PATH)
  : path.join(DATA_DIR, "turan-logistics.db");

if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });

let keys;
if (process.env.ADMIN_PORTAL_SECRET && process.env.ADMIN_PORTAL_SECRET.length >= 32) {
  keys = {
    adminPortalSecret: process.env.ADMIN_PORTAL_SECRET,
    authSessionSecret: process.env.AUTH_SESSION_SECRET || crypto.randomBytes(32).toString("hex"),
    gpsWebhookSecret: process.env.GPS_WEBHOOK_SECRET || crypto.randomBytes(24).toString("hex"),
    adminKeyId: process.env.ADMIN_PORTAL_KEY_ID || "v1",
  };
} else if (fs.existsSync(KEY_FILE)) {
  keys = JSON.parse(fs.readFileSync(KEY_FILE, "utf8"));
} else {
  keys = {
    adminPortalSecret: crypto.randomBytes(32).toString("hex"),
    authSessionSecret: crypto.randomBytes(32).toString("hex"),
    gpsWebhookSecret: crypto.randomBytes(24).toString("hex"),
    adminKeyId: "v1",
  };
  fs.writeFileSync(KEY_FILE, JSON.stringify(keys, null, 2), { mode: 0o600 });
}

const BASE62 = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
function encodeBase62(buf) {
  let num = BigInt("0x" + buf.toString("hex"));
  let out = "";
  while (num > 0n) {
    out = BASE62[Number(num % 62n)] + out;
    num = num / 62n;
  }
  for (let i = 0; i < buf.length && buf[i] === 0; i++) out = "0" + out;
  return out;
}

const db = new DatabaseSync(DB_PATH);
db.exec(`
  CREATE TABLE IF NOT EXISTS system_settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL,
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
`);

function issueScope(scope, hashKey, keyIdKey) {
  const nextKeyId = `v${Date.now()}${Math.floor(Math.random() * 100)}`;
  const payload = { scope, keyId: nextKeyId, issuedAt: Date.now(), nonce: crypto.randomBytes(8).toString("hex") };
  const aesKey = crypto.createHash("sha256").update(`turan-portal-aes:${scope}:${keys.adminPortalSecret}`).digest();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", aesKey, iv);
  const ciphertext = Buffer.concat([cipher.update(JSON.stringify(payload), "utf8"), cipher.final()]);
  const token = encodeBase62(Buffer.concat([iv, cipher.getAuthTag(), ciphertext]));
  const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
  db.prepare("INSERT OR REPLACE INTO system_settings (key, value, updated_at) VALUES (?, ?, datetime('now'))").run(hashKey, tokenHash);
  db.prepare("INSERT OR REPLACE INTO system_settings (key, value, updated_at) VALUES (?, ?, datetime('now'))").run(keyIdKey, nextKeyId);
  return token;
}

const mode = process.argv[2] || "all";

console.log("\n=================================================================");
console.log("AES-256-GCM ALPHANUMERIC (LETTERS + NUMBERS) ENCRYPTED PORTAL LINKS:");
if (mode === "all" || mode === "admin") {
  const t = issueScope("turan-ops-admin", "admin_route_token_hash", "admin_route_key_id");
  console.log(`ADMIN PORTAL:    http://localhost:3000/ops/${t}`);
}
if (mode === "all" || mode === "driver") {
  const t = issueScope("turan-driver-portal", "driver_route_token_hash", "driver_route_key_id");
  console.log(`DRIVER PORTAL:   http://localhost:3000/drv/${t}`);
}
if (mode === "all" || mode === "customer") {
  const t = issueScope("turan-customer-portal", "customer_route_token_hash", "customer_route_key_id");
  console.log(`CUSTOMER PORTAL: http://localhost:3000/cli/${t}`);
}
console.log("-----------------------------------------------------------------");
console.log("Previous links for rotated portals have been invalidated.");
console.log("=================================================================\n");
