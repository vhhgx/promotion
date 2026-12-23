import assert from 'node:assert/strict'

export async function checkLayerDrag(page) {
  const { keyboard, mouse } = page
  const layers = () => page.evaluate(() => JSON.parse(localStorage.lumina_studio_scene_v4).slides[0].elements)
  const original = await layers()
  const layer = (index) => page.locator('.paper .scene > .layer').nth(index)
  const title = layer(2)
  const photo = layer(3)
  async function start(target, ...keys) {
    const rect = await target.boundingBox()
    const x = rect.x + rect.width * 0.25,
      y = rect.y + rect.height * 0.25
    await mouse.move(x, y)
    for (const key of keys) await keyboard.down(key)
    await mouse.down()
    return (dx, dy) => mouse.move(x + dx, y + dy, { steps: 4 })
  }
  async function release(...keys) {
    await mouse.up()
    for (const key of keys) await keyboard.up(key)
  }
  async function undo() {
    await keyboard.press('Control+z')
    assert.deepEqual(await layers(), original)
  }

  // 第一段确立移动方向，后续即使在另一轴上移动更远也不换轴。
  let move = await start(title, 'Shift')
  await move(40, 8)
  await move(45, 90)
  await release('Shift')
  let nodes = await layers()
  assert.ok(nodes[2].x > original[2].x)
  assert.equal(nodes[2].y, original[2].y)
  await undo()

  move = await start(photo, 'Shift')
  await move(-12, -49)
  await release('Shift')
  nodes = await layers()
  assert.equal(nodes[3].x, original[3].x)
  assert.ok(nodes[3].y < original[3].y)
  await undo()

  // 单击不产生副本。多选后拖动，两份副本相对位置与原件一致。
  await photo.click({ modifiers: ['Alt'] })
  assert.deepEqual(await layers(), original)
  await title.click({ modifiers: ['Shift'] })
  assert.equal(await page.locator('.paper .frame').count(), 2)
  move = await start(title, 'Shift', 'Alt')
  await move(-45, 9)
  await release('Alt', 'Shift')
  nodes = await layers()
  assert.deepEqual(nodes.slice(0, original.length), original)
  assert.equal(nodes.length, original.length + 2)
  const [titleCopy, photoCopy] = nodes.slice(-2)
  assert.ok(titleCopy.x < original[2].x)
  assert.equal(titleCopy.x - original[2].x, photoCopy.x - original[3].x)
  assert.equal(titleCopy.y, original[2].y)
  assert.equal(photoCopy.y, original[3].y)
  assert.equal(titleCopy.children.length, original[2].children.length)
  assert.ok(titleCopy.children.every((n, i) => n.id !== original[2].children[i].id))
  assert.equal(await page.locator('.paper .frame').count(), 2)
  await undo()
  await keyboard.press('Control+Shift+z')
  assert.deepEqual(await layers(), nodes)
  await undo()

  // 拖动途中按下 Alt，原件复位。Shift 可在不移动鼠标时锁定或解除。
  move = await start(title)
  await move(28, 50)
  await keyboard.down('Alt')
  await keyboard.down('Shift')
  const left = (el) => el.evaluate((n) => n.style.left)
  assert.equal(await left(title), original[2].x + 'px')
  assert.equal(await left(layer(-1)), original[2].x + 'px')
  await keyboard.up('Shift')
  assert.notEqual(await left(layer(-1)), original[2].x + 'px')
  await keyboard.press('Escape')
  await release('Alt')
  assert.equal(await page.locator('.paper .scene > .layer').count(), original.length)
  assert.deepEqual(await layers(), original)

  // 自动布局中的副本保留父级，不挤动原有的兄弟图层。
  const command = layer(4).locator(':scope > .layer').last()
  const before = await command.boundingBox()
  move = await start(command, 'Control', 'Alt')
  await move(-48, -24)
  await release('Alt', 'Control')
  nodes = await layers()
  assert.equal(nodes.length, original.length)
  const children = nodes[4].children
  assert.deepEqual(children.slice(0, -1), original[4].children)
  assert.equal(children.at(-1).floating, true)
  const after = await command.boundingBox()
  assert.ok(Math.abs(after.x - before.x + 48) < 1 && Math.abs(after.y - before.y + 24) < 1)
  await undo()
}
