import { h, render } from 'vue'
import Scene from './components/Scene.vue'
import type { Slide, Item } from './types'
import { flat, fromTemplate } from './model'

// 只在套用版式时缩小超出原排版空间的文字。手动设置的字号保持原值。
export function fitTransferredText(slide: Slide, baseline = fromTemplate(slide.templateId)) {
  const root = document.createElement('div')
  root.style.cssText = 'position:fixed;left:-10000px;top:0;visibility:hidden;pointer-events:none'
  document.body.append(root)
  try {
    const draw = (s: Slide) => render(h(Scene, { slide: s, page: 1, count: 1 }), root)
    const get = (n: Item) => root.querySelector<HTMLElement>('[data-id="' + n.id + '"]')!
    draw(baseline)
    const reference = flat(baseline.elements).map((n) => ({ h: get(n)?.offsetHeight || 0, text: n.text }))
    draw(slide)
    const nodes = flat(slide.elements)
    const changed = new Set<Item>()
    nodes.forEach((n, j) => {
      if ((n.type !== 'text' && n.type !== 'code') || reference[j].text === n.text || !n.fontSize || !n.text)
        return
      changed.add(n)
      if (!slide.elements.includes(n)) return
      const el = get(n)
      if (!el) return
      const maxHeight = Math.max(reference[j].h, Math.ceil(n.fontSize * (n.lineHeight || 1.3)))
      // 二分查找能放下内容的最大字号。
      if (el.offsetHeight <= maxHeight) return
      let low = 12,
        high = n.fontSize
      while (high - low > 1) {
        const mid = Math.floor((low + high) / 2)
        el.style.fontSize = mid + 'px'
        if (el.offsetHeight <= maxHeight) low = mid
        else high = mid
      }
      n.fontSize = low
    })
    for (const group of slide.elements.filter((n) => n.children?.length)) {
      const groupEl = get(group)
      if (!groupEl) continue
      const edited = flat(group.children!).filter((c) => changed.has(c) && get(c))
      const exceeds = () => {
        const box = groupEl.getBoundingClientRect()
        return edited.some((c) => {
          const el = get(c),
            rect = el.getBoundingClientRect()
          return (
            rect.y < box.y - 1 ||
            rect.bottom > box.bottom + 1 ||
            rect.right > box.right + 1 ||
            rect.left < box.left - 1 ||
            (c.type === 'code' && el.scrollHeight > el.clientHeight + 2)
          )
        })
      }
      for (let step = 0; step < 20 && exceeds(); step++) {
        for (const n of edited) {
          n.fontSize = Math.max(12, Math.floor(n.fontSize! * 0.9))
          get(n).style.fontSize = n.fontSize + 'px'
        }
      }
    }
  } finally {
    render(null, root)
    root.remove()
  }
}
