<script setup lang="ts">
import Layer from './Layer.vue'
import type { Slide } from '../types'
defineProps<{ slide: Slide; page: number; count: number }>()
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
    <Layer v-for="n in slide.elements" :key="n.id" :n :page :count />
  </div>
</template>
