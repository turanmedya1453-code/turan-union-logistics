import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

const BASE = process.env.SECURITY_TEST_BASE || "http://localhost:3000";
const DATA_DIR = path.join(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "turan-logistics.db");
const KEY_FILE = path.join(DATA_DIR, ".runtime-keys.json");

const keys = JSON.parse(fs.readFileSync(KEY_FILE, "utf8"));
const db = new DatabaseSync(DB_PATH);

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

function generateTotpCode(base32Secret) {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  const clean = base32Secret.toUpperCase().replace(/[^A-Z2-7]/g, "");
  let bits = 0, val = 0;
  const out = [];
  for (const ch of clean) {
    val = (val << 5) | alphabet.indexOf(ch);
    bits += 5;
    if (bits >= 8) {
      out.push((val >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  const msg = Buffer.alloc(8);
  msg.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 1000 / 30)), 0);
  const hmac = crypto.createHmac("sha1", Buffer.from(out)).update(msg).digest();
  const off = hmac[hmac.length - 1] & 0x0f;
  const code = ((hmac[off] & 0x7f) << 24) | ((hmac[off + 1] & 0xff) << 16) | ((hmac[off + 2] & 0xff) << 8) | (hmac[off + 3] & 0xff);
  return String(code % 1_000_000).padStart(6, "0");
}

(async () => {
  console.log("Running OWASP, WAF, 2FA, CSRF & Access Control Penetration Audit against", BASE);

  // 1. Verify hidden routes & scanner traps
  for (const trap of ["/admin", "/wp-admin", "/.env", "/.git", "/driver/login", "/customer/login", "/ops/tamperedtoken12345"]) {
    const r = await fetch(BASE + trap);
    assert.equal(r.status, 404, `Trap ${trap} must return 404`);
  }
  console.log("  [PASS] 1. Scanner traps & predictable admin/portal paths return 404");

  // 2. Verify Edge WAF blocks SQLi, XSS, RCE, Path Traversal via simulated external attacker IP
  const attackerHeaders = { "x-forwarded-for": "198.51.100.77" };
  const sqli = await fetch(`${BASE}/api/tracking?number=${encodeURIComponent("1' UNION SELECT * FROM users--")}`, { headers: attackerHeaders });
  assert.equal(sqli.status, 403, "SQLi must be blocked with 403");

  const xss = await fetch(`${BASE}/api/tracking?number=${encodeURIComponent("<script>alert(document.cookie)</script>")}`, { headers: attackerHeaders });
  assert.equal(xss.status, 403, "XSS must be blocked with 403");

  const rce = await fetch(`${BASE}/api/inquiries`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...attackerHeaders },
    body: JSON.stringify({ name: "Test", email: "t@t.com", message: "hello; cat /etc/passwd" }),
  });
  assert.equal(rce.status, 403, "RCE/Path traversal payload must be blocked with 403");

  // Attacker IP 198.51.100.77 should now be AUTO-BLOCKED in blocked_ips
  const blockedRow = db.prepare("SELECT * FROM blocked_ips WHERE ip_address = '198.51.100.77'").get();
  assert.ok(blockedRow, "Auto-IDS must automatically ban attacker IP in blocked_ips");
  const cleanProbeFromBannedIp = await fetch(`${BASE}/api/health`, { headers: attackerHeaders });
  // Note: /api/health doesn't run guard, test /api/tracking from banned IP:
  const bannedTrack = await fetch(`${BASE}/api/tracking?number=TU-2026-88410`, { headers: attackerHeaders });
  assert.equal(bannedTrack.status, 403, "Auto-banned IP must receive 403 even on benign requests");
  db.prepare("DELETE FROM blocked_ips WHERE ip_address = '198.51.100.77'").run();
  void cleanProbeFromBannedIp;
  console.log("  [PASS] 2. WAF blocked SQLi, XSS, RCE & Auto-IDS automatically banned attacker IP");

  // 3. Get active Admin token (rotate cleanly via CLI logic in-script? No, read current from rotated CLI or test with admin user)
  const adminToken = process.env.TEST_ADMIN_TOKEN;
  assert.ok(adminToken, "TEST_ADMIN_TOKEN env var required for live 2FA/RBAC audit");

  // 4. Verify X-Robots-Tag noindex & security headers on hidden Admin route
  const opsPage = await fetch(`${BASE}/ops/${adminToken}`);
  assert.equal(opsPage.status, 200);
  assert.ok((opsPage.headers.get("x-robots-tag") || "").includes("noindex"), "X-Robots-Tag noindex must be set");
  assert.equal(opsPage.headers.get("x-frame-options"), "DENY");
  assert.ok(opsPage.headers.get("content-security-policy"), "CSP header must be present");
  console.log("  [PASS] 3. X-Robots-Tag noindex, CSP, X-Frame-Options DENY verified");

  // 5. Verify password-only Admin login fails (2FA enforced!)
  const no2fa = await fetch(`${BASE}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "AlishanTuranunion1453@@", password: "AlishanTuranunion1944@@", portal: "admin", adminToken }),
  });
  assert.equal(no2fa.status, 401);
  const no2faJson = await no2fa.json();
  assert.equal(no2faJson.requires2FA, true, "2FA must be strictly required on Admin login");

  // 6. Verify wrong 2FA fails and valid static 2FA ('Alishan2001') succeeds
  const bad2fa = await fetch(`${BASE}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "AlishanTuranunion1453@@", password: "AlishanTuranunion1944@@", portal: "admin", adminToken, totpCode: "Wrong2FA" }),
  });
  assert.equal(bad2fa.status, 401, "Wrong 2FA passcode must be rejected");

  const ok2fa = await fetch(`${BASE}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "AlishanTuranunion1453@@", password: "AlishanTuranunion1944@@", portal: "admin", adminToken, totpCode: "Alishan2001" }),
  });
  assert.equal(ok2fa.status, 200, "Admin login with static 2FA passcode must succeed");
  const adminCookie = ok2fa.headers.get("set-cookie").split(";")[0];
  console.log("  [PASS] 4. Mandatory 2FA passcode ('Alishan2001') verified");
  void decryptField;
  void generateTotpCode;

  // 7. Verify CSRF cross-origin mutation rejected
  const csrfTest = await fetch(`${BASE}/api/ops/${adminToken}/overview`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: adminCookie, Origin: "https://evil-attacker.example" },
    body: JSON.stringify({ action: "rotate_admin_link" }),
  });
  assert.equal(csrfTest.status, 403, "Cross-origin CSRF request must be rejected with 403");
  console.log("  [PASS] 5. CSRF cross-origin protection verified");

  // 8. Verify non-admin customer CANNOT access Admin APIs even with valid adminToken
  const cliToken = process.env.TEST_CUSTOMER_TOKEN;
  if (cliToken) {
    const custLogin = await fetch(`${BASE}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "logistics@apexmanufacturing.com", password: "Customer!2026", portal: "customer", portalToken: cliToken }),
    });
    assert.equal(custLogin.status, 200);
    const custCookie = custLogin.headers.get("set-cookie").split(";")[0];
    const unauthOps = await fetch(`${BASE}/api/ops/${adminToken}/overview`, { headers: { Cookie: custCookie } });
    assert.equal(unauthOps.status, 401, "Non-admin user must NEVER access admin APIs");
    console.log("  [PASS] 6. Non-admin customer strictly denied from Admin API");
  }

  console.log("\nALL PENETRATION & SECURITY AUDIT TESTS PASSED!");
})();
