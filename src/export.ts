import { h, render, ref } from 'vue'
import { zipSync } from 'fflate'
import Scene from './components/Scene.vue'
import fonts from './fonts.css?raw'
import { slides, index, api, toast, doc, reload } from './store'
import { pad, clone } from './model'
import { download } from './download'
import type { Slide } from './types'
export const busy = ref('')
function html(slide: Slide, page: number, count: number) {
  const root = document.createElement('div')
  render(h(Scene, { slide, page, count }), root)
  const markup = root.innerHTML
  render(null, root)
  return (
    '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><style>' +
    fonts +
    '*{box-sizing:border-box;margin:0;padding:0}body{overflow:hidden;-webkit-font-smoothing:antialiased}</style></head><body>' +
    markup +
    '</body></html>'
  )
}
// Local MCP bridge: the Go backend asks the main window for render-ready HTML
// for a draft slide, reusing the same Scene + fonts pipeline as UI export.
declare global {
  interface Window {
    __orbitRenderHTML?: (slide: Slide, page: number, count: number) => string
  }
}
if (typeof window !== 'undefined') {
  window.__orbitRenderHTML = (slide, page, count) => html(slide, page, count)
}
export async function exportPages(all: boolean) {
  if (busy.value) return
  const list = clone(slides.value),
    pages = all ? list.map((_, i) => i) : [index.value]
  const files: Record<string, Uint8Array> = {}
  try {
    for (const [idx, i] of pages.entries()) {
      busy.value = '导出中 ' + (idx + 1) + ' / ' + pages.length
      const s = list[i]
      const data = await api<{ filename: string; url: string }>('/api/render', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          html: html(s, i + 1, list.length),
          filename: pad(i + 1) + '-' + s.name + '-' + Date.now().toString(36),
        }),
      })
      if (!all) await download(data.url, data.filename)
      else {
        const res = await fetch(data.url)
        if (!res.ok) throw Error('无法读取第 ' + (i + 1) + ' 页')
        files[data.filename] = new Uint8Array(await res.arrayBuffer())
      }
    }
    if (all) {
      const url = URL.createObjectURL(
        new Blob([new Uint8Array(zipSync(files, { level: 0 }))], { type: 'application/zip' }),
      )
      await download(url, (doc.value.title || 'Orbit') + '.zip')
      setTimeout(() => URL.revokeObjectURL(url), 30000)
    }
    toast('已导出 ' + pages.length + ' 张 PNG，并收录到作品库')
  } catch (e) {
    toast('导出失败 ' + String(e).slice(0, 80))
  } finally {
    busy.value = ''
    reload()
  }
}
