import {
  centered,
  folio,
  group,
  line,
  mono,
  monoLabel,
  page,
  picture,
  rect,
  right,
  serif,
  text,
} from './series/common.ts'
import { BG_PRESETS } from './templates.ts'
import type { Item } from './types.ts'
import type { TemplateEntry } from './catalog.ts'

export const purposes = ['目录', '图文', '步骤', '清单', '对比', '数据', '观点', '问答', '收尾'] as const
export type Purpose = (typeof purposes)[number]

function interior(
  id: string,
  name: string,
  purpose: Purpose,
  background: string,
  [title, body, accent]: [string, string, string],
  content: Item[],
): TemplateEntry {
  return {
    id,
    name,
    kind: '内页',
    purpose,
    palette: { title, body, accent },
    slides: [page(id, name, background, content)],
  }
}
const preset = (id: string) => BG_PRESETS.find((b) => b.id === id)!.css
const label = (value: string, color: string) =>
  monoLabel('栏目', value, 84, 84, 780, color, { fontSize: 24, letterSpacing: 1.6 })
const heading = (value: string, y: number, color: string, size = 80) =>
  text('主标题', value, 82, y, 1036, size, color, 800, { letterSpacing: -2.5 })
const subheading = (value: string, y: number, color: string) =>
  text('副标题', value, 84, y, 1032, 31, color, 450, { lineHeight: 1.55 })
const rule = (y: number, color: string) => line(84, y, 1032, 2, color)
const ink = '#18203a',
  blue = '#284fdb',
  gray = '#52607d',
  white = '#ffffff'

function chart() {
  const lime = '#cefc69',
    muted = '#a9bcbe'
  const counts = [14, 22, 18, 32, 24, 10, 8]
  return interior(
    'page-weekly',
    '每周数据柱状图',
    '数据',
    '#152224',
    [white, muted, lime],
    [
      label('WEEKLY   /   METRICS', lime),
      folio(1, white, 84),
      heading('本周处理量统计', 194, white, 76),
      text('总数', String(counts.reduce((a, b) => a + b)), 74, 294, 480, 212, lime, 800, {
        letterSpacing: -10,
      }),
      text('单位', '项', 474, 444, 120, 48, lime, 700),
      monoLabel('日期范围', '10.12 — 10.18', 742, 464, 374, muted, { ...right, fontSize: 26 }),
      rect('图表底卡', 82, 578, 1036, 738, '#1d2f32', {
        radius: 28,
        borderWidth: 1.5,
        borderColor: '#2d464a',
      }),
      ...counts.map((value, i) => {
        const x = 128 + i * 138,
          h = value * 13,
          color = i === 3 ? lime : '#567570'
        return group(
          '周' + '一二三四五六日'[i],
          [
            text('数值', String(value), x, 1140 - h, 104, 30, i === 3 ? lime : white, 650, centered),
            rect('柱形', x, 1190 - h, 104, h, color, { radius: 14 }),
            text('星期', '一二三四五六日'[i], x, 1226, 104, 28, muted, 500, centered),
          ],
          x,
          1140 - h,
          104,
          h + 132,
        )
      }),
      group(
        '结论条',
        [
          rect('底条', 82, 1368, 1036, 114, '#1d2f32', {
            radius: 22,
            borderWidth: 1.5,
            borderColor: '#2d464a',
          }),
          text('结论', '周四达到峰值 32 项，占全周总量的四分之一。', 124, 1404, 952, 34, white, 600, {
            highlight: '32 项',
            highlightColor: lime,
          }),
        ],
        82,
        1368,
        1036,
        114,
      ),
    ],
  )
}

