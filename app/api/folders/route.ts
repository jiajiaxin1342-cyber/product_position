import { NextRequest, NextResponse } from 'next/server';
import { getDb, uid, now } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  const db = getDb();
  const folders = db.prepare(`
    SELECT f.*,
      (SELECT COUNT(*) FROM files WHERE folder_id = f.id) AS file_count
    FROM folders f
    ORDER BY f.created_at DESC
  `).all() as any[];

  const tagRows = db.prepare(`
    SELECT ft.folder_id, t.id, t.name, t.category, t.color
    FROM folder_tags ft
    JOIN tags t ON t.id = ft.tag_id
  `).all() as any[];

  const byFolder: Record<string, any[]> = {};
  for (const row of tagRows) {
    if (!byFolder[row.folder_id]) byFolder[row.folder_id] = [];
    byFolder[row.folder_id].push({
      id: row.id,
      name: row.name,
      category: row.category,
      color: row.color,
    });
  }

  return NextResponse.json(
    folders.map(f => ({ ...f, tags: byFolder[f.id] || [] }))
  );
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { name, description = '', x, y, author = '', tagIds = [] } = body;
  if (!name || typeof x !== 'number' || typeof y !== 'number') {
    return NextResponse.json({ error: 'Missing fields' }, { status: 400 });
  }
  const db = getDb();
  const id = uid();
  const t = now();
  db.prepare(
    `INSERT INTO folders (id, name, description, x, y, author, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(id, name, description, x, y, author, t, t);

  if (Array.isArray(tagIds) && tagIds.length) {
    const insertTag = db.prepare('INSERT OR IGNORE INTO folder_tags (folder_id, tag_id) VALUES (?, ?)');
    const tx = db.transaction(() => {
      for (const tid of tagIds) insertTag.run(id, tid);
    });
    tx();
  }
  return NextResponse.json({ id });
}
