// Self-contained .orbit project archive (ZIP):
//   project.json   full Project (slides / activeIndex / title + formatVersion)
//   assets/<name>  referenced user uploads from /assets/uploads/...
//   manifest.json  app/version/export time + asset inventory (uploads vs builtin)
//
// Pure functions only so they can be unit-tested in Node with fflate; browser
// orchestration (fetching assets, uploads, download) lives in store.ts.
import { zipSync, unzipSync, strToU8, strFromU8 } from 'fflate'
import type { Project } from './types.ts'

export const ORBIT_FORMAT = 'orbit-project'
export const ORBIT_FORMAT_VERSION = 1
export const ORBIT_EXTENSION = '.orbit'
export const ORBIT_APP_VERSION = '4.0.0'
export const ORBIT_PROJECT_ENTRY = 'project.json'
export const ORBIT_MANIFEST_ENTRY = 'manifest.json'

export interface OrbitAssetRecord {
  path: string
  source: string
  kind: 'upload' | 'builtin'
  name: string
  bytes?: number
  bundled: boolean
}

export interface OrbitManifest {
  format: string
  formatVersion: number
  app: string
  appVersion: string
  exportedAt: string
  title: string
  slideCount: number
  assets: OrbitAssetRecord[]
  builtinAssets: OrbitAssetRecord[]
}

export interface OrbitArchiveAsset {
  path: string
  name: string
  data: Uint8Array
}

export interface ParsedOrbitArchive {
  project: Project
  manifest: OrbitManifest | null
  assets: OrbitArchiveAsset[]
}

export interface OrbitBuildOptions {
  appVersion?: string
  exportedAt?: string
}

const ASSET_URL_SOURCE = String.raw`/assets/(?:uploads/)?[\p{L}\p{N}%._~-]+`
const ASSET_URL_RE = new RegExp(ASSET_URL_SOURCE, 'gu')

export function collectAssetReferences(value: unknown): { uploads: string[]; builtin: string[] } {
  const uploads = new Set<string>()
  const builtin = new Set<string>()
  const visit = (v: unknown) => {
    if (typeof v === 'string') {
      const re = new RegExp(ASSET_URL_RE.source, ASSET_URL_RE.flags)
      for (const match of v.matchAll(re)) {
        const url = match[0]
        if (url.startsWith('/assets/uploads/')) uploads.add(url)
        else builtin.add(url)
      }
      return
    }
    if (Array.isArray(v)) {
      for (const item of v) visit(item)
      return
    }
    if (v && typeof v === 'object') {
      for (const item of Object.values(v as Record<string, unknown>)) visit(item)
    }
  }
  visit(value)
  return { uploads: [...uploads].sort(), builtin: [...builtin].sort() }
}

export function assetBaseName(url: string): string {
  let raw = url
  const m = raw.match(/^\/assets\/(?:uploads\/)?(.*)$/)
  if (m) raw = m[1]
  raw = raw.split(/[?#]/)[0]
  try {
    raw = decodeURIComponent(raw)
  } catch {
    // keep the raw value if it is not valid percent-encoding
  }
  raw = raw.split(/[\\/]/).pop() || ''
  raw = raw.replace(/[^\p{L}\p{N}._~-]/gu, '_').replace(/^\.+/, '_')
  if (!raw || raw === '.' || raw === '..') raw = 'asset'
  if (raw.length > 100) {
    const dot = raw.lastIndexOf('.')
    const ext = dot > 0 && raw.length - dot <= 12 ? raw.slice(dot) : ''
    raw = raw.slice(0, 100 - ext.length) + ext
  }
  return raw
}

function shortHash(input: string): string {
  let hash = 0x811c9dc5
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i)
    hash = Math.imul(hash, 0x01000193) >>> 0
  }
  return hash.toString(16).padStart(8, '0')
}

function safeZipEntry(name: string): boolean {
  if (!name || name.startsWith('/') || name.includes('\\') || name.includes('\0')) return false
  if (/^[A-Za-z]:/.test(name)) return false
  return name.split('/').every((seg) => seg !== '' && seg !== '.' && seg !== '..')
}