function feature() {
  return interior(
    'page-feature',
    '大图与底部注解',
    '图文',
    preset('sky-blue'),
    [ink, gray, blue],
    [
      label('FEATURE   /   HIGHLIGHT', blue),
      folio(1, ink, 84),
      heading('一眼看清核心界面', 190, ink, 80),
      subheading('放大展示关键区域，再用一句话讲清怎么用。', 312, gray),
      picture(82, 424, 1036, 814, false, {
        radius: 28,
        framePadding: 10,
        bgColor: white,
        shadow: 'float',
      }),
      group(
        '注解卡片',
        [
          rect('底卡', 82, 1296, 1036, 196, '#ffffffde', {
            radius: 24,
            borderWidth: 1.5,
            borderColor: '#d7e2f8',
            shadow: 'soft',
          }),
          rect('注解标记', 118, 1340, 7, 108, blue, { radius: 4 }),
          text('注解标题', '关键操作提示', 152, 1334, 910, 32, ink, 700),
          text(
            '说明文案',
            '双击上方图片可自由缩放和裁剪，把读者的视线直接聚焦到\n最核心的一个功能模块上。',
            152,
            1388,
            920,
            26,
            gray,
            450,
            { lineHeight: 1.55 },
          ),
        ],
        82,
        1296,
        1036,
        196,
      ),
    ],
  )
}

function comparison() {
  const rust = '#b03a24',
    dark = '#35221a',
    body = '#755748'
  return interior(
    'page-rewrite',
    '前后对比改写卡',
    '对比',
    '#fff2e7',
    [dark, body, rust],
    [
      label('COMPARE   /   BEFORE & AFTER', rust),
      folio(1, dark, 84),
      heading('把模糊表达写具体', 194, dark, 82),
      subheading('明确对方需要做什么，以及最迟什么时候完成。', 318, body),
      group(
        '改写前',
        [
          rect('旧卡底', 82, 434, 1036, 306, '#f7e4d4', {
            radius: 26,
            borderWidth: 1.5,
            borderColor: '#e2c4ae',
          }),
          rect('标签底', 124, 480, 126, 44, '#e9ccb7', { radius: 22 }),
          text('标签', '修改前', 124, 488, 126, 22, body, 700, centered),
          text('原句', '「麻烦有空尽快帮我看一下这个。」', 124, 574, 940, 46, body, 500, {
            strikeColor: '#c06d52',
          }),
          text('问题说明', '没有指出具体对象，也没有明确截止时间。', 124, 662, 920, 26, '#8b6a59', 450),
        ],
        82,
        434,
        1036,
        306,
      ),
      group(
        '过渡箭头',
        [
          rect('箭头圆', 572, 766, 56, 56, rust, { kind: 'circle' }),
          text('箭头', '↓', 572, 773, 56, 32, white, 750, centered),
        ],
        572,
        766,
        56,
        56,
      ),
      group(
        '改写后',
        [
          rect('新卡底', 82, 850, 1036, 436, white, {
            radius: 28,
            borderWidth: 1.5,
            borderColor: '#f0cdb8',
            shadow: 'soft',
          }),
          rect('强调条', 82, 902, 8, 332, rust, { radius: 4 }),
          rect('标签底', 126, 900, 126, 44, '#fde6dc', { radius: 22 }),
          text('标签', '优化后', 126, 908, 126, 22, rust, 750, centered),
          text('改写', '请在周五下午三点前，\n确认附件里的报价方案。', 126, 986, 940, 56, dark, 800, {
            lineHeight: 1.48,
            highlight: '周五下午三点前',
            highlightColor: rust,
          }),
          text('优势说明', '行动项明确、截止点清晰，对方可以立刻响应。', 126, 1200, 920, 26, body, 500),
        ],
        82,
        850,
        1036,
        436,
      ),
      group(
        '公式底条',
        [
          rect('底条', 82, 1344, 1036, 110, '#f8dfd0', { radius: 20 }),
          text('提示语', '通用公式：明确时间  +  具体动作  +  交付对象', 124, 1380, 952, 30, rust, 700),
        ],
        82,
        1344,
        1036,
        110,
      ),
    ],
  )
}

