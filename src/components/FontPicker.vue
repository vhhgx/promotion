<script setup lang="ts">
import { computed, ref, nextTick, watch } from 'vue'
import { ChevronDown, Search, Check, RefreshCw } from '@lucide/vue'
import InspectorPopup from './InspectorPopup.vue'
import {
  builtins,
  fontLabel,
  localFamilies,
  localName,
  loadFamilies,
  fontState,
  browserFonts,
  requestBrowserFonts,
  type Family,
} from '../fontFamilies'
const props = defineProps<{ modelValue?: string; label: string; placeholder?: string }>()
const emit = defineEmits<{ 'update:modelValue': [value: string] }>()
const open = ref(false),
  query = ref(''),
  filter = ref('全部'),
  list = ref<HTMLDivElement>()
const cursor = ref(-1)
const all = computed(() => [...builtins, ...localFamilies.value])
const name = computed(() => fontLabel(props.modelValue))
const missing = computed(
  () =>
    localName(props.modelValue) &&
    fontState.value === 'ready' &&
    !localFamilies.value.some((f) => f.id === props.modelValue),
)
const normal = (s: string) => s.toLocaleLowerCase().replace(/[\s_-]/g, '')
const choices = computed(() => {
  const q = normal(query.value)
  return all.value.filter((f) => {
    if (
      (filter.value === '本机' && !f.local) ||
      (filter.value === '内置' && f.local) ||
      (filter.value === '中文' && !f.chinese)
    )
      return false
    return !q || normal(f.label + ' ' + f.family).includes(q)
  })
})
watch(
  () => props.modelValue,
  (id) => {
    if (localName(id)) loadFamilies()
  },
  { immediate: true },
)
function show() {
  query.value = ''
  filter.value = localName(props.modelValue) ? '本机' : '全部'
  open.value = true
  cursor.value = -1
  loadFamilies()
  nextTick(() => list.value?.querySelector('[aria-pressed=true]')?.scrollIntoView({ block: 'nearest' }))
}
// 本机字体尚未返回时，保留本次搜索的回车操作。改词、换分类或关窗即取消。
let pendingEnter = false
watch(fontState, (state) => {
  if (pendingEnter && open.value && state === 'ready') pick(choices.value[0])
  pendingEnter = false
})
watch([query, filter, open], () => {
  pendingEnter = false
  cursor.value = -1
  if (list.value) list.value.scrollTop = 0
})
function pick(f?: Family) {
  if (!f) return
  emit('update:modelValue', f.id)
  open.value = false
}
function key(e: KeyboardEvent) {
  if (e.isComposing) return
  if (e.key === 'Enter') {
    e.preventDefault()
    if (!choices.value.length && fontState.value === 'busy' && filter.value !== '内置') pendingEnter = true
    else pick(choices.value[Math.max(0, cursor.value)])
  } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
    e.preventDefault()
    cursor.value = Math.max(
      0,
      Math.min(choices.value.length - 1, cursor.value + (e.key === 'ArrowDown' ? 1 : -1)),
    )
    list.value?.children[cursor.value]?.scrollIntoView({ block: 'nearest' })
  }
}
</script>
<template>
  <button
    class="font-trigger"
    :aria-label="label"
    aria-haspopup="dialog"
    :title="name || placeholder"
    @click="show"
  >
    <span>{{ name || placeholder || '选择字体' }}</span><small v-if="localName(modelValue)">{{
      missing ? '缺失' : '本机'
    }}</small
    ><ChevronDown />
  </button>
  <InspectorPopup v-if="open" title="选择字体" @close="open = false">
    <template #actions
      ><button title="刷新本机字体" @click="loadFamilies(true)" :disabled="fontState === 'busy'">
        <RefreshCw /></button
    ></template>
    <label class="font-search"
      ><Search /><input
        autofocus
        type="search"
        v-model="query"
        aria-label="搜索字体"
        placeholder="搜索中文名或英文名"
        @keydown="key"
    /></label>
    <div class="segments">
      <button
        v-for="tab in ['全部', '中文', '本机', '内置']"
        :key="tab"
        :class="{ active: filter === tab }"
        @click="filter = tab"
      >
        {{ tab }}
      </button>
    </div>
    <div class="font-list scroll" ref="list">
      <button
        v-for="(f, k) in choices"
        :key="f.id"
        :class="{ focused: k === cursor }"
        :aria-pressed="modelValue === f.id"
        :data-font="f.id"
        :title="f.family"
        @click="pick(f)"
      >
        <span>{{ f.label }}</span><Check v-if="modelValue === f.id" />
      </button>
      <p v-if="!choices.length" class="empty">
        {{ fontState === 'busy' ? '正在读取本机字体' : '没有匹配的字体' }}
      </p>
    </div>
    <footer v-if="fontState === 'unavailable'">
      未能读取本机字体。<button v-if="browserFonts" class="link" @click="requestBrowserFonts">
        授权读取浏览器字体</button
      ><button v-else class="link" @click="loadFamilies(true)">重试</button>
    </footer>
    <footer v-else>
      {{
        fontState === 'busy'
          ? '正在读取本机字体'
          : '本机 ' + localFamilies.length + ' 款　·　内置 ' + builtins.length + ' 款'
      }}
    </footer>
  </InspectorPopup>
</template>
<style>
.inspector .font-trigger {
  background: var(--input-bg);
  height: var(--control);
  width: 100%;
  min-width: 0;
  justify-content: space-between;
  padding: 0 9px;
  font-size: 12.5px;
  color: #2a3145;
}
.font-trigger > span,
.font-list button span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.font-trigger small {
  margin-left: auto;
  color: var(--accent);
}
.font-trigger svg {
  height: 14px;
  width: 14px;
}
.font-search {
  display: flex;
  align-items: center;
  background: var(--soft);
  border-radius: 8px;
  margin: 0 15px 10px;
  padding-left: 10px;
  color: #707990;
}
.font-search input[type='search'] {
  background: none;
  border: 0;
  outline: none !important;
}
.font-search:focus-within {
  box-shadow: inset 0 0 0 1px #9e95fb;
}
.font-list {
  padding: 0 9px 10px;
}
.font-list button {
  width: 100%;
  height: 40px;
  display: grid;
  grid-template-columns: minmax(0, 1fr) 16px;
  text-align: left;
  gap: 6px;
  padding: 0 9px;
  content-visibility: auto;
  contain-intrinsic-size: auto 40px;
}
.font-list button[aria-pressed='true'] {
  color: var(--accent);
  background: var(--tint);
}
.font-list .focused {
  outline: 1px solid #ada4ff;
  outline-offset: -1px;
}
</style>
