import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

const ROOT = import.meta.dirname;
const STUDIO_DIR = path.join(ROOT, 'studio');
const ASSETS_DIR = path.join(ROOT, 'assets');
const UPLOADS_DIR = path.join(ASSETS_DIR, 'uploads');
const OUTPUT_DIR = path.join(ROOT, 'output');
const EXPORTS_DIR = path.join(OUTPUT_DIR, 'exports');

fs.mkdirSync(UPLOADS_DIR, { recursive: true });
fs.mkdirSync(EXPORTS_DIR, { recursive: true });

const PORT = Number(process.env.PORT || 3456);
const HOST = process.env.HOST || '127.0.0.1';

// 临时渲染页面内存存储，让 headless Chrome 同源加载字体与图片
const renderCache = new Map();
let renderChain = Promise.resolve();

function isLocalSameSite(req) {
  const local = ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress);
  return local && req.headers['sec-fetch-site'] !== 'cross-site';
}

function enqueueRender(task) {
  const next = renderChain.then(task, task);
  renderChain = next.catch(() => {});
  return next;
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ttf': 'font/ttf',
  '.woff2': 'font/woff2',
};

// 给已有全部历史生成图加上中文名称、分组、对应的可编辑版式 ID
const GALLERY_META = {
  'v8-bento-4grid.png': { title: 'V8-1 Apple Bento 便当格', group: 'V8 全新模板', templateId: 'v8-bento-4grid' },
  'v8-retro-mac.png': { title: 'V8-2 复古 Mac 极客窗', group: 'V8 全新模板', templateId: 'v8-retro-mac' },
  'v8-obsidian-gold.png': { title: 'V8-3 黑金奢华高定风', group: 'V8 全新模板', templateId: 'v8-obsidian-gold' },
  'v8-soft-pink-cream.png': { title: 'V8-4 奶油蜜桃温柔破圈', group: 'V8 全新模板', templateId: 'v8-soft-pink-cream' },
  'v8-mcp-flow.png': { title: 'V8-5 MCP 安全架构图解', group: 'V8 全新模板', templateId: 'inner-mcp-flow' },
  'v8-changelog.png': { title: 'V8-6 听劝版本更新日志', group: 'V8 全新模板', templateId: 'inner-changelog' },
  'v7-big-stat.png': { title: 'V7-1 巨型数字强冲击 (18→1)', group: 'V7 阿里普惠体3.0', templateId: 'v7-big-stat' },
  'v7-phone-desktop.png': { title: 'V7-2 桌面+手机 PWA 全端同框', group: 'V7 阿里普惠体3.0', templateId: 'v7-phone-desktop' },
  'v7-glass-gradient.png': { title: 'V7-3 极光彩底液态玻璃', group: 'V7 阿里普惠体3.0', templateId: 'v7-glass-gradient' },
  'v7-steps-3.png': { title: 'V7-4 授权码 3 步流程清单', group: 'V7 阿里普惠体3.0', templateId: 'inner-steps-3' },
  'v7-before-after.png': { title: 'V7-5 痛点对比红黑榜', group: 'V7 阿里普惠体3.0', templateId: 'inner-before-after' },
  'v7-faq-end.png': { title: 'V7-6 避坑 FAQ 开源收尾卡', group: 'V7 阿里普惠体3.0', templateId: 'inner-faq-end' },
  'v6-glass-prism.png': { title: 'V6-1 珍珠虹彩棱镜', group: 'V6 华康金刚黑', templateId: 'v6-prism' },
  'v6-monochrome-contrast.png': { title: 'V6-2 黑白骑跨电光黄', group: 'V6 华康金刚黑', templateId: 'v6-mono-acid' },
  'v6-soft-split-cards.png': { title: 'V6-3 痛点划掉反差对比', group: 'V6 华康金刚黑', templateId: 'v6-pain-after' },
  'v5-apple-bento-clean.png': { title: 'V5-1 苹果冷银液态浮标', group: 'V5 拓展风格', templateId: 'v5-apple-silver' },
  'v5-notion-sketch.png': { title: 'V5-2 Notion 手账红笔批注', group: 'V5 拓展风格', templateId: 'v5-notion-sketch' },
  'v5-midnight-aurora.png': { title: 'V5-3 午夜丝绒极光暗黑', group: 'V5 拓展风格', templateId: 'v5-midnight-aurora' },
  'v5-editorial-colorblock.png': { title: 'V5-4 复古森林墨绿奶油金', group: 'V5 拓展风格', templateId: 'v5-forest-cream' },
  'v4-ref-tt.png': { title: 'V4-1 清透弥散 · 鼠标点击', group: 'V4 参考爆款', templateId: 'v4-tt-cursor' },
  'v4-ref-yesheng.png': { title: 'V4-2 柔光双层 · 交互开关', group: 'V4 参考爆款', templateId: 'v4-yesheng-switch' },
  'v4-ref-hermes.png': { title: 'V4-3 暖米贴纸 · 荧光笔刷', group: 'V4 参考爆款', templateId: 'v4-hermes-sticker' },
  'v3-style1-spatial3d.jpg': { title: 'V3-1 Apple 3D 液态玻璃大片', group: 'V3 先锋探索', templateId: null },
  'v3-style2-swiss-print.png': { title: 'V3-2 瑞士印刷 · 工程图纸', group: 'V3 先锋探索', templateId: 'v7-swiss-blueprint' },
  'v3-style3-braun-industrial.png': { title: 'V3-3 博朗工业硬件面板', group: 'V3 先锋探索', templateId: null },
  'v2-style1-magazine.png': { title: 'V2-1 午后实拍杂志风', group: 'V2 高定实拍', templateId: null },
  'v2-style2-gallery.png': { title: 'V2-2 丝绸雾面玻璃画册', group: 'V2 高定实拍', templateId: 'inner-feature-guide' },
  'v2-style3-refined-step.png': { title: 'V2-3 云白玻璃代码步骤页', group: 'V2 高定实拍', templateId: 'inner-code-step' },
  'demo-A-cover.png': { title: 'V1-A 奶白多端同框封面', group: 'V1 初始草稿', templateId: null },
  'demo-A-step1.png': { title: 'V1-A 深色终端代码步骤', group: 'V1 初始草稿', templateId: 'inner-code-step' },
  'demo-B-cover.png': { title: 'V1-B 暗夜极客撞色封面', group: 'V1 初始草稿', templateId: 'v5-midnight-aurora' },
};

