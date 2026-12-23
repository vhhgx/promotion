<script setup lang="ts">
import { ref, watch, onMounted, onUnmounted, nextTick } from 'vue'
import { Minus, Plus, Scan, RotateCw, Check, Grid2x2 } from '@lucide/vue'
import Scene from './Scene.vue'
import {
  slide,
  canvasSlide,
  index,
  slides,
  scale,
  zoom,
  board,
  node,
  pathTo,
  selected,
  selection,
  siblings,
  item,
  choose,
  select,
  locked,
  menu,
  crop,
  editing,
  startEdit,
  editVersion,
  startDrag,
  endDrag,
  bounds,
  measured,
  type SelectionBox,
  compact,
  panel,
} from '../store'
import { flat, clone, fresh } from '../model'
import type { Item } from '../types'
const viewport = ref<HTMLElement>()
const dragHint = ref('')
const marquee = ref<{ x: number; y: number; w: number; h: number }>()
const guides = ref<{ x?: number; y?: number }>({})
const frames = ref<{ id: string; x: number; y: number; w: number; h: number; rotation: number }[]>([])
const dirs = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w']
const px = (n: number) => n + 'px'
function resize() {
  const el = viewport.value
  if (!el) return
  scale.value =
    zoom.value ||
    Math.max(
      0.1,
      Math.min(0.93, (el.clientWidth - (compact.value ? 32 : 84)) / 1200, (el.clientHeight - 52) / 1600),
    )
}
function change(amount: number) {
  zoom.value = amount ? Math.max(0.1, Math.min(2, +(scale.value + amount).toFixed(2))) : 0
}
const rotation = (i: Item) => pathTo(i.id).reduce((a, b) => a + b.rotate, 0)
// 排版宽度负责换行。纯文字选框按实际字形范围收紧，带底色、边框的对象保留完整外框。
function textExtent(i: Item, el: HTMLElement, angle: number) {
  if (i.type !== 'text' || i.borderWidth) return
  if (i.bgColor && i.bgColor !== 'transparent') {
    const css = getComputedStyle(el)
    if (css.backgroundImage !== 'none' || !/^rgba\(.*?, 0\)$/.test(css.backgroundColor)) return
  }
  let target = el
  // Range 的坐标是屏幕轴对齐的。旋转文字要在未旋转的副本中测量局部宽度。
  if (angle % 360) {
    target = el.cloneNode(true) as HTMLElement
    target.removeAttribute('data-id')
    target.removeAttribute('contenteditable')
    Object.assign(target.style, {
      position: 'absolute',
      visibility: 'hidden',
      pointerEvents: 'none',
      width: getComputedStyle(el).width,
      transform: 'none',
      left: '0',
      top: '0',
    })
    board.value!.append(target)
  }
  try {
    const range = document.createRange()
    range.selectNodeContents(target)
    const rect = range.getBoundingClientRect()
    const box = target.getBoundingClientRect()
    const unit = target === el ? scale.value : 1
    const width = Math.max(2, rect.width / unit)
    const align = i.textAlign === 'right' ? 1 : i.textAlign === 'center' ? 0.5 : 0
    const left = rect.width ? (rect.left - box.left) / unit : (box.width / unit - width) * align
    return { width, offset: left + width / 2 - box.width / unit / 2 }
  } finally {
    if (target !== el) target.remove()
  }
}
function refresh() {
  const base = board.value?.getBoundingClientRect()
  if (!base) return
  const boxes = new Map<string, SelectionBox>()
  frames.value = selection.value.flatMap((i) => {
    const el = node(i)
    if (!el) return []
    const r = el.getBoundingClientRect()
    const angle = rotation(i)
    const text = textExtent(i, el, angle)
    const radians = (angle * Math.PI) / 180
    const shift = (text?.offset ?? 0) * scale.value
    const w = (text?.width ?? el.offsetWidth) * scale.value
    const h = el.offsetHeight * scale.value
    const local = (i.rotate * Math.PI) / 180
    boxes.set(i.id, {
      x: el.offsetLeft + (el.offsetWidth - w / scale.value) / 2 + (text?.offset ?? 0) * Math.cos(local),
      y: el.offsetTop + (text?.offset ?? 0) * Math.sin(local),
      w: w / scale.value,
      h: el.offsetHeight,
      tight: !!text,
    })
    return [
      {
        id: i.id,
        x: r.x - base.x + (r.width - w) / 2 + shift * Math.cos(radians),
        y: r.y - base.y + (r.height - h) / 2 + shift * Math.sin(radians),
        w,
        h,
        rotation: angle,
      },
    ]
  })
  measured.value = boxes
}
const observer = new ResizeObserver(resize)
onMounted(() => {
  observer.observe(viewport.value!)
  resize()
  nextTick(refresh)
  document.fonts.ready.then(refresh)
  document.fonts.addEventListener('loadingdone', refresh)
})
onUnmounted(() => {
  observer.disconnect()
  document.fonts.removeEventListener('loadingdone', refresh)
})
watch(zoom, resize)
watch([slide, scale, selected, editVersion], refresh, { deep: true, flush: 'post' })
function hit(e: MouseEvent, deep = false) {
  const id = (e.target as HTMLElement).closest<HTMLElement>('[data-id]')?.dataset.id
  if (!id) return
  const path = pathTo(id)
  if (deep || e.ctrlKey || e.metaKey) return path.at(-1)
  const same = path.find((i) => selected.value.includes(i.id))
  if (same) return same
  const prev = item.value && pathTo(item.value.id)
  const common = prev && path.filter((i, j) => prev[j] === i).length
  return path[common || 0] || path[0]
}
function dbl(e: MouseEvent) {
  if (editing.value) return
  const i = hit(e, true)
  if (!i || locked(i)) return
  startEdit(i)
}
function context(e: MouseEvent) {
  const i = hit(e)
  if (!i) return
  if (!selected.value.includes(i.id)) choose(i)
  menu.value = {
    x: Math.min(window.innerWidth - 192, e.clientX),
    y: Math.max(8, Math.min(window.innerHeight - 390, e.clientY)),
  }
}
function dragOrigin(n: Item) {
  const parent = pathTo(n.id).at(-2)
  const el = parent && parent.layout !== 'free' && !n.floating ? node(n) : undefined
  // 自动布局里的副本采用起拖时的实际位置，脱离排版流，避免挤动原件。
  const floating = el
    ? {
        floating: true,
        grow: false,
        x: el.offsetLeft,
        y: el.offsetTop,
        w: el.offsetWidth,
        h: el.offsetHeight,
      }
    : undefined
  return { n, x: n.x, y: n.y, angle: rotation(n) - n.rotate, floating }
}
function duplicateForDrag(origin: ReturnType<typeof dragOrigin>) {
  const { n, x, y, floating } = origin
  // 允许先移动再按 Alt，此时需要把原件放回拖拽起点。
  Object.assign(n, { x, y })
  const [copy] = fresh([n])
  if (floating) Object.assign(copy, floating)
  const list = siblings(n)
  list.push(copy)
  return { ...origin, n: list[list.length - 1], x: copy.x, y: copy.y }
}
function down(e: PointerEvent, handle = '') {
  if (e.button !== 0 || editing.value) return
  if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
  const target = handle ? item.value : hit(e)
  if (!target && e.target !== board.value && !board.value?.contains(e.target as Node)) {
    select()
    return
  }
  // Shift 单击在松开时切换选择，越过拖动阈值则保留当前多选。
  const shiftClick = !handle && e.shiftKey
  if (target && !handle) {
    if (locked(target)) {
      if (shiftClick || !selected.value.includes(target.id)) choose(target, shiftClick)
      return
    }
    if (!shiftClick && !selected.value.includes(target.id)) choose(target)
  } else if (!target && !e.shiftKey) select()
  e.preventDefault()
  const startX = e.clientX,
    startY = e.clientY,
    s = scale.value
  const b = board.value!.getBoundingClientRect()
  const x0 = (startX - b.x) / s,
    y0 = (startY - b.y) / s
  const unselected = target && !selected.value.includes(target.id)
  const sources = target && !handle ? (unselected ? [target] : selection.value.filter((n) => !locked(n))) : []
  const originals = sources.map(dragOrigin)
  let moving = originals
  const i = target,
    orig = i && bounds(i),
    angle = i ? rotation(i) : 0
  const r = i && node(i)?.getBoundingClientRect(),
    rot = i?.rotate || 0
  const cx = r ? r.left + r.width / 2 : 0,
    cy = r ? r.top + r.height / 2 : 0
  const descendants =
    i?.children && handle ? flat(i.children).map((child) => ({ child, base: clone(child) })) : []
  const handleBase = i && handle ? clone(i) : undefined
  const parentGroup = i ? pathTo(i.id).at(-2) : undefined
  const inFlow = !!(parentGroup && parentGroup.layout !== 'free' && !i?.floating)
  const ax = i?.cropX || 0,
    ay = i?.cropY || 0
  const inv = (x: number, y: number, a: number) => {
    const t = (a * Math.PI) / 180
    return [Math.cos(t) * x + Math.sin(t) * y, Math.cos(t) * y - Math.sin(t) * x]
  }
  const xs = [72, 600, 1128],
    ys = [72, 800, 1528]
  const topLevel = i && !handle && pathTo(i.id).length === 1
  if (topLevel) {
    for (const j of slide.value.elements.filter((n) => !n.hidden && !sources.includes(n))) {
      const { x, y, w, h } = bounds(j)
      xs.push(x, x + w / 2, x + w)
      ys.push(y, y + h / 2, y + h)
    }
  }
  function snap(a: number, size: number, targets: number[], axis: 'x' | 'y') {
    let best = 5 / s,
      v
    for (const edge of [a, a + size / 2, a + size])
      for (const goal of targets)
        if (Math.abs(goal - edge) < Math.abs(best)) {
          best = goal - edge
          v = goal
        }
    if (v === undefined) return 0
    guides.value[axis] = v
    return best
  }
  let changed = false
  let axis: 'x' | 'y' | undefined
  let lastPoint: PointerEvent | undefined
  function translate(point: PointerEvent, keys: MouseEvent | KeyboardEvent) {
    if (!orig) return
    let dx = (point.clientX - startX) / s
    let dy = (point.clientY - startY) / s
    if ((e.altKey || keys.altKey) && moving === originals) {
      moving = originals.map(duplicateForDrag)
      select(moving.map((m) => m.n.id))
    }
    // 先在画布坐标系锁轴，再换算到各自父组合的局部坐标。
    if (!keys.shiftKey) axis = undefined
    else axis ??= Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y'
    guides.value = {}
    const snapping = topLevel && !keys.ctrlKey && !keys.metaKey
    if (axis === 'y') dx = 0
    else if (snapping) dx += snap(orig.x + dx, orig.w, xs, 'x')
    if (axis === 'x') dy = 0
    else if (snapping) dy += snap(orig.y + dy, orig.h, ys, 'y')
    for (const m of moving) {
      const [mx, my] = inv(Math.round(dx), Math.round(dy), m.angle)
      m.n.x = m.x + Math.round(mx * 100) / 100
      m.n.y = m.y + Math.round(my * 100) / 100
    }
    dragHint.value =
      (axis === 'x' ? '水平' : axis === 'y' ? '垂直' : '') +
      (moving === originals ? '移动' : '复制') +
      ' · ' +
      Math.round(dx) +
      ', ' +
      Math.round(dy) +
      ' px'
  }
  function modifier(event: KeyboardEvent) {
    if (event.repeat) return
    if (event.key === 'Escape' && (lastPoint || (handle && changed))) {
      event.stopPropagation()
      finish(event)
    } else if (lastPoint && ['Shift', 'Alt', 'Control', 'Meta'].includes(event.key)) {
      if (event.key === 'Alt') event.preventDefault()
      translate(lastPoint, event)
    }
  }
  startDrag()
  function move(event: PointerEvent) {
    if (event.pointerId !== e.pointerId) return
    const dx = (event.clientX - startX) / s,
      dy = (event.clientY - startY) / s
    if (!changed && Math.hypot(dx, dy) * s < 3) return
    if (!changed && i && unselected) choose(i)
    changed = true
    if (!i || !orig) {
      marquee.value = { x: Math.min(x0, x0 + dx), y: Math.min(y0, y0 + dy), w: Math.abs(dx), h: Math.abs(dy) }
      return
    }
    if (handle === 'rot') {
      const delta = Math.atan2(event.clientY - cy, event.clientX - cx) - Math.atan2(startY - cy, startX - cx)
      const step = event.shiftKey ? 15 : 1
      i.rotate = Math.round((rot + (delta * 180) / Math.PI) / step) * step
      return
    }
    if (handle) {
      const [lx, ly] = inv(dx, dy, angle)
      const a = handle.includes('w') ? -1 : handle.includes('e') ? 1 : 0,
        t = handle.includes('n') ? -1 : handle.includes('s') ? 1 : 0
      let dw = Math.max(6 - orig.w, lx * a),
        dh = Math.max(2 - orig.h, ly * t)
      if (a && t && event.shiftKey && orig.w) dh = (dw * orig.h) / orig.w
      if (a && t && event.shiftKey && orig.w) {
        const ratio = (orig.w + dw) / orig.w
        for (const { child, base } of descendants) {
          for (const key of [
            'x',
            'y',
            'w',
            'h',
            'gap',
            'paddingX',
            'paddingY',
            'fontSize',
            'letterSpacing',
            'borderWidth',
            'radius',
            'framePadding',
            'cropX',
            'cropY',
            'notchW',
            'notchH',
            'notchY',
            'knobPad',
          ] as const) {
            const value = base[key]
            if (value !== undefined) child[key] = Math.round(value * ratio * 100) / 100
          }
        }
      }
      if (a) {
        i.w = Math.round(orig.w + dw)
        i.grow = false
      }
      if (t) {
        i.h = Math.round(orig.h + dh)
        i.grow = false
      }
      if (!inFlow) {
        const [sx, sy] = inv((dw * a) / 2, (dh * t) / 2, -rot)
        i.x = Math.round(orig.x + sx - dw / 2)
        i.y = Math.round(orig.y + sy - dh / 2)
      }
      return
    }
    if (crop.value && i.type === 'image') {
      const [mx, my] = inv(dx, dy, angle)
      i.cropX = Math.round(ax + mx)
      i.cropY = Math.round(ay + my)
      return
    }
    lastPoint = event
    translate(event, event)
  }
  function finish(event: Event) {
    if (event instanceof PointerEvent && event.pointerId !== e.pointerId) return
    if (event.type === 'pointerup') {
      if (!changed && shiftClick && i) choose(i, true)
    } else if (handle && handleBase && i) {
      Object.assign(i, {
        x: handleBase.x,
        y: handleBase.y,
        w: handleBase.w,
        h: handleBase.h,
        rotate: handleBase.rotate,
        grow: handleBase.grow,
      })
      for (const { child, base } of descendants) Object.assign(child, base)
    } else if (lastPoint) {
      if (moving !== originals) {
        for (const { n } of moving) {
          const list = siblings(n)
          const index = list.indexOf(n)
          if (index >= 0) list.splice(index, 1)
        }
        select(sources.map((n) => n.id))
      }
      for (const { n, x, y } of originals) Object.assign(n, { x, y })
    }
    dragHint.value = ''
    if (marquee.value) {
      const { x, y, w, h } = marquee.value
      const hits = slide.value.elements.filter((j) => {
        if (j.hidden || j.locked) return false
        const b = bounds(j)
        return x < b.x + b.w && x + w > b.x && y < b.y + b.h && y + h > b.y
      })
      select([...new Set([...selected.value, ...hits.map((n) => n.id)])])
    }
    guides.value = {}
    marquee.value = undefined
    endDrag()
    window.removeEventListener('pointermove', move)
    window.removeEventListener('pointerup', finish)
    window.removeEventListener('pointercancel', finish)
    window.removeEventListener('blur', finish)
    window.removeEventListener('keydown', modifier, true)
    window.removeEventListener('keyup', modifier, true)
    nextTick(refresh)
  }
  window.addEventListener('pointermove', move)
  window.addEventListener('pointerup', finish)
  window.addEventListener('pointercancel', finish)
  window.addEventListener('blur', finish)
  window.addEventListener('keydown', modifier, true)
  window.addEventListener('keyup', modifier, true)
}
</script>
<template>
  <main class="stage">
    <div
      class="viewport"
      ref="viewport"
      @pointerdown="down($event)"
      @dblclick="dbl"
      @contextmenu.prevent="context"
      @wheel.ctrl.prevent="change($event.deltaY > 0 ? -0.05 : 0.05)"
    >
      <div class="mat">
        <div class="paper" ref="board" :style="{ width: px(1200 * scale), height: px(1600 * scale) }">
          <Scene
            @input="refresh"
            @focusin="refresh"
            :key="slide.id + '-' + editVersion"
            :slide="canvasSlide"
            :page="index + 1"
            :count="slides.length"
            :style="{ transform: 'scale(' + scale + ')', transformOrigin: 'top left' }"
          />
          <div
            v-if="slide.showGrid"
            class="grid-overlay"
            :style="{ backgroundSize: px(40 * scale) + ' ' + px(40 * scale) }"
          />
          <div v-if="guides.x !== undefined" class="guide vert" :style="{ left: px(guides.x * scale) }" />
          <div v-if="guides.y !== undefined" class="guide horiz" :style="{ top: px(guides.y * scale) }" />
          <div
            v-if="marquee"
            class="marquee"
            :style="{
              left: px(marquee.x * scale),
              top: px(marquee.y * scale),
              width: px(marquee.w * scale),
              height: px(marquee.h * scale),
            }"
          />
          <div
            v-for="f in frames"
            :key="f.id"
            class="frame"
            :class="{ cropping: crop }"
            :style="{
              left: px(f.x),
              top: px(f.y),
              width: px(f.w),
              height: px(f.h),
              transform: 'rotate(' + f.rotation + 'deg)',
            }"
          >
            <template v-if="item && !locked(item) && !editing && !crop">
              <i
                v-for="d in dirs"
                :key="d"
                :class="'grip ' + d"
                :style="{ cursor: d + '-resize' }"
                @pointerdown.stop="down($event, d)"
              />
              <button class="rotate" title="旋转" @pointerdown.stop="down($event, 'rot')">
                <RotateCw :size="13" />
              </button>
            </template>
          </div>
        </div>
      </div>
    </div>
    <div class="statusbar">
      <button v-if="compact" @click="panel('属性')">编辑属性</button
      ><span v-else-if="dragHint" class="stage-tip">{{ dragHint }}</span
      ><span v-else-if="item?.children" class="stage-tip">双击编辑内部元素 · Shift 拖角等比缩放</span
      ><span v-else-if="item?.type === 'image' && !crop" class="stage-tip">双击图片进入裁剪</span
      ><span v-else class="size-label">1200 × 1600</span>
      <button class="finish" v-if="crop" @click="crop = false"><Check /> 完成裁剪</button>
      <div class="inline">
        <button :class="{ active: slide.showGrid }" title="网格" @click="slide.showGrid = !slide.showGrid">
          <Grid2x2 /></button
        ><button title="缩小" @click="change(-0.1)"><Minus /></button
        ><button class="zoom" title="适应窗口" @click="change(0)">{{ Math.round(scale * 100) }}%</button
        ><button title="放大" @click="change(0.1)"><Plus /></button
        ><button title="适应窗口" @click="change(0)"><Scan /></button>
      </div>
    </div>
  </main>
</template>
