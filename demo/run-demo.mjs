#!/usr/bin/env node
// End-to-end demo of Orbit Studio's local MCP: pick 3 distinct series templates,
// fill slots, render + inspect diagnostics, patch once, render again, then save
// the final pages into the in-app gallery via save_result and copy them to demo/.
//
// Usage: start Orbit Studio.app, then `node demo/run-demo.mjs`.
import { existsSync, mkdirSync, readFileSync, copyFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { homedir } from 'node:os'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const stateFile = join(homedir(), 'Library/Application Support/Orbit Studio/mcp.json')
let url = process.env.ORBIT_MCP_URL || ''
if (!url) {
  if (existsSync(stateFile)) {
    try {
      const st = JSON.parse(readFileSync(stateFile, 'utf8'))
      if (st.url) url = st.url
    } catch {}
  }
}
if (!url) url = 'http://127.0.0.1:38456/mcp'

let sessionId = ''
let seq = 0
async function rpc(method, params) {
  const headers = { 'Content-Type': 'application/json', Accept: 'application/json, text/event-stream' }
  if (sessionId) headers['Mcp-Session-Id'] = sessionId
  const res = await fetch(url, {
    method: 'POST',
    headers,
    body: JSON.stringify({ jsonrpc: '2.0', id: ++seq, method, params }),
  })
  const sid = res.headers.get('mcp-session-id')
  if (sid) sessionId = sid
  const text = await res.text()
  if (!res.ok) throw new Error(`MCP HTTP ${res.status}: ${text.slice(0, 300)}`)
  if (!text) return null
  const data = JSON.parse(text)
  if (data.error) throw new Error(`MCP error ${data.error.code}: ${data.error.message}`)
  return data.result
}

async function connect() {
  await rpc('initialize', {
    protocolVersion: '2025-06-18',
    capabilities: {},
    clientInfo: { name: 'orbit-demo', version: '1.0' },
  })
  await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Mcp-Session-Id': sessionId },
    body: JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }),
  })
}

async function call(name, args) {
  const r = await rpc('tools/call', { name, arguments: args })
  const text = r.content.find((x) => x.type === 'text')?.text || ''
  let data
  try {
    data = JSON.parse(text)
  } catch {
    data = { raw: text }
  }
  return { isError: !!r.isError, data, images: r.content.filter((x) => x.type === 'image') }
}

async function callOk(name, args) {
  const r = await call(name, args)
  if (r.isError) throw new Error(`${name} failed: ${r.data.error || JSON.stringify(r.data)}`)
  return r
}

