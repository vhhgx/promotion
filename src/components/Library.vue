<script setup lang="ts">
import { ref, computed, shallowRef, onMounted, nextTick, watch } from 'vue'
import {
  Heart,
  Check,
  ChevronLeft,
  ChevronRight,
  X,
  Plus,
  ArrowLeft,
  Search,
  LayoutGrid,
  Trash2,
} from '@lucide/vue'
import { doc, index, slides, slide, go, toast, library, libraryIntent, addPage } from '../store'
import { sets, singles, recolor, type TemplateEntry } from '../catalog'
import { purposes } from '../singlePages'
import { mine, favorites, heart, drop } from '../localTemplates'
import { fitTransferredText } from '../fit'
import { clone, keepContent, fresh } from '../model'
import { uid } from '../templates'
import type { Slide } from '../types'
import Mini from './Mini.vue'
const tab = ref(libraryIntent.value === 'add' ? '单页模板' : '成套模板'),
  q = ref(''),
  type = ref('全部'),
  candidate = shallowRef<TemplateEntry>(),
  page = ref(0),
  style = ref<'full' | 'theme' | 'layout'>('full')
const tabs = ['成套模板', '单页模板', '我的收藏', '我的模板']
const isSet = computed(() => (candidate.value?.slides.length || 0) > 1)
const filters = ['全部', '封面', '内页', ...purposes]
const filtered = computed(() => {
  const list =
    tab.value === tabs[0]
      ? sets
      : tab.value === tabs[1]
        ? singles
        : tab.value === tabs[2]
          ? [...sets, ...singles, ...mine.value].filter((t) => favorites.value.includes(t.id))
          : mine.value
  const terms = q.value.trim().toLowerCase().split(/\s+/)
  return list.filter((s) => {
    if (type.value !== '全部' && s.kind !== type.value && s.purpose !== type.value) return false
    const keywords = [s.name, s.kind, s.purpose, s.source].join(' ').toLowerCase()
    return terms.every((t) => keywords.includes(t))
  })
})

const dialog = ref<HTMLDialogElement>(),
  grid = ref<HTMLElement>()