export function buildOrbitArchive(
  project: Project,
  files: Record<string, Uint8Array>,
  opts: OrbitBuildOptions = {},
): { zip: Uint8Array; manifest: OrbitManifest } {
  const refs = collectAssetReferences(project)
  const used = new Set<string>([ORBIT_PROJECT_ENTRY, ORBIT_MANIFEST_ENTRY])
  const entries: OrbitAssetRecord[] = []
  const zipFiles: Record<string, Uint8Array> = {}
  for (const source of refs.uploads) {
    const data = files[source]
    if (!data) throw new Error('缺少素材文件: ' + source)
    const base = assetBaseName(source)
    let archivePath = 'assets/' + base
    if (used.has(archivePath)) archivePath = 'assets/' + shortHash(source) + '-' + base
    for (let i = 2; used.has(archivePath); i++) archivePath = 'assets/' + shortHash(source) + '-' + i + '-' + base
    used.add(archivePath)
    zipFiles[archivePath] = data
    entries.push({
      path: archivePath,
      source,
      kind: 'upload',
      name: base,
      bytes: data.length,
      bundled: true,
    })
  }
  const builtin: OrbitAssetRecord[] = refs.builtin.map((source) => ({
    path: '',
    source,
    kind: 'builtin',
    name: assetBaseName(source),
    bundled: false,
  }))
  const manifest: OrbitManifest = {
    format: ORBIT_FORMAT,
    formatVersion: ORBIT_FORMAT_VERSION,
    app: 'Orbit Studio',
    appVersion: opts.appVersion || ORBIT_APP_VERSION,
    exportedAt: opts.exportedAt || new Date().toISOString(),
    title: project.title || '未命名工程',
    slideCount: project.slides.length,
    assets: entries,
    builtinAssets: builtin,
  }
  const doc = { formatVersion: ORBIT_FORMAT_VERSION, ...project }
  zipFiles[ORBIT_PROJECT_ENTRY] = strToU8(JSON.stringify(doc, null, 2))
  zipFiles[ORBIT_MANIFEST_ENTRY] = strToU8(JSON.stringify(manifest, null, 2))
  const zip = zipSync(zipFiles, { level: 6 })
  return { zip, manifest }
}

export function parseOrbitArchive(data: Uint8Array): ParsedOrbitArchive {
  if (data.length < 4 || data[0] !== 0x50 || data[1] !== 0x4b || (data[2] !== 0x03 && data[2] !== 0x05 && data[2] !== 0x07)) {
    throw new Error('不是有效的 .orbit 工程包（需要 ZIP 容器）')
  }
  let files: Record<string, Uint8Array>
  try {
    files = unzipSync(data)
  } catch {
    throw new Error('工程包解压失败，请确认文件未损坏')
  }
  for (const name of Object.keys(files)) {
    if (!safeZipEntry(name)) throw new Error('工程包包含不安全的路径: ' + name)
  }
  const projectBytes = files[ORBIT_PROJECT_ENTRY]
  if (!projectBytes) throw new Error('工程包缺少 project.json')
  let rawProject: unknown
  try {
    rawProject = JSON.parse(strFromU8(projectBytes))
  } catch {
    throw new Error('工程包中的 project.json 无法解析')
  }
  const project = validateProject(rawProject)
  const version = (rawProject as { formatVersion?: unknown }).formatVersion
  if (typeof version === 'number' && version > ORBIT_FORMAT_VERSION) {
    throw new Error('工程包版本过新（formatVersion=' + version + '），请升级 Orbit Studio')
  }
  let manifest: OrbitManifest | null = null
  if (files[ORBIT_MANIFEST_ENTRY]) {
    try {
      const parsed = JSON.parse(strFromU8(files[ORBIT_MANIFEST_ENTRY]))
      if (!parsed || typeof parsed !== 'object') throw Error()
      manifest = parsed as OrbitManifest
    } catch {
      throw new Error('工程包中的 manifest.json 无法解析')
    }
  }
  const assets: OrbitArchiveAsset[] = []
  for (const [name, bytes] of Object.entries(files)) {
    if (!name.startsWith('assets/')) continue
    const fileName = name.slice('assets/'.length)
    if (!fileName || fileName.includes('/')) continue
    assets.push({ path: name, name: fileName, data: bytes })
  }
  assets.sort((a, b) => a.path.localeCompare(b.path))
  return { project, manifest, assets }
}

export function validateProject(value: unknown): Project {
  if (!value || typeof value !== 'object') throw new Error('工程格式无效')
  const project = value as Project
  if (!Array.isArray(project.slides) || !project.slides.length) throw new Error('工程格式无效')
  project.slides.forEach((slide, index) => {
    if (!slide || typeof slide !== 'object' || !Array.isArray(slide.elements)) {
      throw new Error('工程第 ' + (index + 1) + ' 页格式无效')
    }
    if (typeof slide.name !== 'string' || !slide.name) slide.name = '第 ' + (index + 1) + ' 页'
    if (typeof slide.templateId !== 'string') slide.templateId = ''
    if (typeof slide.background !== 'string') slide.background = '#ffffff'
    if (typeof slide.showGrid !== 'boolean') slide.showGrid = false
  })
  if (typeof project.title !== 'string' || !project.title) project.title = '未命名工程'
  return project
}

export function rewriteAssetUrls<T>(value: T, mapping: Record<string, string>): T {
  const pairs = Object.entries(mapping).sort((a, b) => b[0].length - a[0].length)
  if (!pairs.length) return value
  const visit = (v: unknown): unknown => {
    if (typeof v === 'string') {
      let out = v
      for (const [from, to] of pairs) {
        if (from && out.includes(from)) out = out.split(from).join(to)
      }
      return out
    }
    if (Array.isArray(v)) return v.map(visit)
    if (v && typeof v === 'object') {
      const out: Record<string, unknown> = {}
      for (const [key, item] of Object.entries(v as Record<string, unknown>)) out[key] = visit(item)
      return out
    }
    return v
  }
  return visit(value) as T
}

export function projectFileTitle(title: string): string {
  const base = (title || 'Orbit').replace(/[\\/:*?"<>|]/g, '_').trim() || 'Orbit'
  return base
}
