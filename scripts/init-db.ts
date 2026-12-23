import { ensureSeeded } from "../src/lib/seed";
import { getDb } from "../src/lib/db";

console.log("Initializing Turan Union Logistics database...");
getDb();
const res = ensureSeeded();
console.log("Database schema and initial records verified.");
if (res.initialAdminToken) {
  console.log("\n========================================================");
  console.log("CRYPTOGRAPHICALLY ENCRYPTED ADMIN PORTAL LINK GENERATED:");
  console.log(`/ops/${res.initialAdminToken}`);
  console.log("========================================================\n");
} else {
  console.log("Encrypted admin link already provisioned. Run `npm run admin:link` to rotate & print a new encrypted link.");
}
