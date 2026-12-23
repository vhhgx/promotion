<script setup lang="ts">
import { watch, ref, nextTick, onMounted, onUnmounted } from 'vue'
import {
  Plus,
  Copy,
  Trash2,
  ChevronLeft,
  ChevronRight,
  PanelBottomClose,
  PanelBottomOpen,
  Pencil,
  ArrowLeftToLine,
  BookmarkPlus,
} from '@lucide/vue'
import {
  slides,
  slide,
  index,
  go,
  addPage,
  removePage,
  movePage,
  renamePage,
  menu,
  openLibrary,
} from '../store'
import { savePage } from '../localTemplates'
import Mini from './Mini.vue'

interface PageMenu {
  index: number
  x: number
  y: number
  confirmDelete: boolean
}
interface DragState {
  from: number
  slot: number
  x: number
  y: number
  offsetX: number
  offsetY: number
}

const collapsed = ref(false)
const reelEl = ref<HTMLElement>()
const menuEl = ref<HTMLElement>()
const renameInput = ref<HTMLInputElement | HTMLInputElement[]>()

const pageMenu = ref<PageMenu>()
const renamingId = ref('')
const renameDraft = ref('')
const drag = ref<DragState>()
let suppressClick = false
let cleanupDrag: (() => void) | undefined

watch(
  [index, collapsed],
  () =>
    nextTick(() =>
      document.querySelector('.film .now')?.scrollIntoView({ block: 'nearest', inline: 'nearest' }),
    ),
  { immediate: true },
)

watch(menu, (value) => {
  if (value) pageMenu.value = undefined
})

function closeMenu() {
  pageMenu.value = undefined
}

function openMenu(e: MouseEvent, i: number) {
  if (drag.value) return
  menu.value = undefined
  pageMenu.value = { index: i, x: e.clientX, y: e.clientY, confirmDelete: false }
  nextTick(() => {
    const el = menuEl.value
    if (!el || !pageMenu.value) return
    const r = el.getBoundingClientRect()
    const x = Math.min(window.innerWidth - r.width - 8, Math.max(8, e.clientX))
    const y =
      e.clientY + r.height + 8 > window.innerHeight
        ? Math.max(8, e.clientY - r.height)
        : Math.max(8, e.clientY)
    pageMenu.value = { index: i, x, y, confirmDelete: false }
  })
}

function startRename(i: number) {
  const target = slides.value[i]
  if (!target) return
  closeMenu()
  renamingId.value = target.id
  renameDraft.value = target.name
  nextTick(() => {
    const el = Array.isArray(renameInput.value) ? renameInput.value[0] : renameInput.value
    el?.focus()
    el?.select()
  })
}

function commitRename() {
  if (!renamingId.value) return
  const i = slides.value.findIndex((s) => s.id === renamingId.value)
  renamingId.value = ''
  if (i >= 0) renamePage(i, renameDraft.value)
}

function cancelRename() {
  renamingId.value = ''
}

function runAction(fn: (i: number) => void) {
  const i = pageMenu.value?.index
  closeMenu()
  if (i !== undefined) fn(i)
}

function handleDeletePageClick() {
  if (!pageMenu.value || slides.value.length <= 1) return
  if (!pageMenu.value.confirmDelete) {
    pageMenu.value = { ...pageMenu.value, confirmDelete: true }
    return
  }
  const i = pageMenu.value.index
  closeMenu()
  removePage(i)
}

function activeDropSlot() {
  const d = drag.value
  if (!d) return -1
  return d.slot === d.from || d.slot === d.from + 1 ? -1 : d.slot
}

function computeSlot(clientX: number) {
  const reel = reelEl.value
  if (!reel) return 0
  const thumbs = [...reel.querySelectorAll<HTMLElement>('.thumb')]
  for (let i = 0; i < thumbs.length; i++) {
    const r = thumbs[i].getBoundingClientRect()
    if (clientX < r.left + r.width / 2) return i
  }
  return thumbs.length
}

function onThumbClick(i: number) {
  if (suppressClick) {
    suppressClick = false
    return
  }
  if (renamingId.value === slides.value[i]?.id) return
  go(i)
}

