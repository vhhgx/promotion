import { TEMPLATES } from './templates.ts'
import { fromTemplate, flat, clone } from './model.ts'
import type { Slide, Project } from './types.ts'
import { cover, blueSet } from './series/blue.ts'
import { swissSet } from './series/swiss.ts'
import { goldSet } from './series/gold.ts'
import { notesSet } from './series/notes.ts'
import { bentoSet } from './series/bento.ts'
import { retroSet } from './series/retro.ts'
import { peachSet, peachPalette } from './series/peach.ts'
import { auroraSet, auroraPalette } from './series/aurora.ts'
import { shangqueSet } from './series/shangque.ts'
import { flownoteSet } from './series/flownote.ts'
import { withBackground, type BackgroundPreset } from './background.ts'
import { singlePages, type Purpose } from './singlePages.ts'
import { refCovers } from './refCovers.ts'
export { cover, refCovers }
export interface TemplateEntry {
  id: string
  name: string
  kind: string
  purpose?: Purpose
  source?: string
  palette?: BackgroundPreset['palette']
  slides: Slide[]
}

const series = [
  {
    name: '蓝调手册',
    purposes: ['步骤', '步骤', '对比', '图文'],
    kind: '上手教程',
    build: blueSet,
    title: '#141d43',
    body: '#445177',
    accent: '#304ffe',
  },
  {
    name: '黑金典藏',
    purposes: ['图文', '对比', '图文', '收尾'],
    kind: '品牌介绍',
    build: goldSet,
    title: '#f5f4ef',
    body: '#c9c8c4',
    accent: '#d9bd8f',
  },
  {
    name: '手帐笔记',
    purposes: ['观点', '清单', '步骤', '清单'],
    kind: '经验分享',
    build: notesSet,
    title: '#192d52',
    body: '#35415d',
    accent: '#ba3728',
  },
  {
    name: '功能速览',
    purposes: ['图文', '对比', '清单', '清单'],
    kind: '产品介绍',
    build: bentoSet,
    title: '#0d3029',
    body: '#284e44',
    accent: '#016a51',
  },
  {
    name: '复古桌面',
    purposes: ['步骤', '问答', '图文', '收尾'],
    kind: '开发日志',
    build: retroSet,
    title: '#181818',
    body: '#272727',
    accent: '#2443c5',
  },
  {
    name: '蜜桃奶油',
    purposes: ['对比', '图文', '图文', '收尾'],
    kind: '写信指南',
    build: peachSet,
    ...peachPalette,
  },
  {
    name: '瑞士网格',
    purposes: ['步骤', '步骤', '图文', '清单'],
    kind: '部署手册',
    build: swissSet,
    title: '#171717',
    body: '#303033',
    accent: '#183fe1',
  },
  {
    name: '极光蓝紫',
    purposes: ['清单', '对比', '清单', '收尾'],
    kind: '新品推广',
    build: auroraSet,
    ...auroraPalette,
  },
  {
    name: '山雀书店 · 2026 年度小报',
    purposes: ['图文', '数据', '清单', '图文', '收尾'],
    kind: '年度回顾',
    build: shangqueSet,
    title: '#FAF6EC',
    body: '#D4E8D9',
    accent: '#F2CC7E',
  },
  {
    name: 'FlowNote · 新品发布',
    purposes: ['图文', '图文', '清单', '步骤', '收尾'],
    kind: '新品发布',
    build: flownoteSet,
    title: '#0F172A',
    body: '#475569',
    accent: '#2563EB',
  },
] as const
export const sets: TemplateEntry[] = series.map(({ name, kind, build, title, body, accent }) => {
  const slides = build()
  return { id: 'set-' + slides[0].templateId, name, kind, slides, palette: { title, body, accent } }
})

