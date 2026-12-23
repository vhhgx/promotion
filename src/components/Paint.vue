<script setup lang="ts">
import { computed } from 'vue'
import Num from './Num.vue'
const model = defineModel<string>()
const props = defineProps<{ label: string; fallback?: string; compact?: boolean }>()
const value = computed(() => model.value || props.fallback || 'transparent')
// 普通色值显示为十六进制 + 透明度，渐变等复合填充保留原始表达式。
const parsed = computed(() => {
  const raw = value.value
  if (!CSS.supports('color', raw)) return
  const ctx = document.createElement('canvas').getContext('2d')!
  ctx.fillStyle = raw
  const css = ctx.fillStyle
  if (css.startsWith('#')) return { hex: css, alpha: 1 }
  const rgba = css.match(/^rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([.\d]+))?\)$/)
  if (!rgba) return
  return {
    hex:
      '#' +
      rgba
        .slice(1, 4)
        .map((v) => Number(v).toString(16).padStart(2, '0'))
        .join(''),
    alpha: Number(rgba[4] ?? 1),
  }
})
function setColour(hex: string, alpha: number) {
  model.value =
    hex +
    (alpha < 1
      ? Math.round(alpha * 255)
          .toString(16)
          .padStart(2, '0')
      : '')
}
function change(e: Event) {
  const el = e.target as HTMLInputElement
  let next = el.value.trim() || 'transparent'
  if (/^(?:[a-f\d]{3}|[a-f\d]{6}|[a-f\d]{8})$/i.test(next)) next = '#' + next
  if (/^#[a-f0-9]{6}$/i.test(next)) setColour(next, parsed.value?.alpha || 1)
  else if (CSS.supports('background', next)) model.value = next
  el.value = parsed.value?.hex ?? value.value
}
</script>
<template>
  <div class="paint-field" :class="{ compact }">
    <span v-if="!compact" class="control-label">{{ label }}</span>
    <div class="paint-row">
      <div class="paint" :title="label">
        <span class="well"
          ><span :style="{ background: value }" /><input
            type="color"
            :aria-label="label + '取色'"
            :value="parsed?.hex ?? '#14171f'"
            @input="setColour(($event.target as HTMLInputElement).value, parsed?.alpha || 1)"
        /></span>
        <input
          type="text"
          :aria-label="label"
          :title="value"
          :class="{ hex: !!parsed }"
          :value="parsed?.hex ?? value"
          @change="change"
        />
      </div>
      <Num
        v-if="parsed && !compact"
        :label="label + '透明度'"
        prefix=""
        percent
        :min="0"
        :max="1"
        :model-value="Math.round(parsed.alpha * 100) / 100"
        @update:model-value="(v) => setColour(parsed!.hex, v ?? 1)"
      />
    </div>
  </div>
</template>