function sendJson(res, status, data) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

function readJsonBody(req, maxBytes = 30 * 1024 * 1024) {
  const contentType = String(req.headers['content-type'] || '').toLowerCase();
  if (!contentType.includes('application/json')) {
    return Promise.reject(Object.assign(new Error('Expected application/json'), { status: 415 }));
  }
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > maxBytes) {
        reject(Object.assign(new Error('Payload too large'), { status: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch (e) {
        reject(Object.assign(e, { status: 400 }));
      }
    });
    req.on('error', reject);
  });
}

function serveFile(res, filePath) {
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not Found');
    return;
  }
  const ext = path.extname(filePath).toLowerCase();
  const mime = MIME_TYPES[ext] || 'application/octet-stream';
  res.writeHead(200, {
    'Content-Type': mime,
    'Cache-Control': ext === '.ttf' || ext === '.woff2' ? 'public, max-age=86400' : 'no-cache',
  });
  fs.createReadStream(filePath).pipe(res);
}

function safeJoin(baseDir, reqSubPath) {
  let decoded;
  try {
    decoded = decodeURIComponent(reqSubPath).replace(/^\/+/, '');
  } catch {
    return null;
  }
  const root = path.resolve(baseDir);
  const resolved = path.resolve(root, decoded);
  if (resolved !== root && !resolved.startsWith(root + path.sep)) {
    return null;
  }
  return resolved;
}

