import { sql, ensureSchema, clean, fail } from '../lib/db.js';

// Private ticks for "Everyone" items: each person ticks their own copy.
// GET  /api/ticks?person=Manasi            -> {ids: [3, 9]}
// POST /api/ticks {person, itemId, done}   -> {ok: true}
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  try {
    await ensureSchema();
  } catch (err) {
    return fail(res, 500, err.message);
  }

  try {
    if (req.method === 'GET') {
      const person = clean(req.query.person, 40).toLowerCase();
      if (!person) return res.status(200).json({ ids: [] });
      const rows = await sql`SELECT item_id FROM ticks WHERE person = ${person}`;
      return res.status(200).json({ ids: rows.map((r) => r.item_id) });
    }

    if (req.method === 'POST') {
      const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
      const person = clean(body.person, 40).toLowerCase();
      const itemId = Number.parseInt(body.itemId, 10);
      if (!person || !Number.isInteger(itemId)) return fail(res, 400, 'Missing person or item.');
      if (body.done === true) {
        await sql`INSERT INTO ticks (person, item_id) VALUES (${person}, ${itemId}) ON CONFLICT DO NOTHING`;
      } else {
        await sql`DELETE FROM ticks WHERE person = ${person} AND item_id = ${itemId}`;
      }
      return res.status(200).json({ ok: true });
    }

    res.setHeader('Allow', 'GET, POST');
    return fail(res, 405, 'Method not allowed.');
  } catch (err) {
    console.error(err);
    if (String(err.message).includes('foreign key')) return fail(res, 404, 'That item was deleted.');
    return fail(res, 500, 'Database error. Try again.');
  }
}
