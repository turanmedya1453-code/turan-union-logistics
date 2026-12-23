import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

const DATA_DIR = path.join(process.cwd(), "data");
const KEY_FILE = path.join(DATA_DIR, ".runtime-keys.json");
const DB_PATH = process.env.DATABASE_PATH
  ? path.resolve(process.cwd(), process.env.DATABASE_PATH)
  : path.join(DATA_DIR, "turan-logistics.db");

const keys = fs.existsSync(KEY_FILE)
  ? JSON.parse(fs.readFileSync(KEY_FILE, "utf8"))
  : { adminPortalSecret: process.env.ADMIN_PORTAL_SECRET || "" };

function decryptField(encoded) {
  const raw = Buffer.from(encoded, "base64");
  const iv = raw.subarray(0, 12);
  const tag = raw.subarray(12, 28);
  const data = raw.subarray(28);
  const aesKey = crypto.createHash("sha256").update(`turan-field-enc:${keys.adminPortalSecret}`).digest();
  const decipher = crypto.createDecipheriv("aes-256-gcm", aesKey, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(data), decipher.final()]).toString("utf8");
}

function encryptField(plaintext) {
  const aesKey = crypto.createHash("sha256").update(`turan-field-enc:${keys.adminPortalSecret}`).digest();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", aesKey, iv);
  const enc = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), enc]).toString("base64");
}

function generateBackupCodes(count = 8) {
  const codes = [];
  for (let i = 0; i < count; i++) {
    const raw = crypto.randomBytes(5).toString("hex").toUpperCase();
    codes.push(`${raw.slice(0, 5)}-${raw.slice(5, 10)}`);
  }
  return codes;
}

const db = new DatabaseSync(DB_PATH);
const email = process.argv[2] || "ops.director@turanunion.com";
const user = db.prepare("SELECT id, email, totp_secret_enc FROM users WHERE lower(email) = lower(?)").get(email);
if (!user || !user.totp_secret_enc) {
  console.error("Admin user or 2FA secret not found yet.");
  process.exit(1);
}

const secret = decryptField(user.totp_secret_enc);
const backups = generateBackupCodes(8);
const hashes = backups.map((c) => crypto.createHash("sha256").update(c).digest("hex"));
db.prepare("UPDATE users SET backup_codes_hash_json = ?, totp_enabled = 1 WHERE id = ?").run(JSON.stringify(hashes), user.id);

console.log("\n=================================================================");
console.log("SUPER ADMIN 2FA (RFC 6238 TOTP) CREDENTIALS:");
console.log(`Account:     ${user.email}`);
console.log(`Base32 Key:  ${secret}`);
console.log(`otpauth URI: otpauth://totp/TuranUnionOps:${encodeURIComponent(user.email)}?secret=${secret}&issuer=TuranUnionOps&algorithm=SHA1&digits=6&period=30`);
console.log("\nFRESH SINGLE-USE BACKUP RECOVERY CODES (save securely):");
backups.forEach((c) => console.log(`  - ${c}`));
console.log("=================================================================\n");
void encryptField;
