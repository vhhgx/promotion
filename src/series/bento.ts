import { text, rect, group, picture, page, mono, centered, folio } from './common.ts'
import type { Item } from '../types.ts'
const ink = '#0d3029',
  mint = '#a3ead5',
  lime = '#d7fa68',
  white = '#ffffff',
  tint = '#e8f0ed'
function tile(name: string, x: number, y: number, w: number, h: number, bgColor: string, content: Item[]) {
  return group(name, content, x, y, w, h, { radius: 46, bgColor })
}
function block(i: number, name: string, title: string, desc: string, content: Item[]) {
  return page('v8-bento-4grid', name, tint, [
    rect('方标', 70, 79, 41, 41, ink, { radius: 11 }),
    text('品牌名称', 'Lumina Mail', 129, 72, 686, 42, ink, 800),
    folio(i, ink, 76, 829, 301),
    text('主标题', title, 65, 218, 1089, 108, ink, 900, { letterSpacing: -4 }),
    text('简介', desc, 73, 388, 1063, 41, ink, 500),
    ...content,
    text('栏目', 'FEATURES    /    ' + name, 72, 1481, 1010, 30, ink, 700, {
      fontFamily: mono,
      letterSpacing: 1,
    }),
  ])
}
function metric(name: string, value: string, x: number, w: number, bg: string) {
  const fg = bg === ink ? white : ink
  return tile(name, x, 1080, w, 341, bg, [
    text('数据', value, x + 38, 1097, w - 76, 146, fg, 800, { letterSpacing: -6 }),
    text('说明', name, x + 44, 1321, w - 80, 40, fg, 600),
  ])
}
function widget(j: number, x: number, y: number, name: string, note: string, bg: string) {
  const fg = bg === ink ? white : ink
  return tile(name, x, y, 515, 427, bg, [
    text('编号', '0' + j, x + 43, y + 36, 413, 49, fg, 700, { fontFamily: mono }),
    text('功能名称', name, x + 40, y + 143, 455, 72, fg, 900, { letterSpacing: -2 }),
    text('说明', note, x + 46, y + 274, 437, 40, fg, 500, { lineHeight: 1.4 }),
  ])
}
export function bentoSet() {
  return [
    block(1, '功能目录', '邮箱里的四件事', '收信、阅读、跟进、回复，在同一个工作台完成。', [
      widget(1, 72, 535, '聚合收信', '不同账号的邮件，\n放在一起看。', ink),
      widget(2, 613, 535, '双语阅读', '看原文时，\n译文就在下一段。', lime),
      widget(3, 72, 990, '提取待办', '从长邮件里找出\n下一步要做的事。', white),
      widget(4, 613, 990, '发送检查', '发出去之前，\n再核对一遍。', mint),
    ]),
    block(2, '聚合收信', '多个邮箱，一起看', '少切换几次账号，重要来信更容易找到。', [
      tile('邮件列表', 72, 528, 1056, 525, white, [
        picture(107, 566, 986, 450, true, { focusX: 0, focusY: 0, radius: 23 }),
      ]),
      metric('个邮箱', '3', 72, 325, mint),
      metric('封未读', '12', 421, 338, white),
      metric('个入口', '1', 783, 345, ink),
    ]),
    block(3, '双语阅读', '一封信，两种语言', '从原文到译文，日期和措辞都可以对照。', [
      tile('英文', 72, 536, 1056, 422, ink, [
        text('语言', 'EN', 123, 580, 360, 39, lime, 700, { fontFamily: mono }),
        text('原文', 'Let’s review the proposal\ntogether on Friday.', 120, 693, 950, 71, white, 600, {
          lineHeight: 1.3,
        }),
      ]),
      tile('中文', 72, 988, 1056, 431, lime, [
        text('语言', '中文', 126, 1043, 349, 39, ink, 700),
        text('译文', '我们周五一起\n看一下提案吧。', 121, 1145, 921, 83, ink, 800),
      ]),
      group('切换标记', [text('方向', '↓', 920, 896, 156, 105, ink, 600, centered)], 920, 882, 156, 156, {
        bgColor: mint,
        radius: 78,
        borderWidth: 10,
        borderColor: tint,
      }),
    ]),
    block(4, '提取待办', '长邮件，短清单', '工作台先列出需要跟进的事，再回到邮件看细节。', [
      tile('待办数量', 72, 537, 389, 873, ink, [
        text('标签', '今日待办', 121, 592, 313, 51, white, 700),
        text('数量', '3', 104, 835, 321, 376, lime, 800, centered),
        text('单位', 'TASKS', 125, 1287, 260, 37, white, 700, { fontFamily: mono }),
      ]),
      ...[
        ['10:00', '确认提案版本'],
        ['14:30', '回复会议邀请'],
        ['17:00', '发送更新文档'],
      ].map(([time, task], j) => {
        const y = 537 + j * 300
        return tile(task, 487, y, 641, 273, [white, mint, lime][j], [
          text('时间', time, 540, y + 47, 508, 42, ink, 600, { fontFamily: mono }),
          text('任务', task, 536, y + 132, 555, 63, ink, 800),
        ])
      }),
    ]),
    block(5, '发送检查', '按下发送键之前', '再花几秒钟，看一遍收件人、附件和时间。', [
      tile('发件草稿', 72, 526, 1056, 510, white, [
        text('收件人', 'TO    /    项目组', 128, 585, 913, 36, ink, 700, { fontFamily: mono }),
        text('主题', '周五的提案评审', 124, 701, 942, 84, ink, 900),
        text('正文', '更新后的提案见附件。周五下午三点见。', 128, 871, 928, 42, ink),
      ]),
      ...['收件人', '附件', '会议时间'].map((s, j) => {
        const x = 72 + j * 361
        return tile(s, x, 1062, 334, 358, [mint, lime, ink][j], [
          text('勾选', '✓', x + 37, 1081, 251, 145, j === 2 ? lime : ink, 800, centered),
          text('检查项', s, x, 1295, 334, 49, j === 2 ? white : ink, 700, centered),
        ])
      }),
    ]),
  ]
}