function onThumbPointerDown(e: PointerEvent, i: number) {
  if (e.button !== 0 || e.pointerType === 'touch') return
  if ((e.target as HTMLElement).closest('input')) return
  if (slides.value.length <= 1) return
  const thumbEl = e.currentTarget as HTMLElement
  const startX = e.clientX
  const startY = e.clientY
  const pointerId = e.pointerId
  const rect = thumbEl.getBoundingClientRect()
  const offsetX = startX - rect.left
  const offsetY = startY - rect.top

  const finish = (commit: boolean) => {
    cleanupDrag?.()
    cleanupDrag = undefined
    const d = drag.value
    drag.value = undefined
    document.body.classList.remove('film-dragging')
    if (!d) return
    suppressClick = true
    requestAnimationFrame(() => {
      suppressClick = false
    })
    if (!commit) return
    if (d.slot !== d.from && d.slot !== d.from + 1) {
      const to = d.slot > d.from ? d.slot - 1 : d.slot
      movePage(d.from, to)
    }
  }

  const onMove = (ev: PointerEvent) => {
    if (ev.pointerId !== pointerId) return
    if (!drag.value) {
      if (Math.hypot(ev.clientX - startX, ev.clientY - startY) < 6) return
      closeMenu()
      menu.value = undefined
      document.body.classList.add('film-dragging')
      drag.value = {
        from: i,
        slot: computeSlot(ev.clientX),
        x: ev.clientX,
        y: ev.clientY,
        offsetX,
        offsetY,
      }
      return
    }
    const reel = reelEl.value
    if (reel) {
      const rr = reel.getBoundingClientRect()
      if (ev.clientX < rr.left + 36) reel.scrollLeft -= 12
      else if (ev.clientX > rr.right - 36) reel.scrollLeft += 12
    }
    drag.value = {
      ...drag.value,
      x: ev.clientX,
      y: ev.clientY,
      slot: computeSlot(ev.clientX),
    }
  }

  const onUp = (ev: PointerEvent) => {
    if (ev.pointerId !== pointerId) return
    finish(true)
  }

  const onCancel = (ev: PointerEvent) => {
    if (ev.pointerId !== pointerId) return
    finish(false)
  }

  const onKey = (ev: KeyboardEvent) => {
    if (ev.key === 'Escape' && drag.value) {
      ev.preventDefault()
      ev.stopPropagation()
      finish(false)
    }
  }

  cleanupDrag?.()
  window.addEventListener('pointermove', onMove)
  window.addEventListener('pointerup', onUp)
  window.addEventListener('pointercancel', onCancel)
  window.addEventListener('keydown', onKey, true)
  cleanupDrag = () => {
    window.removeEventListener('pointermove', onMove)
    window.removeEventListener('pointerup', onUp)
    window.removeEventListener('pointercancel', onCancel)
    window.removeEventListener('keydown', onKey, true)
  }
}

function onWindowPointerDown(e: Event) {
  if (!pageMenu.value) return
  if (!(e.target as HTMLElement).closest('.film-menu')) closeMenu()
}

function onWindowKeyDown(e: KeyboardEvent) {
  if (e.key === 'Escape' && pageMenu.value) {
    e.stopPropagation()
    closeMenu()
  }
}

onMounted(() => {
  window.addEventListener('pointerdown', onWindowPointerDown)
  window.addEventListener('keydown', onWindowKeyDown, true)
})

