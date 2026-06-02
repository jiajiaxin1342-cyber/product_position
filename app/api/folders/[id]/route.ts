import { NextRequest, NextResponse } from 'next/server';
import { getDb, now } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(_: NextRequest, { params }: { params: { id: string } }) {
  const db = getDb();
  const folder = db.prepare('SELECT * FROM folders WHERE id = ?').get(params.id) as any;
  if (!folder) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  const files = db.prepare(
    'SELECT id, title, author, created_at, updated_at FROM files WHERE folder_id = ? ORDER BY updated_at DESC'
  ).all(params.id);

  const tags = db.prepare(`
    SELECT t.id, t.name, t.category, t.color
    FROM folder_tags ft JOIN tags t ON t.id = ft.tag_id
    WHERE ft.folder_id = ?
  `).all(params.id);

  return NextResponse.json({ ...folder, files, tags });
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const body = await req.json();
  const db = getDb();
  const fields: string[] = [];
  const values: any[] = [];
  for (const key of ['name', 'description', 'x', 'y', 'author']) {
    if (key in body) {
      fields.push(`${key} = ?`);
      values.push(body[key]);
    }
  }
  if (fields.length) {
    fields.push('updated_at = ?');
    values.push(now());
    values.push(params.id);
    db.prepare(`UPDATE folders SET ${fields.join(', ')} WHERE id = ?`).run(...values);
  }
  if (Array.isArray(body.tagIds)) {
    db.prepare('DELETE FROM folder_tags WHERE folder_id = ?').run(params.id);
    const ins = db.prepare('INSERT OR IGNORE INTO folder_tags (folder_id, tag_id) VALUES (?, ?)');
    const tx = db.transaction(() => {
      for (const tid of body.tagIds) ins.run(params.id, tid);
    });
    tx();
  }
  return NextResponse.json({ ok: true });
}

export async function DELETE(_: NextRequest, { params }: { params: { id: string } }) {
  const db = getDb();
  db.prepare('DELETE FROM folders WHERE id = ?').run(params.id);
  return NextResponse.json({ ok: true });
}
