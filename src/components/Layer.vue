<script setup lang="ts">
import { computed, type CSSProperties } from 'vue'
import { fontCss } from '../fontFamilies'
import { lucideComponent } from '../lucideIcons'
import { SHADOW_PRESETS } from '../templates'
import { pageText } from '../model'
import type { Item, Highlight } from '../types'
const props = defineProps<{ n: Item; page: number; count: number; parent?: Item }>()
const px = (n?: number) => (n ?? 0) + 'px'
const style = computed<CSSProperties>(() => {
  const { n, parent } = props
  const flow = parent && parent.layout !== 'free' && !n.floating
  const vertical = parent?.layout === 'column'
  const isText = n.type === 'text' || n.type === 'code'
  const group = n.type === 'group'
  const stroke = n.strokeWidth || 0
  const width = n.w ? px(n.w) : flow && vertical && !n.hug ? '100%' : 'fit-content'
  return {
    position: flow ? 'relative' : 'absolute',
    left: px(n.x),
    top: px(n.y),
    width,
    height: n.h ? px(n.h) : 'auto',
    flex: n.grow && flow ? '1 1 auto' : flow && !vertical && !n.w ? '0 1 auto' : '0 0 auto',
    minHeight: 0,
    minWidth: 0,
    opacity: n.opacity,
    transform: n.rotate ? 'rotate(' + n.rotate + 'deg)' : undefined,
    display:
      n.type === 'text' && !n.text && n.role ? 'none' : group || n.kind === 'toggle' ? 'flex' : 'block',
    flexDirection: n.layout === 'column' ? 'column' : 'row',
    alignItems: n.alignItems || 'center',
    justifyContent: n.kind === 'toggle' ? (n.on ? 'flex-end' : 'flex-start') : n.justify,
    gap: px(n.gap),
    padding:
      n.type === 'image'
        ? px(n.framePadding)
        : n.kind === 'toggle'
          ? px(n.knobPad)
          : px(n.paddingY) + ' ' + px(n.paddingX),
    background: n.kind === 'line' ? n.color : n.bgColor,
    borderRadius: n.kind === 'circle' ? '50%' : px(n.radius),
    border: n.borderWidth ? px(n.borderWidth) + ' solid ' + (n.borderColor || '#14171f') : undefined,
    boxShadow: SHADOW_PRESETS.find((p) => p.id === n.shadow)?.css,
    overflow: n.kind === 'code' || n.type === 'image' ? 'hidden' : 'visible',
    color: n.color,
    fontFamily: fontCss(n.fontFamily),
    fontWeight: n.fontWeight,
    fontSize: px(n.fontSize ?? 16),
    letterSpacing: px(n.letterSpacing),
    lineHeight: n.lineHeight,
    textAlign: n.textAlign,
    whiteSpace: isText ? 'pre-wrap' : undefined,
    overflowWrap: 'anywhere',
    textDecoration: n.strikeColor ? 'line-through ' + n.strikeColor + ' 3px' : undefined,
    WebkitTextStroke: isText && stroke ? px(stroke) + ' ' + n.strokeColor : undefined,
    paintOrder: 'stroke fill',
    textShadow: n.textShadow,
  }
})
const runs = computed(() => {
  const n = props.n,
    t = pageText(n, props.page, props.count)
  const marks: Highlight[] = [
    ...(n.marks || []),
    { word: n.highlight || '', effect: n.highlightStyle || 'color', color: n.highlightColor || '#2563eb' },
  ].filter((m) => m.word)
  const result: { text: string; style?: CSSProperties }[] = []
  let from = 0
  while (from < t.length) {
    let idx = t.length,
      hit: Highlight | undefined
    for (const m of marks) {
      const start = t.indexOf(m.word, from)
      if (start >= 0 && start < idx) {
        idx = start
        hit = m
      }
    }
    if (idx > from) result.push({ text: t.slice(from, idx) })
    if (!hit) break
    const { word, color, effect } = hit
    const css: CSSProperties =
      effect === 'gradient'
        ? {
            background: 'linear-gradient(100deg,' + color + ',#7C5CFC,#E86A3B)',
            backgroundClip: 'text',
            color: 'transparent',
          }
        : effect === 'mark'
          ? { background: 'linear-gradient(transparent 57%,' + color + ' 57% 96%,transparent 96%)' }
          : effect === 'circle'
            ? { border: '5px solid ' + color, borderRadius: '50%', padding: '0 10px', color }
            : { color }
    result.push({ text: word, style: css })
    from = idx + word.length
  }
  return result
})
const lines = computed(() =>
  props.n.text?.split('\n').map((line) => {
    const [content, note] = line.split(/#!|##/)
    const prefix = content.match(/^\s*[\w-]+:/)?.[0] || ''
    return {
      prefix,
      value: content.slice(prefix.length),
      note,
      color: line.includes('##') ? props.n.subColor : props.n.accentColor,
    }
  }),
)
</script>
<template>
  <div
    v-if="!n.hidden"
    :data-id="n.id"
    :data-type="n.type"
    :data-name="n.name"
    :data-role="n.role || ''"
    :data-flow="parent && parent.layout !== 'free' && !n.floating ? '1' : ''"
    class="layer"
    :class="{ 'backdrop-node': n.role === 'backdrop' && n.locked }"
    :style="style"
  >
    <template v-if="n.type === 'group'"
      ><Layer v-for="c in n.children" :key="c.id" :n="c" :parent="n" :page :count
    /></template>
    <template v-else-if="n.type === 'text'"
      ><span v-for="(run, i) in runs" :key="i" :style="run.style">{{ run.text }}</span></template
    >
    <template v-else-if="n.type === 'code'"
      ><div
        v-for="(line, i) in lines"
        :key="i"
        style="display: flex; justify-content: space-between; align-items: center"
        :style="
          line.note
            ? {
                background: 'color-mix(in srgb,' + line.color + ' 8%, transparent)',
                boxShadow: '-5px 0 ' + line.color,
              }
            : {}
        "
      >
        <span
          ><b :style="{ color: n.accentColor }">{{ line.prefix }}</b
          >{{ line.value }}</span
        ><span v-if="line.note" :style="{ color: line.color, fontSize: '0.8em' }">{{ line.note }}</span>
      </div></template
    >
    <template v-else-if="n.type === 'image'">
      <div
        :style="{
          overflow: 'hidden',
          width: '100%',
          height: '100%',
          borderRadius: px(Math.max(0, (n.radius ?? 0) - (n.framePadding ?? 0) * 0.7)),
        }"
      >
        <img
          draggable="false"
          :src="n.imageUrl"
          alt=""
          :style="{
            display: 'block',
            width: '100%',
            height: '100%',
            objectFit: n.fit,
            objectPosition: (n.focusX ?? 0) + '% ' + (n.focusY ?? 0) + '%',
            transform: 'translate(' + px(n.cropX) + ',' + px(n.cropY) + ') scale(' + (n.cropZoom ?? 1) + ')',
          }"
        />
      </div>
      <div
        v-if="n.phoneFrame"
        :style="{
          position: 'absolute',
          top: px((n.framePadding || 0) + (n.notchY ?? 10)),
          left: '50%',
          transform: 'translateX(-50%)',
          width: px(n.notchW ?? 86),
          height: px(n.notchH ?? 20),
          borderRadius: '999px',
          background: n.notchColor || '#14171f',
        }"
      ></div>
    </template>
    <div
      v-else-if="n.kind === 'toggle'"
      :style="{ height: '100%', aspectRatio: '1', borderRadius: '50%', background: n.knobColor }"
    ></div>
    <svg
      v-else-if="n.kind === 'arrow' || n.kind === 'brush'"
      width="100%"
      height="100%"
      :viewBox="n.kind === 'brush' ? '0 0 600 38' : '0 0 220 140'"
      preserveAspectRatio="none"
      fill="none"
      :stroke="n.color"
      :stroke-width="n.strokeWidth"
      stroke-linecap="round"
      stroke-linejoin="round"
      style="display: block; overflow: visible"
    >
      <path
        :d="n.kind === 'brush' ? 'M12 24 Q260 ' + n.curve + ' 588 18' : 'M20 22 Q148 ' + n.curve + ' 196 112'"
        :stroke-dasharray="n.dash || undefined"
      />
      <path v-if="n.kind === 'arrow'" d="M160 110 L196 112 L192 74" />
    </svg>
    <component
      v-else-if="n.kind === 'icon' && lucideComponent(n.icon)"
      :is="lucideComponent(n.icon)"
      :stroke-width="n.strokeWidth || 1.9"
      style="display: block; width: 100%; height: 100%"
    />
    <svg
      v-else-if="n.kind === 'icon'"
      width="100%"
      height="100%"
      viewBox="0 0 64 64"
      fill="none"
      stroke="currentColor"
      stroke-linecap="round"
      stroke-linejoin="round"
      stroke-width="4"
      style="display: block"
    >
      <path v-if="n.icon === 'cursor'" d="M14 8L50 32L33 36L24 53Z" stroke="#fff" fill="currentColor" />
      <path v-else-if="n.icon === 'check'" d="M17 32L27 42L48 21" stroke-width="6" />
      <path v-else-if="n.icon === 'rays'" d="M10 42L22 10M25 50L47 25M39 56L59 48" stroke-width="6" />
      <g v-else stroke-width="3">
        <rect x="7" y="15" width="50" height="36" rx="6" />
        <path d="M9 19L32 36L55 19" />
        <circle cx="49" cy="14" r="9" fill="#ffcf50" />
        <path d="M49 10V18M45 14H53" />
      </g>
    </svg>
  </div>
</template>
