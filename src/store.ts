import { computed, ref, watch, shallowRef, nextTick } from 'vue'
import type { Item, Project, Artwork, Asset } from './types'
import {
  clone,
  flat,
  fromTemplate,
  migrate,
  fresh,
  lineage,
  wrap,
  replaceTemplate,
  expand,
  pageText,
} from './model'
import { paletteAt, withBackground, type BackgroundPreset } from './background'
import { newProject } from './catalog'
import { fitTransferredText } from './fit'
import { uid, mkGraphic, mkImage, mkText, makeNew, BG_PRESETS } from './templates'
import {
  ORBIT_APP_VERSION,
  ORBIT_EXTENSION,
  assetBaseName,
  buildOrbitArchive,
  collectAssetReferences,
  parseOrbitArchive,
  projectFileTitle,
  rewriteAssetUrls,
  validateProject,
  type OrbitAssetRecord,
} from './projectFile'
import { download } from './download'

export const message = ref('')
let timer: number
export function toast(msg: string) {
  message.value = msg
  clearTimeout(timer)
  timer = window.setTimeout(() => (message.value = ''), 3000)
}
const key = 'orbit_studio_scene_v4'
const legacyV4Key = 'lumina_studio_scene_v4'
const legacyV3Key = 'lumina_studio_scene_v3'
const backupKey = 'orbit_project_backup_v1'
export const saved = ref(true)
export const projectBackupReady = ref(false)
function refreshBackupReady() {
  try {
    projectBackupReady.value = !!localStorage.getItem(backupKey)
  } catch {
    projectBackupReady.value = false
  }
}
export const draftCorrupt = ref(false)
let blocked = false
let firstVisit = false
function load(): Project {
  try {
    const raw = localStorage.getItem(key),
      prevV4 = localStorage.getItem(legacyV4Key),
      old = localStorage.getItem(legacyV3Key)
    if (!raw && !prevV4 && !old) {
      firstVisit = true
      return newProject()
    }
    const data: Project = JSON.parse((raw || prevV4 || old)!)
    if (!data.slides?.length || data.slides.some((s) => !Array.isArray(s.elements))) throw Error()
    data.activeIndex = Math.max(0, Math.min(data.activeIndex || 0, data.slides.length - 1))
    if (!raw && !prevV4) {
      toast('已从旧版导入，原稿保留在本机')
      return migrate(data)
    }
    return data
  } catch {
    blocked = true
    draftCorrupt.value = true
    saved.value = false
    toast('本地草稿无法读取，已暂停保存以保护原稿')
    return newProject()
  }
}
export const doc = ref<Project>(load())
export const index = computed(() => doc.value.activeIndex)
export const slides = computed(() => doc.value.slides)
export const slide = computed(() => slides.value[index.value])
export const all = computed(() => flat(slide.value.elements))
export const selected = ref<string[]>(
  firstVisit ? all.value.filter((i) => i.name === '主标题 · 强调').map((i) => i.id) : [],
)
export const selection = computed(() => all.value.filter((i) => selected.value.includes(i.id)))
export const item = computed(() => (selection.value.length === 1 ? selection.value[0] : undefined))
export const pathTo = (id: string) => lineage(slide.value.elements, id)
export const chain = computed(() => (item.value ? pathTo(item.value.id) : []))
export const locked = (i: Item) => pathTo(i.id).some((n) => n.locked)
// 试色只绘制在主画布上，不写入工程或撤销记录。
export const backgroundPreview = shallowRef<BackgroundPreset>()
export const syncTextColors = ref(true)
export const canvasSlide = computed(() =>
  backgroundPreview.value
    ? withBackground(slide.value, backgroundPreview.value, syncTextColors.value)
    : slide.value,
)
export function applyBackground(preset: BackgroundPreset) {
  slides.value[index.value] = withBackground(slide.value, preset, syncTextColors.value)
  backgroundPreview.value = undefined
}
export const library = ref(false),
  libraryIntent = ref<'replace' | 'add'>('replace'),
  assetPicker = ref(false),
  iconPicker = ref(false),
  iconTarget = shallowRef<Item>(),
  backgroundTarget = shallowRef<Project['slides'][number]>(),
  drawer = ref(''),
  mode = ref('editor'),
  preview = ref(false),
  help = ref(false)
