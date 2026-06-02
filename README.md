# 产品定位坐标 · Jobs Quadrant

一个乔布斯式 2×2 象限产品定位协作工具。

> 横轴：效率（省时间） ← → 娱乐（值得花时间）  
> 纵轴：个人 · 向内 ↑ ↓ 社交 · 向外

## 核心功能

- **坐标系定位**：点击象限任意位置新建文件夹，位置即定位
- **大小映射数据**：文件夹名字体大小随内部文件数量增长（整体保持小字号、简洁）
- **多维标签**：除二维定位外，可打多组标签（频率/范围/需求/形态…），按标签筛选
- **嵌套文档**：每个文件夹内可建多个 Markdown 文档，支持图片上传
- **真协作**：基于 SQLite，部署后多人编辑共用一份数据

## 技术栈

- Next.js 14（App Router）
- SQLite（better-sqlite3，零配置）
- Tailwind CSS
- react-markdown + remark-gfm

## 本地运行

```bash
npm install
npm run dev
```

访问 http://localhost:3000

## 部署

### Vercel（推荐）
直接连接 GitHub 仓库部署。注意：Vercel 的 serverless 文件系统是临时的，需要将 SQLite 改为 Turso / Postgres，或使用 Vercel Blob 做附件存储。

### 自建（VPS / 自有服务器）
```bash
npm install
npm run build
npm start
```
SQLite 文件位于 `data/app.db`，附件位于 `public/uploads/`。两个目录都要做持久化备份。

## 数据模型

- `folders`：象限上的一个产品/idea，含坐标 x/y、名称、描述、创建人
- `files`：文件夹内的 Markdown 文档
- `tags`：可选维度标签（频率/范围/需求/形态…）
- `folder_tags`：多对多关联

## 默认标签

初次启动会自动播种以下标签，可在数据库内自由增改：

| 类别 | 标签 |
|---|---|
| 频率 | 高频 / 低频 |
| 范围 | 通用 / 垂直 |
| 需求 | 刚需 / 软需 |
| 形态 | AI原生 / AI增强 |

## License

MIT
