import { sql, ensureSchema, clean, fail } from '../lib/db.js';

// GET    /api/items              -> list of items
// POST   /api/items              {name, who}          -> new item
// PATCH  /api/items?id=12        {name?, who?, done?} -> updated item
// DELETE /api/items?id=12                              -> {ok: true}
// POST   /api/items?restore=1    {name, who, done, position} -> item brought back after undo
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  try {
    await ensureSchema();
  } catch (err) {
    return fail(res, 500, err.message);
  }

  try {
    if (req.method === 'GET') {
      const rows = await sql`SELECT id, name, who, done, position FROM items ORDER BY position, id`;
      return res.status(200).json({ items: rows });
    }

    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});

    if (req.method === 'POST') {
      const name = clean(body.name, 80);
      const who = clean(body.who, 40);
      if (!name) return fail(res, 400, 'Item name is required.');
      if (req.query.restore) {
        const done = body.done === true;
        const position = Number.isInteger(body.position) ? body.position : 0;
        const [row] = await sql`INSERT INTO items (name, who, done, position)
          VALUES (${name}, ${who}, ${done}, ${position}) RETURNING id, name, who, done, position`;
        return res.status(201).json({ item: row });
      }
      const [row] = await sql`INSERT INTO items (name, who, position)
        VALUES (${name}, ${who}, (SELECT COALESCE(MAX(position), 0) + 1 FROM items))
        RETURNING id, name, who, done, position`;
      return res.status(201).json({ item: row });
    }

    const id = Number.parseInt(req.query.id, 10);
    if (!Number.isInteger(id)) return fail(res, 400, 'Missing item id.');

    if (req.method === 'PATCH') {
      const [cur] = await sql`SELECT id, name, who, done FROM items WHERE id = ${id}`;
      if (!cur) return fail(res, 404, 'That item was deleted by someone else.');
      const name = 'name' in body ? clean(body.name, 80) : cur.name;
      const who = 'who' in body ? clean(body.who, 40) : cur.who;
      const done = 'done' in body ? body.done === true : cur.done;
      if (!name) return fail(res, 400, 'Item name is required.');
      const [row] = await sql`UPDATE items SET name = ${name}, who = ${who}, done = ${done}, updated_at = NOW()
        WHERE id = ${id} RETURNING id, name, who, done, position`;
      return res.status(200).json({ item: row });
    }

    if (req.method === 'DELETE') {
      await sql`DELETE FROM items WHERE id = ${id}`;
      return res.status(200).json({ ok: true });
    }

    res.setHeader('Allow', 'GET, POST, PATCH, DELETE');
    return fail(res, 405, 'Method not allowed.');
  } catch (err) {
    console.error(err);
    return fail(res, 500, 'Database error. Try again.');
  }
}
