<script setup lang="ts">
import { computed } from 'vue'
import {
  AlignStartVertical,
  AlignCenterVertical,
  AlignEndVertical,
  AlignStartHorizontal,
  AlignCenterHorizontal,
  AlignEndHorizontal,
  RotateCw,
  Blend,
} from '@lucide/vue'
import { align, selectionBox, moveTo, item as n, chain, selection } from '../store'
import Num from './Num.vue'
const box = computed(() => n.value && selectionBox(n.value))
const parent = computed(() => chain.value.at(-2))
const actions = [
  ['x', 0, '左对齐', AlignStartVertical],
  ['x', 0.5, '水平居中', AlignCenterVertical],
  ['x', 1, '右对齐', AlignEndVertical],
  ['y', 0, '顶对齐', AlignStartHorizontal],
  ['y', 0.5, '垂直居中', AlignCenterHorizontal],
  ['y', 1, '底对齐', AlignEndHorizontal],
] as const
function dimension(key: 'w' | 'h', v?: number) {
  if (!n.value) return
  n.value[key] = v ?? 0
  n.value.grow = false
}
</script>
<template>
  <details class="section geometry" open>
    <summary>
      {{ n ? '位置与尺寸' : '对齐所选图层'
      }}<span class="context">{{
        selection.length > 1
          ? selection.length + ' 个图层'
          : parent
            ? parent.displayName || parent.name
            : '画布'
      }}</span>
    </summary>
    <div class="align-tools">
      <button
        v-for="[axis, ratio, title, icon] in actions"
        :key="title"
        :title
        :aria-label="title"
        @click="align(axis, ratio)"
      >
        <component :is="icon" />
      </button>
    </div>
    <template v-if="n && box">
      <div class="fields">
        <Num label="X" :model-value="Math.round(box.x)" @update:model-value="moveTo(n, 'x', $event ?? 0)" />
        <Num label="Y" :model-value="Math.round(box.y)" @update:model-value="moveTo(n, 'y', $event ?? 0)" />
        <Num
          label="宽度"
          prefix="W"
          :min="0"
          :auto="!box.tight"
          :readonly="box.tight"
          :unit="box.tight ? '实宽' : !n.w ? '自动' : ''"
          :model-value="Math.round(box.w)"
          @update:model-value="dimension('w', $event)"
        />
        <Num
          label="高度"
          prefix="H"
          :min="0"
          auto
          :unit="!n.h ? '自动' : ''"
          :model-value="Math.round(box.h)"
          @update:model-value="dimension('h', $event)"
        />
        <Num label="旋转" v-model="n.rotate" unit="°"><RotateCw /></Num>
        <Num label="不透明度" percent v-model="n.opacity" :min="0" :max="1"><Blend /></Num>
      </div>
      <label class="check" v-if="parent && parent.layout !== 'free'"
        ><input type="checkbox" v-model="n.floating" />脱离自动布局</label
      >
    </template>
  </details>
</template>
