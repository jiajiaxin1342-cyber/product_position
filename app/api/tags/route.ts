import { NextRequest, NextResponse } from 'next/server';
import { getDb, uid } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  const db = getDb();
  const tags = db.prepare('SELECT * FROM tags ORDER BY category, name').all();
  return NextResponse.json(tags);
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { name, category = '', color = '#888780' } = body;
  if (!name) return NextResponse.json({ error: 'name required' }, { status: 400 });
  const db = getDb();
  const id = uid();
  try {
    db.prepare('INSERT INTO tags (id, name, category, color) VALUES (?, ?, ?, ?)').run(id, name, category, color);
  } catch (e: any) {
    const existing = db.prepare('SELECT * FROM tags WHERE name = ?').get(name);
    return NextResponse.json(existing);
  }
  return NextResponse.json({ id, name, category, color });
}
