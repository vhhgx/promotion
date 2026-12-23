<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { Check, ChevronDown, SlidersHorizontal } from '@lucide/vue'
import { BG_PRESETS } from '../templates'
import { applyBackground, backgroundPreview, syncTextColors } from '../store'
const props = defineProps<{ bg: string; mode: string; kind: string }>()
const emit = defineEmits<{ edit: []; presets: [] }>()
const expanded = ref(false),
  category = ref('全部')
const groups = [
  {
    name: '柔和',
    ids: ['tidal', 'sunset', 'sky-blue', 'prism', 'tt-sky', 'peach-cream', 'yesheng', 'silver'],
  },
  { name: '深色', ids: ['dusk', 'keynote', 'aurora', 'obsidian-gold', 'forest', 'split-bw'] },
  { name: '纸感', ids: ['ivory', 'hermes', 'retro-mac', 'swiss', 'pure-white'] },
]
const featured = BG_PRESETS.filter((p) => ['tidal', 'sunset', 'dusk'].includes(p.id))
const choices = computed(() => {
  if (!expanded.value) return featured
  const group = groups.find((g) => g.name === category.value)
  return group ? BG_PRESETS.filter((p) => group.ids.includes(p.id)) : BG_PRESETS
})
const shown = computed(() => backgroundPreview.value?.css ?? props.bg)
const selected = computed(() => BG_PRESETS.find((p) => p.css === shown.value))
const previewInk = computed(() => selected.value?.lowerPalette ?? selected.value?.palette)
function miniature(css: string) {
  return css.replace(/([\d.]+)px ([\d.]+)px at/g, (_, x, y) => x / 12 + '% ' + y / 16 + '% at')
}
function clear() {
  backgroundPreview.value = undefined
}
function close() {
  clear()
  category.value = '全部'
  expanded.value = false
}
function edit() {
  if (props.kind === '自定义') {
    emit('presets')
    expanded.value = true
  } else emit('edit')
}
watch(category, clear)
watch(
  () => props.mode,
  (mode) => {
    if (mode !== '预设') close()
  },
)
onBeforeUnmount(clear)
</script>
<template>
  <h4>画布背景</h4>
  <button class="bg-preview" :style="{ background: miniature(shown) }" title="编辑当前背景" @click="edit">
    <span v-if="selected && previewInk" :style="{ color: previewInk.title }">
      <i :style="{ background: previewInk.accent }" />{{ selected.name }}
    </span>
    <span v-else class="custom-name">{{ kind }}</span>
    <SlidersHorizontal />
  </button>
  <slot />
  <div v-if="mode === '预设'" class="bg-presets" @keydown.esc.stop="close">
    <div class="bg-tools">
      <label class="check" title="应用预设时同步调整标题、正文和强调色">
        <input type="checkbox" v-model="syncTextColors" />同步文字配色
      </label>
      <button
        class="browse-bg"
        :aria-expanded="expanded"
        aria-controls="bg-grid"
        @click="expanded ? close() : (expanded = true)"
      >
        {{ expanded ? '收起预设' : '全部预设 ' + BG_PRESETS.length }}<ChevronDown />
      </button>
    </div>
    <div v-if="expanded" class="bg-filters">
      <button
        v-for="t in ['全部', ...groups.map((g) => g.name)]"
        :key="t"
        :aria-pressed="category === t"
        @click="category = t"
      >
        {{ t }}
      </button>
    </div>
    <div id="bg-grid" class="bg-choices" :class="{ 'bg-catalog': expanded }">
      <button
        v-for="p in choices"
        :key="p.id"
        :aria-pressed="bg === p.css"
        @pointermove="
          (e) => {
            if (e.pointerType === 'mouse') backgroundPreview = p
          }
        "
        @pointerleave="clear"
        @click="applyBackground(p)"
      >
        <span class="bg-sample" :style="{ background: miniature(p.css) }">
          <Check v-if="bg === p.css" /> </span
        >{{ p.name }}
      </button>
    </div>
  </div>
</template>
<style>
.bg-tools,
.bg-filters {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 8px;
}
.inspector .bg-tools .check {
  margin: 0;
}
.bg-tools .browse-bg {
  padding: 0 2px 0 6px;
  min-height: 26px;
  font-size: 12px;
  color: var(--accent);
  gap: 3px;
}
.browse-bg svg.lucide {
  width: 14px;
}
.browse-bg[aria-expanded='true'] svg {
  transform: rotate(180deg);
}
.bg-filters button {
  font-size: 12px;
  color: var(--faint);
  min-height: 25px;
  padding: 0 11px;
}
.bg-filters button[aria-pressed='true'] {
  color: var(--accent);
  background: var(--tint);
}
.inspector .bg-preview {
  position: relative;
  height: 96px;
  width: 100%;
  padding: 10px;
  border-radius: 10px;
  margin-top: 9px;
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  box-shadow: inset 0 0 0 1px #202d4912;
}
.bg-preview svg.lucide {
  background: #ffffffed;
  backdrop-filter: blur(7px);
  box-shadow: 0 1px 4px #16213a10;
  color: var(--ink);
  border-radius: 6px;
}
.bg-preview span {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 2px 5px;
  font-size: 15px;
  font-weight: 700;
}
.bg-preview span i {
  width: 4px;
  height: 14px;
  border-radius: 2px;
}
.bg-preview .custom-name {
  background: white;
  color: var(--ink);
  border-radius: 5px;
  font-size: 12px;
}
.bg-preview svg.lucide {
  width: 26px;
  height: 26px;
  padding: 6px;
}
.bg-preview:hover svg.lucide {
  color: var(--accent);
}
.bg-choices {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px 10px;
}
.inspector .bg-choices {
  margin-top: 10px;
}
.bg-choices button {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 7px;
  padding: 0;
  font-size: 12px;
  color: #505a70;
  white-space: nowrap;
}
.bg-choices .bg-sample {
  position: relative;
  display: block;
  width: 100%;
  aspect-ratio: 1.12;
  border-radius: 9px;
  box-shadow: inset 0 0 0 1px #1f2b4110;
}
.bg-choices button[aria-pressed='true'] {
  color: var(--accent);
  font-weight: 600;
}
.bg-choices .bg-sample svg {
  color: white;
  position: absolute;
  right: 6px;
  top: 6px;
  background: var(--accent);
  padding: 3px;
  border-radius: 50%;
}
.bg-choices button:hover:not(:disabled) {
  background: none;
}
.bg-choices button:is(:hover, :focus-visible, [aria-pressed='true']) .bg-sample {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}
</style>
