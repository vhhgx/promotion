import { ref } from 'vue'
import type { TemplateEntry } from './catalog'
import type { Slide } from './types'
import { slide, toast } from './store'
import { clone } from './model'
import { uid } from './templates'
const prefix = 'orbit_studio_templates_v1_'
const legacyPrefix = 'lumina_studio_templates_v1_'
function read<T>(key: string): T[] {
  try {
    const raw = localStorage.getItem(prefix + key) ?? localStorage.getItem(legacyPrefix + key)
    const data = JSON.parse(raw || '[]')
    if (Array.isArray(data)) return data
  } catch {
    toast('无法读取本地模板或收藏')
  }
  return []
}
export const mine = ref(
  read<TemplateEntry>('mine').filter(
    (t) => t?.slides?.length && t.slides.every((s) => Array.isArray(s.elements)),
  ),
)
export const favorites = ref(read<string>('favorites'))
function persist(k: string, value: unknown) {
  try {
    localStorage.setItem(prefix + k, JSON.stringify(value))
    return true
  } catch {
    toast('本地空间不足，保存失败，请先备份工程或清理存储')
    return false
  }
}
export function savePage(target?: Slide | Event) {
  const s = target && 'elements' in target ? target : slide.value
  const name = prompt('模板名称', s.name + ' · 我的模板')?.trim()
  if (!name) return
  const next = [{ id: uid('custom'), name, kind: '我的模板', slides: [clone(s)] }, ...mine.value]
  if (!persist('mine', next)) return
  mine.value = next
  toast('已存到模板中心的「我的模板」')
}
export function heart(id: string) {
  const next = favorites.value.includes(id)
    ? favorites.value.filter((s) => s !== id)
    : [...favorites.value, id]
  if (persist('favorites', next)) favorites.value = next
}
export function drop(s: TemplateEntry) {
  const next = mine.value.filter((m) => m.id !== s.id)
  if (!persist('mine', next)) return
  mine.value = next
  if (favorites.value.includes(s.id)) heart(s.id)
  toast('已删除模板「' + s.name + '」')
}
