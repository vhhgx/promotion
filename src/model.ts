import { mkText, mkGraphic, uid, buildSlideFromTemplate } from './templates.ts'
import type { Item, PageFormat, Slide, Project } from './types.ts'

export const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v))
export const pad = (v: number) => String(v).padStart(2, '0')
export const PAGE_FORMATS: { id: PageFormat; label: string }[] = [
  { id: 'slash-pad', label: '01 / 05' },
  { id: 'slash', label: '1 / 5' },
  { id: 'dash-pad', label: '01 – 05' },
  { id: 'p-prefix', label: 'P01 / 05' },
  { id: 'cn', label: '第 1 / 5 页' },
  { id: 'single-pad', label: '01' },
]
export function formatPageNumber(format: PageFormat, p: number, count: number) {
  switch (format) {
    case 'slash':
      return p + ' / ' + count
    case 'dash-pad':
      return pad(p) + ' – ' + pad(count)
    case 'p-prefix':
      return 'P' + pad(p) + ' / ' + pad(count)
    case 'cn':
      return '第 ' + p + ' / ' + count + ' 页'
    case 'single-pad':
      return pad(p)
    case 'slash-pad':
    default:
      return pad(p) + ' / ' + pad(count)
  }
}
export const flat = (list: Item[]): Item[] => list.flatMap((i) => [i, ...flat(i.children || [])])
export function lineage(list: Item[], id: string): Item[] {
  for (const i of list) {
    if (i.id === id) return [i]
    if (i.children) {
      const inner = lineage(i.children, id)
      if (inner.length) return [i, ...inner]
    }
  }
  return []
}
export function fresh(items: Item[]) {
  const copy = clone(items)
  for (const i of flat(copy)) i.id = uid()
  return copy
}
export function pageText(item: Item, p: number, count: number) {
  if (!item.autoPage) return item.text ?? ''
  if (item.pageFormat) return formatPageNumber(item.pageFormat, p, count)
  const text = item.text ?? ''
  return text
    .replace(/\d+\s*([/–])\s*\d+/, (_, sep) => pad(p) + (sep === '–' ? '–' : ' / ') + pad(count))
    .replace(/^([A-Z][A-Z ]* \/\/ )\d+$/, (_, prefix) => prefix + pad(p))
}
export const isCopy = (n: Item) => ['text', 'code', 'image'].includes(n.type) && !n.autoPage
export const box = (props: Partial<Item>): Item => ({
  id: uid(),
  name: '组合',
  type: 'group',
  layout: 'free',
  children: [],
  x: 0,
  y: 0,
  w: 0,
  h: 0,
  opacity: 1,
  locked: false,
  hidden: false,
  rotate: 0,
  ...props,
})
const ink = (
  name: string,
  text: string | undefined,
  size: number,
  color: string | undefined,
  extra: Partial<Item> = {},
) =>
  mkText({
    name,
    x: 0,
    y: 0,
    w: 0,
    h: 0,
    text: text ?? '',
    fontSize: size,
    fontWeight: 400,
    color: color ?? '#171922',
    letterSpacing: 0,
    lineHeight: 1.35,
    ...extra,
  })
const shape = (name: string, kind: string, w: number, h: number, props: Partial<Item> = {}) =>
  mkGraphic({
    name,
    kind,
    x: 0,
    y: 0,
    w,
    h,
    radius: 0,
    bgColor: 'transparent',
    color: '#151823',
    text: '',
    ...props,
  })

