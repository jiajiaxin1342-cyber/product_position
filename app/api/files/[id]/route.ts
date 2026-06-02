import { NextRequest, NextResponse } from 'next/server';
import { getDb, now } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(_: NextRequest, { params }: { params: { id: string } }) {
  const db = getDb();
  const file = db.prepare('SELECT * FROM files WHERE id = ?').get(params.id);
  if (!file) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  return NextResponse.json(file);
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const body = await req.json();
  const db = getDb();
  const fields: string[] = [];
  const values: any[] = [];
  for (const key of ['title', 'content', 'author']) {
    if (key in body) {
      fields.push(`${key} = ?`);
      values.push(body[key]);
    }
  }
  if (fields.length) {
    fields.push('updated_at = ?');
    values.push(now());
    values.push(params.id);
    db.prepare(`UPDATE files SET ${fields.join(', ')} WHERE id = ?`).run(...values);
  }
  return NextResponse.json({ ok: true });
}

export async function DELETE(_: NextRequest, { params }: { params: { id: string } }) {
  const db = getDb();
  db.prepare('DELETE FROM files WHERE id = ?').run(params.id);
  return NextResponse.json({ ok: true });
}
