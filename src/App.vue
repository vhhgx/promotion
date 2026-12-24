<script setup lang="ts">
import Library from './components/Library.vue'
import Film from './components/Film.vue'
import Gallery from './components/Gallery.vue'
import AssetPicker from './components/AssetPicker.vue'
import IconPicker from './components/IconPicker.vue'
import { onMounted, onUnmounted, ref } from 'vue'
import {
  Layers,
  MousePointer2,
  ImagePlus,
  Shapes,
  Sparkles,
  Hash,
  Type,
  Keyboard,
  LayoutGrid,
  SlidersHorizontal,
  Undo2,
  Redo2,
  Play,
  ChevronDown,
  Download,
  CloudCheck,
  CloudOff,
  Images,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  X,
} from '@lucide/vue'
import {
  library,
  assetPicker,
  iconPicker,
  openIconPicker,
  addPageNumber,
  reload,
  addKind,
  doc,
  slides,
  slide,
  index,
  go,
  select,
  mode,
  menu,
  message,
  compact,
  preview,
  help,
  drawer,
  panel,
  selection,
  item,
  saved,
  undo,
  canUndo,
  canRedo,
  zoom,
  scale,
  up,
  editing,
  crop,
  group,
  ungroup,
  remove,
  copy,
  paste,
  reorder,
  toggleLock,
  upload,
  startEdit,
  nudge,
  draftCorrupt,
  exportProjectJson,
  importProjectJson,
  exportOrbitProject,
  importProjectFile,
  restoreProjectBackup,
  projectBackupReady,
  exportCorruptDraft,
  resetCorruptDraft,
} from './store'
import { exportPages, busy } from './export'
import Canvas from './components/Canvas.vue'
import Inspector from './components/Inspector.vue'
import Sidebar from './components/Sidebar.vue'
import Mini from './components/Mini.vue'

