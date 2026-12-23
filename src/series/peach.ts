import {
  text,
  rect,
  line,
  group,
  page,
  monoLabel,
  centered,
  right,
  number,
  mailBrand,
  avatar,
} from './common.ts'
import type { Item } from '../types.ts'

const paper =
  'radial-gradient(1000px 1030px at 100% 0%,#ffc5b6,transparent 78%),radial-gradient(932px 830px at 0% 100%,#ffccae,transparent 84%),#fff3e5'
const ink = '#291f20',
  clay = '#b94229',
  copper = '#9f4432',
  quiet = '#795950',
  sub = '#674942',
  divider = '#562e231f',
  pearl = '#fffdfa'
export const peachPalette = { title: ink, body: sub, accent: clay }

const rule = (y: number, c = divider) => line(84, y, 1032, 2, c)
function peachPage(i: number, title: string, items: Item[]) {
  return page('v8-soft-pink-cream', title, paper, [
    mailBrand(85, 84, ink, clay, 'Koi Mail'),
    monoLabel('页码', number(i), 788, 95, 325, ink, { ...right, autoPage: true }),
    ...items,
    rule(1443, '#64392742'),
    text('页脚', '英文邮件写作', 84, 1480, 580, 35, sub, 600),
    monoLabel(
      '章节名',
      ['INVITATION', 'SUBJECT', 'REQUEST', 'CLOSING', 'FULL EMAIL'][i - 1],
      670,
      1484,
      446,
      quiet,
      right,
    ),
  ])
}
function sendButton(x: number, y: number) {
  return group(
    '发送按钮',
    [
      rect('圆形', x, y, 96, 96, clay, { kind: 'circle' }),
      text('箭头', '↑', x, y + 1, 96, 66, '#fff', 800, centered),
    ],
    x,
    y,
    96,
    96,
  )
}
function headline(a: string, b: string) {
  return group(
    '标题区',
    [
      text('主标题', a, 80, 266, 1055, 116, ink, 800, { letterSpacing: -4 }),
      text('主标题 · 强调', b, 80, 415, 1055, 116, clay, 800, { letterSpacing: -4 }),
    ],
    80,
    266,
    1055,
    297,
  )
}
function compose(y: number, full = false) {
  const x = 82,
    h = full ? 792 : 543
  return group(
    '邮件草稿',
    [
      avatar(135, y + 54, 80, 'M', copper, '#ffded0'),
      text('收件人', 'Mia Chen', 242, y + 65, 570, 44, ink, 700),
      text('状态', full ? '已发送' : '草稿', 782, y + 75, 268, 33, quiet, 500, right),
      line(137, y + 180, 923, 2, divider),
      text('主题', 'Design review this Friday', 134, y + 233, 930, 56, ink, 750, { letterSpacing: -1 }),
      text(
        '正文',
        full
          ? 'Hi Mia,\nCould you join us this Friday\nat 3 pm Beijing time?\nLet me know if another time works better.\nBest,\nAlex'
          : 'Hi Mia,\nCould you join us this Friday at 3 pm?',
        137,
        y + 342,
        936,
        43,
        sub,
        400,
        { lineHeight: 1.47 },
      ),
      ...(full ? [] : [sendButton(973, y + 404)]),
    ],
    x,
    y,
    1036,
    h,
    { bgColor: pearl, radius: 42, shadow: 'soft' },
  )
}
export function peachSet() {
  return [
    peachPage(1, '会议邀请', [
      text('主标题', '写好一封', 78, 301, 1062, 140, ink, 850, { letterSpacing: -4 }),
      text('主标题 · 强调', '英文会议邀请', 78, 472, 1065, 140, clay, 850, { letterSpacing: -4 }),
      text('副标题', '从邮件主题到最后一句，写给同事的三个例子。', 84, 704, 1056, 42, sub),
      compose(847),
    ]),
    peachPage(2, '邮件主题', [
      headline('邮件主题', '写清日期和议题'),
      text('导语', '方便对方一眼认出会议，也方便日后搜索。', 87, 620, 1040, 43, sub),
      rule(829),
      text('原写法', '信息太少', 84, 892, 540, 36, quiet, 600),
      text('原主题', 'Meeting', 79, 971, 1034, 83, quiet, 500, { strikeColor: clay }),
      rule(1137),
      text('改写', '补上议题与日期', 84, 1192, 780, 36, clay, 700),
      text('新主题', 'Design review this Friday', 79, 1267, 1057, 77, ink, 700, {
        letterSpacing: -1.5,
        highlight: 'this Friday',
        highlightColor: clay,
      }),
    ]),
    peachPage(3, '邀请正文', [
      headline('发出邀请', '把时间说具体'),
      text('导语', '如果同事在海外，记得写上时区。', 85, 620, 1060, 43, sub),
      group(
        '会议时间',
        [
          rect('日历', 84, 814, 206, 215, pearl, { radius: 36 }),
          text('星期', 'FRI', 84, 841, 206, 34, clay, 800, { ...centered, letterSpacing: 2 }),
          text('日期', '16', 79, 887, 206, 96, ink, 800, { ...centered, letterSpacing: -4 }),
          text('会议名称', 'Design review', 344, 822, 748, 63, ink, 750),
          text('具体时间', '周五下午 3 点 · 北京时间', 347, 936, 745, 43, sub),
        ],
        84,
        814,
        1030,
        215,
      ),
      rule(1114),
      text('英文例句', 'Could you join us this Friday\nat 3 pm Beijing time?', 81, 1186, 1064, 68, ink, 650, {
        lineHeight: 1.36,
        highlight: '3 pm Beijing time',
        highlightColor: clay,
      }),
    ]),
    peachPage(4, '结尾与落款', [
      headline('结尾留出', '改约的余地'),
      text('导语', '如果周五不方便，对方也能直接提议新时间。', 85, 620, 1060, 43, sub),
      text('原句', 'Let me know if another\ntime works better.', 80, 806, 1050, 84, ink, 700, {
        lineHeight: 1.28,
        highlight: 'another\ntime',
        highlightColor: clay,
      }),
      text('译文', '如果其他时间更合适，请告诉我。', 84, 1090, 1065, 43, sub),
      rule(1223),
      text('提示', '同事之间，落款可以简短些。', 84, 1302, 690, 41, quiet),
      text('落款', 'Best,  Alex', 745, 1283, 364, 55, clay, 650, right),
    ]),
    peachPage(5, '完整示例', [
      text('主标题', '放进一封邮件里', 79, 272, 1069, 115, ink, 850, { letterSpacing: -4 }),
      text('副标题', '确认收件人、日期和时区，就可以发出了。', 85, 481, 1063, 43, sub),
      compose(597, true),
    ]),
  ]
}