export function newProject(): Project {
  return { slides: blueSet(), activeIndex: 0, title: 'Koi Mail 自托管教程' }
}
const legacySingleNames: Record<string, { name: string; purpose: Purpose }> = {
  'inner-before-after': { name: '痛点对比红黑榜', purpose: '对比' },
  'inner-quote-story': { name: '大字报观点卡', purpose: '观点' },
  'inner-mcp-flow': { name: '三段式架构图解', purpose: '图文' },
  'inner-changelog': { name: '版本更新日志', purpose: '清单' },
}
const coverSingleNames: Record<string, string> = {
  blue: '蓝调弧面 · 教程封面',
}
const originalCovers: TemplateEntry[] = [
  { id: 'blue', name: coverSingleNames.blue, kind: '封面', slides: [cover()] },
  ...refCovers,
  ...TEMPLATES.filter((t) => t.category === '封面').map((t) => ({
    id: t.id,
    name: t.name,
    kind: t.category,
    slides: [fromTemplate(t.id, t.name)],
  })),
]
const legacyInteriors: TemplateEntry[] = TEMPLATES.filter((t) => t.id in legacySingleNames).map((t) => {
  const meta = legacySingleNames[t.id]
  return {
    id: t.id,
    name: meta.name,
    kind: '内页',
    purpose: meta.purpose,
    slides: [fromTemplate(t.id, meta.name)],
  }
})

// 从 8 套主题内页中精选结构互不重复的代表版式，并统一改为通用版式命名。
const curatedSeriesPages: Record<string, { name: string; purpose: Purpose }> = {
  'set-blue-page-2': { name: '终端双命令演示', purpose: '步骤' },
  'set-blue-page-4': { name: '双栏对照解读卡', purpose: '对比' },
  'set-v8-obsidian-gold-page-2': { name: '黑金三行特性目录', purpose: '图文' },
  'set-v8-obsidian-gold-page-4': { name: '黑金左侧指标简报', purpose: '图文' },
  'set-v8-obsidian-gold-page-5': { name: '黑金居中大图收尾', purpose: '收尾' },
  'set-v5-notion-sketch-page-2': { name: '手帐红笔批注观点', purpose: '观点' },
  'set-v5-notion-sketch-page-3': { name: '手帐荧光笔分类卡', purpose: '清单' },
  'set-v5-notion-sketch-page-4': { name: '手帐贴纸便签步骤', purpose: '步骤' },
  'set-v8-bento-4grid-page-2': { name: '便当三格数据速览', purpose: '图文' },
  'set-v8-bento-4grid-page-4': { name: '便当左数右列清单', purpose: '清单' },
  'set-v8-bento-4grid-page-5': { name: '便当三栏状态核对', purpose: '清单' },
  'set-v8-retro-mac-page-3': { name: '复古双窗报错排查', purpose: '问答' },
  'set-v8-retro-mac-page-4': { name: '复古窗口叠层弹窗', purpose: '图文' },
  'set-v8-retro-mac-page-5': { name: '复古极客记事本', purpose: '收尾' },
  'set-v8-soft-pink-cream-page-3': { name: '暖调日历卡片图文', purpose: '图文' },
  'set-v8-soft-pink-cream-page-5': { name: '奶油信纸卡片收尾', purpose: '收尾' },
  'set-v7-swiss-blueprint-page-3': { name: '瑞士字母三栏步骤', purpose: '步骤' },
  'set-v7-swiss-blueprint-page-4': { name: '瑞士框线截图双注', purpose: '图文' },
  'set-v7-swiss-blueprint-page-5': { name: '瑞士高对比清单卡', purpose: '清单' },
  'set-v7-glass-gradient-page-2': { name: '极光悬浮日程白卡', purpose: '清单' },
}
const seriesPages: TemplateEntry[] = sets.flatMap((set) =>
  set.slides.slice(1).flatMap((slide, j) => {
    const id = set.id + '-page-' + (j + 2)
    const meta = curatedSeriesPages[id]
    if (!meta) return []
    return [
      {
        id,
        name: meta.name,
        kind: '内页',
        source: set.name,
        purpose: meta.purpose,
        palette: set.palette,
        slides: [{ ...slide, name: meta.name }],
      },
    ]
  }),
)
const covers = originalCovers
const interiors = [...singlePages, ...legacyInteriors, ...seriesPages]
// 首行先展示精选内页，之后每两张内页穿插一张封面。两类都保留各自的筛选顺序。
function mixPages() {
  const pages = interiors.slice(0, 5)
  let i = pages.length
  for (const cover of covers) {
    pages.push(cover, ...interiors.slice(i, i + 2))
    i += 2
  }
  return pages.concat(interiors.slice(i))
}
export const singles = mixPages()