function listGallery() {
  const items = [];
  const isImage = (f) => /\.(png|jpe?g|webp)$/i.test(f);

  // 1. 导出目录（最新导出的排在最前）
  if (fs.existsSync(EXPORTS_DIR)) {
    const expFiles = fs.readdirSync(EXPORTS_DIR).filter(isImage);
    for (const f of expFiles) {
      const full = path.join(EXPORTS_DIR, f);
      const st = fs.statSync(full);
      items.push({
        id: `exports/${f}`,
        filename: f,
        url: `/output/exports/${encodeURIComponent(f)}`,
        title: f.replace(/\.(png|jpe?g|webp)$/i, ''),
        group: '我的导出',
        templateId: null,
        sizeKB: Math.round(st.size / 1024),
        mtime: st.mtimeMs,
        isExport: true,
      });
    }
  }

  // 2. 全部历史生成图
  if (fs.existsSync(OUTPUT_DIR)) {
    const outFiles = fs.readdirSync(OUTPUT_DIR).filter(isImage);
    for (const f of outFiles) {
      const full = path.join(OUTPUT_DIR, f);
      const st = fs.statSync(full);
      const meta = GALLERY_META[f] || {
        title: f.replace(/\.(png|jpe?g|webp)$/i, ''),
        group: '其他生成',
        templateId: null,
      };
      items.push({
        id: f,
        filename: f,
        url: `/output/${encodeURIComponent(f)}`,
        title: meta.title,
        group: meta.group,
        templateId: meta.templateId,
        sizeKB: Math.round(st.size / 1024),
        mtime: st.mtimeMs,
        isExport: false,
      });
    }
  }

  // 排序：我的导出最新优先，其次按 V6 -> V5 -> V4 -> V3 -> V2 -> V1 倒序
  const groupRank = {
    '我的导出': 0,
    'V8 全新模板': 1,
    'V7 阿里普惠体3.0': 2,
    'V6 华康金刚黑': 3,
    'V5 拓展风格': 4,
    'V4 参考爆款': 5,
    'V3 先锋探索': 6,
    'V2 高定实拍': 7,
    'V1 初始草稿': 8,
    '其他生成': 9,
  };
  items.sort((a, b) => {
    const ra = groupRank[a.group] ?? 99;
    const rb = groupRank[b.group] ?? 99;
    if (ra !== rb) return ra - rb;
    if (a.isExport && b.isExport) return b.mtime - a.mtime;
    return a.filename.localeCompare(b.filename);
  });

  return items;
}

function listAssets() {
  const list = [];
  const isImage = (f) => /\.(png|jpe?g|webp)$/i.test(f);
  const builtinNames = {
    'ui-workbench.png': 'Koi Mail 工作台（AI 回顾）',
    'ui-main.png': 'Koi Mail 主界面（三栏双语）',
    'studio-desk-lumina.png': '午后桌面实拍（嵌 Koi Mail）',
    'studio-desk-bg.jpg': '午后桌面实拍底图',
  };

  if (fs.existsSync(UPLOADS_DIR)) {
    const up = fs.readdirSync(UPLOADS_DIR).filter(isImage);
    up.sort((a, b) => {
      return fs.statSync(path.join(UPLOADS_DIR, b)).mtimeMs - fs.statSync(path.join(UPLOADS_DIR, a)).mtimeMs;
    });
    for (const f of up) {
      list.push({
        name: f,
        label: f.replace(/^\d+-/, ''),
        url: `/assets/uploads/${encodeURIComponent(f)}`,
        uploaded: true,
      });
    }
  }

  if (fs.existsSync(ASSETS_DIR)) {
    const base = fs.readdirSync(ASSETS_DIR).filter(isImage);
    for (const f of base) {
      list.push({
        name: f,
        label: builtinNames[f] || f,
        url: `/assets/${encodeURIComponent(f)}`,
        uploaded: false,
      });
    }
  }

  return list;
}