const candidates = [
  {
    slug: 'candidate-1',
    title: '候选 1 · 蓝调手册',
    templateId: 'set-blue',
    pages: [1, 3],
    styleNote: '清爽蓝白 + 深蓝大标题，干净利落的教程感，适合步骤型干货。',
    saveNames: { 1: '候选1-蓝调手册-封面', 3: '候选1-蓝调手册-三步出图' },
    demoFiles: { 1: 'cover.png', 3: 'workflow.png' },
    values: {
      'p1-brand-name': 'Orbit Studio',
      'p1-column-label': 'LOCAL MCP   /   01',
      'p1-title': '一句主题',
      'p1-title-accent': '生成整套海报',
      'p1-subtitle': '本地模板 × MCP，把想法直接排成成套图文。',
      'p1-image': '/assets/studio-desk-lumina.png',
      'p1-label-text': 'orbit studio · local mcp',
      'p1-platforms': 'macOS 桌面版    /    本机运行    /    MCP + Skill',
      'p3-brand-name': 'Orbit Studio',
      'p3-column-label': 'WORKFLOW   /   03',
      'p3-title': '三步跑通',
      'p3-title-accent': '主题变海报',
      'p3-step-name': '说清主题',
      'p3-step-desc': '告诉 AI 主题、受众和想强调的一句话。',
      'p3-step-name-2': 'AI 选模板填文案',
      'p3-step-desc-2': '从模板包挑 2–3 套，填入文案和样式。',
      'p3-step-name-3': '渲染诊断选稿',
      'p3-step-desc-3': '看预览和溢出提示，微调后选出候选。',
      'p3-platforms': 'Orbit Studio    /    三步出图',
    },
    // Round 1 was rendered first; visual self-review found the footer command
    // pill wrapping to two lines, so round 2 shortens it and trims the size.
    review: '首轮预览里底部命令胶囊折成两行；收敛为一行并微调字号，标题与三步层级保持清晰。',
    patch: {
      'p1-label-text': { text: 'orbit studio · mcp', fontSize: 34 },
    },
  },
  {
    slug: 'candidate-2',
    title: '候选 2 · 黑金典藏',
    templateId: 'set-v8-obsidian-gold',
    pages: [1, 2],
    styleNote: '黑底香槟金 + 杂志式刊头，暗色高定、克制有质感，适合作品或品牌发布。',
    saveNames: { 1: '候选2-黑金典藏-封面', 2: '候选2-黑金典藏-本地三件套' },
    demoFiles: { 1: 'cover.png', 2: 'kit.png' },
    values: {
      'p1-brand-name': 'Orbit Studio',
      'p1-column': '本地海报',
      'p1-title': '一句话，\n一整套海报。',
      'p1-column-2': 'LOCAL MCP    /    本地模板包',
      'p1-series': 'ORBIT STUDIO    /    DESKTOP',
      'p2-brand-name': 'Orbit Studio',
      'p2-column': '本地三件套',
      'p2-column-2': '01    /    TOOLKIT',
      'p2-title': '模板、MCP，\n还有 Skill。',
      'p2-body': '本地模板包加 MCP，出图全程留在电脑上。',
      'p2-account': '模板',
      'p2-topic': '5 页成套模板',
      'p2-time': '01',
      'p2-account-2': 'MCP',
      'p2-topic-2': '本地渲染诊断',
      'p2-time-2': '02',
      'p2-account-3': '技能',
      'p2-topic-3': 'AI 工作流约定',
      'p2-time-3': '03',
      'p2-series': 'ORBIT STUDIO    /    DESKTOP',
    },
    review: '首轮已干净；二轮把「海报」「Skill」用香槟金高亮，让两页的视觉重音更明确。',
    patch: {
      'p1-title': { highlight: '海报', highlightColor: '#eaca8b' },
      'p2-title': { highlight: 'Skill', highlightColor: '#eaca8b' },
    },
  },
  {
    slug: 'candidate-3',
    title: '候选 3 · 极光蓝紫',
    templateId: 'set-v7-glass-gradient',
    pages: [1, 2],
    styleNote: '蓝紫极光渐变 + 液态玻璃卡片，轻盈有氛围，适合新品发布与清单式流程。',
    saveNames: { 1: '候选3-极光蓝紫-封面', 2: '候选3-极光蓝紫-出图流程' },
    demoFiles: { 1: 'cover.png', 2: 'workflow.png' },
    values: {
      'p1-brand-name': 'Orbit Studio',
      'p1-title': '把主题变成海报',
      'p1-subtitle': '选定风格，填入文案，渲染出图与自检一气呵成。',
      'p1-image': '/assets/studio-desk-lumina.png',
      'p1-phase': '主题海报',
      'p1-time': 'PROMPT TO POSTER',
      'p2-brand-name': 'Orbit Studio',
      'p2-time': 'STEP 01',
      'p2-title': '今天的出图清单',
      'p2-subtitle': 'AI 先做完这三件事，再把候选交到你手上。',
      'p2-title-2': 'AI 的工作流',
      'p2-stats': '03',
      'p2-time-2': 'STEP 1',
      'p2-item': '读主题定风格',
      'p2-time-3': 'STEP 2',
      'p2-item-2': '选几套模板',
      'p2-time-4': 'STEP 3',
      'p2-item-3': '渲染自检再迭代',
      'p2-phase': '出图流程',
      'p2-time-5': 'WORKFLOW',
    },
    review: '首轮诊断提示封面副标题换行溢出；二轮压缩副标题并把主标题放大到 150，主视觉更有冲击力。',
    patch: {
      'p1-title': { fontSize: 150 },
      'p1-subtitle': { text: '选定风格，填入文案，预览满意再保存。' },
    },
  },
]

