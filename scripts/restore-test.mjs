import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { runAtomicBackup } from "./backup-db.mjs";

const BACKUP_DIR = path.join(process.cwd(), "data", "backups");

function getLatestBackup() {
  if (!fs.existsSync(BACKUP_DIR)) {
    return runAtomicBackup().backupPath;
  }
  const files = fs
    .readdirSync(BACKUP_DIR)
    .filter((f) => /^turan-logistics-.*\.db$/.test(f))
    .sort()
    .reverse();
  if (files.length === 0) {
    return runAtomicBackup().backupPath;
  }
  return path.join(BACKUP_DIR, files[0]);
}

function main() {
  const latestBackup = getLatestBackup();
  const sumFile = `${latestBackup}.sha256`;
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "turan-restore-test-"));
  const restoredDbPath = path.join(tempDir, "restored.db");

  try {
    // 1. Copy backup snapshot to clean isolated restore directory
    fs.copyFileSync(latestBackup, restoredDbPath);

    // 2. Verify SHA-256 checksum if present
    if (fs.existsSync(sumFile)) {
      const expected = fs.readFileSync(sumFile, "utf8").trim().split(/\s+/)[0];
      const actual = crypto.createHash("sha256").update(fs.readFileSync(restoredDbPath)).digest("hex");
      assert.equal(actual, expected, "Restored DB SHA-256 must match backup checksum");
    }

    // 3. Open restored SQLite DB and verify structural & data integrity
    const rdb = new DatabaseSync(restoredDbPath, { readOnly: true });
    try {
      const integrity = rdb.prepare("PRAGMA integrity_check;").get();
      assert.equal(integrity.integrity_check, "ok", "SQLite PRAGMA integrity_check must return ok");

      const usersCount = rdb.prepare("SELECT COUNT(*) as c FROM users").get().c;
      const shipmentsCount = rdb.prepare("SELECT COUNT(*) as c FROM shipments").get().c;
      const settingsCount = rdb.prepare("SELECT COUNT(*) as c FROM system_settings").get().c;
      const kbCount = rdb.prepare("SELECT COUNT(*) as c FROM ai_knowledge_base").get().c;
      const fcCount = rdb.prepare("SELECT COUNT(*) as c FROM feature_controls").get().c;

      assert.ok(usersCount >= 1, "Restored DB must contain users");
      assert.ok(shipmentsCount >= 0, "Restored DB must query shipments table cleanly");
      assert.ok(settingsCount >= 1, "Restored DB must contain system_settings");
      assert.ok(kbCount >= 1, "Restored DB must contain ai_knowledge_base");
      assert.ok(fcCount >= 1, "Restored DB must contain feature_controls");

      console.log(
        JSON.stringify({
          ok: true,
          verifiedBackup: path.basename(latestBackup),
          integrity: integrity.integrity_check,
          counts: { usersCount, shipmentsCount, settingsCount, kbCount, fcCount },
        })
      );
    } finally {
      rdb.close();
    }
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
}

main();
