<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { Search, X } from '@lucide/vue'
import { iconPicker, iconTarget, useIcon } from '../store'
import { BUILTIN_ICONS, LUCIDE_CATEGORIES, LUCIDE_ICONS } from '../lucideIcons'

const dialog = ref<HTMLDialogElement>()
const query = ref('')
const category = ref<string>('全部')

const tabs = ['全部', ...LUCIDE_CATEGORIES, '内置']

const filteredLucide = computed(() => {
  if (category.value === '内置') return []
  const q = query.value.trim().toLowerCase()
  return LUCIDE_ICONS.filter((entry) => {
    if (category.value !== '全部' && entry.category !== category.value) return false
    if (!q) return true
    return (entry.label + ' ' + entry.name + ' ' + entry.keywords + ' ' + entry.category)
      .toLowerCase()
      .includes(q)
  })
})

const filteredBuiltin = computed(() => {
  if (category.value !== '全部' && category.value !== '内置') return []
  const q = query.value.trim().toLowerCase()
  return BUILTIN_ICONS.filter((b) => !q || (b.label + ' ' + b.id).toLowerCase().includes(q))
})

function close() {
  iconPicker.value = false
}

onMounted(() => dialog.value?.showModal())
</script>
<template>
  <dialog
    ref="dialog"
    class="icon-picker"
    aria-label="Lucide 图标库"
    @cancel="close"
    @click.self="close"
  >
    <div class="icon-body">
      <div class="panel-head">
        <strong>{{ iconTarget ? '更换图标' : '插入 Lucide 图标' }}</strong>
        <span class="context">{{ LUCIDE_ICONS.length }} 款矢量图标</span>
        <span class="grow" />
        <button title="关闭" @click="close"><X /></button>
      </div>
      <div class="icon-controls">
        <label class="icon-search">
          <Search />
          <input
            v-model="query"
            autofocus
            type="search"
            aria-label="搜索图标"
            placeholder="搜索中文或英文名，如：火箭 / mail / ai / 勾"
          />
        </label>
        <div class="icon-tabs">
          <button
            v-for="t in tabs"
            :key="t"
            :class="{ active: category === t }"
            @click="category = t"
          >
            {{ t }}
          </button>
        </div>
      </div>
      <div class="icon-grid scroll">
        <button
          v-for="entry in filteredLucide"
          :key="entry.id"
          class="icon-tile"
          :class="{ active: iconTarget?.icon === entry.id }"
          :title="entry.label + ' (' + entry.name + ')'"
          :data-icon="entry.id"
          @click="useIcon(entry.id, entry.label)"
        >
          <component :is="entry.component" :size="26" :stroke-width="1.85" />
          <span>{{ entry.label }}</span>
        </button>
        <button
          v-for="b in filteredBuiltin"
          :key="b.id"
          class="icon-tile builtin"
          :class="{ active: iconTarget?.icon === b.id }"
          :title="b.label"
          :data-icon="b.id"
          @click="useIcon(b.id, b.label)"
        >
          <svg
            width="26"
            height="26"
            viewBox="0 0 64 64"
            fill="none"
            stroke="currentColor"
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="4"
          >
            <path v-if="b.id === 'cursor'" d="M14 8L50 32L33 36L24 53Z" fill="currentColor" />
            <path v-else-if="b.id === 'check'" d="M17 32L27 42L48 21" stroke-width="6" />
            <path v-else-if="b.id === 'rays'" d="M10 42L22 10M25 50L47 25M39 56L59 48" stroke-width="6" />
            <g v-else stroke-width="3.5">
              <rect x="7" y="15" width="50" height="36" rx="6" />
              <path d="M9 19L32 36L55 19" />
            </g>
          </svg>
          <span>{{ b.label }}</span>
        </button>
        <p v-if="!filteredLucide.length && !filteredBuiltin.length" class="empty">没有匹配的图标</p>
      </div>
    </div>
  </dialog>
</template>