const tools = ref(false)
const exporting = ref(false)
const helpRows = [
  ['Ctrl + K', '打开模板中心'],
  ['双击文字 / 图片', '改字 / 拖动裁剪'],
  ['Ctrl + 单击', '选中组合内的图层'],
  ['Shift + 单击 / 框选', '选择多个图层'],
  ['Esc', '返回上层或退出'],
  ['Ctrl + G / Ctrl + Shift + G', '成组 / 散组'],
  ['Ctrl + Z / Ctrl + Shift + Z', '撤销 / 重做'],
  ['Ctrl + C / V / D', '复制 / 粘贴 / 创建副本'],
  ['Ctrl + [ / ]', '下移 / 上移，加 Shift 到底或顶'],
  ['Ctrl + L / Delete', '锁定或解锁 / 删除'],
  ['方向键 / Shift + 方向键', '移动 1 / 10 像素'],
  ['Ctrl + 加号 / 减号 / 0', '缩放 / 适应窗口'],
  ['Shift + 拖动', '沿水平或垂直方向移动'],
  ['Alt + 拖动', '拖出副本，可配合 Shift'],
  ['拖动时按 Ctrl', '暂时关闭吸附'],
]
const elements = [
  ['body', '正文'],
  ['cmd', '命令条'],
  ['cursor-cta', '点击按钮'],
  ['brush', '笔刷'],
  ['card', '信息卡片'],
  ['pill', '胶囊标签'],
  ['code', '代码卡片'],
  ['rect', '矩形'],
  ['circle', '圆形'],
  ['line', '分割线'],
  ['arrow', '指引箭头'],
  ['switch', '开关'],
  ['phone', '手机模型'],
  ['sticker-mail', '邮件贴纸'],
]
function key(e: KeyboardEvent) {
  if (library.value || assetPicker.value || iconPicker.value || mode.value !== 'editor') return
  if (e.key === 'Escape' && tools.value) {
    tools.value = false
    return
  }

  const k = e.key.toLowerCase(),
    mod = e.ctrlKey || e.metaKey

  if (k === 'escape') {
    if (editing.value) (document.activeElement as HTMLElement)?.blur()
    else if (help.value) help.value = false
    else if (preview.value) preview.value = false
    else if (menu.value || exporting.value) {
      menu.value = undefined
      exporting.value = false
    } else if (drawer.value) drawer.value = ''
    else if (crop.value) crop.value = false
    else up()
    return
  }
  if (preview.value) {
    if (k === 'arrowleft') go(index.value - 1)
    if (k === 'arrowright') go(index.value + 1)
    return
  }
  if (
    help.value ||
    editing.value ||
    (e.target as HTMLElement)?.matches('input,textarea,select,[contenteditable]')
  )
    return
  if (mod) {
    const actions: Record<string, () => void> = {
      k: () => {
        drawer.value = ''
        tools.value = false
        library.value = true
      },
      z: () => undo(e.shiftKey),
      y: () => undo(true),
      a: () => select(slide.value.elements.filter((i) => !i.hidden && !i.locked).map((i) => i.id)),
      g: () => (e.shiftKey ? ungroup() : group()),
      l: toggleLock,
      c: copy,
      v: () => paste(),
      d: () => paste(true),
      '[': () => reorder(-1),
      ']': () => reorder(1),
      '{': () => reorder(-999),
      '}': () => reorder(999),
      '0': () => (zoom.value = 0),
      '=': () => (zoom.value = Math.min(2, scale.value + 0.1)),
      '-': () => (zoom.value = Math.max(0.1, scale.value - 0.1)),
    }
    if (k === '+') actions['+'] = actions['=']
    if (actions[k]) {
      e.preventDefault()
      actions[k]()
    }
  } else if (k === 'delete' || k === 'backspace') {
    e.preventDefault()
    remove()
  } else if (k.startsWith('arrow') && selection.value.length) {
    e.preventDefault()
    const d = e.shiftKey ? 10 : 1
    nudge(
      k === 'arrowleft' ? -d : k === 'arrowright' ? d : 0,
      k === 'arrowup' ? -d : k === 'arrowdown' ? d : 0,
    )
  }
}
function resize() {
  compact.value = window.innerWidth < 1040
  if (!compact.value) drawer.value = ''
}
function close(e: Event) {
  const t = e.target as HTMLElement
  if (!t.closest('.export-zone')) exporting.value = false
  if (!t.closest('.toolbar')) tools.value = false
  if (!t.closest('.menu')) menu.value = undefined
}
function send(all: boolean) {
  exporting.value = false
  exportPages(all)
}
function triggerImport() {
  exporting.value = false
  const input = document.createElement('input')
  input.type = 'file'
  input.accept = '.orbit,.zip,.json,application/zip,application/json'
  input.onchange = () => {
    const file = input.files?.[0]
    if (!file) return
    if (/\.json$/i.test(file.name)) importProjectJson(file)
    else importProjectFile(file)
  }
  input.click()
}
function projectLoaded() {
  exporting.value = false
  tools.value = false
}
onMounted(() => {
  reload()

  window.addEventListener('keydown', key)
  window.addEventListener('resize', resize)
  window.addEventListener('pointerdown', close)
  window.addEventListener('orbit:project-loaded', projectLoaded)
})
onUnmounted(() => {
  window.removeEventListener('keydown', key)
  window.removeEventListener('resize', resize)
  window.removeEventListener('pointerdown', close)
  window.removeEventListener('orbit:project-loaded', projectLoaded)
})
</script>
<template>
  <header class="bar">
    <div class="brand">
      <svg width="34" height="34" viewBox="0 0 34 34" fill="none">
        <rect width="34" height="34" rx="10" fill="#5447ec" />
        <circle cx="17" cy="17" r="6.8" stroke="#fff" stroke-width="2.7" />
        <ellipse
          cx="17"
          cy="17"
          rx="12.2"
          ry="4.8"
          transform="rotate(-26 17 17)"
          stroke="#d7ff85"
          stroke-width="2.1"
        />
        <circle cx="25.5" cy="10.2" r="2.1" fill="#d7ff85" /></svg
      ><span>Orbit <b>Studio</b></span>
    </div>
    <div class="divider" />
    <button
      class="library-button"
      :title="mode === 'editor' ? '作品库' : '返回编辑器'"
      @click="
        () => {
          mode = mode === 'editor' ? 'gallery' : 'editor'
          drawer = ''
          select()
          reload()
        }
      "
    >
      <template v-if="mode === 'editor'"><Images /><span>作品库</span></template
      ><template v-else><ArrowLeft />返回编辑器</template>
    </button>
    <template v-if="mode === 'editor'"
      ><input class="docname" aria-label="工程名" v-model="doc.title" /><span
        class="saved-state"
        :title="saved ? '已在本机保存' : '当前变更仅在本次会话保留'"
        ><CloudCheck v-if="saved" /><CloudOff v-else
      /></span>
      <div class="toolbar">
        <button
          title="选择工具 · 取消当前选择"
          class="pointer"
          @click="
            () => {
              select()
              tools = false
            }
          "
        >
          <MousePointer2 fill="currentColor" />
        </button>
        <button
          title="添加文字"
          @click="
            () => {
              addKind('heading')
              tools = false
            }
          "
        >
          <Type />
        </button>
        <button
          title="插入图片"
          @click="
            () => {
              select()
              panel('素材')
              tools = false
            }
          "
        >
          <ImagePlus />
        </button>
        <button
          title="插入 Lucide 图标"
          @click="
            () => {
              tools = false
              openIconPicker()
            }
          "
        >
          <Sparkles />
        </button>
        <button
          title="插入自动页码"
          @click="
            () => {
              tools = false
              addPageNumber()
            }
          "
        >
          <Hash />
        </button>
        <button title="添加元素" @click="tools = !tools"><Shapes /><ChevronDown class="small" /></button>
        <div class="popup add-menu" v-if="tools">
          <button
            @click="
              () => {
                tools = false
                openIconPicker()
              }
            "
          >
            Lucide 图标
          </button>
          <button
            @click="
              () => {
                tools = false
                addPageNumber()
              }
            "
          >
            自动页码
          </button>
          <button
            v-for="[k, v] in elements"
            @click="
              () => {
                addKind(k)
                tools = false
              }
            "
          >
            {{ v }}
          </button>
        </div>
      </div>
      <div class="grow" />
      <div class="inline history">
        <button :disabled="!canUndo" title="撤销" @click="undo()"><Undo2 /></button
        ><button :disabled="!canRedo" title="重做" @click="undo(true)"><Redo2 /></button>
      </div>
      <div class="divider" />
      <button title="快捷键" class="help-btn" @click="help = true"><Keyboard /></button
      ><button class="preview-btn" title="预览" @click="preview = true"><Play /> <span>预览</span></button>
      <div class="export-zone">
        <button class="primary" :disabled="!!busy" @click="exporting = !exporting">
          <Download />{{ busy || '导出' }}<ChevronDown :size="14" />
        </button>
        <div v-if="exporting" class="popup export-menu">
          <button @click="send(false)">导出本页 <small>PNG</small></button
          ><button @click="send(true)">导出整套 · {{ slides.length }} 页 <small>ZIP</small></button>
          <div class="menu-sep" />
          <button
            @click="
              () => {
                exporting = false
                exportProjectJson()
              }
            "
          >
            备份工程 <small>JSON</small>
          </button>
          <button
            @click="
              () => {
                exporting = false
                exportOrbitProject()
              }
            "
          >
            导出工程文件 <small>.orbit</small>
          </button>
          <button @click="triggerImport">导入工程 <small>.orbit / .zip / .json</small></button>
          <button
            v-if="projectBackupReady"
            @click="
              () => {
                exporting = false
                restoreProjectBackup()
              }
            "
          >
            恢复上一个工程 <small>LOCAL</small>
          </button>
        </div>
      </div>
    </template>
  </header>
  <div v-if="draftCorrupt" class="corrupt-banner" role="alert">
    <span>检测到上次的本机草稿格式损坏，已暂停自动保存以免覆盖原稿。</span>
    <div class="inline">
      <button class="line-btn" @click="exportCorruptDraft">下载受损原稿</button>
      <button class="primary" @click="resetCorruptDraft">忽略并恢复自动保存</button>
    </div>
  </div>
  <div
    v-if="mode === 'editor'"
    class="workspace"
    @dragover.prevent
    @drop.prevent="
      (e) => {
        const file = e.dataTransfer?.files[0]
        if (!file) return
        if (/\.(orbit|zip|json)$/i.test(file.name) || ['application/zip', 'application/json'].includes(file.type))
          importProjectFile(file)
        else upload(file)
      }
    "
  >
    <div v-if="drawer" class="scrim" @click="drawer = ''"></div>
    <Sidebar />
    <div class="desk">
      <div class="mobile">
        <button @click="panel('图层')"><Layers />图层</button
        ><button @click="library = true"><LayoutGrid />模板中心</button
        ><button @click="panel('属性')"><SlidersHorizontal />属性</button>
      </div>
      <Canvas /><Film />
    </div>
    <Inspector />
    <div
      class="popup menu"
      v-if="menu"
      :style="{ left: menu.x + 'px', top: menu.y + 'px' }"
      @click="menu = undefined"
    >
      <button v-if="item?.type === 'image'" @click="panel('素材')">替换图片</button>
      <button v-if="item?.type === 'image'" @click="startEdit(item)">裁剪</button>
      <button @click="copy">复制</button><button @click="paste()">粘贴</button
      ><button @click="paste(true)">创建副本</button
      ><button v-if="selection.length > 1" @click="group">成组</button
      ><button v-if="item?.children" @click="ungroup">散组</button><button @click="reorder(999)">置顶</button
      ><button @click="reorder(-999)">置底</button><button @click="toggleLock">锁定 / 解锁</button
      ><button @click="remove" class="danger">删除</button>
    </div>
  </div>
  <Gallery v-else />
  <Library v-if="library" />
  <AssetPicker v-if="assetPicker" />
  <IconPicker v-if="iconPicker" />
  <div class="overlay" v-if="preview" @click.self="preview = false">
    <button class="close" @click="preview = false"><X /></button
    ><button :disabled="index === 0" @click="go(index - 1)"><ChevronLeft /></button>
    <div class="light">
      <Mini :slide :page="index + 1" :count="slides.length" />
      <p>{{ index + 1 }} / {{ slides.length }}</p>
    </div>
    <button :disabled="index === slides.length - 1" @click="go(index + 1)"><ChevronRight /></button>
  </div>
  <div v-if="help" class="overlay" @click.self="help = false">
    <div class="dialog">
      <div class="panel-head">
        <strong>快捷键 · Mac 使用 ⌘ 代替 Ctrl</strong><button @click="help = false"><X /></button>
      </div>
      <div class="shortcut" v-for="[k, v] in helpRows">
        <kbd>{{ k }}</kbd>{{ v }}
      </div>
    </div>
  </div>
  <div role="status" v-if="message" class="toast">{{ message }}</div>
</template>
