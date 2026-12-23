import { test } from 'node:test'
import assert from 'node:assert/strict'
import { flat, fromTemplate, initial, migrate, pageText, replaceTemplate } from '../src/model.ts'
import { buildSlideFromTemplate, mkText, TEMPLATES } from '../src/templates.ts'

test('每个模板都生成独立图层，复杂组件已拆分', () => {
  assert.equal(TEMPLATES.length, 26)
  const ids = new Set<string>()
  for (const t of TEMPLATES) {
    const nodes = flat(fromTemplate(t.id).elements)
    assert.ok(nodes.length > 0)
    for (const n of nodes) {
      assert.ok(!ids.has(n.id))
      ids.add(n.id)
      assert.ok(!['card', 'pill'].includes(n.type))
      if (n.type === 'group') assert.ok(n.children?.length)
      if (n.kind === 'card')
        assert.deepEqual(
          n.children?.map((c) => c.role),
          ['badge', 'title', 'body'],
        )
    }
  }
})
test('默认页码随页数和顺序变化', () => {
  const project = initial()
  project.slides.forEach((s, i) => {
    const n = s.elements.find((v) => v.autoPage)!
    assert.ok(pageText(n, i + 1, 5).includes('0' + (i + 1) + ' / 05'))
    assert.ok(pageText(n, 6, 9).includes('06 / 09'))
  })
  const custom = mkText({ autoPage: true, pageFormat: 'cn' })
  assert.equal(pageText(custom, 2, 7), '第 2 / 7 页')
  custom.pageFormat = 'p-prefix'
  assert.equal(pageText(custom, 3, 12), 'P03 / 12')
  custom.pageFormat = 'slash'
  assert.equal(pageText(custom, 1, 5), '1 / 5')
  custom.pageFormat = 'dash-pad'
  assert.equal(pageText(custom, 4, 8), '04 – 08')
  custom.pageFormat = 'single-pad'
  assert.equal(pageText(custom, 9, 9), '09')
})
test('保留旧版组合、坐标和文字', () => {
  const s = buildSlideFromTemplate('v6-prism')
  s.elements[1].groupId = s.elements[2].groupId = 'group'
  s.elements[1].text = '自定义内容'
  const total = s.elements.length
  migrate({ slides: [s], activeIndex: 0, title: '测试' })
  assert.equal(s.elements.length, total - 1)
  assert.equal(s.elements[1].children![0].text, '自定义内容')
  assert.equal(s.elements[1].y + s.elements[1].children![1].y, 318)
})
test('换版时匹配主标题和图片并保留未匹配字段', () => {
  const s = initial().slides[0]
  s.elements[1].text = '新标题'
  s.elements[4].imageUrl = '/assets/other.png'
  const next = replaceTemplate(s, 'v7-big-stat', true)
  assert.ok(next.elements.some((i) => i.text === '新标题'))
  assert.ok(next.elements.some((i) => i.imageUrl === '/assets/other.png'))
  assert.ok(next.stash?.some((i) => i.text === 'docker compose up -d'))
  assert.ok(!replaceTemplate(s, 'v7-big-stat', false).elements.some((i) => i.text === '新标题'))
})
test('单双行标题来回切换，保留两段原文', () => {
  const s = initial().slides[0]
  const single = replaceTemplate(s, 'v8-bento-4grid', true)
  const split = replaceTemplate(single, 'v6-prism', true)
  assert.deepEqual(
    split.elements.slice(1, 3).map((n) => n.text),
    s.elements.slice(1, 3).map((n) => n.text),
  )
})
test('封面页码支持横线和单数字', () => {
  const a = fromTemplate('v6-mono-acid').elements.find((n) => n.autoPage)!
  const b = fromTemplate('v8-bento-4grid').elements.find((n) => n.autoPage)!
  assert.match(pageText(a, 3, 11), /03–11/)
  assert.match(pageText(b, 12, 19), /12$/)
})

import { newProject, sets, singles, recolor, refCovers } from '../src/catalog.ts'
import { singlePages, purposes } from '../src/singlePages.ts'