function directory() {
  const dark = '#202126',
    red = '#cf3927'
  return interior(
    'page-contents',
    '杂志章节目录',
    '目录',
    '#f6f5ed',
    [dark, '#57574f', red],
    [
      label('GUIDE   /   CONTENTS', dark),
      folio(1, dark, 84),
      text('主标题', '目录', 76, 184, 520, 152, dark, 800, { letterSpacing: -8 }),
      text('英文标题', 'Contents', 654, 290, 460, 48, red, 500, { ...right, fontFamily: serif }),
      ...[
        ['准备工作', '梳理背景、素材与核心目标'],
        ['核心方法', '拆解关键流程与操作细节'],
        ['实操演示', '结合真实场景走通完整步骤'],
        ['避坑总结', '常见误区排查与复盘清单'],
      ].map(([title, desc], i) => {
        const y = 480 + 216 * i
        return group(
          '章节 · ' + title,
          [
            rule(y, '#c4c2b6'),
            monoLabel('序号', '0' + (i + 1), 84, y + 66, 120, red, { fontSize: 34 }),
            text('章节标题', title, 214, y + 52, 460, 50, dark, 750),
            text('章节摘要', desc, 214, y + 128, 720, 27, '#5c5c53', 450),
            monoLabel('页指', 'P0' + (i + 2), 960, y + 66, 154, '#7a7a70', { ...right, fontSize: 28 }),
          ],
          84,
          y,
          1032,
          216,
        )
      }),
      rule(1344, dark),
      text('底注', '左滑依次查看完整章节内容', 84, 1404, 680, 28, '#5c5c53', 500),
      monoLabel('标记', 'SWIPE  →', 820, 1408, 296, red, { ...right, fontSize: 24 }),
    ],
  )
}

function checklist() {
  const pine = '#12382c',
    green = '#0d6e50',
    body = '#4a6b5c'
  return interior(
    'page-checklist',
    '精致勾选核对清单',
    '清单',
    '#e6f4ec',
    [pine, body, green],
    [
      label('CHECKLIST   /   REVIEW', green),
      folio(1, pine, 84),
      heading('发布前，核对这四项', 188, pine, 78),
      subheading('多留一分钟逐项确认，把低级失误挡在发出之前。', 306, body),
      ...[
        ['核心对象', '核对收件人、目标人群或标题关键词是否准确', true],
        ['重点信息', '确认关键时间、数字和核心卖点没有遗漏', true],
        ['配图与附件', '放大检查清晰度、版本号与链接是否可打开', false],
        ['通读一遍', '站在读者视角快速浏览，去掉多余废话', false],
      ].map(([title, desc, done], i) => {
        const y = 426 + i * 212
        return group(
          '检查项 · ' + title,
          [
            rect('项卡片', 82, y, 1036, 184, '#ffffffe6', {
              radius: 24,
              borderWidth: 1.5,
              borderColor: done ? '#9fd3ba' : '#cce4d7',
              shadow: 'soft',
            }),
            rect('勾选框', 124, y + 66, 52, 52, done ? green : 'transparent', {
              radius: 26,
              borderWidth: 3,
              borderColor: done ? green : '#7eb39b',
            }),
            ...(done ? [text('勾选', '✓', 124, y + 72, 52, 28, white, 750, centered)] : []),
            text('项目', String(title), 208, y + 42, 650, 38, pine, 750),
            text('项目说明', String(desc), 208, y + 104, 720, 26, body, 450),
            rect('状态底', 944, y + 68, 134, 46, done ? '#dff3e8' : '#eef4f1', { radius: 23 }),
            text('状态', done ? '已确认' : '待检查', 944, y + 78, 134, 22, done ? green : '#5b786b', 650, centered),
          ],
          82,
          y,
          1036,
          184,
        )
      }),
      group(
        '底部进度条',
        [
          rect('底条', 82, 1320, 1036, 114, '#d3ecde', { radius: 22 }),
          text('进度说明', '当前进度：已完成 2 / 4 项关键核对', 124, 1358, 660, 28, pine, 650),
          monoLabel('状态', 'READY  50%', 820, 1362, 256, green, { ...right, fontSize: 24 }),
        ],
        82,
        1320,
        1036,
        114,
      ),
    ],
  )
}

