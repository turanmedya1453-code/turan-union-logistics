import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

const DATA_DIR = path.join(process.cwd(), "data");
const DB_PATH = process.env.DATABASE_PATH
  ? path.resolve(process.cwd(), process.env.DATABASE_PATH)
  : path.join(DATA_DIR, "turan-logistics.db");
const BACKUP_DIR = path.join(DATA_DIR, "backups");
const MAX_BACKUPS = 14;

export function runAtomicBackup() {
  if (!fs.existsSync(DB_PATH)) {
    throw new Error(`Database file not found at ${DB_PATH}`);
  }
  if (!fs.existsSync(BACKUP_DIR)) {
    fs.mkdirSync(BACKUP_DIR, { recursive: true });
  }

  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const backupFile = path.join(BACKUP_DIR, `turan-logistics-${stamp}.db`);
  const escapedDest = backupFile.replace(/'/g, "''");

  const db = new DatabaseSync(DB_PATH);
  try {
    db.exec("PRAGMA busy_timeout = 5000;");
    // VACUUM INTO creates an atomic, WAL-consistent snapshot safe during live reads/writes
    db.exec(`VACUUM INTO '${escapedDest}';`);
  } finally {
    db.close();
  }

  const bytes = fs.readFileSync(backupFile);
  const sha256 = crypto.createHash("sha256").update(bytes).digest("hex");
  fs.writeFileSync(`${backupFile}.sha256`, `${sha256}  ${path.basename(backupFile)}\n`, "utf8");

  // Rotate older backups beyond MAX_BACKUPS
  const all = fs
    .readdirSync(BACKUP_DIR)
    .filter((f) => /^turan-logistics-.*\.db$/.test(f))
    .sort()
    .reverse();

  for (const oldFile of all.slice(MAX_BACKUPS)) {
    try {
      fs.unlinkSync(path.join(BACKUP_DIR, oldFile));
      const sumPath = path.join(BACKUP_DIR, `${oldFile}.sha256`);
      if (fs.existsSync(sumPath)) fs.unlinkSync(sumPath);
    } catch {
      // ignore cleanup error
    }
  }

  return { backupPath: backupFile, sha256, sizeBytes: bytes.length };
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename)) {
  const res = runAtomicBackup();
  console.log(JSON.stringify({ ok: true, ...res }));
}
