import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";
import { DatabaseSync } from "node:sqlite";
import { runAtomicBackup } from "./backup-db.mjs";

const DATA_DIR = path.join(process.cwd(), "data");
const DB_PATH = process.env.DATABASE_PATH
  ? path.resolve(process.cwd(), process.env.DATABASE_PATH)
  : path.join(DATA_DIR, "turan-logistics.db");
const BACKUP_DIR = path.join(DATA_DIR, "backups");

function parseArg(flag) {
  const idx = process.argv.indexOf(flag);
  return idx >= 0 ? process.argv[idx + 1] : undefined;
}

function main() {
  const backupName = parseArg("--backup");
  const commitRef = parseArg("--commit");

  if (!backupName && !commitRef) {
    const available = fs.existsSync(BACKUP_DIR)
      ? fs.readdirSync(BACKUP_DIR).filter((f) => f.endsWith(".db")).sort().reverse()
      : [];
    console.log("Usage:");
    console.log("  node scripts/rollback.mjs --backup <backup-file.db>");
    console.log("  node scripts/rollback.mjs --commit <git-tag-or-sha>");
    console.log("Available DB backups:", available);
    return;
  }

  // Always preserve a pre-rollback snapshot first
  if (fs.existsSync(DB_PATH)) {
    const pre = runAtomicBackup();
    console.log("Pre-rollback safety snapshot created:", pre.backupPath);
  }

  if (backupName) {
    const targetBackup = path.isAbsolute(backupName) ? backupName : path.join(BACKUP_DIR, path.basename(backupName));
    assert.ok(fs.existsSync(targetBackup), `Backup file not found: ${targetBackup}`);

    const checkDb = new DatabaseSync(targetBackup, { readOnly: true });
    const chk = checkDb.prepare("PRAGMA integrity_check;").get();
    checkDb.close();
    assert.equal(chk.integrity_check, "ok", "Refusing rollback: target backup failed PRAGMA integrity_check");

    // Clean WAL/SHM before replacing main SQLite DB (stop Node app first in production)
    for (const suffix of ["", "-wal", "-shm"]) {
      const p = `${DB_PATH}${suffix}`;
      if (suffix && fs.existsSync(p)) fs.unlinkSync(p);
    }
    fs.copyFileSync(targetBackup, DB_PATH);
    console.log("Database rolled back cleanly to:", path.basename(targetBackup));
  }

  if (commitRef) {
    if (!/^[a-zA-Z0-9._/-]{4,64}$/.test(commitRef)) {
      throw new Error("Invalid git commit/tag format.");
    }
    execSync(`git checkout ${commitRef}`, { stdio: "inherit" });
    execSync("npm ci && npm run build", { stdio: "inherit" });
    console.log("Application rolled back and rebuilt at:", commitRef);
  }
}

main();