function workflow() {
  const navy = '#212254',
    purple = '#5746e6',
    muted = '#5a587a'
  return interior(
    'page-flow',
    '纵向三步流程图',
    '步骤',
    '#f1efff',
    [navy, muted, purple],
    [
      label('WORKFLOW   /   3 STEPS', purple),
      folio(1, navy, 84),
      heading('三步跑通核心流程', 190, navy, 80),
      subheading('把复杂操作拆成清晰的三步，照着做就能上手。', 310, muted),
      line(118, 536, 3, 660, '#c6bdf5'),
      ...[
        ['明确第一步动作', '先把输入条件和准备工作一次到位，避免中途返工。'],
        ['执行核心配置', '按页面提示填入关键参数，完成初始化连接。'],
        ['验证结果并归档', '跑一次真实测试确认生效，顺手记录沉淀模板。'],
      ].map(([title, desc], i) => {
        const y = 446 + i * 316
        return group(
          '步骤 · ' + title,
          [
            rect('步骤圆点', 86, y + 76, 66, 66, purple, { kind: 'circle', shadow: 'soft' }),
            text('序号', '0' + (i + 1), 86, y + 90, 66, 28, white, 750, { fontFamily: mono, ...centered }),
            rect('步骤卡片', 190, y, 928, 256, white, {
              radius: 26,
              borderWidth: 1.5,
              borderColor: '#dcd5fb',
              shadow: 'soft',
            }),
            monoLabel('步骤标签', 'STEP  0' + (i + 1), 236, y + 40, 240, purple, { fontSize: 22 }),
            text('步骤标题', title, 236, y + 84, 836, 40, navy, 750),
            text('步骤说明', desc, 236, y + 154, 836, 27, muted, 450, { lineHeight: 1.5 }),
          ],
          86,
          y,
          1032,
          256,
        )
      }),
    ],
  )
}

function questions() {
  return interior(
    'page-qa',
    '问答 FAQ 列表',
    '问答',
    '#f5f8ff',
    [ink, gray, blue],
    [
      label('SUPPORT   /   FAQ', blue),
      folio(1, ink, 84),
      heading('大家最常问的三个问题', 190, ink, 78),
      subheading('把评论区高频疑问集中整理在一页，方便随时翻看。', 308, gray),
      ...[
        ['新手上手难度高吗？', '不需要复杂配置，跟着前两页的图文步骤，大约 5 分钟就能完整跑通。'],
        ['数据会不会泄露到第三方？', '全部核心数据都保存在你自己的设备或服务器上，可随时导出备份。'],
        ['后续更新需要重新折腾吗？', '支持平滑升级，原有的配置、记录和常用偏好都会自动保留。'],
      ].map(([q, a], i) => {
        const y = 434 + i * 324
        return group(
          '问答 ' + (i + 1),
          [
            rect('问答卡', 82, y, 1036, 286, white, {
              radius: 26,
              borderWidth: 1.5,
              borderColor: '#dae3f8',
              shadow: 'soft',
            }),
            rect('问号底', 124, y + 42, 48, 48, blue, { radius: 14 }),
            text('问号', 'Q', 124, y + 48, 48, 26, white, 800, centered),
            text('问题', q, 194, y + 44, 880, 38, ink, 750),
            line(124, y + 124, 952, 1.5, '#e8eef9'),
            text('回答', a, 124, y + 152, 952, 27, gray, 450, { lineHeight: 1.6 }),
          ],
          82,
          y,
          1036,
          286,
        )
      }),
    ],
  )
}

function essay() {
  const brown = '#3b3029'
  return interior(
    'page-essay',
    '上图中字图文随笔',
    '观点',
    '#faf6ef',
    [brown, '#625548', '#96472c'],
    [
      picture(0, 0, 1200, 650, true, {
        name: '配图',
        imageUrl: '/assets/studio-desk-lumina.png',
        fit: 'cover',
        focusY: 55,
      }),
      monoLabel('栏目', 'FIELD NOTES   /   01', 84, 732, 740, '#96472c', { fontSize: 24, letterSpacing: 1.5 }),
      text('主标题', '留一段不被打扰的专注时间', 82, 816, 1036, 70, brown, 700, {
        fontFamily: serif,
        letterSpacing: -1.5,
      }),
      text(
        '正文',
        '把每天上午的第一小时留给真正重要的创作。\n先关掉消息红点，顺着思路写完一整段，再统一\n处理收件箱和杂事。节奏慢下来，质量反而更高。',
        84,
        966,
        1032,
        35,
        '#5d5044',
        400,
        { lineHeight: 1.88 },
      ),
      rule(1386, '#ccc4b9'),
      text('署名', '工作随笔  ·  日常记录', 84, 1446, 700, 28, brown, 600),
      folio(1, brown, 1450),
    ],
  )
}

