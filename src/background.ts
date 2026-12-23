import type { Item, Slide } from './types.ts'
import type { BG_PRESETS } from './templates.ts'

export type BackgroundPreset = (typeof BG_PRESETS)[number]

// 轻薄的半透明底仍能透出画布。实色卡片、代码框等沿用各自的文字颜色。
function hasSurface(fill?: string) {
  if (!fill || fill === 'transparent') return false
  const rgba = fill.match(/^rgba\(.*,\s*([\d.]+)\)$/i)
  if (rgba) return Number(rgba[1]) >= 0.5
  if (/^#[\da-f]{8}$/i.test(fill)) return parseInt(fill.slice(-2), 16) >= 128
  return true
}

function textTone(n: Item, firstTitle?: Item): keyof BackgroundPreset['palette'] {
  if (
    n.role === 'badge' ||
    n.role === 'label' ||
    /强调|巨型数字|金字眉标|右列标题/.test(n.name) ||
    (n.name === '主标题 · 第二行' && firstTitle && firstTitle.color !== n.color)
  )
    return 'accent'
  if (n.role === 'title' || /主标题|大标题|观点主句|品牌名称/.test(n.name)) return 'title'
  return 'body'
}

// 上白下黑预设在页面高度的 47.5% 处分界，以文字行中心判定所在区域。
export function paletteAt(preset: BackgroundPreset, y: number) {
  return preset.lowerPalette && y >= 1600 * 0.475 ? preset.lowerPalette : preset.palette
}

export function withBackground(slide: Slide, preset: BackgroundPreset, syncColors = true): Slide {
  const arc = slide.elements.some((n) => n.role === 'backdrop' && !n.hidden && n.name === '蓝色弧面')
  function recolor(items: Item[], top: number): Item[] {
    const firstTitle = items.find((n) => n.name === '主标题 · 第一行')
    // 部分模板把独立色块放在文字下方，例如瑞士网格的钴蓝数字区。
    const blocks: Item[] = []
    return items.map((n) => {
      if (
        (n.kind === 'rect' || n.kind === 'circle') &&
        n.role !== 'backdrop' &&
        !n.hidden &&
        hasSurface(n.bgColor)
      )
        blocks.push(n)
      if (n.locked || hasSurface(n.bgColor) || n.kind === 'code') return n
      // 子组合覆盖在同级实色块上时，保留整个组合的字色（例如瑞士网格的清单）。
      const x = n.x + n.w / 2
      const y = n.y + (n.h || (n.fontSize ?? 16) * (n.lineHeight ?? 1.2)) / 2
      if (blocks.some((b) => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h)) return n
      if (n.children) {
        if (arc && n.name === '页脚信息') return n
        return { ...n, children: recolor(n.children, top + n.y) }
      }
      if (n.type !== 'text') return n
      const palette = paletteAt(preset, top + y)
      const result = { ...n, color: palette[textTone(n, firstTitle)] }
      const highlight = (effect?: string) => (effect === 'mark' ? palette.accent + '40' : palette.accent)
      if (n.highlight) result.highlightColor = highlight(n.highlightStyle)
      if (n.marks) result.marks = n.marks.map((m) => ({ ...m, color: highlight(m.effect) }))
      return result
    })
  }
  return {
    ...slide,
    background: preset.css,
    elements: syncColors ? recolor(slide.elements, 0) : slide.elements,
  }
}
