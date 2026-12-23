<script setup lang="ts">
import { computed, type CSSProperties } from 'vue'
import Layer from './Layer.vue'
import type { Slide } from '../types'
const props = defineProps<{ slide: Slide; page: number; count: number }>()
const gridStyle = computed<CSSProperties | undefined>(() => {
  const g = props.slide.gridPattern
  if (!g?.enabled) return undefined
  const size = Math.max(12, g.size || 40)
  const color = g.color || '#5b668c'
  return {
    position: 'absolute',
    inset: 0,
    pointerEvents: 'none',
    opacity: g.opacity ?? 0.18,
    backgroundImage:
      g.style === 'dots'
        ? `radial-gradient(circle, ${color} 1.8px, transparent 1.9px)`
        : `linear-gradient(${color} 1px, transparent 1px), linear-gradient(90deg, ${color} 1px, transparent 1px)`,
    backgroundSize: `${size}px ${size}px`,
  }
})
</script>
<template>
  <div
    class="scene"
    :style="{
      position: 'relative',
      width: '1200px',
      height: '1600px',
      overflow: 'hidden',
      background: slide.background,
      fontFamily: 'AlibabaPuHuiTi3, sans-serif',
      color: '#14171f',
    }"
  >
    <div v-if="gridStyle" class="scene-grid" :style="gridStyle" />
    <Layer v-for="n in slide.elements" :key="n.id" :n :page :count />
  </div>
</template>
