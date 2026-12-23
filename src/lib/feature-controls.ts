import { getDb } from "@/lib/db";
import {
  DEFAULT_FEATURE_CONTROLS,
  DEFAULT_MAINTENANCE_MESSAGE,
  type FeatureCategory,
  type FeatureControlItem,
} from "@/lib/feature-controls-defaults";

export * from "@/lib/feature-controls-defaults";

export function seedDefaultFeatureControls(): void {
  const db = getDb();
  const stmt = db.prepare(`
    INSERT OR IGNORE INTO feature_controls (
      control_key, label, category, description, route_path, is_enabled, maintenance_message, sort_order
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  for (const item of DEFAULT_FEATURE_CONTROLS) {
    stmt.run(
      item.control_key,
      item.label,
      item.category,
      item.description,
      item.route_path,
      item.default_enabled === false ? 0 : 1,
      item.default_maintenance_message || DEFAULT_MAINTENANCE_MESSAGE,
      item.sort_order
    );
  }
}

export function listFeatureControls(): FeatureControlItem[] {
  const db = getDb();
  const rows = db
    .prepare("SELECT * FROM feature_controls ORDER BY sort_order ASC, label ASC")
    .all() as Array<Record<string, unknown>>;

  return rows.map((r) => ({
    control_key: String(r.control_key),
    label: String(r.label),
    category: (String(r.category) as FeatureCategory) || "tools",
    description: String(r.description || ""),
    route_path: r.route_path ? String(r.route_path) : null,
    is_enabled: Number(r.is_enabled) === 1,
    maintenance_message: String(r.maintenance_message || DEFAULT_MAINTENANCE_MESSAGE),
    sort_order: Number(r.sort_order || 0),
    updated_by: r.updated_by ? String(r.updated_by) : null,
    updated_at: String(r.updated_at || ""),
  }));
}
