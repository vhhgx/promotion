<script setup lang="ts">
import { computed, ref, watch, nextTick } from 'vue'
import {
  AlignLeft,
  AlignCenter,
  AlignRight,
  Type,
  Image,
  Square,
  Group,
  Frame,
  Layers,
  Pencil,
  X,
  Plus,
  Code,
  LockKeyhole,
  Grid2x2,
  ChevronDown,
} from '@lucide/vue'
import {
  selection,
  select,
  slide,
  slides,
  index,
  item as n,
  locked,
  drawer,
  add,
  compact,
  openIconPicker,
  syncPageNumberToAll,
} from '../store'
import { flat, fresh, pageText, PAGE_FORMATS, formatPageNumber } from '../model'
import { iconLabel, isLucideIcon, lucideComponent } from '../lucideIcons'
import FontPicker from './FontPicker.vue'
import { BG_PRESETS, SHADOW_PRESETS } from '../templates'
import type { Item, PageFormat } from '../types'
import Num from './Num.vue'
import Paint from './Paint.vue'
import Geometry from './Geometry.vue'
import GroupLayout from './GroupLayout.vue'
import ImageControls from './ImageControls.vue'
import EffectRow from './EffectRow.vue'
import Fill from './Fill.vue'

const textNodes = computed(() =>
  flat(selection.value.length ? selection.value : slide.value.elements).filter(
    (i) => ['text', 'code'].includes(i.type) && !locked(i),
  ),
)
function batch(props: Partial<Item>) {
  textNodes.value.forEach((i) => Object.assign(i, props))
}
function restore(i: number) {
  const [m] = slide.value.stash!.splice(i, 1)
  const c = fresh([m])[0]
  c.x = 100
  c.y = 600
  c.w = c.w || 1000
  c.grow = false
  c.locked = false
  add(c)
}
const effects = [
  ['color', '纯色'],
  ['gradient', '虹彩'],
  ['mark', '荧光笔'],
  ['circle', '圈注'],
]
const typed = computed(() => n.value?.type === 'text' || n.value?.type === 'code')
const line = computed(() => ['arrow', 'brush', 'line'].includes(n.value?.kind || ''))
function toggleGridPattern(enabled: boolean) {
  if (!enabled) {
    if (slide.value.gridPattern) slide.value.gridPattern.enabled = false
    return
  }
  if (!slide.value.gridPattern) {
    const preset = BG_PRESETS.find((p) => p.css === slide.value.background)
    const dark = preset ? /^#(?:fff|f5)/i.test(preset.palette.title) : false
    slide.value.gridPattern = {
      enabled: true,
      style: 'lines',
      size: 40,
      color: dark ? '#ffffff' : '#5b668c',
      opacity: dark ? 0.14 : 0.16,
    }
  } else {
    slide.value.gridPattern.enabled = true
  }
}
function toggleAuto(i: Item) {
  if (i.autoPage) {
    i.text = pageText(i, index.value + 1, slides.value.length)
    i.pageFormat = undefined
  }
  i.autoPage = !i.autoPage
}
function setPageFormat(i: Item, fmt: PageFormat) {
  i.autoPage = true
  i.pageFormat = fmt
  i.text = formatPageNumber(fmt, index.value + 1, slides.value.length)
}
function placePageCorner(i: Item, corner: 'tr' | 'br' | 'bl' | 'tc') {
  const w = i.w || 204
  if (corner === 'tr') {
    i.x = 1200 - 80 - w
    i.y = 74
    i.textAlign = 'right'
  } else if (corner === 'br') {
    i.x = 1200 - 80 - w
    i.y = 1482
    i.textAlign = 'right'
  } else if (corner === 'bl') {
    i.x = 80
    i.y = 1482
    i.textAlign = 'left'
  } else {
    i.x = Math.round((1200 - w) / 2)
    i.y = 74
    i.textAlign = 'center'
  }
}
const commonFont = computed(() => {
  const first = textNodes.value[0]?.fontFamily
  return textNodes.value.every((n) => n.fontFamily === first) ? first : undefined
})

