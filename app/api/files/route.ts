import { NextRequest, NextResponse } from 'next/server';
import { getDb, uid, now } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { folderId, title, content = '', author = '' } = body;
  if (!folderId || !title) {
    return NextResponse.json({ error: 'Missing fields' }, { status: 400 });
  }
  const db = getDb();
  const id = uid();
  const t = now();
  db.prepare(
    `INSERT INTO files (id, folder_id, title, content, author, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(id, folderId, title, content, author, t, t);
  return NextResponse.json({ id });
}
