import { text, rect, line, group, page, mono, centered, folio } from './common.ts'
import { mkImage } from '../templates.ts'
import type { Slide } from '../types.ts'

// FlowNote · 新品发布：明亮 Bento / 瑞士感，蓝 + 薄荷 + 荧光绿 + 深墨色块。
const softBg =
  'radial-gradient(900px 600px at 10% 10%, #DCE9FF, transparent 68%), radial-gradient(820px 560px at 92% 88%, #DDF7EA, transparent 70%), #F4F7FD'
const cleanBg =
  'radial-gradient(800px 560px at 88% 8%, #EAF1FF, transparent 70%), #F8FAFD'
const mintBg =
  'radial-gradient(700px 520px at 10% 10%, #E2EDFF, transparent 70%), radial-gradient(700px 520px at 90% 90%, #E5F8EE, transparent 72%), #F2F7F5'
const darkBg =
  'radial-gradient(820px 560px at 18% 16%, rgba(37,99,235,0.38), transparent 66%), radial-gradient(680px 520px at 86% 86%, rgba(163,230,53,0.18), transparent 70%), #0F172A'
const ink = '#0F172A'
const body = '#475569'
const muted = '#64748B'
const blue = '#2563EB'
const lime = '#DFF76A'
const mint = '#C7F0E4'
const divider = '#DCE4F2'
const white = '#FFFFFF'

function masthead(i: number, light = false) {
  const c = light ? white : ink
  const sub = light ? '#CBD5E1' : muted
  return group(
    '刊头',
    [
      group(
        '品牌',
        [
          rect('标记底', 72, 66, 46, 46, blue, { radius: 14 }),
          rect('标记线 1', 83, 76, 24, 5, white, { radius: 3, rotate: -9 }),
          rect('标记线 2', 83, 89, 18, 5, lime, { radius: 3, rotate: 9 }),
          text('品牌名称', 'FlowNote', 132, 68, 320, 36, c, 900, { letterSpacing: -1 }),
        ],
        72,
        66,
        390,
        52,
      ),
      folio(i, sub, 72, 864, 264),
      line(72, 136, 1056, 2, light ? 'rgba(255,255,255,0.16)' : divider),
    ],
    72,
    66,
    1056,
    72,
  )
}

function footer(textColor = muted) {
  return group(
    '页脚',
    [
      line(72, 1442, 1056, 2, textColor === muted ? divider : 'rgba(255,255,255,0.14)'),
      text('页脚', 'FlowNote · 把灵感收进一页纸', 72, 1474, 1056, 24, textColor, 500, centered),
    ],
    72,
    1442,
    1056,
    60,
  )
}