// 与本机 Chrome 使用同一套 Fontconfig 字体。只返回家族名，不读取或传输字体文件。
async function listFonts() {
  const { stdout } = await execFileAsync('fc-list', [
    '--format', '%{family[0]}\t%{family}\t%{lang}\n',
  ], { timeout: 5000, maxBuffer: 16 * 1024 * 1024 });
  const families = new Map();
  for (const line of stdout.split('\n')) {
    const [family, names, langs] = line.split('\t');
    if (!family || !names) continue;
    const label = names.split(',').find(name => /\p{Script=Han}/u.test(name));
    const item = families.get(family) || { family, label: family, chinese: false };
    if (label) item.label = label;
    item.chinese ||= Boolean(label || /(^|\|)zh(-|\||$)/.test(langs));
    families.set(family, item);
  }
  return [...families.values()];
}

const server = http.createServer(async (req, res) => {
  try {
    const parsed = new URL(req.url, `http://${HOST}:${PORT}`);
    const pathname = parsed.pathname;

    // 临时同源渲染页面（供 Headless Chrome 渲染）
    if (pathname.startsWith('/__render/')) {
      if (!isLocalSameSite(req)) {
        res.writeHead(403);
        res.end('Forbidden');
        return;
      }
      const id = pathname.slice('/__render/'.length).replace(/\.html$/, '');
      const html = renderCache.get(id);
      if (!html) {
        res.writeHead(404);
        res.end('Render target expired');
        return;
      }
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(html);
      return;
    }

    // API: 获取全部作品画廊
    if (pathname === '/api/gallery' && req.method === 'GET') {
      sendJson(res, 200, { items: listGallery() });
      return;
    }

    // API: 删除导出图片（仅允许删除 exports 里的图片，保护历史原图）
    if (pathname === '/api/gallery' && req.method === 'DELETE') {
      if (!isLocalSameSite(req)) {
        sendJson(res, 403, { error: '禁止跨站访问' });
        return;
      }
      const id = parsed.searchParams.get('id') || '';
      if (!id.startsWith('exports/')) {
        sendJson(res, 400, { error: '仅支持删除自己导出的图片' });
        return;
      }
      const target = safeJoin(OUTPUT_DIR, id);
      if (target && fs.existsSync(target)) {
        fs.unlinkSync(target);
      }
      sendJson(res, 200, { ok: true });
      return;
    }

    // API: 获取可用截图素材列表
    if (pathname === '/api/fonts' && req.method === 'GET') {
      if (!isLocalSameSite(req)) {
        sendJson(res, 403, { error: '本机字体仅限本地访问' });
        return;
      }
      try {
        sendJson(res, 200, { items: await listFonts() });
      } catch {
        sendJson(res, 200, { items: [], unavailable: true });
      }
      return;
    }

    if (pathname === '/api/assets' && req.method === 'GET') {
      sendJson(res, 200, { items: listAssets() });
      return;
    }

    // API: 上传本地截图素材 (base64 JSON)
    if (pathname === '/api/upload' && req.method === 'POST') {
      if (!isLocalSameSite(req)) {
        sendJson(res, 403, { error: '禁止跨站上传' });
        return;
      }
      const { filename, dataUrl } = await readJsonBody(req);
      if (!dataUrl || typeof dataUrl !== 'string') {
        sendJson(res, 400, { error: 'Invalid image payload' });
        return;
      }
      const match = dataUrl.match(/^data:image\/(png|jpeg|jpg|webp);base64,(.+)$/i);
      if (!match) {
        sendJson(res, 400, { error: '仅支持 PNG / JPG / WEBP 图片' });
        return;
      }
      const ext = match[1].toLowerCase() === 'jpeg' ? 'jpg' : match[1].toLowerCase();
      const baseName = (filename || 'screenshot')
        .replace(/\.[^.]+$/, '')
        .replace(/[^a-zA-Z0-9\u4e00-\u9fa5_-]/g, '_')
        .slice(0, 40);
      const finalName = `${Date.now()}-${baseName || 'img'}.${ext}`;
      const outPath = path.join(UPLOADS_DIR, finalName);
      fs.writeFileSync(outPath, Buffer.from(match[2], 'base64'));
      sendJson(res, 200, {
        ok: true,
        item: {
          name: finalName,
          label: `${baseName || 'img'}.${ext}`,
          url: `/assets/uploads/${encodeURIComponent(finalName)}`,
          uploaded: true,
        },
      });
      return;
    }

    // API: 使用 Headless Chrome 真·无损渲染 1200x1600 高清 PNG
    if (pathname === '/api/render' && req.method === 'POST') {
      if (!isLocalSameSite(req)) {
        sendJson(res, 403, { error: '禁止跨站渲染' });
        return;
      }
      const { html, filename } = await readJsonBody(req);
      if (!html || typeof html !== 'string') {
        sendJson(res, 400, { error: 'Missing html' });
        return;
      }
      const renderId = crypto.randomBytes(8).toString('hex');
      renderCache.set(renderId, html);

      const safeBase = (filename || 'orbit-card')
        .replace(/\.png$/i, '')
        .replace(/[^a-zA-Z0-9\u4e00-\u9fa5_-]/g, '_')
        .slice(0, 50);
      const stamp = new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14);
      const outName = `${safeBase}-${stamp}.png`;
      const outPath = path.join(EXPORTS_DIR, outName);

      try {
        const renderHost = HOST === '0.0.0.0' || HOST === '::' ? '127.0.0.1' : HOST;
        const renderUrl = `http://${renderHost}:${PORT}/__render/${renderId}.html`;
        await enqueueRender(() =>
          execFileAsync('google-chrome', [
            '--headless=new',
            '--disable-gpu',
            '--no-sandbox',
            '--hide-scrollbars',
            '--force-device-scale-factor=1',
            '--window-size=1200,1600',
            '--virtual-time-budget=2500',
            `--screenshot=${outPath}`,
            renderUrl,
          ], { timeout: 30_000 }),
        );

        const st = fs.statSync(outPath);
        sendJson(res, 200, {
          ok: true,
          filename: outName,
          url: `/output/exports/${encodeURIComponent(outName)}`,
          sizeKB: Math.round(st.size / 1024),
        });
      } finally {
        renderCache.delete(renderId);
      }
      return;
    }

    // 静态资源：/assets/* -> assets/
    if (pathname.startsWith('/assets/')) {
      const filePath = safeJoin(ASSETS_DIR, pathname.slice('/assets/'.length));
      if (!filePath) { res.writeHead(403); res.end('Forbidden'); return; }
      serveFile(res, filePath);
      return;
    }

    // 静态资源：/output/* -> output/
    if (pathname.startsWith('/output/')) {
      const filePath = safeJoin(OUTPUT_DIR, pathname.slice('/output/'.length));
      if (!filePath) { res.writeHead(403); res.end('Forbidden'); return; }
      serveFile(res, filePath);
      return;
    }

    // 静态资源：工作台前端 studio/
    const sub = pathname === '/' ? 'index.html' : pathname.slice(1);
    const filePath = safeJoin(STUDIO_DIR, sub);
    if (!filePath) { res.writeHead(403); res.end('Forbidden'); return; }
    serveFile(res, filePath);
  } catch (err) {
    console.error('[server error]', err);
    sendJson(res, err.status || 500, { error: err.message || 'Internal Server Error' });
  }
});

server.listen(PORT, HOST, () => {
  console.log(`\n✨ Orbit Studio is running at http://${HOST}:${PORT}\n`);
  if (!fs.existsSync(path.join(STUDIO_DIR, 'index.html'))) {
    console.warn('⚠️ 未检测到 studio/index.html，请先运行 npm run build，或使用 npm run dev 开发启动。');
  }
});
