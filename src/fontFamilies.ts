import { shallowRef, ref } from 'vue'
import { FONT_OPTIONS } from './templates'

interface LocalFamily {
  family: string
  label: string
  chinese: boolean
}
export interface Family extends LocalFamily {
  id: string
  local: boolean
}
export const builtins: Family[] = FONT_OPTIONS.map((f) => ({
  id: f.id,
  label: f.label,
  family: f.id,
  chinese: f.id !== 'JBMono',
  local: false,
}))
export const localFamilies = shallowRef<Family[]>([])
export const fontState = ref<'idle' | 'busy' | 'ready' | 'unavailable'>('idle')
const prefix = 'local:'
export const localName = (id?: string) => (id?.startsWith(prefix) ? id.slice(prefix.length) : '')

// 字体名随工程保存。即使字体列表还未打开，画布、缩略图和导出也能直接使用它。
export function fontCss(id?: string) {
  const name = localName(id)
  if (name) return JSON.stringify(name) + ", 'AlibabaPuHuiTi3', sans-serif"
  return FONT_OPTIONS.find((f) => f.id === id)?.css
}
export function fontLabel(id?: string) {
  return (
    builtins.find((f) => f.id === id)?.label ||
    localFamilies.value.find((f) => f.id === id)?.label ||
    localName(id)
  )
}
function install(items: LocalFamily[]) {
  const sort = new Intl.Collator('zh-CN', { numeric: true })
  localFamilies.value = items
    .map((f) => ({ ...f, id: prefix + f.family, local: true }))
    .sort((a, b) => Number(b.chinese) - Number(a.chinese) || sort.compare(a.label, b.label))
  fontState.value = items.length ? 'ready' : 'unavailable'
}
export async function loadFamilies(refresh = false) {
  if (fontState.value === 'busy' || (!refresh && fontState.value !== 'idle')) return
  fontState.value = 'busy'
  try {
    const res = await fetch('/api/fonts')
    if (!res.ok) throw Error()
    const { items } = await res.json()
    install(items)
  } catch {
    fontState.value = 'unavailable'
  }
}
// 没有 Fontconfig 时，由用户点击按钮后再申请浏览器本地字体权限。
export const browserFonts = (window as Window & { queryLocalFonts?: () => Promise<{ family: string }[]> })
  .queryLocalFonts
export async function requestBrowserFonts() {
  if (!browserFonts) return
  fontState.value = 'busy'
  try {
    const families = new Set((await browserFonts.call(window)).map((f) => f.family))
    install(
      [...families].map((family) => ({
        family,
        label: family,
        chinese: /\p{Script=Han}|CJK|Chinese/iu.test(family),
      })),
    )
  } catch {
    fontState.value = 'unavailable'
  }
}