function timeline() {
  const navy = '#14273f',
    aqua = '#7cebd6'
  return interior(
    'page-timeline',
    '深蓝版本时间轴',
    '步骤',
    navy,
    [white, '#c9d9ea', aqua],
    [
      label('ROADMAP   /   TIMELINE', aqua),
      folio(1, white, 84),
      heading('项目关键节点日程', 190, white, 78),
      subheading('从首版构想到正式发布，把每一步里程碑排清楚。', 308, '#c9d9ea'),
      line(302, 496, 2.5, 816, '#395875'),
      ...[
        ['10.09', '确定核心范围', '梳理第一版必备功能列表与交互原型'],
        ['10.12', '小范围实测', '收集真实使用反馈，集中修复高频痛点'],
        ['10.15', '发布前核验', '检查文档、演示截图与安装包一致性'],
        ['10.16', '正式上线开源', '同步更新日志、使用指南与体验地址'],
      ].map(([date, title, desc], i) => {
        const y = 434 + 244 * i
        return group(
          '节点 · ' + title,
          [
            monoLabel('日期', date, 84, y + 66, 184, aqua, { fontSize: 36 }),
            rect('时间节点', 292, y + 76, 22, 22, aqua, { kind: 'circle' }),
            rect('节点卡', 366, y, 752, 198, '#1b3552', {
              radius: 22,
              borderWidth: 1.5,
              borderColor: '#2d4f73',
            }),
            text('里程碑', title, 408, y + 40, 668, 38, white, 700),
            text('事项', desc, 408, y + 108, 668, 26, '#c7d8e8', 450),
          ],
          84,
          y,
          1034,
          198,
        )
      }),
    ],
  )
}

function ending() {
  return interior(
    'page-recap',
    '深色要点回顾收尾',
    '收尾',
    'radial-gradient(760px 620px at 86% 14%, rgba(246,196,120,0.2), transparent 62%), linear-gradient(155deg, #1b2238 0%, #242342 54%, #141726 100%)',
    [white, '#e6eaf5', '#ffe79e'],
    [
      label('SUMMARY   /   RECAP', '#ffe79e'),
      folio(1, white, 84),
      heading('最后记住这三件事', 194, white, 82),
      subheading('收藏这一页，下次实操直接对照检查。', 316, '#d9e0f2'),
      ...[
        ['先搭主干结构', '把核心信息和阅读路径排顺，再微调细节样式'],
        ['每页只讲一件事', '控制文字密度，留出足够呼吸感更适合手机阅读'],
        ['结尾留出互动钩子', '用一个小问题引导点赞、收藏或在评论区交流'],
      ].map(([title, desc], i) => {
        const y = 452 + i * 244
        return group(
          '要点 ' + (i + 1),
          [
            rect('要点卡', 82, y, 1036, 206, '#ffffff14', {
              radius: 24,
              borderWidth: 1.5,
              borderColor: '#ffffff26',
            }),
            monoLabel('序号', '0' + (i + 1), 126, y + 44, 96, '#ffe79e', { fontSize: 34 }),
            text('要点', title, 232, y + 38, 840, 42, white, 750),
            text('说明', desc, 232, y + 112, 840, 27, '#d9e0f2', 450),
          ],
          82,
          y,
          1036,
          206,
        )
      }),
      group(
        '互动收尾卡',
        [
          rect('底卡', 82, 1260, 1036, 174, '#ffe79e', { radius: 26, shadow: 'float' }),
          text('结语', '这一套方法里，你打算先从哪一步开始试？', 124, 1304, 952, 36, '#1a2035', 750),
          text('引导', '欢迎在评论区留言交流，需要源文件可以直接扣关键词。', 124, 1368, 952, 26, '#484d66', 500),
        ],
        82,
        1260,
        1036,
        174,
      ),
    ],
  )
}

export const singlePages = [
  chart(),
  feature(),
  comparison(),
  directory(),
  checklist(),
  workflow(),
  questions(),
  essay(),
  timeline(),
  ending(),
]