const renaming = ref(false)
const nameInput = ref<HTMLInputElement>()
const icon = computed(() =>
  !selection.value.length
    ? Frame
    : !n.value
      ? Layers
      : n.value.type === 'group'
        ? Group
        : n.value.type === 'image'
          ? Image
          : n.value.type === 'code'
            ? Code
            : typed.value
              ? Type
              : Square,
)
const heading = computed(
  () =>
    n.value?.displayName ||
    n.value?.name ||
    (selection.value.length ? '已选 ' + selection.value.length + ' 个图层' : '画布'),
)
const kind = computed(() =>
  !n.value
    ? ''
    : n.value.type === 'group'
      ? '组合'
      : n.value.type === 'image'
        ? '图片'
        : n.value.type === 'code'
          ? '代码'
          : typed.value
            ? '文字'
            : '图形',
)
watch(n, () => (renaming.value = false))
function rename() {
  if (!n.value || locked(n.value)) return
  renaming.value = true
  nextTick(() => nameInput.value?.select())
}
function done() {
  const val = nameInput.value?.value.trim()
  if (renaming.value && n.value && val) n.value.displayName = val === n.value.name ? undefined : val
  renaming.value = false
}
function toggleBorder(i: Item, enabled: boolean) {
  i.borderWidth = enabled ? 1 : 0
  if (enabled && (!i.borderColor || i.borderColor === 'transparent')) i.borderColor = '#14171f'
}
const weights = ['细体', '常规', '中等', '半粗', '粗体', '特粗', '极粗']
</script>
<template>
  <aside class="right surface" :class="{ shown: drawer === '属性' }">
    <div class="r-header">
      <span class="head-icon"><component :is="icon" /></span>
      <input
        v-if="renaming"
        ref="nameInput"
        aria-label="图层名称"
        :value="heading"
        @blur="done"
        @keydown.enter="done"
        @keydown.esc.stop="renaming = false"
      />
      <template v-else>
        <b class="object-name" :title="heading" @dblclick="rename">{{ heading }}</b>
        <button v-if="n && !locked(n)" title="重命名图层" @click="rename"><Pencil /></button>
      </template>
      <span class="grow" /><small v-if="kind">{{ kind }}</small>
      <button
        v-if="selection.length || compact"
        title="取消选择"
        @click="
          () => {
            select()
            drawer = ''
          }
        "
      >
        <X />
      </button>
    </div>
    <div class="scroll inspector" :key="n?.id || slide.id + '-' + selection.length">
      <template v-if="!selection.length">
        <section class="section">
          <details v-if="slide.stash?.length" class="block stash">
            <summary>暂存内容 · {{ slide.stash.length }}</summary>
            <button class="subrow" v-for="(i, j) in slide.stash" :key="i.id" @click="restore(j)">
              <Plus /><span>{{ i.text || i.name }}</span>
            </button>
          </details>
          <div class="heading">
            <h4>当前页面</h4>
            <span class="context">{{ index + 1 }} / {{ slides.length }}</span>
          </div>
          <label class="row-field"
            >名称<input v-model="slide.name" aria-label="页面名称" type="text"
          /></label>
          <div class="row-field">
            尺寸<span class="size-value">1200 × 1600 px <LockKeyhole /></span>
          </div>
        </section>
        <section class="section"><Fill v-model="slide.background" /></section>
        <section class="section">
          <h4>页面设置</h4>
          <label class="check toggle-grid"
            ><Grid2x2 />对齐参考网格 <span class="context">仅编辑时</span
            ><input type="checkbox" v-model="slide.showGrid"
          /></label>
          <label class="check toggle-grid"
            ><Grid2x2 />背景网格底纹 <span class="context">导出可见</span
            ><input
              type="checkbox"
              :checked="!!slide.gridPattern?.enabled"
              @change="toggleGridPattern(($event.target as HTMLInputElement).checked)"
          /></label>
          <div v-if="slide.gridPattern?.enabled" class="grid-pattern-controls">
            <div class="segments">
              <button
                :class="{ active: slide.gridPattern.style === 'lines' }"
                @click="slide.gridPattern.style = 'lines'"
              >
                方格线
              </button>
              <button
                :class="{ active: slide.gridPattern.style === 'dots' }"
                @click="slide.gridPattern.style = 'dots'"
              >
                点阵
              </button>
            </div>
            <div class="fields">
              <Num
                label="网格间距"
                prefix="间距"
                unit="px"
                :min="12"
                :max="160"
                v-model="slide.gridPattern.size"
              />
              <Num
                label="网格不透明度"
                prefix="透明"
                percent
                :min="0.02"
                :max="1"
                :step="0.02"
                v-model="slide.gridPattern.opacity"
              />
            </div>
            <Paint label="底纹颜色" v-model="slide.gridPattern.color" />
          </div>
          <div class="row-field">
            统一字体<FontPicker
              label="选择整页字体"
              placeholder="选择整页字体"
              :model-value="commonFont"
              @update:model-value="batch({ fontFamily: $event })"
            />
          </div>
        </section>
      </template>
      <div v-else-if="n && locked(n)" class="empty">
        <LockKeyhole />
        <p>请在左侧解锁图层或所属组合</p>
      </div>
      <template v-else>
        <Geometry />
        <div v-if="!n && textNodes.length" class="section">
          <h4>批量排版</h4>
          <div class="field">
            统一字体<FontPicker
              label="选择字体"
              placeholder="选择字体"
              :model-value="commonFont"
              @update:model-value="batch({ fontFamily: $event })"
            />
          </div>
          <Paint label="文字颜色" @update:model-value="batch({ color: $event })" />
          <div class="segments">
            <button v-for="a in ['left', 'center', 'right'] as const" @click="batch({ textAlign: a })">
              {{ a === 'left' ? '居左' : a === 'center' ? '居中' : '居右' }}
            </button>
          </div>
        </div>
        <template v-if="n">
          <GroupLayout v-if="n.type === 'group'" :group="n" />
          <ImageControls v-if="n.type === 'image'" :image="n" />
          <div class="section typography" v-if="typed">
            <h4>{{ n.type === 'code' ? '代码' : '文字' }}</h4>
            <label
              v-if="n.autoPage || /\d+\s*[/–]\s*\d+|^(?:KOI|LUMINA) \/\/ \d+$/.test(n.text || '')"
              class="check"
              ><input type="checkbox" :checked="n.autoPage" @change="toggleAuto(n)" />自动页码</label
            >
            <div v-if="n.autoPage" class="page-widget-controls">
              <div class="field">
                页码格式
                <select
                  aria-label="页码格式"
                  :value="n.pageFormat || 'slash-pad'"
                  @change="setPageFormat(n, ($event.target as HTMLSelectElement).value as PageFormat)"
                >
                  <option v-for="fmt in PAGE_FORMATS" :key="fmt.id" :value="fmt.id">
                    {{ formatPageNumber(fmt.id, index + 1, slides.length) }}（{{ fmt.label }}）
                  </option>
                </select>
              </div>
              <div class="segments" aria-label="快捷位置">
                <button title="放到右上角" @click="placePageCorner(n, 'tr')">右上</button>
                <button title="放到右下角" @click="placePageCorner(n, 'br')">右下</button>
                <button title="放到左下角" @click="placePageCorner(n, 'bl')">左下</button>
                <button title="放到顶部居中" @click="placePageCorner(n, 'tc')">顶中</button>
              </div>
              <button
                v-if="slides.length > 1"
                class="line-btn sync-page-btn"
                @click="syncPageNumberToAll(n)"
              >
                同步样式到全部 {{ slides.length }} 页
              </button>
            </div>
            <label class="field">
              <textarea
                v-if="n.autoPage"
                :value="pageText(n, index + 1, slides.length)"
                readonly
                rows="1"
              /><textarea
                v-else
                :key="n.id"
                v-model="n.text"
                :aria-label="n.type === 'code' ? '代码内容' : '文字内容'"
                :rows="n.type === 'code' ? 6 : 1"
              />
            </label>
            <p class="hint" v-if="n.type === 'code'">用 #! 或 ## 在行尾添加批注。</p>
            <div v-if="n.type === 'code'" class="fields">
              <Paint label="关键字与批注" v-model="n.accentColor" /><Paint
                label="次要批注"
                v-model="n.subColor"
              />
            </div>

            <div class="field family">
              <FontPicker label="字体" v-model="n.fontFamily" />
            </div>
            <div class="fields">
              <Num v-model="n.fontSize" label="字号" unit="px" :min="1" />
              <label class="field"
                ><select aria-label="字重" v-model="n.fontWeight" :disabled="n.fontFamily === 'KingGothic'">
                  <option v-for="(name, k) in weights" :value="300 + k * 100">
                    {{ name }} {{ 300 + k * 100 }}
                  </option>
                </select></label
              >
              <p class="hint" v-if="n.fontFamily === 'KingGothic'">该字体仅有单一字重，可用描边加粗。</p>
              <Num label="行高" v-model="n.lineHeight" :min="0.2" percent /><Num
                label="字距"
                unit="px"
                v-model="n.letterSpacing"
                :step="0.5"
              />
            </div>
            <div v-if="n.type === 'text'" class="segments">
              <button
                v-for="(a, k) in ['left', 'center', 'right'] as const"
                :title="['文字左对齐', '文字居中', '文字右对齐'][k]"
                :class="{ active: n.textAlign === a }"
                @click="n.textAlign = a"
              >
                <component :is="[AlignLeft, AlignCenter, AlignRight][k]" />
              </button>
            </div>
            <Num
              v-if="n.type === 'text'"
              label="换行宽度"
              unit="px"
              auto
              :min="0"
              v-model="n.w"
              @update:model-value="n.grow = false"
            />
          </div>
          <div class="section colour" v-if="typed">
            <Paint label="文字颜色" v-model="n.color" />
            <div class="swatches">
              <button
                v-for="color in ['#141d43', '#ffffff', '#304ffe', '#9054fa', '#ef4c74', '#f97316', '#10a58b']"
                :style="{ background: color }"
                :class="{ on: n.color?.toLowerCase() === color }"
                :title="color"
                @click="n.color = color"
              />
            </div>
          </div>
          <details class="section" v-if="n.type === 'text'" :open="!!n.highlight || !!n.marks?.length">
            <summary>局部高亮</summary>
            <template v-for="(m, k) in n.marks" :key="k"
              ><div class="inline">
                <input v-model="m.word" placeholder="输入要高亮的词" /><button
                  title="删除高亮"
                  @click="n.marks?.splice(k, 1)"
                >
                  <X />
                </button>
              </div>
              <div class="fields">
                <Paint label="高亮色" compact v-model="m.color" /><label class="field"
                  >样式<select v-model="m.effect">
                    <option v-for="e in effects" :value="e[0]">{{ e[1] }}</option>
                  </select></label
                >
              </div></template
            >
            <input v-model="n.highlight" type="text" placeholder="输入要高亮的词" />
            <div class="fields">
              <Paint label="高亮色" compact v-model="n.highlightColor" /><label class="field"
                >样式<select v-model="n.highlightStyle">
                  <option v-for="e in effects" :value="e[0]">{{ e[1] }}</option>
                </select></label
              >
            </div>
            <button
              class="link"
              @click="(n.marks ??= []).push({ word: '', effect: 'color', color: '#ef4444' })"
            >
              <Plus />再加一个关键词
            </button>
          </details>

          <EffectRow
            v-if="typed"
            title="文字描边"
            :active="!!n.strokeWidth"
            @toggle="
              (v) => {
                n!.strokeWidth = v ? 1 : 0
                if (v && !n!.strokeColor) n!.strokeColor = '#ffffff'
              }
            "
          >
            <div class="fields">
              <Num label="描边粗细" prefix="粗细" unit="px" v-model="n.strokeWidth" :min="0" />
              <Paint label="描边色" compact v-model="n.strokeColor" /></div
          ></EffectRow>
          <EffectRow
            v-if="typed"
            title="文字阴影"
            :active="!!n.textShadow"
            @toggle="n.textShadow = $event ? '0 4px 12px #0004' : undefined"
          >
            <select aria-label="文字阴影" v-model="n.textShadow">
              <option :value="undefined">无</option>
              <option value="0 4px 12px #0004">柔和</option>
              <option value="4px 5px 0 #0005">硬影</option>
              <option value="0 0 16px currentColor">发光</option>
            </select>
          </EffectRow>
          <div class="section" v-if="line || n.kind === 'icon' || n.kind === 'toggle'">
            <div v-if="n.kind === 'icon'" class="field">
              图标
              <button
                class="font-trigger icon-trigger"
                aria-label="更换图标"
                @click="openIconPicker(n)"
              >
                <span class="icon-trigger-label">
                  <component
                    v-if="lucideComponent(n.icon)"
                    :is="lucideComponent(n.icon)"
                    :size="16"
                    :stroke-width="n.strokeWidth || 1.9"
                  />
                  <span>{{ iconLabel(n.icon) }}</span>
                </span>
                <ChevronDown />
              </button>
            </div>
            <template v-if="n.kind === 'toggle'"
              ><label class="check"><input type="checkbox" v-model="n.on" />开关开启</label
              ><Num label="滑块边距" v-model="n.knobPad" :min="0" /><Paint
                label="滑块颜色"
                v-model="n.knobColor"
            /></template>
            <Paint v-else :label="line ? '线条颜色' : '图标颜色'" v-model="n.color" />
            <div class="swatches" v-if="n.kind === 'icon'">
              <button
                v-for="color in ['#141d43', '#ffffff', '#304ffe', '#9054fa', '#ef4c74', '#f97316', '#10a58b']"
                :key="color"
                :style="{ background: color }"
                :class="{ on: n.color?.toLowerCase() === color }"
                :title="color"
                @click="n.color = color"
              />
            </div>
            <div class="fields" v-if="n.kind === 'icon' && isLucideIcon(n.icon)">
              <Num
                label="线条粗细"
                prefix="线宽"
                :min="0.5"
                :max="4"
                :step="0.2"
                :fallback="1.9"
                v-model="n.strokeWidth"
              />
              <Num
                label="内边距"
                prefix="留白"
                unit="px"
                :min="0"
                :model-value="n.paddingX || 0"
                @update:model-value="
                  (v) => {
                    if (!n) return
                    n.paddingX = v ?? 0
                    n.paddingY = v ?? 0
                  }
                "
              />
            </div>
            <div class="fields" v-if="line && n.kind !== 'line'">
              <Num label="线条粗细" :min="0" v-model="n.strokeWidth" /><Num
                label="弯曲控制点"
                v-model="n.curve"
              /><Num label="虚线间隔" :min="0" v-model="n.dash" />
            </div>
          </div>

          <details v-if="!line" class="section" :open="!typed">
            <summary>{{ typed ? '文本框外观' : '外观' }}</summary>
            <Paint v-model="n.bgColor" label="背景填充" />
            <Num
              v-if="n.kind !== 'circle' && n.type !== 'image'"
              label="圆角"
              :min="0"
              unit="px"
              v-model="n.radius"
            />
            <template v-if="typed">
              <div class="fields">
                <Num label="水平留白" :min="0" v-model="n.paddingX" /><Num
                  label="垂直留白"
                  :min="0"
                  v-model="n.paddingY"
                />
              </div>
              <label class="check"
                ><input
                  type="checkbox"
                  :checked="!!n.strikeColor"
                  @change="n.strikeColor = n.strikeColor ? '' : '#e64538'"
                />删除线</label
              >
              <Paint v-if="n.strikeColor" label="删除线颜色" v-model="n.strikeColor"
            /></template>
          </details>
          <EffectRow
            v-if="!line"
            :title="typed ? '文本框边框' : '边框'"
            :active="!!n.borderWidth"
            @toggle="toggleBorder(n, $event)"
          >
            <div class="border-controls">
              <Num
                label="边框粗细"
                prefix="粗细"
                unit="px"
                :min="0"
                v-model="n.borderWidth"
                @update:model-value="
                  (v) => {
                    if (n && v && (!n.borderColor || n.borderColor === 'transparent'))
                      n.borderColor = '#14171f'
                  }
                "
              />
              <Paint v-model="n.borderColor" label="边框颜色" fallback="#14171f" />
            </div>
          </EffectRow>
          <EffectRow
            v-if="!line"
            :title="typed ? '文本框阴影' : '阴影'"
            :active="!!n.shadow && n.shadow !== 'none'"
            @toggle="n.shadow = $event ? 'soft' : 'none'"
          >
            <select aria-label="阴影" v-model="n.shadow">
              <option v-for="s in SHADOW_PRESETS" :value="s.id">{{ s.label }}</option>
            </select>
          </EffectRow>
        </template>
      </template>
    </div>
  </aside>
</template>
