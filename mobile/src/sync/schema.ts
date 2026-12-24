import { column, Schema, Table } from "@powersync/react-native";

const { text, integer, real } = column;

// Mirrors supabase/migrations. uuid, date, timestamptz and JSON arrive as text; booleans as 0/1. `id` is implicit.
const rowColumns = { created_at: text, updated_at: text, deleted: integer };
const ownedColumns = { user_id: text, ...rowColumns };

export const schema = new Schema({
  // Reference catalogs, read-only.
  celestial_objects: new Table({
    name: text,
    object_type: text,
    constellation: text,
    ra_hours: real,
    dec_degrees: real,
    magnitude: real,
    aliases: text,
  }),
  equipment_catalog: new Table({
    brand: text,
    model: text,
    category: text,
    aperture_mm: real,
    focal_length_mm: real,
  }),

  // user_id is generated from id on the server, so it is left out here.
  profiles: new Table({
    username: text,
    display_name: text,
    bio: text,
    avatar_path: text,
    home_region: text,
    terms_accepted_at: text,
    onboarded_at: text,
    ...rowColumns,
  }),
  equipment: new Table(
    { catalog_id: text, name: text, category: text, notes: text, ...ownedColumns },
    { indexes: { catalog: ["catalog_id"] } },
  ),
  sites: new Table({
    name: text,
    location_label: text,
    latitude: real,
    longitude: real,
    bortle: integer,
    last_visited_at: text,
    ...ownedColumns,
  }),
  plans: new Table(
    { site_id: text, planned_for: text, notes: text, ...ownedColumns },
    { indexes: { site: ["site_id"] } },
  ),
  plan_targets: new Table(
    { plan_id: text, object_id: text, position: integer, ...ownedColumns },
    { indexes: { plan: ["plan_id"], object: ["object_id"] } },
  ),
  sessions: new Table(
    {
      plan_id: text,
      site_id: text,
      observed_at: text,
      location_label: text,
      latitude: real,
      longitude: real,
      conditions: text,
      notes: text,
      ...ownedColumns,
    },
    { indexes: { plan: ["plan_id"], site: ["site_id"] } },
  ),
  session_objects: new Table(
    { session_id: text, object_id: text, ...ownedColumns },
    { indexes: { session: ["session_id"], object: ["object_id"] } },
  ),
  session_equipment: new Table(
    { session_id: text, equipment_id: text, ...ownedColumns },
    { indexes: { session: ["session_id"], equipment: ["equipment_id"] } },
  ),
  session_photos: new Table(
    { session_id: text, storage_path: text, ...ownedColumns },
    { indexes: { session: ["session_id"] } },
  ),

  // Whose data is on this device (one row). Local-only, so it is wiped together with that data.
  data_owner: new Table({ user_id: text }, { localOnly: true }),
  // Writes the server refused for good, kept so no observation is lost.
  rejected_ops: new Table(
    { op: text, table_name: text, row_id: text, data: text, code: text, created_at: text },
    { localOnly: true },
  ),
});
