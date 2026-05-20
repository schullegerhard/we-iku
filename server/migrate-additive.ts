/**
 * One-shot additive migration. Creates any missing tables and adds any
 * missing columns required by the current code to the existing Neon
 * database without dropping anything. Safe to re-run.
 *
 * Usage: tsx --env-file=.env server/migrate-additive.ts
 */
import { pool } from "./db";

type Stmt = string;

const createTables: Stmt[] = [
  `CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    line_user_id TEXT NOT NULL UNIQUE,
    display_name TEXT NOT NULL,
    family_id TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'papa',
    created_at TIMESTAMP DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS invitation_codes (
    id SERIAL PRIMARY KEY,
    code VARCHAR(20) NOT NULL UNIQUE,
    is_used BOOLEAN NOT NULL DEFAULT FALSE,
    used_by TEXT,
    used_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS children (
    id SERIAL PRIMARY KEY,
    family_id TEXT NOT NULL DEFAULT 'default',
    name TEXT NOT NULL,
    birthday DATE,
    gender TEXT,
    blood_type TEXT,
    color TEXT NOT NULL DEFAULT '#805AAA',
    sleep_training_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    rotavirus_vaccine_type TEXT,
    created_at TIMESTAMP DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS logs (
    id SERIAL PRIMARY KEY,
    family_id TEXT NOT NULL DEFAULT 'default',
    child_id INTEGER,
    user_id TEXT NOT NULL,
    type TEXT NOT NULL,
    points INTEGER NOT NULL DEFAULT 10,
    message TEXT,
    created_at TIMESTAMP DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS settings (
    id SERIAL PRIMARY KEY,
    family_id TEXT NOT NULL UNIQUE,
    baby_name TEXT NOT NULL DEFAULT '赤ちゃんのなまえ',
    baby_birthday DATE,
    special_trick TEXT DEFAULT 'ビニール袋の音',
    current_caregiver TEXT NOT NULL DEFAULT 'パパ'
  )`,
  `CREATE TABLE IF NOT EXISTS events (
    id SERIAL PRIMARY KEY,
    family_id TEXT NOT NULL DEFAULT 'default',
    title TEXT NOT NULL,
    date DATE NOT NULL,
    assignee TEXT NOT NULL DEFAULT '未定',
    completed BOOLEAN NOT NULL DEFAULT FALSE,
    points INTEGER NOT NULL DEFAULT 10,
    created_at TIMESTAMP DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS coupons (
    id SERIAL PRIMARY KEY,
    family_id TEXT NOT NULL DEFAULT 'default',
    title TEXT NOT NULL,
    cost INTEGER NOT NULL,
    is_custom BOOLEAN NOT NULL DEFAULT FALSE,
    created_by TEXT,
    created_at TIMESTAMP DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS user_coupons (
    id SERIAL PRIMARY KEY,
    family_id TEXT NOT NULL DEFAULT 'default',
    coupon_id INTEGER NOT NULL,
    coupon_title TEXT NOT NULL,
    cost INTEGER NOT NULL,
    owner_id TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'owned',
    used_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS notifications (
    id SERIAL PRIMARY KEY,
    family_id TEXT NOT NULL DEFAULT 'default',
    target_user TEXT NOT NULL,
    message TEXT NOT NULL,
    type TEXT NOT NULL DEFAULT 'coupon',
    read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS growth_records (
    id SERIAL PRIMARY KEY,
    family_id TEXT NOT NULL DEFAULT 'default',
    child_id INTEGER,
    user_id TEXT NOT NULL,
    weight_grams INTEGER,
    height_cm REAL,
    head_circumference_cm REAL,
    measured_at DATE NOT NULL,
    created_at TIMESTAMP DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS sleep_checklist (
    id SERIAL PRIMARY KEY,
    family_id TEXT NOT NULL,
    date DATE NOT NULL,
    darkness BOOLEAN NOT NULL DEFAULT FALSE,
    temperature BOOLEAN NOT NULL DEFAULT FALSE,
    safety BOOLEAN NOT NULL DEFAULT FALSE,
    white_noise BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS sleep_routines (
    id SERIAL PRIMARY KEY,
    family_id TEXT NOT NULL,
    title TEXT NOT NULL,
    assignee TEXT NOT NULL DEFAULT '未定',
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMP DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS sleep_routine_logs (
    id SERIAL PRIMARY KEY,
    family_id TEXT NOT NULL,
    routine_id INTEGER NOT NULL,
    date DATE NOT NULL,
    completed_by TEXT NOT NULL,
    completed_at TIMESTAMP DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS sleep_sessions (
    id SERIAL PRIMARY KEY,
    family_id TEXT NOT NULL DEFAULT 'default',
    child_id INTEGER,
    started_at TIMESTAMP NOT NULL DEFAULT NOW(),
    ended_at TIMESTAMP,
    duration_min INTEGER,
    created_by TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS skill_completions (
    id SERIAL PRIMARY KEY,
    family_id TEXT NOT NULL DEFAULT 'default',
    user_id TEXT NOT NULL,
    skill_id TEXT NOT NULL,
    completed_at TIMESTAMP DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS feedbacks (
    id SERIAL PRIMARY KEY,
    family_id TEXT NOT NULL DEFAULT 'default',
    user_id TEXT NOT NULL,
    message TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS we_board (
    id SERIAL PRIMARY KEY,
    family_id TEXT NOT NULL DEFAULT 'default',
    user_id TEXT NOT NULL,
    message TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS health_records (
    id SERIAL PRIMARY KEY,
    family_id TEXT NOT NULL DEFAULT 'default',
    child_id INTEGER,
    type TEXT NOT NULL,
    title TEXT NOT NULL,
    detail TEXT,
    recorded_at DATE,
    created_at TIMESTAMP DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS vaccination_records (
    id SERIAL PRIMARY KEY,
    family_id TEXT NOT NULL DEFAULT 'default',
    child_id INTEGER,
    vaccine_id TEXT NOT NULL,
    administered_date DATE NOT NULL,
    note TEXT,
    created_at TIMESTAMP DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS custom_vaccines (
    id SERIAL PRIMARY KEY,
    family_id TEXT NOT NULL,
    child_id INTEGER,
    name TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS food_ingredients (
    id SERIAL PRIMARY KEY,
    family_id TEXT NOT NULL,
    child_id INTEGER,
    ingredient_name TEXT NOT NULL,
    category TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'not_tried',
    first_tried_date DATE,
    notes TEXT,
    is_custom BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS custom_childcare_items (
    id SERIAL PRIMARY KEY,
    family_id TEXT NOT NULL,
    item_name TEXT NOT NULL,
    icon TEXT NOT NULL DEFAULT 'Star',
    created_by TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS custom_quick_actions (
    id SERIAL PRIMARY KEY,
    family_id TEXT NOT NULL,
    label TEXT NOT NULL,
    icon_name TEXT NOT NULL DEFAULT 'Star',
    color_scheme TEXT NOT NULL DEFAULT 'purple',
    sort_order INTEGER NOT NULL DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS mama_health_logs (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL,
    logged_at TIMESTAMP NOT NULL DEFAULT NOW(),
    bowel BOOLEAN,
    bowel_note TEXT,
    lochia TEXT,
    perineal_pain INTEGER,
    mood INTEGER,
    sleep_hours REAL,
    nursing_issues TEXT[],
    nursing_note TEXT,
    weight_kg REAL,
    swelling BOOLEAN
  )`,
];

