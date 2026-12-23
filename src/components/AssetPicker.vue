<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { X, Upload } from '@lucide/vue'
import { backgroundTarget, assets, assetPicker, useImage, item, upload, message } from '../store'
const dialog = ref<HTMLDialogElement>()
onMounted(() => dialog.value?.showModal())
function chooseFile(input: HTMLInputElement) {
  upload(input.files?.[0])
  input.value = ''
}
</script>
<template>
  <dialog
    class="asset-picker"
    ref="dialog"
    @cancel="assetPicker = false"
    @click.self="assetPicker = false"
    aria-label="图片素材"
  >
    <div class="asset-body" @dragover.prevent @drop.prevent="upload($event.dataTransfer?.files[0])">
      <div class="panel-head">
        <strong>{{
          backgroundTarget ? '选择背景图片' : item?.type === 'image' ? '替换图片' : '插入图片'
        }}</strong><button @click="assetPicker = false" title="关闭"><X /></button>
      </div>
      <label class="upload"
        ><Upload />上传或拖入图片<input
          type="file"
          accept="image/png,image/jpeg,image/webp"
          hidden
          @change="chooseFile($event.target as HTMLInputElement)"
      /></label>
      <p class="hint" v-if="message">{{ message }}</p>
      <div class="tiles scroll">
        <button class="asset" v-for="a in assets" :key="a.url" @click="useImage(a)">
          <img :src="a.url" loading="lazy" alt="" /><span>{{ a.label }}</span>
        </button>
      </div>
    </div>
  </dialog>
</template>