onUnmounted(() => {
  cleanupDrag?.()
  document.body.classList.remove('film-dragging')
  window.removeEventListener('pointerdown', onWindowPointerDown)
  window.removeEventListener('keydown', onWindowKeyDown, true)
})
</script>
<template>
  <div class="film" :class="{ collapsed, reordering: !!drag }">
    <div class="film-ctrl">
      <button :title="collapsed ? '展开缩略图' : '收起缩略图'" @click="collapsed = !collapsed">
        <PanelBottomOpen v-if="collapsed" /><PanelBottomClose v-else />
      </button>
      <span>{{ index + 1 }} / {{ slides.length }}</span>
    </div>
    <div v-if="!collapsed" ref="reelEl" class="reel" @scroll="closeMenu">
      <div
        v-for="(s, i) in slides"
        :key="s.id"
        role="button"
        tabindex="0"
        class="thumb"
        :title="s.name + '（右键打开菜单 · 拖动可排序）'"
        :class="{
          now: i === index,
          dragging: drag?.from === i,
          'drop-before': activeDropSlot() === i,
          'drop-after': i === slides.length - 1 && activeDropSlot() === slides.length,
        }"
        @click="onThumbClick(i)"
        @keydown.enter.self="go(i)"
        @keydown.space.self.prevent="go(i)"
        @pointerdown="onThumbPointerDown($event, i)"
        @contextmenu.prevent.stop="openMenu($event, i)"
      >
        <Mini :slide="s" :page="i + 1" :count="slides.length" />
        <input
          v-if="renamingId === s.id"
          ref="renameInput"
          v-model="renameDraft"
          class="thumb-rename"
          aria-label="页面名称"
          @pointerdown.stop
          @click.stop
          @keydown.enter.prevent="commitRename"
          @keydown.esc.prevent.stop="cancelRename"
          @blur="commitRename"
        />
        <span v-else @dblclick.stop="startRename(i)">{{ i + 1 }} · {{ s.name }}</span>
      </div>
      <button class="addthumb" title="从模板中心添加新页" @click="openLibrary('add')"><Plus /></button>
    </div>
    <div v-else class="inline" @contextmenu.prevent.stop="openMenu($event, index)">
      <button @click="go(index - 1)" :disabled="index === 0"><ChevronLeft /></button>{{ slide.name
      }}<button @click="go(index + 1)" :disabled="index === slides.length - 1"><ChevronRight /></button>
    </div>
    <div class="film-ops">
      <button title="前移当前页" :disabled="index === 0" @click="movePage(index, index - 1)">
        <ChevronLeft />
      </button>
      <button title="后移当前页" :disabled="index === slides.length - 1" @click="movePage(index, index + 1)">
        <ChevronRight /></button
      ><button title="复制当前页" @click="addPage(true)"><Copy /></button
      ><button title="删除当前页" :disabled="slides.length === 1" @click="removePage(index)">
        <Trash2 />
      </button>
    </div>

    <Teleport to="body">
      <div
        v-if="pageMenu && slides[pageMenu.index]"
        ref="menuEl"
        class="popup menu film-menu"
        :style="{ left: pageMenu.x + 'px', top: pageMenu.y + 'px' }"
        @contextmenu.prevent
      >
        <button @click="startRename(pageMenu.index)"><Pencil />重命名</button>
        <button @click="runAction((i) => addPage(true, i))"><Copy />复制页面</button>
        <button @click="runAction((i) => addPage(false, i))"><Plus />在后方插入空白页</button>
        <div class="menu-sep" />
        <button :disabled="pageMenu.index === 0" @click="runAction((i) => movePage(i, 0))">
          <ArrowLeftToLine />移到首页
        </button>
        <button :disabled="pageMenu.index === 0" @click="runAction((i) => movePage(i, i - 1))">
          <ChevronLeft />前移一页
        </button>
        <button :disabled="pageMenu.index === slides.length - 1" @click="runAction((i) => movePage(i, i + 1))">
          <ChevronRight />后移一页
        </button>
        <div class="menu-sep" />
        <button @click="runAction((i) => savePage(slides[i]))">
          <BookmarkPlus />存为模板
        </button>
        <button
          class="danger"
          :class="{ armed: pageMenu.confirmDelete }"
          :disabled="slides.length === 1"
          @click="handleDeletePageClick"
        >
          <Trash2 />{{ pageMenu.confirmDelete ? '确认删除此页？' : '删除页面' }}
        </button>
      </div>

      <div
        v-if="drag && slides[drag.from]"
        class="thumb thumb-ghost"
        :style="{ left: drag.x - drag.offsetX + 'px', top: drag.y - drag.offsetY + 'px' }"
      >
        <Mini :slide="slides[drag.from]" :page="drag.from + 1" :count="slides.length" />
        <span>{{ drag.from + 1 }} · {{ slides[drag.from].name }}</span>
      </div>
    </Teleport>
  </div>
</template>