export function flownoteSet(): Slide[] {
  return [
    // 1. 封面
    page('launch-flownote', '封面', softBg, [
      masthead(1),
      text('顶部标签', 'NEW LAUNCH  /  2026', 74, 166, 480, 22, blue, 700, {
        fontFamily: mono,
        letterSpacing: 1.8,
      }),
      text('主标题', 'FlowNote', 68, 204, 1056, 132, ink, 900, { letterSpacing: -5 }),
      text('主标题 · 强调', '把灵感收进一页纸', 70, 350, 1056, 88, blue, 900, { letterSpacing: -3 }),
      text('副标题', '零散的收藏、语音和念头，交给 FlowNote 慢慢排成一页。', 74, 470, 1050, 30, body, 500),
      mkImage({
        name: '产品主图',
        imageUrl: '/assets/flownote-hero.png',
        x: 72,
        y: 566,
        w: 1056,
        h: 590,
        framePadding: 0,
        bgColor: 'transparent',
        borderWidth: 0,
        radius: 30,
        shadow: 'float',
        fit: 'cover',
      }),
      ...[
        { x: 72, bg: blue, fg: white, label: '01  一键收拢' },
        { x: 436, bg: lime, fg: '#1A2E05', label: '02  自动成稿' },
        { x: 800, bg: ink, fg: white, label: '03  多端同步' },
      ].map((t) =>
        group(
          '功能标签 · ' + t.label,
          [
            rect('标签底色', t.x, 1198, 328, 76, t.bg, { radius: 22, shadow: 'soft' }),
            text('标签', t.label, t.x, 1219, 328, 26, t.fg, 800, centered),
          ],
          t.x,
          1198,
          328,
          76,
        ),
      ),
      text('封面结语', '从第一条灵感开始，把写作还给写作本身。', 72, 1318, 1056, 30, body, 500, centered),
      footer(),
    ]),

    // 2. 为什么做
    page('launch-flownote', '为什么做', cleanBg, [
      masthead(2),
      text('主标题', '为什么做 FlowNote', 70, 172, 1060, 82, ink, 900, { letterSpacing: -3 }),
      text('副标题', '信息太碎，笔记太散，真正想写的时候反而找不到。', 74, 278, 1050, 30, body, 500),
      mkImage({
        name: '问题示意',
        imageUrl: '/assets/flownote-scatter.png',
        x: 72,
        y: 364,
        w: 1056,
        h: 475,
        framePadding: 0,
        bgColor: 'transparent',
        borderWidth: 0,
        radius: 30,
        shadow: 'soft',
        fit: 'cover',
      }),
      group(
        '问题卡 · 信息太碎',
        [
          rect('问题底色', 72, 898, 516, 300, ink, { radius: 30 }),
          text('问题编号', '01  /  SCATTERED', 108, 928, 444, 22, '#93C5FD', 700, {
            fontFamily: mono,
            letterSpacing: 1.2,
          }),
          text('问题标题', '信息太碎', 106, 974, 448, 48, white, 900, { letterSpacing: -1.5 }),
          text('问题说明', '收藏夹、聊天记录、语音备忘，\n灵感散落在五个地方。', 108, 1054, 444, 26, '#CBD5E1', 400, {
            lineHeight: 1.55,
          }),
        ],
        72,
        898,
        516,
        300,
      ),
      group(
        '问题卡 · 笔记太散',
        [
          rect('问题底色', 612, 898, 516, 300, lime, { radius: 30 }),
          text('问题编号', '02  /  FRAGMENTED', 648, 928, 444, 22, '#3F6212', 700, {
            fontFamily: mono,
            letterSpacing: 1.2,
          }),
          text('问题标题', '笔记太散', 646, 974, 448, 48, '#1A2E05', 900, { letterSpacing: -1.5 }),
          text('问题说明', '记了很多条，\n却很难拼成一篇完整的稿子。', 648, 1054, 444, 26, '#365314', 400, {
            lineHeight: 1.55,
          }),
        ],
        612,
        898,
        516,
        300,
      ),
      group(
        '核心主张',
        [
          rect('主张底色', 72, 1234, 1056, 166, white, {
            radius: 30,
            shadow: 'soft',
            borderWidth: 1,
            borderColor: '#E3EAF5',
          }),
          text('提示标题', 'FlowNote 想做的事', 108, 1264, 980, 24, blue, 700),
          text('提示正文', '把收集、整理和输出，放进同一张纸里。', 108, 1312, 984, 38, ink, 800, {
            letterSpacing: -1.2,
          }),
        ],
        72,
        1234,
        1056,
        166,
      ),
      footer(),
    ]),

    // 3. 三个核心功能
    page('launch-flownote', '三个核心功能', mintBg, [
      masthead(3),
      text('主标题', '三个核心功能', 70, 172, 1060, 86, ink, 900, { letterSpacing: -3 }),
      text('副标题', '从收进来，到写出来，再到随手带走。', 74, 278, 1050, 30, body, 500),
      ...[
        {
          x: 72,
          bg: white,
          fg: ink,
          bodyColor: body,
          labelColor: blue,
          tagColor: muted,
          border: '#E3EAF5',
          img: '/assets/flownote-capture.png',
          imgName: '收拢配图',
          label: '01  ·  CAPTURE',
          title: '一键收拢',
          desc: '网页、聊天和语音\n里的片段，选中就能\n收进同一处。',
          tag: '网页 · 聊天 · 语音',
        },
        {
          x: 436,
          bg: lime,
          fg: '#1A2E05',
          bodyColor: '#365314',
          labelColor: '#3F6212',
          tagColor: '#3F6212',
          border: 'transparent',
          img: '/assets/flownote-draft.png',
          imgName: '成稿配图',
          label: '02  ·  DRAFT',
          title: '自动成稿',
          desc: '把零散笔记排成\n开头、要点和结尾，\n先有一版再改。',
          tag: '开头 · 要点 · 结尾',
        },
        {
          x: 800,
          bg: ink,
          fg: white,
          bodyColor: '#CBD5E1',
          labelColor: '#93C5FD',
          tagColor: '#93C5FD',
          border: 'transparent',
          img: '/assets/flownote-sync.png',
          imgName: '同步配图',
          label: '03  ·  SYNC',
          title: '多端同步',
          desc: '手机、电脑和平板\n打开同一页，改一处，\n处处更新。',
          tag: 'macOS · Windows · Web',
        },
      ].map((c) =>
        group(
          '功能卡 · ' + c.title,
          [
            rect('功能底色', c.x, 380, 328, 640, c.bg, {
              radius: 30,
              shadow: 'soft',
              borderWidth: c.border === 'transparent' ? 0 : 1,
              borderColor: c.border,
            }),
            mkImage({
              name: c.imgName,
              imageUrl: c.img,
              x: c.x + 14,
              y: 394,
              w: 300,
              h: 230,
              framePadding: 0,
              borderWidth: 0,
              bgColor: 'transparent',
              radius: 20,
              shadow: 'none',
              fit: 'cover',
            }),
            text('功能编号', c.label, c.x + 28, 650, 272, 21, c.labelColor, 700, {
              fontFamily: mono,
              letterSpacing: 1,
            }),
            text('功能名称', c.title, c.x + 26, 684, 276, 44, c.fg, 900, { letterSpacing: -1.5 }),
            text('功能说明', c.desc, c.x + 26, 758, 276, 24, c.bodyColor, 400, { lineHeight: 1.55 }),
            text('功能标签', c.tag, c.x + 26, 944, 276, 19, c.tagColor, 700, {
              fontFamily: mono,
              letterSpacing: 0.2,
            }),
          ],
          c.x,
          380,
          328,
          640,
        ),
      ),
      group(
        '底部总结',
        [
          rect('总结底色', 72, 1110, 1056, 240, ink, { radius: 30 }),
          text('总结标签', 'ONE PAGE  /  ONE FLOW', 108, 1142, 984, 21, lime, 700, {
            fontFamily: mono,
            letterSpacing: 1.4,
          }),
          text('总结正文', '先收进来，再排成稿，最后跟着你走。', 108, 1188, 984, 40, white, 800, {
            letterSpacing: -1.4,
          }),
          text('总结说明', 'FlowNote 把收集、整理和输出，放在同一张纸里。', 108, 1262, 984, 26, '#CBD5E1', 400),
        ],
        72,
        1110,
        1056,
        240,
      ),
      footer(),
    ]),

    // 4. 上手三步
    page('launch-flownote', '上手三步', cleanBg, [
      masthead(4),
      text('主标题', '三步，把灵感写完', 70, 172, 1060, 82, ink, 900, { letterSpacing: -3 }),
      text('副标题', '收集 → 整理 → 输出，十分钟走完一轮。', 74, 278, 1050, 30, body, 500),
      ...[
        {
          x: 72,
          bg: white,
          fg: ink,
          bodyColor: body,
          labelColor: blue,
          tagColor: muted,
          border: '#DCE4F2',
          label: 'STEP 01',
          num: '01',
          title: '收集',
          desc: '把网页片段、聊天记录\n和语音转成文字，\n先收进一个收件箱。',
          tag: 'TOOLS / 网页 · 聊天 · 语音',
        },
        {
          x: 440,
          bg: mint,
          fg: ink,
          bodyColor: '#285E52',
          labelColor: '#047857',
          tagColor: '#047857',
          border: 'transparent',
          label: 'STEP 02',
          num: '02',
          title: '整理',
          desc: '让 FlowNote 把碎片\n排成提纲，缺的部分\n再补两句。',
          tag: 'FLOW / 提纲 · 要点 · 结尾',
        },
        {
          x: 808,
          bg: ink,
          fg: white,
          bodyColor: '#CBD5E1',
          labelColor: '#93C5FD',
          tagColor: '#93C5FD',
          border: 'transparent',
          label: 'STEP 03',
          num: '03',
          title: '输出',
          desc: '一键生成一页纸，\n导出图片或链接，\n随时接着改。',
          tag: 'OUTPUT / 图片 · 链接 · 文档',
        },
      ].map((s) =>
        group(
          '步骤卡 · ' + s.title,
          [
            rect('步骤底色', s.x, 400, 320, 620, s.bg, {
              radius: 30,
              shadow: 'soft',
              borderWidth: s.border === 'transparent' ? 0 : 1,
              borderColor: s.border,
            }),
            text('步骤序号', s.label, s.x + 30, 436, 260, 22, s.labelColor, 700, {
              fontFamily: mono,
              letterSpacing: 1.2,
            }),
            text('步骤数字', s.num, s.x + 26, 486, 268, 148, s.fg, 900, { letterSpacing: -7 }),
            text('步骤标题', s.title, s.x + 30, 688, 260, 48, s.fg, 900, { letterSpacing: -1.5 }),
            text('步骤说明', s.desc, s.x + 30, 768, 264, 25, s.bodyColor, 400, { lineHeight: 1.55 }),
            text('步骤标签', s.tag, s.x + 30, 950, 264, 17, s.tagColor, 700, {
              fontFamily: mono,
              letterSpacing: 0.2,
            }),
          ],
          s.x,
          400,
          320,
          620,
        ),
      ),
      text('流程箭头', '→', 392, 682, 48, 38, blue, 800, centered),
      text('流程箭头', '→', 760, 682, 48, 38, blue, 800, centered),
      group(
        '小提示卡',
        [
          rect('提示底色', 72, 1100, 1056, 250, white, {
            radius: 30,
            shadow: 'soft',
            borderWidth: 1,
            borderColor: '#E3EAF5',
          }),
          text('提示标签', '小提示', 108, 1132, 984, 22, blue, 700, {
            fontFamily: mono,
            letterSpacing: 1.2,
          }),
          text('提示正文', '灵感不用一次写完，先让它落在一页纸上。', 108, 1184, 984, 40, ink, 800, {
            textAlign: 'center',
            letterSpacing: -1.2,
          }),
        ],
        72,
        1100,
        1056,
        250,
      ),
      footer(),
    ]),

    // 5. 收尾 CTA
    page('launch-flownote', '开始使用', darkBg, [
      masthead(5, true),
      text('主标题', '少一点噪音，', 68, 176, 1060, 108, white, 900, { letterSpacing: -4 }),
      text('主标题 · 强调', '多一点心流。', 68, 308, 1060, 108, lime, 900, { letterSpacing: -4 }),
      text('副标题', 'FlowNote 现在开放体验，把下一段灵感收进一页纸。', 74, 452, 1050, 32, '#CBD5E1', 500),
      mkImage({
        name: '结尾插画',
        imageUrl: '/assets/flownote-closing.png',
        x: 72,
        y: 530,
        w: 1056,
        h: 388,
        framePadding: 0,
        bgColor: 'transparent',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.12)',
        radius: 30,
        shadow: 'deep',
        fit: 'cover',
      }),
      group(
        '行动按钮',
        [
          rect('按钮底色', 72, 980, 520, 96, lime, { radius: 28, shadow: 'soft' }),
          text('按钮文字', '免费开始使用 →', 72, 1006, 520, 36, '#1A2E05', 900, centered),
        ],
        72,
        980,
        520,
        96,
      ),
      text('平台说明', 'macOS · Windows · Web\n数据可导出，随时带走', 640, 988, 488, 27, '#CBD5E1', 500, {
        textAlign: 'right',
        lineHeight: 1.6,
      }),
      text('结尾备注', '公测期间免费体验  ·  支持 macOS / Windows / Web', 72, 1200, 1056, 27, '#94A3B8', 500, centered),
      text('结尾行动', '从第一条灵感开始，今天就写一页。', 72, 1268, 1056, 36, white, 700, centered),
      footer('#94A3B8'),
    ]),
  ]
}