const cursors = ref<Record<string, number>>({})
const current = (s: TemplateEntry) => cursors.value[s.id] ?? 0
let savedScroll = 0
function pick(s: TemplateEntry) {
  savedScroll = grid.value?.scrollTop || 0
  page.value = current(s)
  style.value = 'full'
  candidate.value = s
  nextTick(() => dialog.value?.querySelector<HTMLButtonElement>('.back')?.focus())
}
function insertBlankPage() {
  addPage(false)
  library.value = false
  toast('已插入空白页')
}
function back() {
  if (!candidate.value) {
    library.value = false
    return
  }
  if (style.value === 'full') cursors.value[candidate.value.id] = page.value
  const id = candidate.value.id
  candidate.value = undefined
  nextTick(() => {
    if (grid.value) {
      grid.value.scrollTop = savedScroll
      grid.value
        .querySelector<HTMLButtonElement>('[data-entry="' + CSS.escape(id) + '"]')
        ?.focus({ preventScroll: true })
    }
  })
}
const sample = shallowRef<Slide[]>([])
function computeSample(): Slide[] {
  const entry = candidate.value
  if (!entry) return []
  const src = entry.slides
  if (style.value === 'full') return src
  if (style.value === 'layout') {
    const next = keepContent(slide.value, clone(src[0]))
    fitTransferredText(next, src[0])
    return [next]
  }
  const source = isSet.value ? slides.value : [slide.value]
  return source.map((s, i) => recolor(s, src[i % src.length], entry.id))
}
watch(
  [candidate, style],
  () => {
    sample.value = computeSample()
  },
  { immediate: true, flush: 'sync' },
)
const armedDropId = ref('')
let armedDropTimer = 0
function handleDrop(s: TemplateEntry) {
  if (armedDropId.value !== s.id) {
    armedDropId.value = s.id
    clearTimeout(armedDropTimer)
    armedDropTimer = window.setTimeout(() => {
      if (armedDropId.value === s.id) armedDropId.value = ''
    }, 3200)
    return
  }
  armedDropId.value = ''
  clearTimeout(armedDropTimer)
  drop(s)
}
function switchStyle(mode: typeof style.value) {
  style.value = mode
  page.value = Math.min(page.value, Math.max(0, sample.value.length - 1))
}
function apply(where: 'set' | 'current' | 'add') {
  const entry = candidate.value!
  function duplicate(s: Slide) {
    return { ...clone(s), id: uid('page'), elements: fresh(s.elements), stash: s.stash ? fresh(s.stash) : undefined }
  }
  let target = index.value
  if (where === 'set') {
    doc.value.slides = style.value === 'theme' ? sample.value.map((s) => clone(s)) : sample.value.map(duplicate)
    target = page.value
  } else if (where === 'add') {
    target++
    slides.value.splice(target, 0, duplicate(sample.value[page.value]))
  } else {
    const next = sample.value[page.value]
    slides.value[target] = style.value === 'full' ? duplicate(next) : clone(next)
  }
  go(target)
  library.value = false
  toast(
    slide.value.stash?.length
      ? '版式已更新，未匹配的内容在画布属性的暂存区'
      : '已应用「' + entry.name + '」，可撤销',
  )
}
function key(e: KeyboardEvent) {
  if (!candidate.value) return
  if (e.key === 'ArrowRight') page.value = Math.min(sample.value.length - 1, page.value + 1)
  if (e.key === 'ArrowLeft') page.value = Math.max(0, page.value - 1)
}
watch(page, () =>
  nextTick(() =>
    dialog.value?.querySelector('.try-thumbs .on')?.scrollIntoView({ block: 'nearest', inline: 'nearest' }),
  ),
)
onMounted(() => dialog.value?.showModal())
</script>
<template>
  <dialog
    class="shade"
    ref="dialog"
    @cancel.prevent="back"
    @keydown="key"
    @click.self="library = false"
    aria-label="模板中心"
  >
    <section class="catalog">
      <div class="cat-head">
        <button v-if="candidate" @click="back" class="back"><ArrowLeft />返回模板中心</button>
        <template v-else
          ><LayoutGrid />
          <h2>模板中心</h2></template
        >
        <div class="grow" />
        <button v-if="!candidate" class="line-btn blank-page-btn" @click="insertBlankPage">
          <Plus />新建空白页
        </button>
        <label v-if="!candidate" class="search"
          ><Search /><input
            type="search"
            aria-label="搜索模板或用途"
            :placeholder="tab === '单页模板' ? '名称、用途、系列' : '搜索模板'"
            v-model="q"
        /></label>
        <button class="xbtn" @click="library = false" aria-label="关闭模板中心"><X /></button>
      </div>
      <template v-if="!candidate">
        <div class="tablist">
          <button
            v-for="t in tabs"
            :class="{ on: tab === t }"
            @click="
              () => {
                tab = t
                q = ''
                type = '全部'
              }
            "
          >
            {{ t }}
          </button>
          <span class="grow" /><small
            >{{ filtered.length }} {{ tab === '成套模板' ? '套' : tab === '单页模板' ? '张' : '项' }}</small
          >
        </div>
        <div v-if="tab === '单页模板'" class="filterlist" role="group" aria-label="按页面用途筛选">
          <button
            v-for="k in filters"
            :key="k"
            :aria-pressed="type === k"
            :class="{ on: type === k }"
            @click="type = k"
          >
            {{ k }}
          </button>
        </div>
        <div :key="tab + type" class="scroll cat-content" ref="grid">
          <div v-if="!filtered.length" class="empty">
            {{
              q
                ? '没有匹配的模板'
                : tab === '我的收藏'
                  ? '点模板右上角的爱心，即可在这里找到它。'
                  : tab === '我的模板'
                    ? '在图层面板底部可以将当前页存为模板。'
                    : '没有匹配的模板'
            }}
          </div>
          <div class="cat-grid" :class="{ singles: tab !== '成套模板' }">
            <article v-for="s in filtered" :key="s.id">
              <button
                class="shelf"
                :data-entry="s.id"
                :aria-label="'预览 ' + (s.source || '') + s.name + ' 第 ' + (current(s) + 1) + ' 页'"
                @click="pick(s)"
              >
                <Mini
                  :lazy="tab === '单页模板'"
                  :slide="s.slides[current(s)]"
                  :page="s.slides.length > 1 ? current(s) + 1 : index + 1"
                  :count="s.slides.length > 1 ? s.slides.length : slides.length"
                />
              </button>
              <div v-if="s.slides.length > 1" class="page-strip" role="group" :aria-label="s.name + '页面'">
                <button
                  v-for="(p, j) in s.slides"
                  :key="p.id"
                  :title="j + 1 + ' · ' + p.name"
                  :aria-label="'第 ' + (j + 1) + ' 页 ' + p.name"
                  :aria-pressed="current(s) === j"
                  @pointerenter="
                    (e) => {
                      if (e.pointerType === 'mouse') cursors[s.id] = j
                    }
                  "
                  @click="cursors[s.id] = j"
                  @focus="cursors[s.id] = j"
                >
                  <Mini :slide="p" :page="j + 1" :count="s.slides.length" />
                </button>
              </div>
              <button
                class="fav"
                :aria-pressed="favorites.includes(s.id)"
                :class="{ red: favorites.includes(s.id) }"
                title="收藏或取消收藏"
                @click="heart(s.id)"
              >
                <Heart :fill="favorites.includes(s.id) ? 'currentColor' : 'none'" />
              </button>
              <div class="cat-title">
                <button @click="pick(s)" :title="s.source ? s.source + ' · ' + s.name : s.name">
                  {{ s.name }}</button><button
                  v-if="s.kind === '我的模板'"
                  class="danger"
                  :class="{ armed: armedDropId === s.id }"
                  @click="handleDrop(s)"
                  :title="armedDropId === s.id ? '再次点击确认删除' : '删除本地模板'"
                >
                  <Trash2 /><template v-if="armedDropId === s.id">确认</template></button
                ><span v-else>{{
                  s.slides.length > 1 ? current(s) + 1 + ' / ' + s.slides.length : s.purpose || s.kind
                }}</span>
              </div>
              <small v-if="s.slides.length > 1">{{ s.kind }} · {{ s.slides[current(s)].name }}</small>
            </article>
          </div>
        </div>
      </template>
      <div v-else class="try">
        <div class="stage-test">
          <button v-if="isSet" title="上一页" :disabled="page === 0" @click="page--"><ChevronLeft /></button>
          <Mini
            :slide="sample[page]"
            :page="isSet ? page + 1 : index + 1"
            :count="isSet ? sample.length : slides.length"
          />
          <button v-if="isSet" title="下一页" :disabled="page === sample.length - 1" @click="page++">
            <ChevronRight />
          </button>
        </div>
        <div class="try-info">
          <div class="try-options scroll">
            <div class="title">
              <h2>{{ candidate.name }}</h2>
              <button
                title="收藏或取消收藏"
                :aria-pressed="favorites.includes(candidate.id)"
                :class="{ red: favorites.includes(candidate.id) }"
                @click="heart(candidate.id)"
              >
                <Heart :fill="favorites.includes(candidate.id) ? 'currentColor' : 'none'" />
              </button>
            </div>
            <small
              >{{
                [candidate.source, candidate.purpose || candidate.kind].filter(Boolean).join(' · ')
              }}　·　{{ sample.length }} 页　·　1200 × 1600</small
            >
            <h4>预览方式</h4>
            <button class="opt" :class="{ on: style === 'full' }" @click="switchStyle('full')">
              <div>完整模板<small>使用模板原有的版式、文案和图片</small></div>
              <Check v-if="style === 'full'" />
            </button>
            <button class="opt" :class="{ on: style === 'theme' }" @click="switchStyle('theme')">
              <div>只换风格<small>保留我的布局和内容，只调整配色与字体</small></div>
              <Check v-if="style === 'theme'" />
            </button>
            <button
              v-if="!isSet"
              class="opt"
              :class="{ on: style === 'layout' }"
              @click="switchStyle('layout')"
            >
              <div>只换版式<small>匹配当前页文案和图片，未匹配的内容暂存</small></div>
              <Check v-if="style === 'layout'" />
            </button>
            <template v-if="isSet"
              ><h4>预览页面 · {{ page + 1 }} / {{ sample.length }}</h4>
              <div class="try-thumbs">
                <button
                  v-for="(s, j) in sample"
                  @click="page = j"
                  :class="{ on: page === j }"
                  :title="s.name"
                >
                  <Mini :slide="s" :page="j + 1" :count="sample.length" />
                </button>
              </div>
            </template>
          </div>
          <div class="apply-actions">
            <template v-if="libraryIntent === 'add'">
              <button class="primary" @click="apply('add')">
                <Plus />{{ isSet ? '插入此预览页' : '作为新页插入' }}
              </button>
              <button class="secondary" @click="apply(isSet ? 'set' : 'current')">
                {{
                  isSet
                    ? style === 'theme'
                      ? '整套使用此风格'
                      : '替换整套 · ' + sample.length + ' 页'
                    : '替换当前页'
                }}
              </button>
            </template>
            <template v-else>
              <button class="primary" @click="apply(isSet ? 'set' : 'current')">
                {{
                  isSet
                    ? style === 'theme'
                      ? '整套使用此风格'
                      : '替换整套 · ' + sample.length + ' 页'
                    : '替换当前页'
                }}
              </button>
              <button class="secondary" @click="apply('add')">
                <Plus />{{ isSet ? '仅插入预览页' : '作为新页插入' }}
              </button>
            </template>
          </div>
        </div>
      </div>
    </section>
  </dialog>
</template>
