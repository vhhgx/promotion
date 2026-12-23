<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { Download, Trash2, ChevronLeft, ChevronRight, X, RefreshCw } from '@lucide/vue'
import { gallery, reload, api, toast, apply, keep } from '../store'
import { download } from '../download'
import { TEMPLATES } from '../templates'
import type { Artwork } from '../types'
const filter = ref('全部'),
  light = ref(-1),
  armedDeleteId = ref('')
let armedDeleteTimer = 0
function matches(i: Artwork, f: string) {
  const t = TEMPLATES.find((t) => t.id === i.templateId)
  return f === '全部' || (i.isExport ? f === '我的导出' : t ? t.category === f : f === '参考图')
}
const list = computed(() => gallery.value.filter((i) => matches(i, filter.value)))
const current = computed(() => list.value[light.value])
function step(d: number) {
  light.value = (light.value + d + list.value.length) % list.value.length
}
function key(e: KeyboardEvent) {
  if (!current.value) return
  if (e.key === 'Escape') light.value = -1
  else if (e.key === 'ArrowLeft') step(-1)
  else if (e.key === 'ArrowRight') step(1)
}
onMounted(() => window.addEventListener('keydown', key))
onUnmounted(() => window.removeEventListener('keydown', key))
async function del(i: Artwork) {
  if (armedDeleteId.value !== i.id) {
    armedDeleteId.value = i.id
    clearTimeout(armedDeleteTimer)
    armedDeleteTimer = window.setTimeout(() => {
      if (armedDeleteId.value === i.id) armedDeleteId.value = ''
    }, 3200)
    return
  }
  armedDeleteId.value = ''
  clearTimeout(armedDeleteTimer)
  try {
    await api('/api/gallery?id=' + encodeURIComponent(i.id), { method: 'DELETE' })
    await reload()
    toast('已删除导出图片')
  } catch {
    toast('删除失败')
  }
}
const title = (i: Artwork) => i.title.replace(/^V\d+-\w+\s*/, '')
async function save(i: Artwork) {
  try {
    await download(i.url, i.filename)
  } catch {
    toast('下载失败')
  }
}
</script>
<template>
  <section class="gallery">
    <div class="filters">
      <button
        v-for="f in ['全部', '我的导出', '封面', '内页', '参考图']"
        :class="{ current: filter === f }"
        @click="filter = f"
      >
        {{ f }} {{ gallery.filter((i) => matches(i, f)).length }}</button
      ><span class="grow" /><label class="check"
        ><input type="checkbox" v-model="keep" />套用时保留文案和图片</label
      ><button title="刷新" @click="reload"><RefreshCw /></button>
    </div>
    <div v-if="!list.length" class="empty">暂无作品</div>
    <div class="gallery-grid">
      <article v-for="(i, k) in list" :key="i.id">
        <button class="cover" @click="light = k"><img :src="i.url" loading="lazy" :alt="title(i)" /></button>
        <strong :title="i.filename">{{ title(i) }}</strong>
        <div class="inline">
          <button class="line-btn" v-if="i.templateId" @click="apply(i.templateId)">套用模板</button
          ><span class="grow" /><button
            class="danger"
            :class="{ armed: armedDeleteId === i.id }"
            v-if="i.isExport"
            @click="del(i)"
            :title="armedDeleteId === i.id ? '再次点击确认删除' : '删除'"
          >
            <Trash2 /><template v-if="armedDeleteId === i.id">确认</template></button
          ><a :href="i.url" @click.prevent="save(i)" title="下载"><Download /></a>
        </div>
      </article>
    </div>
    <div class="overlay" v-if="current" @click.self="light = -1">
      <button class="close" @click="light = -1"><X /></button
      ><button @click="step(-1)"><ChevronLeft /></button>
      <div class="light">
        <img :src="current.url" alt="" />
        <div class="inline">
          <button v-if="current.templateId" @click="apply(current.templateId)">套用模板</button
          ><a :href="current.url" @click.prevent="save(current)">下载原图</a>
        </div>
      </div>
      <button @click="step(1)"><ChevronRight /></button>
    </div>
  </section>
</template>
