// Build-time: turn the frontend template catalog into a stable JSON bundle
// (resources/templates.json) that the Go MCP server reads at runtime.
// Run with: node --experimental-strip-types scripts/export-templates.mjs
import { writeFileSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { sets, singles } from '../src/catalog.ts'
import { purposes } from '../src/singlePages.ts'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')

const nameSlug = {
  下一节: 'next',
  下拉箭头: 'down-arrow',
  中文译文: 'translation',
  主按钮字: 'primary-btn-text',
  主标题: 'title',
  '主标题 · 强调': 'title-accent',
  '主标题 · 第一行': 'title-1',
  '主标题 · 第二行': 'title-2',
  主题: 'topic',
  举例: 'example',
  事项: 'item',
  任务: 'task',
  优势说明: 'benefit',
  会议名称: 'meeting-name',
  保存状态: 'saved-state',
  具体时间: 'exact-time',
  内容: 'content',
  分类: 'category',
  前缀: 'prefix',
  副标题: 'subtitle',
  功能名称: 'feature-name',
  勾选: 'check',
  单位: 'unit',
  卡片标题: 'card-title',
  原主题: 'old-topic',
  原写法: 'old-copy',
  原句: 'old-sentence',
  原文: 'original',
  发件人: 'sender',
  取消字: 'cancel-text',
  右上刊号: 'issue-no',
  右上编号: 'issue-no',
  右上页码: 'page-no-tr',
  右下角引导: 'cta-br',
  右下角标语: 'tagline-br',
  右下角页码: 'page-no-br',
  右侧文字: 'right-text',
  右列标题: 'right-col-title',
  名称: 'name',
  名签字: 'signature',
  吐司标题: 'toast-title',
  吐司说明: 'toast-desc',
  启动命令: 'start-cmd',
  命令: 'command',
  品牌: 'brand',
  品牌名: 'brand-name',
  品牌名称: 'brand-name',
  回答: 'answer',
  图标: 'icon',
  图标字: 'icon-text',
  备注: 'note',
  对勾: 'checkmark',
  导语: 'lead',
  左上品牌: 'brand-tl',
  左上栏标: 'label-tl',
  左上角标: 'kicker-tl',
  左下备注: 'note-bl',
  左下角备注: 'note-bl',
  左下角文案: 'copy-bl',
  左侧文字: 'left-text',
  左列标题: 'left-col-title',
  巨型数字: 'big-number',
  序号: 'index',
  底注: 'footnote',
  底部作者签名: 'author-sign',
  底部右侧: 'bottom-right',
  底部品牌: 'bottom-brand',
  底部左侧: 'bottom-left',
  底部极简斜杠参数: 'bottom-specs',
  底部版权行: 'copyright',
  底部说明: 'bottom-note',
  底部页码: 'page-no-bottom',
  底部黑条右字: 'footer-right',
  底部黑条左字: 'footer-left',
  引导: 'guide',
  待办: 'todo',
  徽章主数字: 'badge-number',
  徽章小标: 'badge-label',
  徽章说明: 'badge-desc',
  总数: 'total',
  批注: 'annotation',
  指令文案: 'command-copy',
  按钮: 'button',
  按钮文字: 'button-text',
  提示: 'hint',
  提示符: 'prompt',
  提示语: 'hint-text',
  操作: 'action',
  支持平台: 'platforms',
  收件人: 'recipient',
  改写: 'rewrite',
  数值: 'value',
  数字: 'number',
  数字单位说明: 'number-unit',
  数据: 'data',
  数量: 'count',
  文案: 'copy',
  新主题: 'new-topic',
  方向: 'direction',
  日期: 'date',
  日期范围: 'date-range',
  时刻: 'time',
  时间: 'time',
  明日安排: 'tomorrow',
  星期: 'weekday',
  星芒点缀: 'sparkle',
  更多: 'more',
  未读数: 'unread',
  标签: 'label',
  标签字: 'label-text',
  标签文字: 'label-text',
  标记: 'marker',
  标题: 'title',
  栏目: 'column',
  栏目标签: 'column-label',
  检查项: 'check-item',
  模型名: 'model-name',
  模型标签: 'model-tag',
  正文: 'body',
  正文段落: 'paragraph',
  步骤名称: 'step-name',
  步骤标签: 'step-label',
  步骤标题: 'step-title',
  步骤说明: 'step-desc',
  注解标题: 'note-title',
  版本号: 'version',
  状态: 'status',
  目录: 'toc',
  窗口名: 'window-name',
  窗口标题: 'window-title',
  章节号: 'chapter-no',
  章节名: 'chapter-name',
  章节摘要: 'chapter-desc',
  章节标题: 'chapter-title',
  端口映射: 'ports',
  笔记: 'notes',
  简介: 'intro',
  箭头: 'arrow',
  类别: 'kind',
  系列: 'series',
  索引: 'index',
  结论: 'conclusion',
  结语: 'closing',
  统计: 'stats',
  编号: 'issue-no',
  署名: 'byline',
  英文例句: 'en-example',
  英文原文: 'en-original',
  英文标题: 'en-title',
  菜单: 'menu',
  菜单栏右字: 'menu-right',
  菜单栏左字: 'menu-left',
  落款: 'signoff',
  蓝块简介: 'blue-note',
  装饰大引号: 'big-quote',
  要点: 'point',
  '观点主句 · 第一行': 'thesis-1',
  '观点主句 · 第二行': 'thesis-2',
  角标: 'kicker',
  解决方案: 'solution',
  警告: 'warning',
  译文: 'translation-text',
  语言: 'language',
  说明: 'desc',
  说明文案: 'desc-copy',
  说明条: 'desc-bar',
  账号: 'account',
  贴纸副标题: 'sticker-sub',
  贴纸标题: 'sticker-title',
  进度说明: 'progress-note',
  里程碑: 'milestone',
  钴蓝巨型数字: 'blue-big-number',
  错误说明: 'error-desc',
  问号: 'q-mark',
  问题: 'question',
  问题说明: 'issue-desc',
  阶段: 'phase',
  页指: 'page-ref',
  页码: 'page-no',
  页脚: 'footer',
  顶栏中: 'topbar-center',
  顶栏右: 'topbar-right',
  顶栏左: 'topbar-left',
  顶部副题: 'top-subtitle',
  顶部引导语: 'top-lead',
  顶部英文眉标: 'eyebrow',
  顶部金字眉标: 'gold-eyebrow',
  项名: 'item-name',
  项目: 'item',
  项目说明: 'item-desc',
  首字母: 'initial',
  // image item names
  主界面截图: 'image-main',
  微倾主界面: 'image-main',
  骑跨主界面: 'image-main',
  成品主界面: 'image-main',
  液态玻璃框界面: 'image-glass',
  黑边金属框屏幕: 'image-screen',
  瑞士硬框截图: 'image-screen',
  手机模型: 'image-phone',
  '手机PWA壳': 'image-phone',
  '手机 PWA 壳': 'image-phone',
  产品窗口: 'image-window',
  复古硬阴影窗截图: 'image-window',
  奶油白框主界面: 'image-cream',
  手账黑边界面: 'image-pad',
  柔和白框主界面: 'image-soft',
  细金边框主界面: 'image-gold',
  桌面与收件箱: 'image-desk',
  桌面主界面: 'image-desk',
  前景主界面: 'image-front',
  后景虚化截图: 'image-back',
  流光主界面: 'image-flow',
  'Bento大主图': 'image-bento',
  配图: 'image-photo',
  桌面实拍: 'image-photo',
  // 中性系列样板：山雀书店 / FlowNote
  刊头: 'masthead',
  页脚右: 'footer-right',
  卷首语: 'lead',
  底部说明: 'bottom-note',
  数据标签: 'stat-label',
  数据说明: 'stat-note',
  统计说明: 'stat-caption',
  年度金句: 'quote',
  选书序号: 'book-index',
  书名: 'book-title',
  推荐语: 'book-note',
  推荐店员: 'book-staff',
  选书说明: 'book-caption',
  活动标签: 'event-tag',
  活动名称: 'event-name',
  活动时间: 'event-time',
  活动说明: 'event-desc',
  活动备注: 'event-note',
  到店地址标签: 'address-label',
  地址: 'address',
  营业时间标签: 'hours-label',
  营业时间: 'hours',
  夜读标签: 'night-label',
  夜读时间: 'night-hours',
  顶部标签: 'eyebrow',
  标签: 'tag',
  封面结语: 'cover-note',
  问题编号: 'problem-no',
  问题标题: 'problem-title',
  问题说明: 'problem-desc',
  提示标题: 'tip-title',
  提示正文: 'tip-body',
  功能编号: 'feature-no',
  功能说明: 'feature-desc',
  功能标签: 'feature-tag',
  总结标签: 'summary-label',
  总结正文: 'summary-title',
  总结说明: 'summary-desc',
  步骤序号: 'step-no',
  步骤数字: 'step-num',
  流程箭头: 'flow-arrow',
  提示标签: 'tip-label',
  平台说明: 'platforms',
  结尾备注: 'end-note',
  结尾行动: 'end-action',
  书架插画: 'image-shelf',
  '书封 1': 'image-book-1',
  '书封 2': 'image-book-2',
  '书封 3': 'image-book-3',
  读书会插画: 'image-club',
  书店门头: 'image-shop',
  产品主图: 'image-hero',
  问题示意: 'image-scatter',
  收拢配图: 'image-capture',
  成稿配图: 'image-draft',
  同步配图: 'image-sync',
  结尾插画: 'image-closing',
}

const descBySet = {
  'set-blue': '蓝白渐变与深蓝大标题，弧面页脚贯穿五页；清爽耐看，适合上手教程、部署步骤与功能对比。',
  'set-v8-obsidian-gold': '黑底香槟金、杂志式刊头与衬线大标题；高定克制，适合品牌介绍、产品发布与高端感长文。',
  'set-v5-notion-sketch': '米白纸感手帐、红笔批注与便签贴纸；亲和自然，适合经验分享、清单与观点输出。',
  'set-v8-bento-4grid': '浅薄荷底与 Bento 便当格，大字数字配图标式信息块；适合产品功能速览、数据与清单。',
  'set-v8-retro-mac': '复古 Mac 窗口、点阵桌面与硬阴影，极客味十足；适合开发日志、排错记录与工具教程。',
  'set-v8-soft-pink-cream': '奶油蜜桃粉、信纸与日历卡片，温柔柔和；适合生活方式、种草清单与写信式收尾。',
  'set-v7-swiss-blueprint': '瑞士美术纸、钴蓝硬块与网格分割线，强对比海报感；适合部署手册、强观点与清单。',
  'set-v7-glass-gradient': '蓝紫极光渐变与液态玻璃卡片，通透有氛围；适合新品发布、日程与推广介绍。',
  'set-yearbook-shangque': '森林墨绿与暖纸奶油，衬线标题配书店插画、年度数据卡和活动回顾；明亮人文，适合书店/品牌年度总结与活动回顾。',
  'set-launch-flownote': '浅蓝薄荷底与 Bento 色块，大字标题配产品示意图、核心功能卡和三步上手；清爽克制，适合新品发布与工具介绍。',
}

const singleDescs = {
  'page-weekly': '深色数据面板与柱状图，适合周报、统计结论与增长复盘。',
  'page-feature': '大图配底部注解卡片，适合功能亮点、产品截图说明。',
  'page-rewrite': '前后改写对比卡，适合文案优化、表达训练与案例对照。',
  'page-contents': '杂志式章节目录，适合长文、系列合集开篇与导览。',
  'page-checklist': '勾选清单与进度条，适合发布前检查、采购/出行清单。',
  'page-flow': '纵向三步流程图，适合操作步骤、上手路径与 onboarding。',
  'page-qa': 'FAQ 问答列表，适合高频疑问、避坑说明与客服回复。',
  'page-essay': '上图中字随笔排版，适合观点长文、生活方式与思考记录。',
  'page-timeline': '深蓝时间轴，适合项目里程碑、更新记录与日程安排。',
  'page-recap': '深色要点回顾与互动收尾，适合系列最后一页、总结收藏。',
}

const purposeOrder = new Set(purposes)

function tokenizeEnough(code) {
  // Very small fallback: keep ascii words and map a handful of frequent tokens.
  const parts = code.split(/[^\p{L}\p{N}]+/u).filter(Boolean)
  const dict = {
    主标题: 'title',
    副标题: 'subtitle',
    标题: 'title',
    正文: 'body',
    说明: 'desc',
    命令: 'cmd',
    标签: 'tag',
    按钮: 'btn',
    页码: 'page-no',
    数字: 'num',
    品牌: 'brand',
    日期: 'date',
    时间: 'time',
    步骤: 'step',
    状态: 'status',
    原因: 'reason',
    问题: 'question',
    回答: 'answer',
    代码: 'code',
    卡片: 'card',
  }
  const out = []
  for (const p of parts) {
    if (dict[p]) out.push(dict[p])
    else if (/^[a-zA-Z0-9]+$/.test(p)) out.push(p.toLowerCase())
  }
  return out.join('-')
}

function itemSlug(item) {
  if (nameSlug[item.name]) return nameSlug[item.name]
  const t = tokenizeEnough(item.name)
  if (t) return t
  if (item.role === 'heading') return 'title'
  if (item.role === 'subheading') return 'subtitle'
  if (item.role === 'body') return 'body'
  if (item.role === 'badge') return 'badge'
  if (item.type === 'image') return 'image'
  return item.type || 'text'
}

const FIELDS = {
  text: [['text', '', 'text']],
  pill: [
    ['text', '', 'text'],
    ['prefix', 'prefix', 'prefix'],
  ],
  code: [
    ['text', '', 'text'],
    ['filename', 'filename', 'filename'],
    ['meta', 'meta', 'meta'],
    ['cmdText', 'cmd', 'cmd'],
    ['cmdHint', 'cmd-hint', 'cmd-hint'],
  ],
  card: [
    ['badge', 'badge', 'badge'],
    ['title', 'title', 'title'],
    ['text', 'body', 'body'],
  ],
  graphic: [
    ['text', '', 'text'],
    ['text2', 'sub', 'sub'],
  ],
  image: [['imageUrl', '', 'image']],
}

const fieldLabel = {
  prefix: '前缀',
  filename: '文件名',
  meta: '格式说明',
  cmdText: '底部命令',
  cmdHint: '操作提示',
  badge: '角标',
  title: '标题',
  body: '正文',
  sub: '副标题文字',
}

function hasLetterOrNumber(s) {
  return /[\p{L}\p{N}]/u.test(s)
}

const cjkRe = /[\u2e80-\u9fff\uf900-\ufaff\uff00-\uffef]/

function charEm(ch) {
  if (ch === '\n') return 0
  if (/\s/.test(ch)) return 0.32
  if (cjkRe.test(ch)) return 1
  if (/[A-Z]/.test(ch)) return 0.64
  if (/[a-z]/.test(ch)) return 0.55
  if (/[0-9]/.test(ch)) return 0.58
  return 0.48
}

function textConstraints(item, field, value) {
  let fs, fontWeight, color, lineHeight, letterSpacing, textAlign, highlightColor
  const isTitle = item.type === 'card' && field === 'title'
  if (item.type === 'card') {
    if (isTitle) {
      fs = item.titleSize ?? 26
      fontWeight = item.fontWeight ?? 700
      color = item.color || '#18181B'
      lineHeight = 1.3
      textAlign = item.textAlign || 'left'
    } else if (field === 'badge') {
      fs = 16
      fontWeight = 700
      color = item.badgeColor || '#2563EB'
      lineHeight = 1.3
      textAlign = item.textAlign || 'left'
    } else {
      fs = item.fontSize ?? 20
      fontWeight = 400
      color = item.subColor || '#64748B'
      lineHeight = 1.58
      textAlign = item.textAlign || 'left'
    }
  } else if (item.type === 'graphic') {
    fs = item.fontSize ?? 46
    fontWeight = field === 'text2' ? 700 : 700
    color = field === 'text2' ? item.accentColor || item.color || '#14171F' : item.color || '#14171F'
    lineHeight = 1.2
    textAlign = 'center'
  } else if (item.type === 'code') {
    fs = item.fontSize ?? 22
    fontWeight = 600
    color = item.color || '#27272A'
    lineHeight = field === 'text' ? 1.95 : 1.3
    textAlign = 'left'
  } else if (item.type === 'pill') {
    fs = item.fontSize ?? 23
    fontWeight = item.fontWeight ?? 600
    color = field === 'prefix' ? '#93c5fd' : item.color || '#334155'
    lineHeight = 1.25
    textAlign = item.textAlign || 'center'
    letterSpacing = item.letterSpacing ?? 0
  } else {
    fs = item.fontSize ?? 24
    fontWeight = item.fontWeight ?? 500
    color = item.color || '#14171F'
    lineHeight = item.lineHeight ?? 1.25
    letterSpacing = item.letterSpacing ?? 0
    textAlign = item.textAlign || 'left'
  }
  fs = Math.max(10, Number(fs) || 24)
  const chars = [...value]
  const explicitLines = Math.max(1, value.split('\n').length)
  const width = Number(item.w) || 1000
  const padX = 2 * (Number(item.paddingX) || 0) + 2 * (Number(item.borderWidth) || 0)
  const availPx = Math.max(fs * 2, width - padX)
  const totalEm = chars.reduce((a, c) => a + charEm(c), 0)
  const avgEm = Math.min(1, Math.max(0.36, totalEm / Math.max(1, chars.length)))
  const availEm = availPx / fs
  const maxLines = explicitLines
  const fitChars = Math.floor((availEm * maxLines) / avgEm)
  const softLimit = Math.ceil(chars.length * 1.6) + 8
  const maxChars = Math.max(
    chars.length,
    Math.min(Math.max(chars.length + 2, Math.round(fitChars * 1.08)), softLimit),
  )
  const lineHeightDefault = Number(lineHeight) || 1.25
  const lsDefault = Number(letterSpacing) || 0
  const res = {
    maxChars,
    maxLines,
    fontSize: {
      default: Math.round(fs * 10) / 10,
      min: Math.max(14, Math.floor(fs * 0.78)),
      max: Math.ceil(fs * 1.25),
    },
    fontWeight: {
      default: Number(fontWeight) || 500,
      min: Math.max(100, (Number(fontWeight) || 500) - 300),
      max: Math.min(900, (Number(fontWeight) || 500) + 300),
    },
    lineHeight: { default: lineHeightDefault, min: 0.85, max: 2.6 },
    letterSpacing: { default: lsDefault, min: -12, max: 36 },
    textAlign: { default: textAlign || 'left', options: ['left', 'center', 'right'] },
    color: { default: color },
    highlightColor: { default: item.highlightColor || '#2563EB' },
    styleFields: [
      'fontSize',
      'color',
      'fontWeight',
      'lineHeight',
      'letterSpacing',
      'textAlign',
      'highlightColor',
    ],
  }
  return res
}

function deepClone(v) {
  return JSON.parse(JSON.stringify(v))
}

function rewriteIds(slide, page, templateId) {
  slide.id = `${templateId}::p${page}`
  let n = 0
  const walk = (items) => {
    for (const it of items) {
      it.id = `p${page}-e${++n}`
      if (it.children) walk(it.children)
    }
  }
  walk(slide.elements || [])
  return slide
}

function extractSlots(templateId, slides) {
  const slots = []
  const usedIds = new Set()
  for (const [pi, slide] of slides.entries()) {
    const page = pi + 1
    const usedBases = new Map()
    let seq = 0
    const walk = (items, parentGroup) => {
      for (const item of items) {
        if (item.hidden || item.role === 'backdrop') continue
        if (item.type === 'group') {
          walk(item.children || [], item.name || parentGroup)
          continue
        }
        let fields = FIELDS[item.type]
        if (item.type === 'graphic') {
          fields = ['switch', 'cursor-cta', 'sticker-mail'].includes(item.kind) ? FIELDS.graphic : []
        }
        if (!fields) continue
        const base0 = itemSlug(item)
        const base = `${base0}`
        const count = usedBases.get(base) || 0
        usedBases.set(base, count + 1)
        const uniqueBase = count === 0 ? base : `${base}-${count + 1}`
        for (const [field, suffix, kind] of fields) {
          const raw = item[field]
          if (typeof raw !== 'string' || !raw.trim()) continue
          if (item.type === 'text' && item.autoPage) continue
          if (kind !== 'image' && !hasLetterOrNumber(raw)) continue
          let slotId = suffix ? `p${page}-${uniqueBase}-${suffix}` : `p${page}-${uniqueBase}`
          if (usedIds.has(slotId)) {
            let k = 2
            while (usedIds.has(`${slotId}-${k}`)) k++
            slotId = `${slotId}-${k}`
          }
          usedIds.add(slotId)
          seq++
          const labelBase = parentGroup ? `${parentGroup} · ${item.name}` : item.name
          const label =
            kind === 'image'
              ? `${labelBase}（图片）`
              : suffix
                ? `${labelBase}（${fieldLabel[suffix] || suffix}）`
                : labelBase
          const slot = {
            id: slotId,
            page,
            itemId: item.id,
            field,
            type: kind === 'image' ? 'image' : 'text',
            label,
            default: raw,
          }
          if (parentGroup) slot.group = parentGroup
          if (item.role) slot.role = item.role
          if (kind === 'image') {
            slot.constraints = {
              fit: { default: item.fit || 'cover', options: ['cover', 'contain'] },
              focusX: { default: item.focusX ?? 50, min: 0, max: 100 },
              focusY: { default: item.focusY ?? 50, min: 0, max: 100 },
              note: '可传本地图片绝对路径（推荐先 import_image）或已有 /assets/ 路径；样式可覆盖 fit/focusX/focusY。',
            }
          } else {
            const c = textConstraints(item, field, raw)
            if (raw.includes('\n')) slot.multiline = true
            if (item.type === 'code' && field === 'text') slot.multiline = true
            if (item.highlight) slot.defaultHighlight = item.highlight
            slot.constraints = c
          }
          slots.push(slot)
        }
      }
    }
    walk(slide.elements || [], '')
  }
  return slots
}

function templateTags(entry, isSet) {
  const tags = new Set()
  const add = (s) => {
    if (!s) return
    for (const p of String(s)
      .split(/[\s·/、,，]+/)
      .map((x) => x.trim())
      .filter(Boolean))
      tags.add(p)
  }
  add(entry.kind)
  add(entry.purpose)
  add(entry.source)
  add(entry.name)
  if (isSet) {
    tags.add('系列')
    tags.add('成套')
  }
  return [...tags]
}

function buildTemplate(entry, { isSet, sourceLabel }) {
  const slides = entry.slides.map((s, i) => rewriteIds(deepClone(s), i + 1, entry.id))
  const slots = extractSlots(entry.id, slides)
  const pages = slides.map((s, i) => ({
    page: i + 1,
    name: s.name || `第 ${i + 1} 页`,
    purpose: entry.purpose || (isSet ? '' : ''),
    slotCount: slots.filter((x) => x.page === i + 1).length,
  }))
  if (isSet) {
    // series page purposes are not exported by catalog.ts, infer a short label from page name
    const guessed = {
      封面: '封面',
      产品介绍: '封面',
      启动服务: '步骤',
      添加邮箱: '步骤',
      双语阅读: '图文',
      每日简报: '清单',
      每日待办: '清单',
      邮件审核: '清单',
      私人邮箱: '图文',
      桌面实拍: '图文',
      简洁功能: '图文',
      隐私说明: '对比',
      收尾: '收尾',
      总结: '收尾',
    }
    for (const p of pages) if (guessed[p.name]) p.purpose = guessed[p.name]
  }
  const description = isSet
    ? descBySet[entry.id] ||
      `系列模板「${entry.name}」，${entry.kind}，共 ${slides.length} 页，适合 ${entry.kind}。`
    : singleDescs[entry.id] ||
      (entry.kind === '封面'
        ? `单页封面模板「${entry.name}」，适合小红书/公众号首图与封面。`
        : `单页内页模板「${entry.name}」${entry.purpose ? '（' + entry.purpose + '）' : ''}，适合搭配同风格封面组成成套图文。`)
  return {
    id: entry.id,
    name: entry.name,
    category: isSet ? '系列' : entry.kind === '封面' ? '封面' : '内页',
    kind: entry.kind,
    purpose: entry.purpose || '',
    source: entry.source || sourceLabel || '',
    description,
    tags: templateTags(entry, isSet),
    palette: entry.palette || null,
    background: slides[0]?.background || '',
    pages,
    slides,
    slots,
  }
}

function main() {
  const templates = []
  for (const entry of sets) {
    templates.push(buildTemplate(entry, { isSet: true, sourceLabel: '系列模板' }))
  }
  for (const entry of singles) {
    templates.push(buildTemplate(entry, { isSet: false, sourceLabel: entry.source || '' }))
  }
  const out = {
    version: 1,
    generator: 'scripts/export-templates.mjs',
    counts: {
      templates: templates.length,
      series: sets.length,
      singles: singles.length,
      slides: templates.reduce((a, t) => a + t.slides.length, 0),
      slots: templates.reduce((a, t) => a + t.slots.length, 0),
    },
    templates,
  }
  const text = JSON.stringify(out, null, 2)
  mkdirSync(join(root, 'resources'), { recursive: true })
  writeFileSync(join(root, 'resources/templates.json'), text + '\n')
  console.log(
    `exported ${out.counts.templates} templates (${out.counts.series} series / ${out.counts.singles} singles), ${out.counts.slides} slides, ${out.counts.slots} slots -> resources/templates.json (${(text.length / 1024).toFixed(0)} KB)`,
  )
}

main()
