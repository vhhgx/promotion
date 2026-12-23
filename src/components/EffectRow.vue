<script setup lang="ts">
import { ref, watch } from 'vue'
import { Plus, Minus, ChevronDown, ChevronRight } from '@lucide/vue'
const props = defineProps<{ title: string; active: boolean; value?: string }>()
const emit = defineEmits<{ toggle: [enabled: boolean] }>()
const open = ref(props.active)
watch(
  () => props.active,
  (active) => {
    if (active) open.value = true
  },
)
function toggle() {
  open.value = !props.active
  emit('toggle', !props.active)
}
</script>
<template>
  <div class="section effect">
    <div class="heading">
      <button class="effect-title" :aria-expanded="open" @click="open = !open">
        <component :is="open ? ChevronDown : ChevronRight" />{{ title }}
      </button>
      <span class="grow" /><span class="context" v-if="active && !open">{{ value || '已启用' }}</span>
      <button class="effect-toggle" :title="(active ? '移除' : '添加') + title" @click="toggle">
        <Minus v-if="active" /><Plus v-else />
      </button>
    </div>
    <slot v-if="open" />
  </div>
</template>
