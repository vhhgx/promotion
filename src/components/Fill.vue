<script setup lang="ts">
import { computed, ref } from 'vue'
import BackgroundChoices from './BackgroundChoices.vue'
import Paint from './Paint.vue'
import Num from './Num.vue'
import { pickBackground } from '../store'
import { Plus, Minus, ImagePlus } from '@lucide/vue'
const bg = defineModel<string>({ required: true })
function splitLayers(css: string) {
  let depth = 0,
    start = 0
  const parts: string[] = []
  for (let i = 0; i < css.length; i++) {
    if (css[i] === '(') depth++
    else if (css[i] === ')') depth--
    else if (css[i] === ',' && depth === 0) {
      parts.push(css.slice(start, i).trim())
      start = i + 1
    }
  }
  return [...parts, css.slice(start).trim()]
}
const parts = computed(() => splitLayers(bg.value))
const parsed = computed(() =>
  parts.value.map((p, i) => {
    const linear = p.match(/^linear-gradient\(([-.\d]+)deg,\s*(.*)\)$/)
    const radial = p.match(/^radial-gradient\(([\d.]+)px ([\d.]+)px at ([-.\d]+)% ([-.\d]+)%,\s*(.*)\)$/)
    const raw = linear?.[2] || radial?.[5] || p
    const stops = splitLayers(raw).map((v, j, a) => {
      const m = v.trim().match(/^(.*?)\s+([.\d]+)%$/)
      return { color: m?.[1] ?? v.trim(), pos: m ? Number(m[2]) : (j * 100) / Math.max(1, a.length - 1) }
    })
    return {
      i,
      linear: !!linear,
      radial: !!radial,
      deg: Number(linear?.[1]),
      x: Number(radial?.[3]),
      y: Number(radial?.[4]),
      w: Number(radial?.[1]),
      h: Number(radial?.[2]),
      stops,
      raw: p,
    }
  }),
)
type Part = (typeof parsed.value)[number]
function update(p: Part) {
  const list = [...parts.value]
  const stops = p.stops.map((s) => s.color + ' ' + s.pos + '%').join(', ')
  list[p.i] = p.linear
    ? 'linear-gradient(' + p.deg + 'deg, ' + stops + ')'
    : p.radial
      ? 'radial-gradient(' + p.w + 'px ' + p.h + 'px at ' + p.x + '% ' + p.y + '%, ' + stops + ')'
      : p.stops[0].color
  if (CSS.supports('background', list.join(', '))) bg.value = list.join(', ')
}
function css(e: Event) {
  const el = e.target as HTMLTextAreaElement
  if (CSS.supports('background', el.value)) bg.value = el.value
  else el.value = bg.value
}
const tab = ref('预设')

const gradient = computed(() => parsed.value.some((p) => p.linear || p.radial))
const isColor = (s: string) => CSS.supports('color', s)
const solid = computed(() => CSS.supports('color', bg.value))
const image = computed(() => bg.value.startsWith('url('))
const kind = computed(() =>
  image.value ? '图片' : solid.value ? '纯色' : gradient.value ? '渐变' : '自定义',
)
function choose(t: string) {
  tab.value = t
  if (t === '纯色' && !solid.value) bg.value = '#ffffff'
  if (t === '图片' && !image.value) pickBackground()
}
</script>
<template>
  <BackgroundChoices :bg :kind :mode="tab" @edit="choose(kind)" @presets="choose('预设')">
    <div class="segments">
      <button
        v-for="t in ['预设', '纯色', '渐变', '图片']"
        :key="t"
        :class="{ active: tab === t }"
        @click="choose(t)"
      >
        {{ t }}
      </button>
    </div>
  </BackgroundChoices>
  <template v-if="tab === '纯色'">
    <Paint
      label="背景色"
      :model-value="solid ? bg : '#ffffff'"
      @update:model-value="bg = $event || 'transparent'"
    />
    <div class="swatches">
      <button
        v-for="color in ['#ffffff', '#f8f6f0', '#eef2ff', '#ffdbe8', '#d3f2e9', '#353753', '#16161c']"
        :title="color"
        :style="{ background: color }"
        @click="bg = color"
      />
    </div>
  </template>
  <template v-if="tab === '渐变'">
    <button class="text-action" @click="bg = 'linear-gradient(145deg, #dbeafe 0%, #fce7f3 100%)'">
      {{ gradient ? '重置为线性渐变' : '添加线性渐变' }}
    </button>
    <button
      class="text-action"
      @click="bg = 'radial-gradient(700px 600px at 50% 40%, #d6caff 0%, transparent 80%), ' + bg"
    >
      <Plus />光晕
    </button>
    <template v-for="p in parsed" :key="p.i">
      <details v-if="p.radial || p.linear" class="block" :open="parsed.length === 1">
        <summary>
          {{ p.radial ? '光晕 ' + (p.i + 1) : '线性渐变' }}
          <span class="dot" :style="{ background: p.stops[0].color }" />
        </summary>
        <div class="fields" v-if="p.radial">
          <Num v-model="p.x" label="中心 X %" prefix="中心 X" unit="%" @update:model-value="update(p)" /><Num
            v-model="p.y"
            label="中心 Y %"
            prefix="中心 Y"
            unit="%"
            @update:model-value="update(p)"
          /><Num v-model="p.w" label="横向半径" :min="1" @update:model-value="update(p)" /><Num
            v-model="p.h"
            label="纵向半径"
            :min="1"
            @update:model-value="update(p)"
          />
        </div>
        <Num v-else v-model="p.deg" label="渐变角度" @update:model-value="update(p)" />
        <div v-for="(s, j) in p.stops" :key="j" class="stop">
          <Paint label="节点颜色" compact v-model="s.color" @update:model-value="update(p)" /><Num
            label="位置 %"
            prefix=""
            unit="%"
            v-model="s.pos"
            @update:model-value="update(p)"
          /><button
            title="删除节点"
            :disabled="p.stops.length <= 2"
            @click="
              () => {
                p.stops.splice(j, 1)
                update(p)
              }
            "
          >
            <Minus />
          </button>
        </div>
        <div class="inline">
          <button
            @click="
              () => {
                p.stops.splice(1, 0, { color: '#c7d2fe', pos: (p.stops[0].pos + p.stops[1].pos) / 2 })
                update(p)
              }
            "
          >
            <Plus />渐变节点</button
          ><button v-if="parts.length > 1" @click="bg = parts.filter((_, i) => i !== p.i).join(', ')">
            移除此层
          </button>
        </div>
      </details>
      <Paint
        v-else-if="isColor(p.raw)"
        v-model="p.stops[0].color"
        label="底色"
        @update:model-value="update(p)"
      />
    </template>
  </template>
  <button v-if="tab === '图片'" class="line-btn" @click="pickBackground">
    <ImagePlus />{{ image ? '更换背景图片' : '选择背景图片' }}
  </button>
  <details class="advanced block">
    <summary>高级背景设置</summary>
    <label class="field">自定义 CSS 背景<textarea :value="bg" @change="css" /></label>
  </details>
</template>