// Additive column patches (for tables that may already exist with subset of columns).
// All are nullable / have defaults so ALTER TABLE ADD COLUMN succeeds on tables with rows.
const addColumns: Stmt[] = [
  // users
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS picture_url TEXT`,
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS invitation_verified BOOLEAN NOT NULL DEFAULT FALSE`,
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS push_token TEXT`,

  // invitation_codes
  `ALTER TABLE invitation_codes ADD COLUMN IF NOT EXISTS family_id TEXT`,

  // children
  `ALTER TABLE children ADD COLUMN IF NOT EXISTS sleep_training_enabled BOOLEAN NOT NULL DEFAULT TRUE`,
  `ALTER TABLE children ADD COLUMN IF NOT EXISTS rotavirus_vaccine_type TEXT`,
  `ALTER TABLE children ADD COLUMN IF NOT EXISTS blood_type TEXT`,

  // logs
  `ALTER TABLE logs ADD COLUMN IF NOT EXISTS family_id TEXT NOT NULL DEFAULT 'default'`,
  `ALTER TABLE logs ADD COLUMN IF NOT EXISTS child_id INTEGER`,
  `ALTER TABLE logs ADD COLUMN IF NOT EXISTS sub_type TEXT`,
  `ALTER TABLE logs ADD COLUMN IF NOT EXISTS food_items TEXT`,
  `ALTER TABLE logs ADD COLUMN IF NOT EXISTS food_amount TEXT`,
  `ALTER TABLE logs ADD COLUMN IF NOT EXISTS food_note TEXT`,
  `ALTER TABLE logs ADD COLUMN IF NOT EXISTS is_new_food BOOLEAN DEFAULT FALSE`,
  `ALTER TABLE logs ADD COLUMN IF NOT EXISTS image_url TEXT`,
  `ALTER TABLE logs ADD COLUMN IF NOT EXISTS poop_color TEXT`,
  `ALTER TABLE logs ADD COLUMN IF NOT EXISTS poop_consistency TEXT`,
  `ALTER TABLE logs ADD COLUMN IF NOT EXISTS body_temperature REAL`,
  `ALTER TABLE logs ADD COLUMN IF NOT EXISTS symptoms TEXT`,
  `ALTER TABLE logs ADD COLUMN IF NOT EXISTS symptom_note TEXT`,
  `ALTER TABLE logs ADD COLUMN IF NOT EXISTS breast_left_min INTEGER`,
  `ALTER TABLE logs ADD COLUMN IF NOT EXISTS breast_right_min INTEGER`,
  `ALTER TABLE logs ADD COLUMN IF NOT EXISTS is_expressed BOOLEAN DEFAULT FALSE`,
  `ALTER TABLE logs ADD COLUMN IF NOT EXISTS expressed_ml INTEGER`,
  `ALTER TABLE logs ADD COLUMN IF NOT EXISTS formula_ml INTEGER`,
  `ALTER TABLE logs ADD COLUMN IF NOT EXISTS stool_type TEXT`,
  `ALTER TABLE logs ADD COLUMN IF NOT EXISTS stool_amount TEXT`,
  `ALTER TABLE logs ADD COLUMN IF NOT EXISTS stool_color TEXT`,
  `ALTER TABLE logs ADD COLUMN IF NOT EXISTS medicine_name TEXT`,
  `ALTER TABLE logs ADD COLUMN IF NOT EXISTS medicine_dose TEXT`,
  `ALTER TABLE logs ADD COLUMN IF NOT EXISTS performed_by TEXT`,
  `ALTER TABLE logs ADD COLUMN IF NOT EXISTS settling_method TEXT`,
  `ALTER TABLE logs ADD COLUMN IF NOT EXISTS settling_minutes INTEGER`,
  `ALTER TABLE logs ADD COLUMN IF NOT EXISTS sleep_location TEXT`,
  `ALTER TABLE logs ADD COLUMN IF NOT EXISTS sleep_note TEXT`,
  `ALTER TABLE logs ADD COLUMN IF NOT EXISTS spit_up BOOLEAN DEFAULT FALSE`,
  `ALTER TABLE logs ADD COLUMN IF NOT EXISTS spit_up_amount TEXT`,
  `ALTER TABLE logs ADD COLUMN IF NOT EXISTS spit_up_timing TEXT`,
  `ALTER TABLE logs ADD COLUMN IF NOT EXISTS spit_up_note TEXT`,
  `ALTER TABLE logs ADD COLUMN IF NOT EXISTS hold_end_at TIMESTAMP`,

  // events
  `ALTER TABLE events ADD COLUMN IF NOT EXISTS time TEXT`,
  `ALTER TABLE events ADD COLUMN IF NOT EXISTS completed_by TEXT`,
  `ALTER TABLE events ADD COLUMN IF NOT EXISTS memo TEXT`,
  `ALTER TABLE events ADD COLUMN IF NOT EXISTS icon TEXT`,
  `ALTER TABLE events ADD COLUMN IF NOT EXISTS color TEXT`,

  // notifications
  `ALTER TABLE notifications ADD COLUMN IF NOT EXISTS child_id INTEGER`,

  // food_ingredients
  `ALTER TABLE food_ingredients ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW()`,
  `ALTER TABLE food_ingredients ADD COLUMN IF NOT EXISTS child_id INTEGER`,
  `ALTER TABLE food_ingredients ADD COLUMN IF NOT EXISTS first_tried_date DATE`,
  `ALTER TABLE food_ingredients ADD COLUMN IF NOT EXISTS notes TEXT`,
];

async function run() {
  console.log(`Running ${createTables.length} CREATE TABLE IF NOT EXISTS...`);
  let okC = 0;
  for (const sql of createTables) {
    try {
      await pool.query(sql);
      okC++;
      const name = sql.match(/CREATE TABLE IF NOT EXISTS (\w+)/)?.[1] ?? "?";
      console.log(`  ok: ${name}`);
    } catch (err: any) {
      console.error(`  FAIL: ${sql.split("\n")[0]}\n    -> ${err.message}`);
    }
  }

  console.log(`\nRunning ${addColumns.length} ALTER TABLE ADD COLUMN IF NOT EXISTS...`);
  let okA = 0;
  for (const sql of addColumns) {
    try {
      await pool.query(sql);
      okA++;
    } catch (err: any) {
      console.error(`  FAIL: ${sql}\n    -> ${err.message}`);
    }
  }

  console.log(`\nDone. Tables: ${okC}/${createTables.length}, Columns: ${okA}/${addColumns.length}`);
  await pool.end();
}

run().catch((err) => {
  console.error("Migration failed:", err);
  process.exit(1);
});
