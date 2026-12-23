<script setup lang="ts">
import { onMounted, onBeforeUnmount, ref } from 'vue'
import { X } from '@lucide/vue'
defineProps<{ title: string }>()
const emit = defineEmits<{ close: [] }>()
const popup = ref<HTMLDialogElement>()
onMounted(() => popup.value?.showModal())
onBeforeUnmount(() => popup.value?.close())
</script>
<template>
  <Teleport to="body">
    <dialog
      ref="popup"
      class="inspector-popup"
      :aria-label="title"
      @cancel.prevent="emit('close')"
      @click.self="emit('close')"
      @keydown.stop
    >
      <div class="popup-body">
        <header>
          <strong>{{ title }}</strong><span class="grow" /><slot name="actions" /><button
            :aria-label="'关闭' + title"
            @click="emit('close')"
          >
            <X />
          </button>
        </header>
        <slot />
      </div>
    </dialog>
  </Teleport>
</template>
<style>
dialog.inspector-popup {
  position: fixed;
  inset: 76px 12px auto auto;
  margin: 0;
  background: white;
  border-radius: 15px;
  box-shadow:
    0 12px 42px #212d512b,
    0 0 0 1px #25315b17;
  overflow: hidden;
}
dialog.inspector-popup::backdrop {
  background: transparent;
  backdrop-filter: none;
}
.popup-body {
  width: min(356px, calc(100vw - 24px));
  height: min(616px, calc(100dvh - 88px));
  display: flex;
  flex-direction: column;
  font-size: 13px;
}
.popup-body > header {
  padding: 13px 13px 9px 18px;
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 15px;
}
.popup-body > header button {
  color: #656c82;
  min-height: 28px;
  padding: 0 6px;
}
.popup-body .segments {
  margin: 2px 15px 10px;
  flex: none;
}
.popup-body .segments button {
  padding-inline: 3px;
}
.popup-body footer {
  font-size: 12px;
  padding: 10px 18px;
  border-top: 1px solid var(--border);
  color: #676f83;
}
@media (max-width: 1039px) {
  dialog.inspector-popup {
    inset: 0;
    margin: auto;
  }
  .popup-body {
    height: min(590px, calc(100dvh - 24px));
  }
  dialog.inspector-popup::backdrop {
    background: #12162d42;
  }
}
</style>
