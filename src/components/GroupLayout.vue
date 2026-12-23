<script setup lang="ts">
import { computed } from 'vue'
import {
  Plus,
  Move,
  MoveRight,
  MoveDown,
  AlignHorizontalSpaceAround,
  AlignVerticalSpaceAround,
} from '@lucide/vue'
import { codeTheme } from '../model'
import { free, select } from '../store'
import { mkText, mkGraphic } from '../templates'
import type { Item } from '../types'
import Num from './Num.vue'
const props = defineProps<{ group: Item }>()
const layouts = [
  ['free', '自由', Move],
  ['row', '横向', MoveRight],
  ['column', '纵向', MoveDown],
] as const
const alignments = ['flex-start', 'center', 'flex-end'] as const
const row = computed(() => props.group.layout === 'row')
// 纵向卡片里的通栏文字由段落对齐决定可见位置，混合对齐时不标记单一选项。
const crossAxis = computed(() => {
  const group = props.group
  const items = (group.children || []).filter((c) => !c.floating && !c.hidden)
  if (!row.value && items.length && items.every((c) => !c.w && !c.hug && c.type === 'text')) {
    const align = items[0].textAlign
    if (!items.every((c) => c.textAlign === align)) return undefined
    return align === 'right' ? 'flex-end' : align === 'center' ? 'center' : 'flex-start'
  }
  return group.alignItems || 'center'
})
const grid = computed(() =>
  Array.from({ length: 9 }, (_, i) => {
    const x = i % 3,
      y = Math.floor(i / 3)
    const main = alignments[row.value ? x : y],
      cross = alignments[row.value ? y : x]
    const title = ['左', '中', '右'][x] + ['上', '中', '下'][y]
    return {
      x,
      main,
      cross,
      title: i === 4 ? '居中' : title,
      active: (props.group.justify || 'flex-start') === main && crossAxis.value === cross,
    }
  }),
)
function place(point: (typeof grid.value)[number]) {
  const g = props.group
  g.justify = point.main
  g.alignItems = point.cross
  if (!row.value)
    for (const c of g.children || []) {
      if (!c.floating && !c.w && !c.hug && c.type === 'text')
        c.textAlign = point.x === 0 ? 'left' : point.x === 1 ? 'center' : 'right'
    }
}
function layout(mode: 'free' | 'row' | 'column') {
  const g = props.group
  if (mode === g.layout) return
  if (mode === 'free') {
    free(g)
    return
  }
  g.layout = mode
  g.justify = 'center'
  g.alignItems = 'center'
  for (const c of g.children || [])
    if (!c.floating) {
      c.x = c.y = 0
      if (c.type === 'text') {
        c.w = 0
        c.h = 0
      }
    }
}
function insert(kind: string) {
  const g = props.group
  const c =
    kind === 'dot'
      ? mkGraphic({ name: '圆点', kind: 'circle', w: 14, h: 14, bgColor: '#4f46e5' })
      : mkText({ name: '文字', text: '新文字', w: g.layout === 'free' ? g.w : 0, fontSize: 24 })
  c.x = c.y = 0
  g.children?.push(c)
  select([c.id])
}
</script>
<template>
  <div class="section">
    <div class="heading">
      <h4>组合布局</h4>
      <span class="grow" /><button class="link" @click="insert('text')"><Plus />文字</button
      ><button v-if="group.kind === 'pill'" class="link" @click="insert('dot')"><Plus />圆点</button>
    </div>
    <div class="segments" v-if="group.kind === 'code'">
      <button
        v-for="dark in [false, true]"
        :class="{ active: group.theme === (dark ? 'dark' : 'light') }"
        @click="codeTheme(group, dark)"
      >
        {{ dark ? '深色' : '浅色' }}主题
      </button>
    </div>
    <div class="segments directions">
      <button
        v-for="[key, title, icon] in layouts"
        :key
        :class="{ active: group.layout === key }"
        @click="layout(key)"
      >
        <component :is="icon" />{{ title }}
      </button>
    </div>
    <template v-if="group.layout !== 'free'">
      <div class="layout-tools">
        <div class="point-grid" role="group" aria-label="组合内容对齐">
          <button
            v-for="point in grid"
            :key="point.title"
            :title="point.title"
            :aria-label="point.title"
            :aria-pressed="point.active"
            @click="place(point)"
          >
            <i />
          </button>
        </div>
        <div class="layout-main">
          <Num v-model="group.gap" label="元素间距" prefix="间距" unit="px" :min="0" />
          <button
            class="line-btn"
            :class="{ active: group.justify === 'space-between' }"
            :aria-pressed="group.justify === 'space-between'"
            @click="group.justify = group.justify === 'space-between' ? 'center' : 'space-between'"
          >
            两端对齐
          </button>
        </div>
      </div>
      <div class="fields">
        <Num label="水平留白" v-model="group.paddingX" :min="0" unit="px"><AlignHorizontalSpaceAround /></Num>
        <Num label="垂直留白" v-model="group.paddingY" :min="0" unit="px"><AlignVerticalSpaceAround /></Num>
      </div>
      <button class="text-action" @click="group.h = 0">高度适应内容</button>
    </template>
  </div>
</template>
