<script setup lang="ts">
import { computed, ref, watch, nextTick } from 'vue'
import {
  ChevronRight,
  ChevronDown,
  Search,
  Layers,
  Folder,
  FolderOpen,
  Type,
  Code,
  Image,
  Square,
  Minus,
  Eye,
  EyeOff,
  Lock,
  LockOpen,
  ChevronsDownUp,
  ChevronsUpDown,
  Copy,
  Trash2,
  Group,
  Ungroup,
  BookmarkPlus,
  X,
  ArrowUp,
  ArrowDown,
  LayoutGrid,
} from '@lucide/vue'
import {
  slide,
  all,
  item,
  selected,
  selection,
  choose,
  group,
  ungroup,
  remove,
  paste,
  reorder,
  chain,
  drawer,
  compact,
  library,
} from '../store'
import { savePage } from '../localTemplates'
import type { Item } from '../types'
const filter = ref(''),
  finding = ref(false),
  search = ref<HTMLInputElement>()
const opened = ref(new Set<string>())
const cls = (n: Item) =>
  n.type === 'group'
    ? opened.value.has(n.id)
      ? FolderOpen
      : Folder
    : n.type === 'text'
      ? Type
      : n.type === 'image'
        ? Image
        : n.type === 'code'
          ? Code
          : n.kind === 'line'
            ? Minus
            : Square
const folders = computed(() => all.value.filter((i) => i.children?.length))
function toggle(id: string) {
  if (opened.value.has(id)) opened.value.delete(id)
  else opened.value.add(id)
}
function label(i: Item) {
  if (i.displayName) return i.displayName
  return i.type === 'text' && i.text && !i.autoPage ? i.text.split('\n')[0] : i.name
}
function rows(list: Item[], depth = 0): { i: Item; depth: number }[] {
  return (depth ? list : list.slice().reverse()).flatMap((i) => {
    const nested = i.children && (opened.value.has(i.id) || filter.value) ? rows(i.children, depth + 1) : []
    const match =
      !filter.value || (i.name + label(i) + (i.text || '')).toLowerCase().includes(filter.value.toLowerCase())
    return nested.length || match ? [{ i, depth }, ...nested] : []
  })
}
const tree = computed(() => rows(slide.value.elements))
watch(
  slide,
  () => {
    opened.value = new Set(
      slide.value.elements
        .filter((n) => n.kind === 'card')
        .slice(0, 1)
        .map((n) => n.id),
    )
    filter.value = ''
    finding.value = false
  },
  { immediate: true },
)
watch(
  selected,
  () => {
    for (const p of chain.value) if (p.children?.length) opened.value.add(p.id)
    nextTick(() => document.querySelector('.tree .picked')?.scrollIntoView({ block: 'nearest' }))
  },
  { immediate: true },
)
function click(n: Item, e: MouseEvent) {
  choose(n, e.shiftKey)
  if (compact.value) drawer.value = '属性'
}
function toggleSearch() {
  finding.value = !finding.value
  filter.value = ''
  nextTick(() => search.value?.focus())
}
</script>
<template>
  <aside class="left surface" :class="{ shown: drawer === '图层' }">
    <div class="launch-wrap">
      <button
        class="launch"
        @click="
          () => {
            library = true
            drawer = ''
          }
        "
      >
        <span class="launch-icon"><LayoutGrid /></span><strong>模板中心</strong><ChevronRight />
      </button>
    </div>
    <div class="treeheading">
      <Layers /><b>图层</b><span class="grow"></span>
      <button title="搜索图层" @click="toggleSearch"><Search v-if="!finding" /><X v-else /></button>
      <button
        :title="opened.size ? '全部折叠' : '全部展开'"
        @click="opened = opened.size ? new Set() : new Set(folders.map((m) => m.id))"
      >
        <ChevronsDownUp v-if="opened.size" /><ChevronsUpDown v-else />
      </button>
      <button v-if="compact" @click="drawer = ''"><X /></button>
    </div>
    <div v-if="finding" class="query">
      <input type="text" ref="search" v-model="filter" placeholder="搜索图层名称或文字" />
    </div>
    <div class="tree scroll">
      <div
        v-for="{ i, depth } in tree"
        :key="i.id"
        class="tr"
        :class="{
          picked: selected.includes(i.id),
          children: depth,
          ancestor: chain.includes(i),
          dim: i.hidden,
        }"
        :style="{ '--depth': depth }"
      >
        <i class="stem" v-for="j of depth" :style="{ left: 12 + (j - 1) * 20 + 'px' }" />
        <button
          v-if="i.children"
          class="fold"
          :title="opened.has(i.id) ? '折叠' : '展开'"
          @click="toggle(i.id)"
        >
          <ChevronDown v-if="opened.has(i.id)" /><ChevronRight v-else />
        </button>
        <span class="fold" v-else />
        <button
          class="pick"
          @click="click(i, $event)"
          :title="(i.displayName || i.name) + ' · ' + (i.text || label(i))"
        >
          <component :is="cls(i)" /><span>{{ label(i) }}</span>
        </button>
        <button
          :title="i.locked ? '解锁' : '锁定'"
          class="l-action"
          :class="{ always: i.locked }"
          @click="i.locked = !i.locked"
        >
          <Lock v-if="i.locked" /><LockOpen v-else />
        </button>
        <button
          :title="i.hidden ? '显示' : '隐藏'"
          class="l-action"
          :class="{ always: i.hidden }"
          @click="i.hidden = !i.hidden"
        >
          <EyeOff v-if="i.hidden" /><Eye v-else />
        </button>
      </div>
      <div class="empty" v-if="!tree.length">
        {{ filter ? '没有匹配的图层' : '在顶部添加文字、图片或形状' }}
      </div>
    </div>
    <div class="layer-actions">
      <button title="上移一层" :disabled="!selection.length" @click="reorder(1)"><ArrowUp /></button
      ><button title="下移一层" :disabled="!selection.length" @click="reorder(-1)"><ArrowDown /></button>
      <button v-if="item?.children" title="散组" @click="ungroup"><Ungroup /></button
      ><button v-else title="按住 Shift 多选成组" :disabled="selection.length < 2" @click="group">
        <Group />
      </button>
      <button title="创建副本" :disabled="!selection.length" @click="paste(true)"><Copy /></button>
      <button title="删除图层" :disabled="!selection.length" @click="remove"><Trash2 /></button>
    </div>
    <button class="save-tpl" @click="savePage"><BookmarkPlus />将本页存为模板</button>
  </aside>
</template>
