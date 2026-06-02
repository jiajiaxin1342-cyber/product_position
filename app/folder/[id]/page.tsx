'use client';

import { useEffect, useState, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { ArrowLeft, Plus, Trash2, Edit3, Save, X, Image as ImageIcon } from 'lucide-react';

type Tag = { id: string; name: string; category: string; color: string };
type FileMeta = { id: string; title: string; author: string; created_at: number; updated_at: number };
type FolderDetail = {
  id: string;
  name: string;
  description: string;
  x: number;
  y: number;
  author: string;
  files: FileMeta[];
  tags: Tag[];
};

export default function FolderPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [folder, setFolder] = useState<FolderDetail | null>(null);
  const [allTags, setAllTags] = useState<Tag[]>([]);
  const [editingMeta, setEditingMeta] = useState(false);
  const [activeFileId, setActiveFileId] = useState<string | null>(null);

  const load = useCallback(async () => {
    const [fRes, tRes] = await Promise.all([fetch(`/api/folders/${params.id}`), fetch('/api/tags')]);
    if (fRes.ok) {
      const data = await fRes.json();
      setFolder(data);
      if (!activeFileId && data.files.length) setActiveFileId(data.files[0].id);
    }
    setAllTags(await tRes.json());
  }, [params.id, activeFileId]);

  useEffect(() => { load(); }, [load]);

  const createFile = async () => {
    const title = prompt('文件标题');
    if (!title) return;
    const res = await fetch('/api/files', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ folderId: params.id, title, content: '' }),
    });
    const { id } = await res.json();
    await load();
    setActiveFileId(id);
  };

  const deleteFolder = async () => {
    if (!confirm('确定删除这个文件夹？所有内部文件会一并删除。')) return;
    await fetch(`/api/folders/${params.id}`, { method: 'DELETE' });
    router.push('/');
  };

  if (!folder) return <div className="p-8 text-sm text-ink-500">加载中...</div>;

  return (
    <main className="min-h-screen flex">
      {/* Left: folder meta + files list */}
      <aside className="w-72 shrink-0 border-r border-ink-200 bg-white/60 backdrop-blur p-5 flex flex-col gap-4">
        <Link href="/" className="text-xs text-ink-500 hover:text-ink-900 flex items-center gap-1">
          <ArrowLeft className="w-3 h-3" /> 返回坐标系
        </Link>

        {editingMeta ? (
          <FolderMetaEditor
            folder={folder}
            allTags={allTags}
            onCancel={() => setEditingMeta(false)}
            onSaved={async () => {
              setEditingMeta(false);
              await load();
            }}
          />
        ) : (
          <div>
            <div className="flex items-start justify-between gap-2">
              <h1 className="text-base font-medium tracking-tight">{folder.name}</h1>
              <button onClick={() => setEditingMeta(true)} className="text-ink-400 hover:text-ink-900 shrink-0">
                <Edit3 className="w-3.5 h-3.5" />
              </button>
            </div>
            {folder.description && (
              <p className="text-xs text-ink-600 mt-2 leading-relaxed">{folder.description}</p>
            )}
            {folder.author && (
              <p className="text-[10px] text-ink-400 mt-2">创建人：{folder.author}</p>
            )}
            <p className="text-[10px] text-ink-400 mt-1">
              坐标：({folder.x.toFixed(0)}, {folder.y.toFixed(0)})
            </p>
            {folder.tags.length > 0 && (
              <div className="flex flex-wrap gap-1 mt-3">
                {folder.tags.map(t => (
                  <span
                    key={t.id}
                    style={{ backgroundColor: t.color + '22', color: t.color }}
                    className="text-[10px] px-1.5 py-0.5 rounded-sm"
                  >
                    {t.name}
                  </span>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="border-t border-ink-200 pt-4 flex-1 flex flex-col min-h-0">
          <div className="flex items-center justify-between mb-2">
            <div className="text-[10px] uppercase tracking-wider text-ink-400">文件 ({folder.files.length})</div>
            <button onClick={createFile} className="text-ink-500 hover:text-ink-900">
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto -mr-2 pr-2 space-y-1">
            {folder.files.length === 0 && (
              <div className="text-[11px] text-ink-400 italic">还没有文件，点击 + 新建</div>
            )}
            {folder.files.map(f => (
              <button
                key={f.id}
                onClick={() => setActiveFileId(f.id)}
                className={`w-full text-left text-xs px-2 py-1.5 rounded-md transition-colors
                  ${activeFileId === f.id ? 'bg-ink-100 text-ink-900' : 'text-ink-600 hover:bg-ink-50'}`}
              >
                <div className="font-medium truncate">{f.title}</div>
                {f.author && <div className="text-[10px] text-ink-400 mt-0.5">{f.author}</div>}
              </button>
            ))}
          </div>
        </div>

        <button
          onClick={deleteFolder}
          className="text-[10px] text-ink-400 hover:text-red-600 flex items-center gap-1 self-start"
        >
          <Trash2 className="w-3 h-3" /> 删除文件夹
        </button>
      </aside>

      {/* Right: file editor */}
      <section className="flex-1 overflow-hidden flex flex-col">
        {activeFileId ? (
          <FileEditor fileId={activeFileId} onChanged={load} />
        ) : (
          <div className="flex-1 flex items-center justify-center text-sm text-ink-400">
            选择或创建一个文件
          </div>
        )}
      </section>
    </main>
  );
}

function FolderMetaEditor({
  folder, allTags, onCancel, onSaved,
}: {
  folder: FolderDetail; allTags: Tag[]; onCancel: () => void; onSaved: () => void;
}) {
  const [name, setName] = useState(folder.name);
  const [description, setDescription] = useState(folder.description);
  const [author, setAuthor] = useState(folder.author);
  const [tagIds, setTagIds] = useState<Set<string>>(new Set(folder.tags.map(t => t.id)));

  const tagsByCategory: Record<string, Tag[]> = {};
  for (const t of allTags) {
    const c = t.category || '其他';
    if (!tagsByCategory[c]) tagsByCategory[c] = [];
    tagsByCategory[c].push(t);
  }

  const save = async () => {
    await fetch(`/api/folders/${folder.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, description, author, tagIds: Array.from(tagIds) }),
    });
    onSaved();
  };

  return (
    <div className="space-y-2 text-xs">
      <input
        value={name}
        onChange={e => setName(e.target.value)}
        className="w-full text-sm font-medium px-2 py-1 rounded-md border border-ink-200 focus:outline-none focus:border-ink-400"
      />
      <textarea
        value={description}
        onChange={e => setDescription(e.target.value)}
        rows={2}
        placeholder="一句话描述"
        className="w-full px-2 py-1 rounded-md border border-ink-200 focus:outline-none focus:border-ink-400 resize-none"
      />
      <input
        value={author}
        onChange={e => setAuthor(e.target.value)}
        placeholder="创建人"
        className="w-full px-2 py-1 rounded-md border border-ink-200 focus:outline-none focus:border-ink-400"
      />
      <div className="space-y-2 max-h-40 overflow-y-auto pt-1">
        {Object.entries(tagsByCategory).map(([cat, ts]) => (
          <div key={cat}>
            <div className="text-[10px] text-ink-500 mb-1">{cat}</div>
            <div className="flex flex-wrap gap-1">
              {ts.map(t => {
                const on = tagIds.has(t.id);
                return (
                  <button
                    key={t.id}
                    onClick={() => {
                      setTagIds(s => {
                        const n = new Set(s);
                        n.has(t.id) ? n.delete(t.id) : n.add(t.id);
                        return n;
                      });
                    }}
                    style={{
                      backgroundColor: on ? t.color : 'transparent',
                      borderColor: t.color,
                      color: on ? '#fff' : t.color,
                    }}
                    className="text-[10px] px-1.5 py-0.5 rounded-sm border"
                  >
                    {t.name}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
      <div className="flex justify-end gap-2 pt-1">
        <button onClick={onCancel} className="text-ink-500 hover:text-ink-900">取消</button>
        <button onClick={save} className="px-2 py-1 rounded-md bg-ink-800 text-white hover:bg-ink-900">保存</button>
      </div>
    </div>
  );
}

function FileEditor({ fileId, onChanged }: { fileId: string; onChanged: () => void }) {
  const [file, setFile] = useState<any>(null);
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [author, setAuthor] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch(`/api/files/${fileId}`);
    if (res.ok) {
      const data = await res.json();
      setFile(data);
      setTitle(data.title);
      setContent(data.content || '');
      setAuthor(data.author || '');
      setEditing(false);
    }
  }, [fileId]);

  useEffect(() => { load(); }, [load]);

  const save = async () => {
    setSaving(true);
    await fetch(`/api/files/${fileId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title, content, author }),
    });
    setSaving(false);
    await load();
    onChanged();
  };

  const deleteFile = async () => {
    if (!confirm('删除这个文件？')) return;
    await fetch(`/api/files/${fileId}`, { method: 'DELETE' });
    onChanged();
  };

  const uploadImage = async (f: File) => {
    const fd = new FormData();
    fd.append('file', f);
    const res = await fetch('/api/upload', { method: 'POST', body: fd });
    const { url } = await res.json();
    setContent(c => `${c}\n\n![](${url})\n`);
  };

  if (!file) return <div className="p-8 text-sm text-ink-400">加载中...</div>;

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <div className="border-b border-ink-200 px-6 py-3 flex items-center justify-between gap-3">
        {editing ? (
          <input
            value={title}
            onChange={e => setTitle(e.target.value)}
            className="text-base font-medium px-2 py-1 rounded-md border border-ink-200 focus:outline-none focus:border-ink-400 flex-1"
          />
        ) : (
          <h2 className="text-base font-medium tracking-tight">{file.title}</h2>
        )}
        <div className="flex items-center gap-2 shrink-0">
          {editing ? (
            <>
              <input
                value={author}
                onChange={e => setAuthor(e.target.value)}
                placeholder="作者"
                className="text-xs px-2 py-1 rounded-md border border-ink-200 focus:outline-none focus:border-ink-400 w-20"
              />
              <label className="text-xs text-ink-600 hover:text-ink-900 cursor-pointer flex items-center gap-1">
                <ImageIcon className="w-3.5 h-3.5" />
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={e => e.target.files?.[0] && uploadImage(e.target.files[0])}
                />
              </label>
              <button onClick={() => setEditing(false)} className="text-xs text-ink-500 hover:text-ink-900">
                <X className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={save}
                disabled={saving}
                className="text-xs px-2 py-1 rounded-md bg-ink-800 text-white hover:bg-ink-900 disabled:opacity-40 flex items-center gap-1"
              >
                <Save className="w-3 h-3" /> {saving ? '保存中' : '保存'}
              </button>
            </>
          ) : (
            <>
              {file.author && <span className="text-[11px] text-ink-400">{file.author}</span>}
              <button onClick={() => setEditing(true)} className="text-ink-500 hover:text-ink-900">
                <Edit3 className="w-3.5 h-3.5" />
              </button>
              <button onClick={deleteFile} className="text-ink-400 hover:text-red-600">
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-hidden">
        {editing ? (
          <textarea
            value={content}
            onChange={e => setContent(e.target.value)}
            placeholder="支持 Markdown，可以插入图片..."
            className="w-full h-full p-6 text-sm font-mono leading-relaxed focus:outline-none resize-none bg-transparent"
          />
        ) : (
          <div className="markdown p-6 max-w-3xl overflow-y-auto h-full">
            {content ? (
              <ReactMarkdown remarkPlugins={[remarkGfm]}>{content}</ReactMarkdown>
            ) : (
              <p className="text-ink-400 italic">还没有内容，点击编辑开始写作</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
