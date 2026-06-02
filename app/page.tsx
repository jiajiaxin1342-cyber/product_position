'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Plus, X, Search, Folder } from 'lucide-react';

type Tag = { id: string; name: string; category: string; color: string };
type FolderItem = {
  id: string;
  name: string;
  description: string;
  x: number;
  y: number;
  author: string;
  file_count: number;
  tags: Tag[];
};

export default function Home() {
  const [folders, setFolders] = useState<FolderItem[]>([]);
  const [tags, setTags] = useState<Tag[]>([]);
  const [activeTagIds, setActiveTagIds] = useState<Set<string>>(new Set());
  const [search, setSearch] = useState('');
  const [creator, setCreator] = useState<{ x: number; y: number } | null>(null);
  const [hovered, setHovered] = useState<string | null>(null);

  const loadAll = async () => {
    const [fRes, tRes] = await Promise.all([fetch('/api/folders'), fetch('/api/tags')]);
    setFolders(await fRes.json());
    setTags(await tRes.json());
  };

  useEffect(() => {
    loadAll();
  }, []);

  // Tag category grouping
  const tagsByCategory = useMemo(() => {
    const grouped: Record<string, Tag[]> = {};
    for (const t of tags) {
      const c = t.category || '其他';
      if (!grouped[c]) grouped[c] = [];
      grouped[c].push(t);
    }
    return grouped;
  }, [tags]);

  const filtered = useMemo(() => {
    return folders.filter(f => {
      if (search && !f.name.toLowerCase().includes(search.toLowerCase()) && !f.description.toLowerCase().includes(search.toLowerCase())) {
        return false;
      }
      if (activeTagIds.size > 0) {
        const folderTagIds = new Set(f.tags.map(t => t.id));
        for (const tid of activeTagIds) {
          if (!folderTagIds.has(tid)) return false;
        }
      }
      return true;
    });
  }, [folders, search, activeTagIds]);

  const maxFiles = useMemo(() => Math.max(1, ...filtered.map(f => f.file_count)), [filtered]);

  const onQuadrantClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    if (x < 2 || x > 98 || y < 2 || y > 98) return;
    setCreator({ x, y });
  };

  const toggleTag = (id: string) => {
    setActiveTagIds(s => {
      const n = new Set(s);
      n.has(id) ? n.delete(id) : n.add(id);
      return n;
    });
  };

  return (
    <main className="min-h-screen flex">
      {/* Sidebar */}
      <aside className="w-64 shrink-0 border-r border-ink-200 bg-white/60 backdrop-blur p-5 flex flex-col gap-5">
        <div>
          <h1 className="text-base font-medium tracking-tight">产品定位坐标</h1>
          <p className="text-xs text-ink-500 mt-1">效率 × 娱乐 / 社交 × 个人</p>
        </div>

        <div className="relative">
          <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-ink-400" />
          <input
            type="text"
            placeholder="搜索..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full text-xs pl-7 pr-2 py-2 rounded-md border border-ink-200 bg-white focus:outline-none focus:border-ink-400"
          />
        </div>

        <div className="flex-1 overflow-y-auto -mr-2 pr-2">
          <div className="text-[10px] uppercase tracking-wider text-ink-400 mb-2">筛选标签</div>
          {Object.entries(tagsByCategory).map(([cat, ts]) => (
            <div key={cat} className="mb-3">
              <div className="text-[10px] text-ink-500 mb-1.5">{cat}</div>
              <div className="flex flex-wrap gap-1">
                {ts.map(t => {
                  const on = activeTagIds.has(t.id);
                  return (
                    <button
                      key={t.id}
                      onClick={() => toggleTag(t.id)}
                      style={{
                        backgroundColor: on ? t.color : 'transparent',
                        borderColor: t.color,
                        color: on ? '#fff' : t.color,
                      }}
                      className="text-[10px] px-1.5 py-0.5 rounded-sm border transition-all hover:opacity-80"
                    >
                      {t.name}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
          {activeTagIds.size > 0 && (
            <button
              onClick={() => setActiveTagIds(new Set())}
              className="text-[10px] text-ink-500 hover:text-ink-700 mt-1"
            >
              清除筛选
            </button>
          )}
        </div>

        <div className="text-[10px] text-ink-400 leading-relaxed border-t border-ink-200 pt-3">
          点击坐标系任意位置新建文件夹。
          <br />文件夹大小随内容数量增长。
        </div>
      </aside>

      {/* Quadrant */}
      <section className="flex-1 p-8 flex flex-col">
        <div
          className="relative flex-1 dot-grid rounded-lg border border-ink-200 cursor-crosshair overflow-hidden"
          onClick={onQuadrantClick}
        >
          {/* Axes */}
          <div className="absolute inset-0 pointer-events-none">
            <div className="absolute left-0 right-0 top-1/2 -translate-y-px h-px bg-ink-300" />
            <div className="absolute top-0 bottom-0 left-1/2 -translate-x-px w-px bg-ink-300" />
          </div>

          {/* Axis labels */}
          <div className="absolute top-3 left-1/2 -translate-x-1/2 text-[10px] text-ink-500 tracking-wider pointer-events-none">
            ↑ 个人 · 向内
          </div>
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 text-[10px] text-ink-500 tracking-wider pointer-events-none">
            社交 · 向外 ↓
          </div>
          <div className="absolute left-3 top-1/2 -translate-y-1/2 text-[10px] text-ink-500 tracking-wider pointer-events-none [writing-mode:vertical-rl] rotate-180">
            效率 · 省时间 ←
          </div>
          <div className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] text-ink-500 tracking-wider pointer-events-none [writing-mode:vertical-rl]">
            → 娱乐 · 值得花时间
          </div>

          {/* Quadrant labels (subtle) */}
          <div className="absolute top-6 left-6 text-[10px] text-ink-300 pointer-events-none">效率 · 个人</div>
          <div className="absolute top-6 right-6 text-[10px] text-ink-300 pointer-events-none">娱乐 · 个人</div>
          <div className="absolute bottom-6 left-6 text-[10px] text-ink-300 pointer-events-none">效率 · 社交</div>
          <div className="absolute bottom-6 right-6 text-[10px] text-ink-300 pointer-events-none">娱乐 · 社交</div>

          {/* Folder bubbles */}
          {filtered.map(f => {
            // Size based on file count, with floor and ceiling
            const ratio = (f.file_count + 1) / (maxFiles + 1);
            const fontSize = 10 + ratio * 6; // 10–16px
            const isHovered = hovered === f.id;
            return (
              <Link
                key={f.id}
                href={`/folder/${f.id}`}
                onMouseEnter={() => setHovered(f.id)}
                onMouseLeave={() => setHovered(null)}
                onClick={e => e.stopPropagation()}
                style={{
                  left: `${f.x}%`,
                  top: `${f.y}%`,
                  fontSize: `${fontSize}px`,
                }}
                className="absolute -translate-x-1/2 -translate-y-1/2 group select-none"
              >
                <div className={`flex items-center gap-1.5 px-2 py-1 rounded-md transition-all
                  ${isHovered ? 'bg-ink-800 text-white shadow-lg' : 'bg-white/90 text-ink-700 border border-ink-200 hover:border-ink-400'}`}
                >
                  <Folder className="w-3 h-3 shrink-0 opacity-70" />
                  <span className="font-medium tracking-tight whitespace-nowrap">{f.name}</span>
                  {f.file_count > 0 && (
                    <span className="text-[9px] opacity-60 ml-0.5">{f.file_count}</span>
                  )}
                </div>
                {isHovered && (f.description || f.tags.length > 0) && (
                  <div className="absolute top-full left-1/2 -translate-x-1/2 mt-1.5 w-52 bg-white border border-ink-200 rounded-md shadow-lg p-2.5 text-[11px] text-ink-700 z-10">
                    {f.description && <div className="mb-1.5 leading-relaxed">{f.description}</div>}
                    {f.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {f.tags.map(t => (
                          <span
                            key={t.id}
                            style={{ backgroundColor: t.color + '22', color: t.color }}
                            className="text-[9px] px-1 py-0.5 rounded-sm"
                          >
                            {t.name}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </Link>
            );
          })}
        </div>
      </section>

      {creator && (
        <CreateFolderModal
          x={creator.x}
          y={creator.y}
          tags={tags}
          onClose={() => setCreator(null)}
          onCreated={async () => {
            setCreator(null);
            await loadAll();
          }}
        />
      )}
    </main>
  );
}

function CreateFolderModal({
  x, y, tags, onClose, onCreated,
}: {
  x: number; y: number; tags: Tag[]; onClose: () => void; onCreated: () => void;
}) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [author, setAuthor] = useState('');
  const [tagIds, setTagIds] = useState<Set<string>>(new Set());
  const [saving, setSaving] = useState(false);

  const tagsByCategory: Record<string, Tag[]> = {};
  for (const t of tags) {
    const c = t.category || '其他';
    if (!tagsByCategory[c]) tagsByCategory[c] = [];
    tagsByCategory[c].push(t);
  }

  const submit = async () => {
    if (!name.trim()) return;
    setSaving(true);
    await fetch('/api/folders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: name.trim(), description, author, x, y, tagIds: Array.from(tagIds) }),
    });
    setSaving(false);
    onCreated();
  };

  return (
    <div className="fixed inset-0 z-50 bg-ink-900/30 backdrop-blur-sm flex items-center justify-center p-4" onClick={onClose}>
      <div
        className="bg-white rounded-lg border border-ink-200 shadow-xl w-full max-w-md p-6"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-medium">新建文件夹</h2>
          <button onClick={onClose} className="text-ink-400 hover:text-ink-700">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="space-y-3">
          <div>
            <label className="text-[10px] text-ink-500 uppercase tracking-wider">名称</label>
            <input
              autoFocus
              type="text"
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="例：AI 笔记工具"
              className="w-full mt-1 text-sm px-2 py-1.5 rounded-md border border-ink-200 focus:outline-none focus:border-ink-400"
            />
          </div>
          <div>
            <label className="text-[10px] text-ink-500 uppercase tracking-wider">一句话描述（可选）</label>
            <textarea
              value={description}
              onChange={e => setDescription(e.target.value)}
              rows={2}
              className="w-full mt-1 text-sm px-2 py-1.5 rounded-md border border-ink-200 focus:outline-none focus:border-ink-400 resize-none"
            />
          </div>
          <div>
            <label className="text-[10px] text-ink-500 uppercase tracking-wider">创建人（可选）</label>
            <input
              type="text"
              value={author}
              onChange={e => setAuthor(e.target.value)}
              className="w-full mt-1 text-sm px-2 py-1.5 rounded-md border border-ink-200 focus:outline-none focus:border-ink-400"
            />
          </div>
          <div>
            <label className="text-[10px] text-ink-500 uppercase tracking-wider">标签</label>
            <div className="mt-1.5 space-y-2 max-h-40 overflow-y-auto">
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
          </div>
          <div className="text-[10px] text-ink-400 pt-1">
            坐标位置：({x.toFixed(0)}, {y.toFixed(0)})
          </div>
        </div>
        <div className="flex justify-end gap-2 mt-5">
          <button onClick={onClose} className="text-xs px-3 py-1.5 text-ink-600 hover:text-ink-900">取消</button>
          <button
            onClick={submit}
            disabled={!name.trim() || saving}
            className="text-xs px-3 py-1.5 rounded-md bg-ink-800 text-white disabled:opacity-40 hover:bg-ink-900"
          >
            {saving ? '创建中...' : '创建'}
          </button>
        </div>
      </div>
    </div>
  );
}