export function codeTheme(group: Item, dark: boolean) {
  group.theme = dark ? 'dark' : 'light'
  group.bgColor = dark ? '#141822' : '#ffffff'
  group.borderColor = dark ? '#3c4254' : '#e4e5e8'
  for (const child of flat(group.children || [])) {
    if (child.type === 'group') child.bgColor = dark ? '#1B2130' : '#FAF9F7'
    if (child.type === 'text' || child.type === 'code') child.color = dark ? '#E2E8F0' : '#27272A'
    if (child.type === 'code') {
      child.accentColor = dark ? '#7dd3fc' : '#2b5ce6'
      child.subColor = dark ? '#fcd34d' : '#a65a17'
    }
  }
}
export function expand(n: Item): Item {
  const { fontFamily, textAlign, color, fontWeight, accentColor: accent } = n
  const type = n.type === 'graphic' ? n.kind : n.type
  const group = (children: Item[], extra: Partial<Item> = {}) =>
    box({ ...n, type: 'group', kind: type, layout: 'row', children, justify: 'center', gap: 12, ...extra })
  switch (type) {
    case 'card': {
      const common = { fontFamily, textAlign }
      const children = [
        ink('角标', n.badge, 16, n.badgeColor, {
          fontFamily: 'JBMono',
          fontWeight: 700,
          letterSpacing: 1,
          textAlign,
          role: 'badge',
        }),
        ink('标题', n.title, n.titleSize ?? 26, color, {
          ...common,
          fontWeight,
          lineHeight: 1.3,
          role: 'title',
        }),
        ink('正文', n.text, n.fontSize ?? 20, n.subColor, { ...common, lineHeight: 1.58, role: 'body' }),
      ]
      return group(children, { layout: 'column', gap: 9 })
    }
    case 'pill': {
      const parts: Item[] = []
      if (n.dotColor) parts.push(shape('圆点', 'circle', 12, 12, { bgColor: n.dotColor }))
      if (n.prefix)
        parts.push(ink('前缀', n.prefix, n.fontSize ?? 23, '#93c5fd', { fontFamily, fontWeight: 700 }))
      parts.push(
        ink('标签文字', n.text, n.fontSize ?? 23, color, {
          fontFamily,
          fontWeight,
          textAlign,
          letterSpacing: n.letterSpacing,
          strikeColor: n.strikeColor,
          role: 'label',
        }),
      )
      return group(parts, {
        paddingX: 18,
        justify: textAlign === 'left' ? 'flex-start' : textAlign === 'right' ? 'flex-end' : 'center',
      })
    }
    case 'code': {
      const mono = { fontFamily: 'JBMono', fontWeight: 700 }
      const header = box({
        name: '代码标题栏',
        layout: 'row',
        h: 60,
        paddingX: 28,
        gap: 12,
        children: [
          shape('标记', 'circle', 10, 10, { bgColor: accent }),
          ink('文件名', n.filename, 19, color, { ...mono, grow: true, textAlign: 'left' }),
          ink('格式说明', n.meta, 16, '#94A3B8'),
        ],
      })
      const body = ink('代码正文', n.text, n.fontSize ?? 22, color, {
        fontFamily: 'JBMono',
        type: 'code',
        lineHeight: 1.95,
        accentColor: accent,
        paddingX: 30,
        paddingY: 20,
        textAlign: 'left',
        grow: true,
      })
      const footer = box({
        name: '底部命令栏',
        layout: 'row',
        h: 84,
        paddingX: 30,
        gap: 12,
        hidden: !n.cmdText,
        children: [
          ink('命令前缀', '$', 23, accent, mono),
          ink('底部命令', n.cmdText, 23, color, { ...mono, grow: true, textAlign: 'left' }),
          ink('操作提示', n.cmdHint, 17, '#71717A', {
            radius: 20,
            borderWidth: 1,
            borderColor: '#cbd5e1',
            paddingX: 14,
            paddingY: 7,
          }),
        ],
      })
      const g = group([header, body, footer], {
        layout: 'column',
        gap: 0,
        borderWidth: n.borderWidth ?? 1,
        justify: 'flex-start',
      })
      codeTheme(g, n.theme === 'dark')
      body.accentColor = accent
      return g
    }
    case 'switch':
      return group(
        [
          ink('左侧文字', n.text, n.fontSize ?? 25, '#8a909e', { fontFamily }),
          shape('开关', 'toggle', 104, 52, {
            on: true,
            bgColor: accent,
            knobPad: 6,
            knobColor: '#ffffff',
            radius: 99,
          }),
          ink('右侧文字', n.text2, n.fontSize ?? 25, color, { fontFamily, fontWeight: 700 }),
        ],
        { gap: 24, bgColor: 'transparent' },
      )
    case 'cursor-cta':
      return group(
        [
          shape('按钮图标', 'icon', 68, 68, { icon: 'check', bgColor: accent, radius: 18, color: '#ffffff' }),
          ink('按钮文字', n.text, n.fontSize ?? 48, color, { fontFamily, fontWeight: 800 }),
          shape('鼠标指针', 'icon', 64, 64, { x: 56, y: n.h - 44, icon: 'cursor', floating: true }),
        ],
        { gap: 22, shadow: 'soft' },
      )
    case 'sticker-mail':
      return group(
        [
          shape('信封图标', 'icon', 108, 108, { icon: 'mail', color: accent }),
          ink('贴纸标题', n.text, 26, color, { fontFamily, fontWeight: 800 }),
          ink('贴纸副标题', n.text2, 17, accent, {
            fontFamily: 'JBMono',
            fontWeight: 700,
            bgColor: '#fdf0eb',
            radius: 8,
            paddingX: 12,
            paddingY: 5,
            hug: true,
          }),
          shape('装饰线', 'icon', 54, 54, {
            icon: 'rays',
            color: accent,
            x: n.w - 30,
            y: -30,
            floating: true,
          }),
        ],
        { layout: 'column', gap: 8, radius: 24, shadow: 'soft' },
      )
    case 'line':
    case 'arrow':
    case 'brush':
      return {
        ...n,
        bgColor: 'transparent',
        radius: 0,
        strokeWidth: type === 'brush' ? 14 : 7,
        dash: type === 'arrow' ? 12 : 0,
        curve: type === 'brush' ? 7 : 20,
      }
    case 'circle':
    case 'rect':
      return { ...n, borderColor: n.borderColor ?? n.color }
    case 'text':
      return { ...n, autoPage: /\b0[1-9]\s*[/–]\s*06\b|^[A-Z][A-Z ]{1,20} \/\/ 01$/.test(n.text || '') }
    default:
      return n
  }
}
export function fromTemplate(id: string, name?: string): Slide {
  const s = buildSlideFromTemplate(id, name)
  s.elements = s.elements.map(expand)
  return s
}
export function initial(): Project {
  return {
    title: 'Koi Mail 自托管教程',
    activeIndex: 0,
    slides: [
      ['v6-prism', '封面'],
      ['inner-code-step', '部署服务'],
      ['inner-steps-3', '获取授权码'],
      ['inner-before-after', '功能对比'],
      ['inner-faq-end', '常见问题'],
    ].map(([id, name]) => fromTemplate(id, name)),
  }
}
export function wrap(items: Item[], bounds: { x: number; y: number; w: number; h: number }) {
  for (const c of items) {
    c.x -= bounds.x
    c.y -= bounds.y
    c.floating = false
    delete c.groupId
  }
  return box({ ...bounds, children: items })
}
export function migrate(project: Project) {
  project.title ||= 'Koi Mail 自托管教程'
  for (const s of project.slides) {
    s.name = s.name.replace(/^P\d+\s+/, '')
    const list = s.elements.map(expand)
    const output: Item[] = []
    const grouped = new Set<string>()
    for (const i of list) {
      if (grouped.has(i.id)) continue
      if (!i.groupId) {
        output.push(i)
        continue
      }
      const members = list.filter((j) => j.groupId === i.groupId)
      const x = Math.min(...members.map((m) => m.x)),
        y = Math.min(...members.map((m) => m.y))
      const bounds = {
        x,
        y,
        w: Math.max(...members.map((m) => m.x + m.w)) - x,
        h: Math.max(...members.map((m) => m.y + (m.h || Math.ceil((m.fontSize || 32) * 1.3)))) - y,
      }
      output.push(wrap(members, bounds))
      for (const m of members) grouped.add(m.id)
    }
    s.elements = output
  }
  return project
}
// 换版式优先使用同名内容，再按用途匹配。剩余内容留在本页的暂存区。
export function replaceTemplate(s: Slide, id: string, keep: boolean) {
  const next = fromTemplate(id, s.name)
  return keepContent(s, next, keep)
}
export function keepContent(s: Slide, next: Slide, keep = true) {
  next.id = s.id
  next.showGrid = s.showGrid
  if (!keep) return next
  const source = [...flat(s.elements).filter(isCopy), ...(s.stash || [])]
  const destinations = flat(next.elements).filter(isCopy)
  const role = (i: Item) =>
    i.role ||
    (/主标题|观点主句/.test(i.name)
      ? 'heading'
      : /副标题|提示语|步骤说明|说明文案/.test(i.name)
        ? 'subheading'
        : i.type === 'image'
          ? 'image'
          : '')
  const headings = source.filter((i) => role(i) === 'heading')
  const titles = destinations.filter((i) => role(i) === 'heading')
  if (headings.length === 1 && titles.length > 1) {
    const text = headings[0].text || ''
    const lines = text.split('\n')
    if (lines.length === 1 && text.length > 1) {
      const mid = Math.ceil(text.length / 2)
      lines.splice(0, 1, text.slice(0, mid), text.slice(mid))
    }
    const extra = clone(headings[0])
    extra.id = uid()
    extra.name = titles[1].name
    extra.text = lines.slice(1).join('\n')
    const first = { ...headings[0], name: titles[0].name, text: lines[0] }
    source.splice(source.indexOf(headings[0]), 1, first, extra)
  }
  const match = (to: Item, from: Item) => {
    if (to.type === 'image') to.imageUrl = from.imageUrl
    else {
      to.text = from.text
      to.marks = clone(from.marks || [])
      if (from.highlight && from.text?.includes(from.highlight)) to.highlight = from.highlight
    }
    source.splice(source.indexOf(from), 1)
    destinations.splice(destinations.indexOf(to), 1)
  }
  for (const dest of [...destinations]) {
    const found = source.find((n) => n.type === dest.type && n.name === dest.name && n.role === dest.role)
    if (found) match(dest, found)
  }
  for (const dest of [...destinations]) {
    const found = source.find((n) => n.type === dest.type && role(n) && role(n) === role(dest))
    if (found) match(dest, found)
  }
  const lone = flat(next.elements).filter((i) => role(i) === 'heading')
  if (lone.length === 1 && headings.length > 1) {
    const other = source.find((n) => role(n) === 'heading')
    if (other) {
      lone[0].text += '\n' + other.text
      source.splice(source.indexOf(other), 1)
    }
  }
  next.stash = source.filter((i) => i.text || i.imageUrl)
  return next
}
