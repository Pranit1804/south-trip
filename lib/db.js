import { neon } from '@neondatabase/serverless';

const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
export const sql = url ? neon(url) : null;

const SEED = [
  ['Coconut, Limbu, Mirchi', 'Manasi'],
  ['Poker + Cabo', 'Pranit'],
  ['Camera + 360', 'Prathamesh'],
  ['Water bottles (1 pack)', 'Ajay'],
  ['Bodywash', 'Manasi'],
  ['Perfume / Deo', ''],
  ['Facewash', 'Rhuddhi'],
  ['Sunscreen', 'Rhuddhi'],
  ['Snacks', ''],
  ['Red Bull', ''],
  ['Cap', ''],
  ['Sunglasses', ''],
  ['Toothpaste', 'Ajay, Manasi'],
  ['Toothbrush', ''],
  ['Shampoo', ''],
  ['Plastic bags (for wet clothes)', ''],
  ['Sandals', ''],
  ['Comb', ''],
  ['Socks', ''],
  ['Power bank with USB', ''],
  ['Charger', ''],
  ['Towel', ''],
  ['ID proof', ''],
  ['Chakna', ''],
];

let ready = null;

// Creates the tables on first use and adds the starting list once.
export function ensureSchema() {
  if (!sql) throw new Error('DATABASE_URL is not set. Connect a Postgres database to this Vercel project.');
  if (!ready) {
    ready = (async () => {
      await sql`CREATE TABLE IF NOT EXISTS items (
        id SERIAL PRIMARY KEY,
        name TEXT NOT NULL,
        who TEXT NOT NULL DEFAULT '',
        done BOOLEAN NOT NULL DEFAULT FALSE,
        position INTEGER NOT NULL DEFAULT 0,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )`;
      await sql`CREATE TABLE IF NOT EXISTS ticks (
        person TEXT NOT NULL,
        item_id INTEGER NOT NULL REFERENCES items(id) ON DELETE CASCADE,
        PRIMARY KEY (person, item_id)
      )`;
      await sql`CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT)`;
      const claimed = await sql`INSERT INTO meta (key, value) VALUES ('seeded', 'yes')
        ON CONFLICT (key) DO NOTHING RETURNING key`;
      if (claimed.length) {
        for (let i = 0; i < SEED.length; i++) {
          await sql`INSERT INTO items (name, who, position) VALUES (${SEED[i][0]}, ${SEED[i][1]}, ${i + 1})`;
        }
      }
    })().catch((err) => { ready = null; throw err; });
  }
  return ready;
}

export function clean(value, max) {
  return String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
}

export function fail(res, status, message) {
  res.status(status).json({ error: message });
}