export const keep = ref(true),
  crop = ref(false),
  editing = ref(''),
  zoom = ref(0),
  scale = ref(0.45)
export const board = shallowRef<HTMLElement>(),
  menu = ref<{ x: number; y: number }>()
export const assets = ref<Asset[]>([]),
  gallery = ref<Artwork[]>([])
export const compact = ref(window.innerWidth < 1040)
export function panel(name: string) {
  if (name === '素材') {
    assetPicker.value = true
    drawer.value = ''
    return
  }
  drawer.value = compact.value ? name : ''
}
export function select(ids: string[] = []) {
  if (selected.value.join() !== ids.join()) {
    crop.value = false
    editing.value = ''
  }
  selected.value = ids
  menu.value = undefined
}
export function choose(i: Item, add = false) {
  const ids = selected.value
  if (!add) {
    select([i.id])
    return
  }
  if (ids.includes(i.id)) select(ids.filter((id) => id !== i.id))
  else {
    const parent = pathTo(i.id).at(-2)
    select([...ids.filter((id) => pathTo(id).at(-2) === parent), i.id])
  }
}
export function go(p: number) {
  doc.value.activeIndex = Math.max(0, Math.min(p, slides.value.length - 1))
  select()
  drawer.value = ''
}
const past = ref<string[]>([]),
  future = ref<string[]>([])
export const canUndo = computed(() => past.value.length > 0),
  canRedo = computed(() => future.value.length > 0)
let last = JSON.stringify(doc.value),
  lastFocus: Element | null = null,
  lastAt = 0,
  lastNudgeAt = 0,
  dragging = false
function save(raw: string) {
  if (blocked) return
  try {
    localStorage.setItem(key, raw)
    saved.value = true
  } catch {
    saved.value = false
    toast('本地存储空间不足，请备份工程')
  }
}
function record() {
  if (dragging) return
  const raw = JSON.stringify(doc.value)
  if (raw === last) return
  const old: Project = JSON.parse(last)
  old.activeIndex = index.value
  const focus = document.activeElement
  if (JSON.stringify(old) !== raw) {
    const now = Date.now()
    const mergeFocus =
      focus &&
      focus === lastFocus &&
      focus.matches('input,textarea,[contenteditable=true]') &&
      now - lastAt < 900
    const mergeNudge = now - lastNudgeAt < 650 && lastNudgeAt > 0
    if (!mergeFocus && !mergeNudge) {
      past.value.push(last)
      if (past.value.length > 60) past.value.shift()
    }
    future.value = []
    lastFocus = focus
    lastAt = now
  }
  last = raw
  save(raw)
}
watch(doc, record, { deep: true })
export function nudge(dx: number, dy: number) {
  const targets = selection.value.filter((n) => !locked(n))
  if (!targets.length) return
  const now = Date.now()
  if (now - lastNudgeAt >= 650) {
    record()
    past.value.push(last)
    if (past.value.length > 60) past.value.shift()
    future.value = []
  }
  lastNudgeAt = now
  for (const i of targets) {
    i.x += dx
    i.y += dy
  }
}
function backupCurrentProject() {
  try {
    if (doc.value.slides?.length) localStorage.setItem(backupKey, JSON.stringify(doc.value))
  } catch {
    // ignore quota errors; switching still works
  }
  refreshBackupReady()
}

