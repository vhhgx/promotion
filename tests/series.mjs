import assert from 'node:assert/strict'
import { sets } from '../src/catalog.ts'
import { flat } from '../src/model.ts'

export async function checkSeries(page) {
  const saved = () => page.evaluate(() => JSON.parse(localStorage.lumina_studio_scene_v4))
  const original = await saved()
  assert.deepEqual(
    original.slides.map((s) => s.name),
    sets[0].slides.map((s) => s.name),
  )
  for (const entry of sets) {
    await page.locator('.launch').click()
    await page.locator('[data-entry="' + entry.id + '"]').click()
    await page.locator('.try-info .primary').click()
    const { slides } = await saved()
    assert.deepEqual(
      slides.map((s) => s.name),
      entry.slides.map((s) => s.name),
    )
    const ids = slides.flatMap((s) => flat(s.elements).map((n) => n.id))
    assert.equal(new Set(ids).size, ids.length)
    for (const [j, slide] of slides.entries()) {
      await page.locator('.thumb').nth(j).click()
      const metrics = await page.locator('.paper .scene').evaluate(async (scene) => {
        await Promise.all([...scene.querySelectorAll('img')].map((i) => i.decode()))
        await document.fonts.ready
        const box = scene.getBoundingClientRect()
        return Object.fromEntries(
          [...scene.querySelectorAll('.layer')].map((n) => {
            const r = n.getBoundingClientRect()
            return [
              n.dataset.id,
              {
                h: n.offsetHeight,
                inside:
                  r.left >= box.left - 1 &&
                  r.right <= box.right + 1 &&
                  r.top >= box.top - 1 &&
                  r.bottom <= box.bottom + 1,
              },
            ]
          }),
        )
      })
      for (const n of flat(slide.elements).filter((n) => n.type === 'text')) {
        const m = metrics[n.id],
          label = entry.name + ' / ' + slide.name + ' / ' + n.text
        const h =
          n.text.split('\n').length * n.fontSize * n.lineHeight +
          2 * ((n.paddingY || 0) + (n.borderWidth || 0))
        assert.ok(m.inside, '文字超出画布 ' + label)
        assert.ok(m.h <= h + 2, '意外换行 ' + label)
      }
    }
    await page.locator('.history button').first().click()
    // 翻页仅影响当前页，撤销整套替换应恢复原稿所有图层。
    assert.deepEqual((await saved()).slides, original.slides)
  }
  console.log('8 套模板、40 页实际套用、文字边界、图片载入和整套撤销通过')
}
