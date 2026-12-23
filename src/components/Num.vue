<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import { startDrag, endDrag } from '../store'
const model = defineModel<number>()
const props = defineProps<{
  label: string
  prefix?: string
  unit?: string
  min?: number
  max?: number
  step?: number
  fallback?: number
  auto?: boolean
  percent?: boolean
  readonly?: boolean
}>()
const input = ref<HTMLInputElement>()
const factor = computed(() => (props.percent ? 100 : 1))
const step = computed(() => (props.step ?? (props.percent ? 0.01 : 1)) * factor.value)
const value = computed(() => +((model.value ?? props.fallback ?? 0) * factor.value).toFixed(2))
const display = computed(() => (props.auto && !model.value ? '' : value.value))
const suffix = computed(() => (props.percent ? '%' : props.auto && !model.value ? '' : props.unit))
function commit(v: number) {
  if (props.readonly || !Number.isFinite(v)) return
  const next = Math.min(props.max ?? 1e5, Math.max(props.min ?? -1e5, v / factor.value))
  model.value = +next.toFixed(5)
}
function change(e: Event) {
  const el = e.target as HTMLInputElement
  if (el.value === '') {
    if (props.auto) model.value = 0
  } else commit(el.valueAsNumber)
  el.value = String(display.value)
}
function wheel(e: WheelEvent) {
  if (props.readonly || document.activeElement !== input.value || !e.deltaY) return
  e.preventDefault()
  commit((input.value.valueAsNumber || 0) - Math.sign(e.deltaY) * step.value * (e.shiftKey ? 10 : 1))
}
let drag: { id: number; x: number; start: number; active: boolean } | undefined
function down(e: PointerEvent) {
  if (props.readonly || e.button !== 0) return
  e.preventDefault()
  if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
  ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
  drag = { id: e.pointerId, x: e.clientX, start: value.value, active: false }
}
function move(e: PointerEvent) {
  if (!drag || drag.id !== e.pointerId) return
  const delta = e.clientX - drag.x
  if (!drag.active) {
    if (Math.abs(delta) < 3) return
    drag.active = true
    startDrag()
  }
  commit(drag.start + Math.trunc(delta / 2) * step.value * (e.shiftKey ? 10 : 1))
}
function finish() {
  if (drag?.active) endDrag()
  drag = undefined
}
onBeforeUnmount(finish)
</script>
<template>
  <label
    class="measure"
    :class="{ fixed: readonly }"
    :title="readonly ? '实际文字宽度，由文字和排版决定' : label + ' · 拖动标签或聚焦后滚轮调节'"
  >
    <span class="measure-key" @pointerdown="down" @pointermove="move" @lostpointercapture="finish"
      ><slot>{{ prefix ?? label }}</slot></span
    >
    <input
      ref="input"
      type="number"
      :aria-label="label"
      :value="display"
      :readonly
      :min="min === undefined ? undefined : min * factor"
      :max="max === undefined ? undefined : max * factor"
      :step
      :placeholder="auto ? '自动' : ''"
      @change="change"
      @wheel="wheel"
      @keydown.enter="input?.blur()"
      @keydown.esc.stop="
        () => {
          if (input) {
            input.value = String(display)
            input.blur()
          }
        }
      "
    />
    <span v-if="suffix" class="unit">{{ suffix }}</span>
  </label>
</template>