export function loadProject(next: Project, message: string, opts: { backup?: boolean } = {}) {
  if (opts.backup !== false) backupCurrentProject()
  blocked = false
  draftCorrupt.value = false
  backgroundPreview.value = undefined
  past.value = []
  future.value = []
  editing.value = ''
  crop.value = false
  menu.value = undefined
  drawer.value = ''
  preview.value = false
  library.value = false
  assetPicker.value = false
  iconPicker.value = false
  mode.value = 'editor'
  lastFocus = null
  lastAt = 0
  lastNudgeAt = 0
  doc.value = next
  last = JSON.stringify(next)
  save(last)
  select()
  if (typeof window !== 'undefined') window.dispatchEvent(new Event('orbit:project-loaded'))
  toast(message)
}

export function restoreProjectBackup() {
  try {
    const raw = localStorage.getItem(backupKey)
    if (!raw) {
      toast('没有可恢复的上一个工程')
      return
    }
    const prev = JSON.stringify(doc.value)
    const next = migrate(validateProject(JSON.parse(raw)))
    next.activeIndex = Math.max(0, Math.min(next.activeIndex || 0, next.slides.length - 1))
    loadProject(next, '已恢复上一个工程，当前工程已存入恢复键', { backup: false })
    try {
      localStorage.setItem(backupKey, prev)
    } catch {
      // ignore
    }
    refreshBackupReady()
  } catch {
    toast('上一个工程备份无法读取')
  }
}

function bytesToDataUrl(data: Uint8Array, name: string): Promise<string> {
  const ext = (name.split('.').pop() || '').toLowerCase()
  const type = ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : 'image/jpeg'
  const blob = new Blob([new Uint8Array(data)], { type })
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(Error('素材读取失败'))
    reader.readAsDataURL(blob)
  })
}