const demoDir = join(root, 'demo')
mkdirSync(demoDir, { recursive: true })

await connect()
console.log('MCP:', url)

// 1. Pick templates from the catalog.
const listed = await callOk('list_templates', { category: '系列' })
const ids = new Set(listed.data.templates.map((t) => t.id))
for (const c of candidates) if (!ids.has(c.templateId)) throw new Error('template missing: ' + c.templateId)
console.log(`list_templates: ${listed.data.total} series templates available`)

// 2. Inspect templates (slots + cached previews).
for (const c of candidates) {
  const t = await callOk('get_template', { templateId: c.templateId, pages: c.pages, previewPages: [1] })
  console.log(
    `get_template ${c.templateId}: ${t.data.slotCount} slots on pages ${c.pages.join('/')}, previews ${t.images.map((i) => `${i.mimeType} ${Math.round(i.data.length * 0.75 / 1024)}KB`).join(', ')}`,
  )
}

// 3. Fill, render, self-review; 4. patch + render again.
const summary = { url, generatedAt: new Date().toISOString(), candidates: [] }
for (const c of candidates) {
  const filled = await callOk('fill_template', { templateId: c.templateId, values: c.values })
  if (filled.data.warnings?.length) console.log(c.slug, 'fill warnings:', JSON.stringify(filled.data.warnings))
  const sid = filled.data.sessionId
  const r1 = await callOk('render_draft', { sessionId: sid, pages: c.pages })
  const round1 = r1.data.pages.map((p) => ({ page: p.page, name: p.name, ok: p.diagnostics.ok, issues: p.diagnostics.issues }))
  for (const p of round1) console.log(`${c.slug} round1 p${p.page} ${p.name}: ok=${p.ok} issues=${p.issues.length}${p.issues.length ? ' ' + p.issues.map((i) => i.type + ':' + (i.slotIds?.join(',') || i.name)).join(' | ') : ''}`)

  const patched = await callOk('patch_draft', { sessionId: sid, values: c.patch })
  if (patched.data.warnings?.length) console.log(c.slug, 'patch warnings:', JSON.stringify(patched.data.warnings))
  const r2 = await callOk('render_draft', { sessionId: sid, pages: c.pages })
  const round2 = r2.data.pages.map((p) => ({ page: p.page, name: p.name, ok: p.diagnostics.ok, issues: p.diagnostics.issues }))
  for (const p of round2) {
    console.log(`${c.slug} round2 p${p.page} ${p.name}: ok=${p.ok} issues=${p.issues.length}`)
    if (p.issues.length) throw new Error(`${c.slug} p${p.page} still has diagnostics: ${JSON.stringify(p.issues)}`)
  }

  // 5. Save final pages into the gallery and copy PNGs to demo/candidate-N/.
  const outDir = join(demoDir, c.slug)
  mkdirSync(outDir, { recursive: true })
  const saved = []
  for (const page of c.pages) {
    const res = await callOk('save_result', { sessionId: sid, page, filename: c.saveNames[page] })
    const item = res.data.saved[0]
    copyFileSync(item.path, join(outDir, c.demoFiles[page]))
    saved.push({ page, ...item, demoPath: join('demo', c.slug, c.demoFiles[page]) })
    console.log(`save_result p${page} -> ${item.url} (${item.sizeKB} KB)`)
  }
  summary.candidates.push({
    slug: c.slug,
    title: c.title,
    templateId: c.templateId,
    templateName: filled.data.templateName,
    sessionId: sid,
    pages: c.pages,
    styleNote: c.styleNote,
    review: c.review,
    round1,
    round2,
    saved,
  })
}

writeFileSync(join(demoDir, 'summary.json'), JSON.stringify(summary, null, 2) + '\n')
console.log('demo complete -> demo/summary.json, demo/candidate-*/')
