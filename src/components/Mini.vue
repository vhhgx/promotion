<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import Scene from './Scene.vue'
import type { Slide } from '../types'
const props = defineProps<{ slide: Slide; page: number; count: number; lazy?: boolean }>()
const ready = ref(!props.lazy)
let proximity: IntersectionObserver | undefined
const el = ref<HTMLElement>(),
  scale = ref(0)
const observer = new ResizeObserver((entries) => (scale.value = entries[0].contentRect.width / 1200))
onMounted(() => {
  const node = el.value!
  observer.observe(node)
  if (ready.value) return
  proximity = new IntersectionObserver(
    ([entry]) => {
      if (!entry.isIntersecting) return
      ready.value = true
      proximity?.disconnect()
    },
    { root: node.closest('.scroll'), rootMargin: '400px 0px' },
  )
  proximity.observe(node)
})
onUnmounted(() => {
  observer.disconnect()
  proximity?.disconnect()
})
</script>
<template>
  <div ref="el" class="mini">
    <Scene
      v-if="ready"
      :slide
      :page
      :count
      :style="{ transform: 'scale(' + scale + ')', transformOrigin: 'top left', pointerEvents: 'none' }"
    />
  </div>
</template>