export function exportProjectJson() {
  const blob = new Blob([JSON.stringify(doc.value, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = (doc.value.title || 'Orbit').replace(/[\\/:*?"<>|]/g, '_') + '.orbit.json'
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 10000)
  toast('已导出工程备份文件')
}

export async function exportOrbitProject() {
  try {
    const project = clone(doc.value)
    const refs = collectAssetReferences(project)
    const files: Record<string, Uint8Array> = {}
    for (const url of refs.uploads) {
      let res: Response
      try {
        res = await fetch(url)
      } catch {
        throw Error('素材读取失败: ' + assetBaseName(url))
      }
      if (!res.ok) throw Error('素材不存在: ' + assetBaseName(url))
      files[url] = new Uint8Array(await res.arrayBuffer())
    }
    const { zip, manifest } = buildOrbitArchive(project, files, {
      appVersion: ORBIT_APP_VERSION,
      exportedAt: new Date().toISOString(),
    })
    const url = URL.createObjectURL(new Blob([new Uint8Array(zip)], { type: 'application/zip' }))
    await download(url, projectFileTitle(project.title || 'Orbit') + ORBIT_EXTENSION)
    setTimeout(() => URL.revokeObjectURL(url), 30000)
    toast('已导出工程文件（素材 ' + manifest.assets.length + ' 个）')
  } catch (e) {
    toast('导出工程失败：' + String((e as Error)?.message || e).slice(0, 80))
  }
}

async function importProjectJsonData(text: string, fallbackTitle: string) {
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    throw Error('JSON 无法解析')
  }
  const next = migrate(validateProject(data))
  next.activeIndex = Math.max(0, Math.min(next.activeIndex || 0, next.slides.length - 1))
  loadProject(next, '已导入工程「' + (next.title || fallbackTitle) + '」')
}

export async function importProjectFile(file: File) {
  try {
    const buf = new Uint8Array(await file.arrayBuffer())
    const isZip =
      buf.length >= 4 && buf[0] === 0x50 && buf[1] === 0x4b && (buf[2] === 0x03 || buf[2] === 0x05 || buf[2] === 0x07)
    if (!isZip) {
      const text = new TextDecoder().decode(buf)
      try {
        await importProjectJsonData(text, file.name)
      } catch {
        toast('工程文件无法解析，请确认是 Orbit Studio .orbit 工程包或 JSON 备份')
      }
      return
    }
    const parsed = parseOrbitArchive(buf)
    const uploadRefs = collectAssetReferences(parsed.project).uploads
    const manifestByPath = new Map<string, OrbitAssetRecord>()
    const manifestAssets = parsed.manifest?.assets || []
    for (const entry of manifestAssets) if (entry?.path) manifestByPath.set(entry.path, entry)
    for (const entry of manifestAssets) {
      if (entry.kind === 'upload' && entry.path && !parsed.assets.some((a) => a.path === entry.path)) {
        throw Error('工程包缺少素材: ' + (entry.name || entry.path))
      }
    }
    const mapping: Record<string, string> = {}
    const uploadedByName = new Map<string, string>()
    for (const asset of parsed.assets) {
      const entry = manifestByPath.get(asset.path)
      if (entry && entry.kind === 'builtin') continue
      const dataUrl = await bytesToDataUrl(asset.data, asset.name)
      const { item } = await api<{ item: Asset }>('/api/upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ filename: assetBaseName(asset.name), dataUrl }),
      })
      assets.value.unshift(item)
      uploadedByName.set(asset.name, item.url)
      if (entry?.source) mapping[entry.source] = item.url
    }
    for (const url of uploadRefs) {
      if (mapping[url]) continue
      const base = assetBaseName(url)
      const found = uploadedByName.get(base)
      if (found) mapping[url] = found
    }
    for (const url of uploadRefs) {
      if (!mapping[url]) throw Error('工程包缺少素材: ' + assetBaseName(url))
    }
    const rewritten = rewriteAssetUrls(parsed.project, mapping)
    rewritten.title ||= parsed.manifest?.title || file.name.replace(/\.orbit$/i, '')
    const next = migrate(validateProject(rewritten))
    next.activeIndex = Math.max(0, Math.min(next.activeIndex || 0, next.slides.length - 1))
    loadProject(next, '已导入工程「' + (next.title || file.name) + '」（素材 ' + parsed.assets.length + ' 个）')
    void reload()
  } catch (e) {
    toast('工程文件无法解析：' + String((e as Error)?.message || e).slice(0, 70))
  }
}

export async function importProjectJson(file: File) {
  try {
    await importProjectJsonData(await file.text(), file.name)
  } catch {
    toast('工程文件无法解析，请确认是 Orbit Studio JSON 备份')
  }
}
export function exportCorruptDraft() {
  const raw =
    localStorage.getItem(key) ||
    localStorage.getItem(legacyV4Key) ||
    localStorage.getItem(legacyV3Key) ||
    ''
  const blob = new Blob([raw], { type: 'text/plain;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = 'orbit-corrupt-draft-' + Date.now() + '.txt'
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 10000)
  toast('已下载受损原稿副本')
}
export function resetCorruptDraft() {
  blocked = false
  draftCorrupt.value = false
  save(JSON.stringify(doc.value))
  toast('已恢复本机自动保存')
}
export function startDrag() {
  record()
  dragging = true
  lastFocus = null
}
export function endDrag() {
  dragging = false
  record()
}
export function undo(redo = false) {
  backgroundPreview.value = undefined
  record()
  const val = (redo ? future : past).value.pop()
  if (!val) return
  ;(redo ? past : future).value.push(last)
  last = val
  lastFocus = null
  doc.value = JSON.parse(val)
  const ids = new Set(all.value.map((n) => n.id))
  select(selected.value.filter((id) => ids.has(id)))
  save(val)
}
export function addPage(copy = false, at = index.value) {
  const source = slides.value[at] || slide.value
  const s = copy
    ? clone(source)
    : { ...fromTemplate('v6-prism', '空白页'), elements: [], templateId: '', background: '#ffffff' }
  s.id = uid('page')
  if (copy) {
    s.name += ' 副本'
    s.elements = fresh(s.elements)
  }
  const i = Math.max(0, Math.min(at, slides.value.length - 1)) + 1
  slides.value.splice(i, 0, s)
  go(i)
}
export function renamePage(i: number, name: string) {
  const target = slides.value[i]
  const next = name.trim()
  if (!target || !next || target.name === next) return
  target.name = next
}
export function removePage(i: number) {
  if (slides.value.length === 1) return
  const active = slide.value
  slides.value.splice(i, 1)
  go(slides.value.includes(active) ? slides.value.indexOf(active) : i)
}
export function movePage(from: number, to: number) {
  if (from === to || from < 0 || to < 0 || to >= slides.value.length) return
  const active = slide.value
  slides.value.splice(to, 0, slides.value.splice(from, 1)[0])
  go(slides.value.indexOf(active))
}
export function apply(id: string) {
  const next = replaceTemplate(slide.value, id, keep.value)
  if (keep.value) fitTransferredText(next)
  slides.value[index.value] = next
  select()
  drawer.value = ''
  mode.value = 'editor'
  toast(next.stash?.length ? '版式已更新，未匹配的内容可从右侧暂存区恢复' : '已应用版式，可撤销')
}
export function add(i: Item) {
  slide.value.elements.push(i)
  select([i.id])
  drawer.value = ''
}
export function addKind(kind: string) {
  const n = makeNew(kind)
  if (n) {
    n.x = (1200 - n.w) / 2
    n.y = (1600 - (n.h || 100)) / 2
    const preset = BG_PRESETS.find((p) => p.css === slide.value.background)
    if (preset && syncTextColors.value && n.type === 'text') {
      const palette = paletteAt(preset, 800)
      n.color = kind === 'heading' ? palette.title : palette.body
    }
    add(expand(n))
  }
}
export function pickBackground() {
  backgroundTarget.value = slide.value
  assetPicker.value = true
}
watch(library, (open) => {
  if (!open) libraryIntent.value = 'replace'
})
export function openLibrary(intent: 'replace' | 'add' = 'replace') {
  libraryIntent.value = intent
  drawer.value = ''
  library.value = true
}
export function addPageNumber() {
  const preset = BG_PRESETS.find((p) => p.css === slide.value.background)
  const color = preset && syncTextColors.value ? paletteAt(preset, 80).title : '#3b455e'
  const n = mkText({
    name: '自动页码',
    text: '01 / 05',
    autoPage: true,
    pageFormat: 'slash-pad',
    fontFamily: 'JBMono',
    fontSize: 28,
    fontWeight: 700,
    letterSpacing: 0.5,
    lineHeight: 1.2,
    textAlign: 'right',
    color,
    x: 916,
    y: 74,
    w: 204,
  })
  add(n)
  toast('已插入自动页码，顺序与总页数会自动更新')
}
export function syncPageNumberToAll(source: Item) {
  const template = clone(source)
  template.autoPage = true
  template.floating = false
  template.grow = false
  for (const [idx, s] of slides.value.entries()) {
    if (idx === index.value) continue
    const existing = flat(s.elements).find((n) => n.autoPage && !n.locked)
    if (existing) {
      Object.assign(existing, {
        text: template.text,
        autoPage: true,
        pageFormat: template.pageFormat,
        fontFamily: template.fontFamily,
        fontSize: template.fontSize,
        fontWeight: template.fontWeight,
        letterSpacing: template.letterSpacing,
        lineHeight: template.lineHeight,
        textAlign: template.textAlign,
        color: template.color,
        bgColor: template.bgColor,
        borderColor: template.borderColor,
        borderWidth: template.borderWidth,
        radius: template.radius,
        paddingX: template.paddingX,
        paddingY: template.paddingY,
        shadow: template.shadow,
        opacity: template.opacity,
      })
    } else {
      const [copy] = fresh([template])
      s.elements.push(copy)
    }
  }
  toast('已将页码样式同步到全部 ' + slides.value.length + ' 页')
}
watch(assetPicker, (open) => {
  if (!open) backgroundTarget.value = undefined
})
watch(iconPicker, (open) => {
  if (!open) iconTarget.value = undefined
})
export function openIconPicker(target?: Item) {
  iconTarget.value = target
  iconPicker.value = true
  drawer.value = ''
}
export function useIcon(iconId: string, label?: string) {
  const target = iconTarget.value
  iconPicker.value = false
  if (target && !locked(target)) {
    target.icon = iconId
    if (!target.strokeWidth && iconId.startsWith('lucide:')) target.strokeWidth = 1.9
    if (label && !target.displayName) target.name = label
    toast('已更换图标')
    return
  }
  const preset = BG_PRESETS.find((p) => p.css === slide.value.background)
  const color = preset && syncTextColors.value ? paletteAt(preset, 800).accent : '#304ffe'
  const n = mkGraphic({
    kind: 'icon',
    icon: iconId,
    name: label || '图标',
    x: 546,
    y: 746,
    w: 108,
    h: 108,
    color,
    bgColor: 'transparent',
    borderWidth: 0,
    radius: 0,
    strokeWidth: 1.9,
  })
  add(n)
  toast('已添加图标「' + (label || iconId) + '」')
}
export function useImage(a: Asset, background = backgroundTarget.value) {
  assetPicker.value = false
  if (background) {
    background.background = 'url(' + JSON.stringify(a.url) + ') center / cover no-repeat'
    return
  }
  if (item.value?.type === 'image' && !locked(item.value)) {
    Object.assign(item.value, { imageUrl: a.url, cropZoom: 1, cropX: 0, cropY: 0, focusX: 0, focusY: 0 })
    drawer.value = ''
    toast('已替换图片')
  } else add(mkImage({ imageUrl: a.url, name: a.label.slice(0, 20), x: 120, y: 460, w: 960, h: 680 }))
}
export const node = (i: Item) =>
  board.value?.querySelector<HTMLElement>('[data-id="' + CSS.escape(i.id) + '"]')
export function bounds(i: Item) {
  const el = node(i)
  return { x: i.x, y: i.y, w: el?.offsetWidth || i.w, h: el?.offsetHeight || i.h }
}
export function union(list: Item[]) {
  const b = list.map(bounds)
  const x = Math.min(...b.map((i) => i.x)),
    y = Math.min(...b.map((i) => i.y))
  return { x, y, w: Math.max(...b.map((i) => i.x + i.w)) - x, h: Math.max(...b.map((i) => i.y + i.h)) - y }
}
export const siblings = (n: Item) => pathTo(n.id).at(-2)?.children || slide.value.elements
export function remove() {
  for (const n of selection.value.filter((i) => !locked(i))) {
    const list = siblings(n)
    list.splice(list.indexOf(n), 1)
  }
  select()
}
let clipboard: Item[] = []
function copyNodes() {
  return selection.value.map((i) => {
    const c = clone(i)
    if (pathTo(i.id).length > 1) {
      const el = node(i),
        r = el?.getBoundingClientRect(),
        b = board.value?.getBoundingClientRect()
      if (el && r && b) {
        const w = el.offsetWidth || i.w
        const h = el.offsetHeight || i.h
        const cx = (r.left + r.width / 2 - b.left) / scale.value
        const cy = (r.top + r.height / 2 - b.top) / scale.value
        c.x = Math.round(cx - w / 2)
        c.y = Math.round(cy - h / 2)
        c.w = w
        c.rotate = pathTo(i.id).reduce((a, j) => a + j.rotate, 0)
      }
    }
    c.grow = false
    c.floating = false
    return c
  })
}
export function copy() {
  clipboard = copyNodes()
  toast('已复制 ' + clipboard.length + ' 个图层')
}
export function paste(duplicate = false) {
  const list = fresh(duplicate ? copyNodes() : clipboard)
  if (!list.length) return
  for (const n of list) {
    n.x += 24
    n.y += 24
  }
  slide.value.elements.push(...list)
  select(list.map((i) => i.id))
}
export function reorder(by: number) {
  const sel = selection.value.filter((i) => !locked(i))
  if (by > 0) sel.reverse()
  for (const n of sel) {
    const list = siblings(n),
      i = list.indexOf(n)
    list.splice(i, 1)
    list.splice(Math.max(0, Math.min(i + by, list.length)), 0, n)
  }
}
export function free(g: Item) {
  if (g.layout === 'free') return
  const parent = node(g)
  if (!parent) return
  const sizes = (g.children || []).map((i) => {
    const el = node(i)
    return {
      x: el?.offsetLeft ?? i.x,
      y: el?.offsetTop ?? i.y,
      w: el?.offsetWidth || i.w,
      h: el?.offsetHeight || i.h,
    }
  })
  g.h = parent.offsetHeight
  g.w = parent.offsetWidth
  g.layout = 'free'
  g.children?.forEach((i, j) => Object.assign(i, sizes[j], { grow: false }))
}
export function group() {
  const sel = selection.value
  if (sel.length < 2 || sel.some(locked)) return
  const list = siblings(sel[0]),
    parent = pathTo(sel[0].id).at(-2)
  if (parent) free(parent)
  const idx = list.indexOf(sel[0]),
    g = wrap(sel, union(sel))
  for (const i of sel) list.splice(list.indexOf(i), 1)
  list.splice(idx, 0, g)
  select([g.id])
}
export function ungroup() {
  const g = item.value
  if (!g?.children || locked(g)) return
  const list = siblings(g),
    parent = pathTo(g.id).at(-2)
  if (parent) free(parent)
  free(g)
  const angle = (g.rotate * Math.PI) / 180
  const children = g.children
  for (const c of children) {
    const { w, h } = bounds(c),
      x = c.x + w / 2 - g.w / 2,
      y = c.y + h / 2 - g.h / 2
    c.x = g.x + g.w / 2 + x * Math.cos(angle) - y * Math.sin(angle) - w / 2 + (g.borderWidth || 0)
    c.y = g.y + g.h / 2 + y * Math.cos(angle) + x * Math.sin(angle) - h / 2 + (g.borderWidth || 0)
    c.rotate += g.rotate
    c.opacity *= g.opacity
  }
  if ((g.bgColor && g.bgColor !== 'transparent') || g.borderWidth) {
    const bg: Item = {
      ...g,
      type: 'graphic',
      kind: 'rect',
      children: undefined,
      name: g.name + '背景',
      id: uid(),
    }
    children.unshift(bg)
  }
  list.splice(list.indexOf(g), 1, ...children)
  select(children.map((i) => i.id))
}
// 选区按画布实际渲染测量。这里用父级局部坐标，避免将排版宽度或自动布局偏移当作选框坐标。
export interface SelectionBox {
  x: number
  y: number
  w: number
  h: number
  tight: boolean
}
export const measured = shallowRef(new Map<string, SelectionBox>())
export function selectionBox(i: Item) {
  return measured.value.get(i.id) ?? { ...bounds(i), tight: false }
}
export function moveTo(i: Item, axis: 'x' | 'y', value: number) {
  i[axis] = Math.round((i[axis] + value - selectionBox(i)[axis]) * 100) / 100
}
export function align(axis: 'x' | 'y', ratio: number) {
  const sel = selection.value.filter((i) => !locked(i) && measured.value.has(i.id))
  if (!sel.length) return
  const parent = pathTo(sel[0].id).at(-2)
  const size = axis === 'x' ? 'w' : 'h'
  const boxes = sel.map(selectionBox)
  const container = parent && node(parent)
  const auto = parent && parent.layout !== 'free' && !sel[0].floating
  const inset = auto ? (axis === 'x' ? parent.paddingX : parent.paddingY) || 0 : 0
  const start = sel.length === 1 ? inset : Math.min(...boxes.map((b) => b[axis]))
  const end =
    sel.length === 1
      ? (axis === 'x' ? (container?.clientWidth ?? 1200) : (container?.clientHeight ?? 1600)) - inset
      : Math.max(...boxes.map((b) => b[axis] + b[size]))
  for (const i of sel) {
    // 自动布局下保留排版关系。通栏文字通过段落对齐，其他子项调整相对偏移。
    if (
      sel.length === 1 &&
      auto &&
      parent.layout === 'column' &&
      axis === 'x' &&
      i.type === 'text' &&
      !i.w &&
      !i.hug
    ) {
      i.textAlign = ratio === 0 ? 'left' : ratio === 1 ? 'right' : 'center'
      i.x = 0
    } else moveTo(i, axis, start + (end - start - selectionBox(i)[size]) * ratio)
  }
}
export function toggleLock() {
  const lock = !selection.value.every((i) => i.locked)
  for (const i of selection.value) i.locked = lock
}
export function up() {
  select(chain.value.length > 1 ? [chain.value.at(-2)!.id] : [])
}
export function startEdit(i: Item) {
  if (locked(i)) return
  select([i.id])
  if (i.type === 'image') {
    crop.value = true
    return
  }
  if (i.type !== 'text' && i.type !== 'code') return
  editing.value = i.id
  nextTick(() => {
    const el = node(i)
    if (!el) return
    el.contentEditable = 'plaintext-only'
    const shown = i.autoPage ? pageText(i, index.value + 1, slides.value.length) : i.text || ''
    el.innerText = shown
    el.focus()
    const range = document.createRange()
    range.selectNodeContents(el)
    window.getSelection()?.removeAllRanges()
    window.getSelection()?.addRange(range)
    el.onblur = () => {
      el.contentEditable = 'false'
      const val = el.innerText.replace(/\n$/, '')
      if (val !== shown) {
        i.text = val
        if (i.autoPage) i.autoPage = false
      }
      editing.value = ''
      el.onblur = null
      editVersion.value++
    }
  })
}
export const editVersion = ref(0)
export async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init),
    data = await res.json()
  if (!res.ok) throw new Error(data.error || '请求失败')
  return data
}
export async function reload() {
  try {
    const [a, b] = await Promise.all([
      api<{ items: Asset[] }>('/api/assets'),
      api<{ items: Artwork[] }>('/api/gallery'),
    ])
    assets.value = a.items
    gallery.value = b.items
  } catch {
    toast('素材或作品加载失败，请检查本地服务')
  }
}
declare global {
  interface Window {
    __orbitOpenProject?: (
      project: Project | string,
    ) => { ok: boolean; title?: string; slideCount?: number; activeIndex?: number; error?: string }
  }
}
if (typeof window !== 'undefined') {
  window.__orbitOpenProject = (input) => {
    try {
      const raw = typeof input === 'string' ? JSON.parse(input) : input
      const next = migrate(validateProject(raw))
      next.activeIndex = Math.max(0, Math.min(next.activeIndex || 0, next.slides.length - 1))
      loadProject(next, '已从 MCP 打开工程「' + (next.title || '未命名') + '」，原工程已备份到恢复键')
      void reload()
      return { ok: true, title: next.title, slideCount: next.slides.length, activeIndex: next.activeIndex }
    } catch (e) {
      return { ok: false, error: String((e as Error)?.message || e) }
    }
  }
  refreshBackupReady()
}

export async function upload(file?: File) {
  if (!file) return
  const target = backgroundTarget.value
  if (!['image/png', 'image/webp', 'image/jpeg'].includes(file.type) || file.size > 21 * 1024 * 1024) {
    toast('请使用 21 MB 以内的 PNG、JPG 或 WEBP')
    return
  }
  try {
    const dataUrl = await new Promise<string>((ok, no) => {
      const r = new FileReader()
      r.onload = () => ok(String(r.result))
      r.onerror = no
      r.readAsDataURL(file)
    })
    const { item: a } = await api<{ item: Asset }>('/api/upload', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ filename: file.name, dataUrl }),
    })
    assets.value.unshift(a)
    useImage(a, target)
  } catch {
    toast('上传失败，请重试')
  }
}