test('成套模板每一页都能独立预览，所有模板标识唯一', () => {
  assert.equal(sets.length, 10)
  assert.equal(refCovers.length, 3)
  assert.equal(singles.length, 56)
  const entries = [...sets, ...singles]
  assert.equal(new Set(entries.map((s) => s.id)).size, entries.length)
  for (const entry of sets) {
    assert.equal(entry.slides.length, 5)
    for (const page of entry.slides) assert.ok(page.elements.length && page.name)
  }
})
test('换风格不更改原稿、文字图片、位置和层级', () => {
  const doc = newProject()
  const original = JSON.stringify(doc)
  const content = (s: (typeof doc.slides)[number]) =>
    flat(s.elements).map(({ id, text, imageUrl, x, y, w, h, hidden, children }) => ({
      id,
      text,
      imageUrl,
      x,
      y,
      w,
      h,
      hidden,
      children: children?.map((c) => c.id),
    }))
  for (const entry of sets) {
    doc.slides.forEach((page, i) => {
      const next = recolor(page, entry.slides[i], entry.id)
      assert.deepEqual(content(next), content(page))
    })
  }
  assert.equal(JSON.stringify(doc), original)
})

test('每套的五页有独立内容、图层和自动页码，默认新稿与蓝调手册一致', () => {
  const allIds = new Set<string>()
  const names = new Set<string>()
  for (const entry of sets) {
    const titles = new Set<string>()
    for (const [i, s] of entry.slides.entries()) {
      const items = flat(s.elements)
      const folio = items.find((n) => n.autoPage)
      assert.ok(folio)
      assert.equal(pageText(folio, i + 1, 5), '0' + (i + 1) + ' / 05')
      assert.equal(pageText(folio, 7, 12), '07 / 12')
      assert.equal(entry.id, 'set-' + s.templateId)
      for (const n of [s, ...items]) {
        assert.ok(!allIds.has(n.id))
        allIds.add(n.id)
      }
      const heading = items.find((n) => n.name === '主标题')?.text
      assert.ok(heading)
      titles.add(heading)
      const content = items
        .filter((n) => n.type === 'text' && !n.autoPage)
        .map((n) => n.text)
        .join('|')
      assert.ok(!names.has(content))
      names.add(content)
    }
    assert.equal(titles.size, 5)
  }
  const draft = newProject()
  assert.deepEqual(
    draft.slides.map((s) => s.name),
    sets[0].slides.map((s) => s.name),
  )
  assert.ok(draft.slides.every((s) => !allIds.has(s.id)))
})

test('中性系列样板无 Koi 残留，旧固定装饰已改为中性文字', () => {
  for (const id of ['set-yearbook-shangque', 'set-launch-flownote']) {
    const entry = sets.find((s) => s.id === id)!
    assert.ok(entry)
    assert.equal(entry.slides.length, 5)
    assert.doesNotMatch(JSON.stringify(entry.slides), /koi/i)
    const images = entry.slides.flatMap((s) => flat(s.elements).filter((n) => n.type === 'image'))
    assert.ok(images.length >= 5)
    for (const image of images) {
      assert.match(image.imageUrl || '', /^\/assets\/(bookstore|flownote)-/)
    }
  }
  for (const id of ['v5-forest-cream', 'v8-bento-4grid']) {
    const slide = fromTemplate(id)
    const fixed = flat(slide.elements).filter(
      (n) => n.type === 'text' && (n.autoPage || n.locked || n.hidden || n.role === 'backdrop'),
    )
    assert.ok(fixed.every((n) => !/koi/i.test(n.text || '')), id)
  }
})

test('单页包含精选封面（含 3 款参考封面）与去重后的通用内页，内页按用途归类', () => {
  const covers = singles.filter((s) => s.kind === '封面')
  const interiors = singles.filter((s) => s.kind === '内页')
  assert.equal(covers.length, 22)
  assert.equal(interiors.length, 34)
  assert.deepEqual(new Set(interiors.map((p) => p.purpose)), new Set(purposes))
  assert.deepEqual(singles.slice(0, 5), singlePages.slice(0, 5))
  assert.ok(singles.every((s) => s.slides.length === 1))
  for (const cover of refCovers) {
    assert.ok(covers.some((s) => s.id === cover.id))
    const items = flat(cover.slides[0].elements)
    assert.ok(items.some((n) => n.name === '主标题' && !n.locked))
  }
  for (const entry of singlePages) {
    const items = flat(entry.slides[0].elements)
    assert.ok(items.some((n) => n.autoPage))
    assert.ok(items.some((n) => n.name === '主标题' && !n.locked))
    const restyled = recolor(newProject().slides[0], entry.slides[0], entry.id)
    assert.equal(restyled.background, entry.slides[0].background)
    assert.equal(flat(restyled.elements).find((n) => n.name === '主标题')?.color, entry.palette?.title)
  }
})
