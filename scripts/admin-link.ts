import { getDb } from "../src/lib/db";
import { ensureSeeded } from "../src/lib/seed";
import { encryptAdminPortalToken, getSecrets } from "../src/lib/crypto";

getDb();
ensureSeeded();

const db = getDb();
const keys = getSecrets();
const nextKeyId = `v${Date.now()}`;
const { token, tokenHash } = encryptAdminPortalToken(nextKeyId);

db.prepare("INSERT OR REPLACE INTO system_settings (key, value, updated_at) VALUES (?, ?, datetime('now'))").run(
  "admin_route_token_hash",
  tokenHash
);
db.prepare("INSERT OR REPLACE INTO system_settings (key, value, updated_at) VALUES (?, ?, datetime('now'))").run(
  "admin_route_key_id",
  nextKeyId
);
db.prepare(`
  INSERT INTO audit_logs (actor_email, action, target_type, target_id, details_json, ip_address)
  VALUES (?, ?, ?, ?, ?, ?)
`).run("cli:admin-link", "ROTATE_ADMIN_ROUTE", "system_settings", nextKeyId, JSON.stringify({ note: "Encrypted admin route rotated via CLI" }), "127.0.0.1");

void keys;

console.log("\n=================================================================");
console.log("NEW CRYPTOGRAPHICALLY ENCRYPTED ADMIN PORTAL ACCESS LINK:");
console.log(`http://localhost:3000/ops/${token}`);
console.log("-----------------------------------------------------------------");
console.log("All previous admin links have been invalidated immediately.");
console.log("Keep this URL strictly confidential. Never commit it to git.");
console.log("=================================================================\n");
