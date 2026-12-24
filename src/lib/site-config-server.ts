import { getDb } from "./db";
import { DEFAULT_SITE_CONFIG, mergeSiteConfig, type SiteConfigType } from "./seed-defaults";

export function getServerSiteConfig(): SiteConfigType {
  try {
    const db = getDb();
    const row = db
      .prepare("SELECT value_json FROM site_config WHERE key = 'main'")
      .get() as { value_json: string } | undefined;
    if (!row?.value_json) return DEFAULT_SITE_CONFIG;
    return mergeSiteConfig(JSON.parse(row.value_json));
  } catch {
    return DEFAULT_SITE_CONFIG;
  }
}