export function recolor(s: Slide, theme: Slide, id: string): Slide {
  const next = clone(s)
  const key = id.replace('set-', '')
  const def = sets.find((entry) => entry.id === id) ?? singles.find((entry) => entry.id === id)
  if (def?.palette) {
    const { accent } = def.palette
    const result = withBackground(next, {
      id,
      name: def.name,
      css: theme.background,
      palette: def.palette,
    })
    const heading = flat(theme.elements).find((n) => n.type === 'text' && n.name === '主标题')
    for (const n of flat(result.elements)) {
      if (n.role === 'backdrop' && n.name === '蓝色弧面') {
        // 弧面上方是固定白字。深色系列沿用暗色弧面，浅色系列使用强调色。
        const wave = def.palette.title === '#ffffff' || def.palette.title === '#f5f4ef' ? '#292931' : accent
        const stops = [wave, wave + 'dc', wave, wave + '8c', wave, wave + 'eb']
        let j = 0
        n.bgColor = n.bgColor?.replace(/#[a-f0-9]{6}(?:[a-f0-9]{2})?/gi, () => stops[j++] ?? wave)
      }
      if (n.locked) continue
      if (n.type === 'text' && n.fontFamily !== 'JBMono' && n.name.includes('主标题'))
        n.fontFamily = heading?.fontFamily ?? 'AlibabaPuHuiTi3'
      if (n.kind === 'icon' && n.icon === 'mail') n.color = accent
    }
    return result
  }
  const ex = flat(theme.elements).filter((i) => i.type === 'text')
  const highlight = ex.find((i) => i.highlight)?.highlightColor
  const accent = highlight && /^#[a-f0-9]{6}$/i.test(highlight) ? highlight : '#245ce4'
  const letter = ex.find((i) => (i.fontSize || 0) > 55)
  const dark = key === 'v5-forest-cream' || key === 'v5-midnight-aurora'
  const bg = dark ? '#e8eaf6' : theme.background
  next.background = bg
  for (const i of flat(next.elements)) {
    if (i.role === 'backdrop' && i.bgColor) {
      let j = 0
      i.bgColor = i.bgColor.replace(
        /#[a-f0-9]{6}(?:[a-f0-9]{2})?/gi,
        () => [accent, accent + 'ed', accent, accent + '80', accent, accent + 'cc'][j++] || accent,
      )
    }
    if (i.type === 'text') {
      if (letter && i.fontFamily !== 'JBMono') i.fontFamily = letter.fontFamily
      if (i.highlight) i.highlightColor = accent
      if (i.role === 'badge' || i.name === '主标题 · 强调') i.color = accent
      else if (
        !i.role &&
        !['前缀', '命令前缀'].includes(i.name) &&
        (next.elements.includes(i) || !/^#(?:fff|ffffff)$/i.test(i.color || ''))
      )
        i.color = '#171e35'
      if (
        !next.elements.some((a) => a.role === 'backdrop' && !a.hidden) &&
        ['页码', '支持平台'].includes(i.name)
      )
        i.color = '#171e35'
    }
    if (i.kind === 'card') i.borderColor = accent + '36'
    if (i.kind === 'icon') i.color = accent
  }
  return next
}
