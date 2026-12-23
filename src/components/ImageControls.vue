<script setup lang="ts">
import { RefreshCw, Crop, RotateCcw } from '@lucide/vue'
import type { Item } from '../types'
import { panel, drawer, crop } from '../store'
import Num from './Num.vue'
import Paint from './Paint.vue'
const props = defineProps<{ image: Item }>()
function reset() {
  Object.assign(props.image, { cropX: 0, cropY: 0, cropZoom: 1, focusX: 0, focusY: 0 })
}
function editCrop() {
  crop.value = !crop.value
  drawer.value = ''
}
</script>
<template>
  <section class="section">
    <div class="heading">
      <h4>图片</h4>
      <span class="grow" /><button class="link" @click="reset" title="重置裁剪"><RotateCcw />重置</button>
    </div>
    <button class="replace" @click="panel('素材')">
      <img :src="image.imageUrl" alt="" /><span><RefreshCw />替换图片</span>
    </button>
    <div class="segments">
      <button :class="{ active: image.fit === 'cover' }" @click="image.fit = 'cover'">铺满裁切</button>
      <button :class="{ active: image.fit === 'contain' }" @click="image.fit = 'contain'">完整显示</button>
    </div>
    <div class="fields">
      <Num
        label="图片缩放"
        prefix="缩放"
        v-model="image.cropZoom"
        :min="0.1"
        :max="10"
        :fallback="1"
        percent
      />
      <button class="line-btn" :class="{ active: crop }" @click="editCrop">
        <Crop />{{ crop ? '完成裁剪' : '拖动裁剪' }}
      </button>
      <Num label="圆角" v-model="image.radius" :min="0" unit="px" />
      <Num label="外框留白" prefix="留白" v-model="image.framePadding" :min="0" unit="px" />
    </div>
    <details class="block" :open="crop">
      <summary>裁剪参数</summary>
      <div class="fields">
        <Num label="偏移 X" v-model="image.cropX" /><Num label="偏移 Y" v-model="image.cropY" />
        <Num label="焦点 X %" prefix="焦点 X" unit="%" v-model="image.focusX" :min="0" :max="100" />
        <Num label="焦点 Y %" prefix="焦点 Y" unit="%" v-model="image.focusY" :min="0" :max="100" />
      </div>
    </details>
    <details class="block" :open="!!image.phoneFrame">
      <summary>手机外观</summary>
      <label class="check"><input type="checkbox" v-model="image.phoneFrame" />显示手机刘海</label>
      <div v-if="image.phoneFrame" class="fields">
        <Num label="刘海宽度" :fallback="86" :min="0" v-model="image.notchW" />
        <Num label="刘海高度" :fallback="20" :min="0" v-model="image.notchH" />
        <Num label="顶部偏移" :fallback="10" v-model="image.notchY" />
        <Paint label="刘海颜色" compact v-model="image.notchColor" fallback="#14171f" />
      </div>
    </details>
  </section>
</template>
