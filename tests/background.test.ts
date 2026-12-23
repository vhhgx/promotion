import { test } from 'node:test'
import assert from 'node:assert/strict'
import { cover } from '../src/catalog.ts'
import { fromTemplate, wrap } from '../src/model.ts'
import { BG_PRESETS, mkText, TEMPLATES } from '../src/templates.ts'
import { withBackground } from '../src/background.ts'

const preset = (id: string) => BG_PRESETS.find((p) => p.id === id)!
const dark = preset('dusk')

test('预览不改原稿，19 款背景各有独立的标题、正文与强调配色', () => {
  const original = cover()
  const copy = structuredClone(original)
  assert.equal(new Set(BG_PRESETS.map((p) => JSON.stringify(p.palette))).size, 19)
  for (const p of BG_PRESETS) {
    const next = withBackground(original, p)
    assert.equal(next.background, p.css)
    assert.deepEqual(
      next.elements[2].children!.map((n) => n.color),
      [p.palette.title, p.palette.accent, p.palette.body],
    )
    assert.deepEqual(next.elements.slice(3), original.elements.slice(3))
    assert.deepEqual(withBackground(original, p, false).elements, copy.elements)
  }
  assert.deepEqual(original, copy)
})
test('各版式深浅切换时标题和高亮跟随，保留独立底色和代码配色', () => {
  for (const t of TEMPLATES) {
    const slide = fromTemplate(t.id)
    for (const p of [dark, preset('pure-white')]) {
      const result = withBackground(slide, p)
      const title = result.elements.find((n) => /主标题|观点主句/.test(n.name))!
      assert.equal(title.color, p.palette.title, t.id)
      result.elements.forEach((n, i) => {
        if (n.kind === 'card' || n.kind === 'code' || /底部黑条|钴蓝巨型数字|菜单栏/.test(n.name))
          assert.deepEqual(n, slide.elements[i])
        if (n.highlight && n.highlightStyle === 'color') assert.equal(n.highlightColor, p.palette.accent)
      })
    }
  }
})
test('上白下黑按组合中的实际纵向位置分色，锁定文字不变', () => {
  const slide = cover()
  const split = preset('split-bw')
  const row = wrap(
    [mkText({ y: 300 }), mkText({ y: 900 }), mkText({ y: 910, locked: true, color: '#abcdab' })],
    { x: 0, y: 300, w: 1200, h: 800 },
  )
  slide.elements = [row]
  const result = withBackground(slide, split)
  assert.deepEqual(
    result.elements[0].children!.map((n) => n.color),
    [split.palette.body, split.lowerPalette!.body, '#abcdab'],
  )
})
