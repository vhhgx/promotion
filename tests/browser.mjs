import { initial } from '../src/model.ts'
import { singles } from '../src/catalog.ts'
import { purposes } from '../src/singlePages.ts'
import { checkSeries } from './series.mjs'
import { checkLayerDrag } from './drag.mjs'
import { chromium } from 'playwright-core'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdtemp, copyFile, mkdir, symlink, rm, readdir, readFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { createServer } from 'node:net'
import assert from 'node:assert/strict'
import { unzipSync } from 'fflate'

const root = path.resolve(import.meta.dirname, '..')
const dir = await mkdtemp(path.join(tmpdir(), 'lumina-test-'))
let browser, server
try {
  await copyFile(path.join(root, 'server.mjs'), path.join(dir, 'server.mjs'))
  await symlink(path.join(root, 'studio'), path.join(dir, 'studio'))
  for (const folder of ['assets', 'output']) {
    await mkdir(path.join(dir, folder))
    for (const file of await readdir(path.join(root, folder)))
      if (!['uploads', 'exports'].includes(file))
        await symlink(path.join(root, folder, file), path.join(dir, folder, file))
  }
  const socket = createServer()
  socket.listen(0, '127.0.0.1')
  await once(socket, 'listening')
  const port = socket.address().port
  socket.close()
  await once(socket, 'close')
  server = spawn(process.execPath, ['server.mjs'], {
    cwd: dir,
    env: { ...process.env, HOST: '127.0.0.1', PORT: String(port) },
    stdio: ['ignore', 'pipe', 'inherit'],
  })
  await once(server.stdout, 'data')
  browser = await chromium.launch({ executablePath: process.env.CHROME_BIN || '/usr/bin/google-chrome' })
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url())
  })
  page.setDefaultTimeout(4500)
  const load = () => page.goto('http://127.0.0.1:' + port, { waitUntil: 'networkidle' })
  const el = (s) => page.locator(s).first()
  const click = (s) => el(s).click()
  const field = async (name, value) => {
    const t = el('[aria-label="' + name + '"]')
    await t.fill(value)
    await t.press('Tab')
  }
  const saved = () => page.evaluate(() => JSON.parse(localStorage.lumina_studio_scene_v4))
  const scene = '.paper .scene',
    layer = (i) => scene + '>.layer:nth-child(' + i + ')'
  const go = (i) => click('.thumb:nth-child(' + i + ')')
  // 用独立浏览器上下文验证预览与存储不会干扰原来的操作测试。
  const picker = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  picker.setDefaultTimeout(5000)
  picker.on('pageerror', (e) => errors.push(e.message))
  const get = (s) => picker.locator(s).first()
  const tap = (s) => get(s).click()
  const draft = () => picker.evaluate(() => localStorage.getItem('lumina_studio_scene_v4'))
  const base = 'http://127.0.0.1:' + port
  await picker.goto(base, { waitUntil: 'networkidle' })
  const fonts = await (await picker.request.get(base + '/api/fonts')).json()
  const family =
    fonts.items.find((f) => f.family === 'DejaVu Sans') ??
    fonts.items.find((f) => f.chinese) ??
    fonts.items[0]
  assert.equal(new Set(fonts.items.map((f) => f.family)).size, fonts.items.length)
  await tap('.font-trigger')
  await tap('.inspector-popup .segments button:has-text("内置")')
  assert.equal(await picker.locator('.font-list button').count(), 6)
  assert.equal(await get('.font-list button').innerText(), '阿里巴巴普惠体 3.0')
  assert.equal(await picker.locator('.font-list button span').count(), 6)
  if (family) {
    await tap('.inspector-popup .segments button:has-text("本机")')
    const input = get('.font-search input')
    await input.fill(family.label)
    const option = picker.locator('.font-list button').filter({ hasText: family.label }).first()
    await option.click()
    const id = 'local:' + family.family
    const selectedFont = async () => JSON.parse(await draft()).slides[0].elements[2].children[1].fontFamily
    assert.equal(await selectedFont(), id)
    await picker.reload({ waitUntil: 'networkidle' })
    assert.equal(await selectedFont(), id)
    assert.ok(
      (
        await get('.paper .scene>.layer:nth-child(3) .layer:nth-child(2)').evaluate((e) => e.style.fontFamily)
      ).includes(family.family),
    )
    // 模拟系统枚举字体较慢时，先按回车、再收到字体列表。
    let releaseFonts
    const gate = new Promise((resolve) => {
      releaseFonts = resolve
    })
    await picker.route('**/api/fonts', async (route) => {
      await gate
      await route.fulfill({ json: fonts })
    })
    await tap('.font-trigger')
    await get('.font-search input').fill(family.family)
    await get('.font-search input').press('Enter')
    releaseFonts()
    await picker.locator('.font-search').waitFor({ state: 'hidden' })
    await picker.unroute('**/api/fonts')
    assert.equal(JSON.parse(await draft()).slides[0].elements[2].children[0].fontFamily, id)
  } else await picker.keyboard.press('Escape')
  await picker.evaluate(
    () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => done()))),
  )
  await tap('.toolbar .pointer')
  const original = await draft()
  const background = () => get('.paper .scene').evaluate((e) => e.style.background)
  const before = await background()
  const colors = () =>
    get('.paper .scene>.layer:nth-child(3)').evaluate((e) =>
      [...e.children].map((n) => getComputedStyle(n).color),
    )
  const light = await colors()
  const dark = ['rgb(255, 255, 255)', 'rgb(255, 226, 155)', 'rgb(238, 234, 255)']
  assert.equal(await picker.locator('.bg-choices button').count(), 3)
  await tap('.browse-bg')
  assert.equal(await picker.locator('.inspector .bg-catalog button').count(), 19)
  assert.equal(await picker.locator('.inspector-popup').count(), 0)
  await tap('.bg-filters button:has-text("深色")')
  await get('.bg-catalog button:has-text("暮色星河")').hover()
  assert.notEqual(await background(), before)
  assert.deepEqual(await colors(), dark)
  assert.equal(await draft(), original)
  await picker.keyboard.press('Escape')
  await picker.evaluate(
    () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => done()))),
  )
  assert.equal(await background(), before)
  assert.deepEqual(await colors(), light)
  assert.equal(await get('.browse-bg').getAttribute('aria-expanded'), 'false')
  await tap('.inspector .bg-choices button:has-text("暮色星河")')
  assert.notEqual(await background(), before)
  assert.deepEqual(await colors(), dark)
  assert.equal(JSON.parse(await draft()).slides[0].elements[2].children[0].color, '#ffffff')
  await tap('.history button')
  assert.equal(await draft(), original)
  assert.deepEqual(await colors(), light)
  await tap('.bg-tools input')
  await tap('.inspector .bg-choices button:has-text("暮色星河")')
  assert.notEqual(await background(), before)
  assert.deepEqual(await colors(), light)
  await tap('.bg-tools input')
  await tap('.browse-bg')
  await tap('.bg-catalog button:has-text("黑金奢华")')
  await picker.reload({ waitUntil: 'networkidle' })
  assert.deepEqual(await colors(), ['rgb(255, 250, 240)', 'rgb(234, 202, 139)', 'rgb(222, 212, 194)'])
  await tap('.browse-bg')
  await tap('.bg-catalog button:has-text("晴空蓝")')
  assert.deepEqual(await colors(), light)
  assert.equal(await background(), before)
  await tap('.browse-bg')
  assert.equal(await picker.locator('.bg-choices button').count(), 3)
  await checkLayerDrag(picker)
  console.log('水平和垂直锁定、多选复制、子图层复制、取消及撤销重做通过')
  await checkSeries(picker)
  await picker.close()
  console.log('字体搜索、持久化、整页字体、背景悬停和撤销通过')
  await load()
  assert.equal(await page.locator('.thumb').count(), 5)
  await click('.library-button')
  assert.ok((await el('.cover img').boundingBox()).height > 200)
  await click('.library-button')
  // 文字选框跟随实际文字，不包含模板中预留的排版空间。
  async function checkTextFrame(target, editing = false) {
    const data = await target.evaluate((el) => {
      const range = document.createRange()
      range.selectNodeContents(el)
      const text = range.getBoundingClientRect()
      const frame = document.querySelector('.paper .frame').getBoundingClientRect()
      return {
        start: Math.abs(frame.left - text.left),
        end: Math.abs(frame.right - text.right),
        outline: getComputedStyle(el).outlineStyle,
        editable: el.isContentEditable,
        handles: document.querySelectorAll('.paper .grip').length,
      }
    })
    assert.ok(data.start < 1 && data.end < 1, JSON.stringify(data))
    assert.equal(data.outline, 'none')
    assert.equal(data.editable, editing)
    assert.equal(data.handles, editing ? 0 : 8)
  }
  await page.evaluate(() => document.fonts.ready)
  await click('.tree .tr:has-text("标题区") .fold')
  await click('.tree .pick:has-text("AI 私人邮箱")')
  await checkTextFrame(el(layer(3) + ' .layer:nth-child(2)'))
  const measure = (label) => el('.inspector [aria-label="' + label + '"]')
  const checkWidth = async () => {
    const w = await page.evaluate(
      () =>
        (parseFloat(document.querySelector('.frame').style.width) * 1200) /
        document.querySelector('.paper').getBoundingClientRect().width,
    )
    assert.ok(Math.abs(Number(await measure('宽度').inputValue()) - w) < 1)
  }
  await checkWidth()
  assert.equal(await measure('换行宽度').inputValue(), '1050')
  assert.equal(await measure('不透明度').inputValue(), '100')
  await field('不透明度', '65')
  const coverTitle = el(layer(3) + ' .layer:nth-child(2)')
  assert.equal(await coverTitle.evaluate((e) => e.style.opacity), '0.65')
  await field('不透明度', '100')
  await field('行高', '137')
  assert.equal(await coverTitle.evaluate((e) => e.style.lineHeight), '1.37')
  await field('行高', '122')
  await field('旋转', '17')
  await checkWidth()
  await field('旋转', '0')
  await click('[title="重命名图层"]')
  await field('图层名称', '自定义名称')
  assert.equal(await el('.r-header b').innerText(), '自定义名称')
  assert.ok(await el('.tree .pick:has-text("自定义名称")').isVisible())
  const fontControl = measure('字号')
  await fontControl.focus()
  await fontControl.dispatchEvent('wheel', { deltaY: -60 })
  assert.equal(await fontControl.inputValue(), '143')
  const handle = await el('.measure-key:has-text("字号")').boundingBox()
  await page.mouse.move(handle.x + 5, handle.y + 8)
  await page.mouse.down()
  await page.mouse.move(handle.x + 25, handle.y + 8, { steps: 4 })
  await page.mouse.up()
  assert.equal(await fontControl.inputValue(), '153')
  await click('.history button')
  assert.equal(await fontControl.inputValue(), '143')
  await click('.history button')
  assert.equal(await fontControl.inputValue(), '142')
  await click('[title="添加文字描边"]')
  assert.equal(await measure('描边粗细').inputValue(), '1')
  await click('[title="移除文字描边"]')
  // 保留原有工程的卡片、代码块和 FAQ 图层用例，独立于首次打开的蓝调套版。
  await page.evaluate((inner) => {
    const data = JSON.parse(localStorage.lumina_studio_scene_v4)
    data.slides.splice(1, 4, ...inner)
    localStorage.lumina_studio_scene_v4 = JSON.stringify(data)
  }, initial().slides.slice(1))
  await load()
  await go(5)
  await click(layer(3))
  await checkTextFrame(el(layer(3)))
  const faq = el(layer(4))
  await faq.click()
  await checkTextFrame(faq)
  await faq.dblclick()
  await checkTextFrame(faq, true)
  await page.keyboard.insertText('修改标题')
  await checkTextFrame(faq, true)
  await page.keyboard.press('Enter')
  await page.keyboard.insertText('测试第二行')
  await checkTextFrame(faq, true)
  await page.keyboard.press('Escape')
  await checkTextFrame(faq)
  await click('.history button')
  assert.equal(await faq.innerText(), '部署前你最关心的')
  await go(3)
  const title = el(layer(7) + ' .layer:nth-child(2)'),
    body = el(layer(7) + ' .layer:nth-child(3)')
  await title.dblclick()
  await page.keyboard.insertText('测试标题')
  await page.keyboard.press('Escape')
  await click('.align-tools button[title=水平居中]')
  assert.equal((await saved()).slides[2].elements[6].layout, 'column')
  assert.equal(await title.evaluate((e) => e.style.textAlign), 'center')
  await click('.align-tools button[title=左对齐]')
  await field('字号', '38')
  await field('文字颜色', '#ec2233')
  assert.equal(await title.innerText(), '测试标题')
  assert.equal(await title.evaluate((e) => e.style.fontSize), '38px')
  assert.equal(await body.evaluate((e) => e.style.fontSize), '22px')
  await click('.history button')
  assert.notEqual(await title.evaluate((e) => e.style.color), 'rgb(236, 34, 51)')
  await click('.history button:last-child')
  assert.equal(await title.evaluate((e) => e.style.color), 'rgb(236, 34, 51)')
  await body.click({ modifiers: ['Control'] })
  await field('文字颜色', '#00ff22')
  assert.equal(await body.evaluate((e) => e.style.color), 'rgb(0, 255, 34)')
  await click('.tree .ancestor:not(.children) .pick')
  assert.equal(await page.locator('.inspector .colour').count(), 0)
  await click('.point-grid button:nth-child(9)')
  assert.equal(await el(layer(7)).evaluate((e) => e.style.justifyContent), 'flex-end')
  assert.equal(await title.evaluate((e) => e.style.textAlign), 'right')
  await click('.point-grid button:nth-child(4)')
  await field('元素间距', '16')
  assert.equal(await el(layer(7)).evaluate((e) => e.style.gap), '16px')
  await go(2)
  await click(layer(7))
  await field('边框粗细', '15')
  assert.equal(await el(layer(7)).evaluate((e) => e.style.borderWidth), '15px')
  await go(1)
  await click('.toolbar .pointer')
  await click('.inspector .segments button:has-text("渐变")')
  await click('.block summary')
  await field('中心 X %', '52')
  assert.match((await saved()).slides[0].background, /at 52%/)
  await click('.inspector .segments button:has-text("图片")')
  await click('.asset-picker .asset')
  assert.match((await saved()).slides[0].background, /^url\(/)
  await click('.history button')
  assert.match((await saved()).slides[0].background, /at 52%/)
  const img = el(layer(4))
  await img.dblclick()
  const b = await img.boundingBox()
  await page.mouse.move(b.x + 30, b.y + 30)
  await page.mouse.down()
  await page.mouse.move(b.x + 55, b.y + 40)
  await page.mouse.up()
  assert.ok((await saved()).slides[0].elements[3].cropX > 40)
  await click('.finish')
  assert.equal(await measure('图片缩放').inputValue(), '100')
  assert.equal(await page.locator('.inspector .colour').count(), 0)
  assert.ok(await el('.inspector').evaluate((e) => e.scrollWidth === e.clientWidth))
  await click('.replace')
  await page.locator('input[type=file]').setInputFiles(path.join(root, 'assets/ui-workbench.png'))
  await page.waitForSelector('.paper img[src*="uploads"]')
  await click('.tree .pick:has-text("标题区")')
  await click('.tree .children .pick:has-text("5 分钟自建")')
  await el('.right textarea').fill('保留自定义标题')
  const beforePreview = await saved()
  await click('.launch')
  assert.equal(await page.locator('.shelf').count(), 8)
  assert.equal(await page.locator('.page-strip button').count(), 40)
  assert.equal(await page.locator('.shelf .mini').count(), 8)
  await el('.page-strip button:nth-child(3)').hover()
  assert.match(await el('.shelf').innerText(), /授权码/)
  await click('.shelf')
  assert.match(await el('.stage-test').innerText(), /授权码/)
  await page.keyboard.press('ArrowRight')
  await click('.back')
  assert.equal(await el('.page-strip button:nth-child(4)').getAttribute('aria-pressed'), 'true')
  await click('.fav')
  await click('.tablist button:nth-child(3)')
  assert.equal(await page.locator('.shelf').count(), 1)
  await click('.xbtn')
  assert.deepEqual(await saved(), beforePreview)
  await click('.launch')
  await click('.page-strip button:nth-child(3)')
  await click('.shelf')
  await click('.try-info .secondary')
  assert.equal((await saved()).slides.length, 6)
  assert.match(await el(scene).innerText(), /授权码/)
  await click('.history button')
  assert.deepEqual(await saved(), beforePreview)
  await click('.launch')
  await click('.cat-grid article:nth-child(2) .shelf')
  await click('.opt:has-text("只换风格")')
  await click('.try-info .primary')
  assert.match(await el(scene).innerText(), /保留自定义标题/)
  assert.notEqual((await saved()).slides[0].background, beforePreview.slides[0].background)
  await click('.history button')
  await click('.launch')
  await click('.tablist button:nth-child(2)')
  await click('[data-entry="v7-big-stat"]')
  await click('.opt:has-text("只换版式")')
  await click('.try-info .primary')
  assert.ok((await el(scene).innerText()).includes('保留自定义标题'))
  assert.ok((await el('.paper img').getAttribute('src')).includes('uploads'))
  await click('.launch')
  await click('.tablist button:nth-child(2)')
  await click('[data-entry="v4-hermes-sticker"]')
  await click('.try-info .primary')
  await click(layer(7))
  await click('.tree .children .pick:has-text("一行命令跑起来")')
  await field('字号', '47')
  const sticker = el(layer(7) + ' .layer:nth-child(2)')
  assert.equal(await sticker.evaluate((e) => e.style.fontSize), '47px')
  await el('.inspector textarea').fill('')
  assert.equal(await sticker.textContent(), '')
  await click('.launch')
  await click('.tablist button:nth-child(2)')
  assert.equal(await page.locator('.shelf').count(), singles.length)
  for (const purpose of purposes) {
    await page.locator('.filterlist').getByRole('button', { name: purpose, exact: true }).click()
    assert.equal(await page.locator('.shelf').count(), singles.filter((s) => s.purpose === purpose).length)
  }
  await click('.filterlist button:has-text("内页")')
  await el('.cat-head input').fill('极光蓝紫 清单')
  assert.equal(await page.locator('.shelf').count(), 1)
  const initialPages = (await saved()).slides
  await click('.shelf')
  await click('.try-info .secondary')
  assert.equal((await saved()).slides.length, initialPages.length + 1)
  assert.match(await el(scene).innerText(), /今日待办/)
  await click('.history button')
  assert.deepEqual((await saved()).slides, initialPages)
  for (const category of [1, 2]) {
    await click('.launch')
    await click('.tablist button:nth-child(2)')
    await click('.filterlist button:nth-child(' + (category + 1) + ')')
    const total = await page.locator('.shelf').count()
    assert.equal(
      total,
      singles.filter((s) => s.kind === (category === 1 ? '封面' : '内页')).length,
    )
    for (let i = 1; i <= total; i++) {
      if (i > 1) {
        await click('.launch')
        await click('.tablist button:nth-child(2)')
        await click('.filterlist button:nth-child(' + (category + 1) + ')')
      }
      await click('.cat-grid article:nth-child(' + i + ') .shelf')
      await click('.try-info .primary')
      assert.ok((await page.locator(scene + ' .layer').count()) > 4)
      if ((await saved()).slides[0].templateId.startsWith('page-')) {
        await el(scene).evaluate(async (root) => {
          await document.fonts.ready
          await Promise.all([...root.querySelectorAll('img')].map((image) => image.decode()))
        })
        const wraps = await el(scene).evaluate((root) =>
          [...root.querySelectorAll('.layer')]
            .filter((n) => {
              if (!n.innerText || n.querySelector('.layer')) return false
              return (
                n.offsetHeight >
                parseFloat(getComputedStyle(n).lineHeight) * n.innerText.split('\n').length + 2
              )
            })
            .map((n) => n.innerText),
        )
        assert.deepEqual(wraps, [])
      }
      const overflow = await page
        .locator(scene + ' .layer')
        .evaluateAll((els) =>
          els
            .filter(
              (e) =>
                e.clientWidth &&
                getComputedStyle(e).overflow === 'hidden' &&
                e.scrollHeight > e.clientHeight + 3 &&
                e.innerText,
            )
            .map((e) => [e.innerText.slice(0, 16), e.scrollHeight - e.clientHeight]),
        )
      assert.deepEqual(overflow, [])
    }
  }
  await go(3)
  await click('.film-ops [title=复制当前页]')
  assert.equal((await saved()).slides.length, 6)
  assert.ok((await el(scene).innerText()).includes('04 / 06'))
  await click('.history button')
  await go(3)
  await click(layer(4))
  await el(layer(5)).click({ modifiers: ['Shift'] })
  await page.keyboard.press('Control+g')
  assert.equal((await saved()).slides[2].elements[3].children.length, 2)
  await page.keyboard.press('Control+Shift+g')
  assert.equal((await saved()).slides[2].elements[3].type, 'text')
  await load()
  assert.equal(await title.innerText(), '测试标题')
  for (const [width, height] of [
    [375, 812],
    [768, 1024],
    [1280, 720],
    [1440, 900],
  ]) {
    await page.setViewportSize({ width, height })
    await page.waitForTimeout(110)
    const rect = await el('.paper').boundingBox()
    assert.ok(rect.x >= 0 && rect.x + rect.width <= width + 1 && rect.width > 300)
    assert.ok(await el('.export-zone').isVisible())
  }
  console.log('交互、持久化、8 套模板和 69 个单页版式与窗口布局通过')
  const mobile = await browser.newPage({
    viewport: { width: 375, height: 812 },
    isMobile: true,
    hasTouch: true,
  })
  mobile.setDefaultTimeout(4500)
  mobile.on('pageerror', (e) => errors.push(e.message))
  const origin = 'http://127.0.0.1:' + port
  await mobile.goto(origin)
  const old = {
    activeIndex: 0,
    slides: [
      {
        id: 'before',
        name: 'P1 旧版',
        templateId: 'inner-steps-3',
        showGrid: false,
        background: '#fcfaf8',
        elements: [
          {
            id: 'card',
            type: 'card',
            name: '旧版卡片',
            title: '原稿标题',
            text: '原稿正文',
            x: 50,
            y: 100,
            w: 1080,
            h: 240,
            opacity: 1,
            rotate: 0,
            titleSize: 28,
            fontSize: 22,
          },
        ],
      },
    ],
  }
  await mobile.evaluate((data) => localStorage.setItem('lumina_studio_scene_v3', JSON.stringify(data)), old)
  await mobile.reload({ waitUntil: 'networkidle' })
  await mobile.locator('.paper .layer').first().tap()
  await mobile.locator('.mobile button').first().tap()
  await mobile.locator('.tree .pick').filter({ hasText: '原稿标题' }).tap()
  await mobile.locator('.right textarea').first().fill('手机修改')
  await mobile.locator('.right .r-header button').last().tap()
  await mobile.reload({ waitUntil: 'networkidle' })
  assert.match(await mobile.locator('.paper').innerText(), /手机修改/)
  assert.deepEqual(await mobile.evaluate(() => JSON.parse(localStorage.lumina_studio_scene_v3)), old)
  await mobile.locator('.addthumb').tap()
  await mobile.locator('.mobile button').nth(1).tap()
  await mobile.locator('.page-strip button').nth(2).tap()
  await mobile.locator('.shelf').first().tap()
  assert.match(await mobile.locator('.stage-test').innerText(), /授权码/)
  await mobile.locator('.try-thumbs button').first().tap()
  await mobile.locator('.try-info .secondary').tap()
  assert.ok(await mobile.locator('.paper img').isVisible())
  await mobile.close()
  console.log('旧稿迁移与移动端触控操作通过')
  for (const mode of [1, 2]) {
    await click('.export-zone>button')
    const download = page.waitForEvent('download', { timeout: 60000 })
    await click('.export-zone .popup button:nth-child(' + mode + ')')
    const bytes = await readFile(await (await download).path())
    const images = mode === 1 ? [bytes] : Object.values(unzipSync(bytes))
    assert.equal(images.length, mode === 1 ? 1 : 5)
    for (const png of images) {
      assert.equal(Buffer.from(png).readUInt32BE(16), 1200)
      assert.equal(Buffer.from(png).readUInt32BE(20), 1600)
      assert.ok(png.length > 50000)
    }
    if (process.env.TEST_PREVIEW && mode === 1) await (await download).saveAs(process.env.TEST_PREVIEW)
  }
  assert.deepEqual(errors, [])
  console.log('单页与整套导出通过')
} finally {
  await browser?.close()
  server?.kill()
  await rm(dir, { recursive: true, force: true })
}
