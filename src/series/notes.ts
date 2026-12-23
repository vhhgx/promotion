import { text, rect, line, group, picture, page, mono, centered, folio } from './common.ts'
import type { Item } from '../types.ts'
const ink = '#192d52',
  red = '#d43729',
  sky = '#245cc3',
  yellow = '#ffe875'
const paper =
  'linear-gradient(90deg,transparent 108px,#e790807d 108px 111px,transparent 111px),repeating-linear-gradient(180deg,#fffdf4 0px 76px,#d6dfe7 76px 78px)'
const tape = (x: number, y: number, rotate: number) =>
  rect('纸胶带', x, y, 265, 68, 'repeating-linear-gradient(65deg,#ffce35b3 0 16px,#fff199ce 16px 31px)', {
    rotate,
  })
const note = (t: string, x: number, y: number, w: number, rotate = -5) =>
  text('批注', t, x, y, w, 42, red, 700, { rotate, ...centered })
function sheet(i: number, name: string, first: string, second: string, content: Item[]) {
  return page('v5-notion-sketch', name, paper, [
    group(
      '装订孔',
      Array.from({ length: 7 }, (_, k) =>
        rect('圆孔', 34, 142 + k * 219, 36, 36, '#ced1ce', {
          kind: 'circle',
          borderColor: '#b8bbba',
          borderWidth: 3,
        }),
      ),
      34,
      142,
      36,
      1350,
      { locked: true, role: 'backdrop' },
    ),
    text('栏目', 'LUMINA MAIL   /   整理笔记', 161, 91, 806, 31, sky, 700, { fontFamily: mono }),
    folio(i, ink, 94),
    group(
      '标题区',
      [
        text('主标题', first, 151, 225, 1012, 106, ink, 900, { letterSpacing: -3 }),
        text('主标题 · 强调', second, 151, 372, 1012, 104, ink, 900, {
          letterSpacing: -3,
          highlight: second,
          highlightStyle: 'mark',
          highlightColor: yellow,
        }),
      ],
      151,
      225,
      1012,
      278,
      { rotate: -2 },
    ),
    ...content,
    text('页脚', '✳   ' + name, 164, 1484, 864, 38, sky, 700),
  ])
}
function tip(y: number, n: string, t: string, d: string) {
  return group(
    t,
    [
      text('标记', n, 162, y, 100, 55, sky, 700, { fontFamily: mono }),
      text('要点', t, 291, y - 6, 833, 53, ink, 800),
      text('说明', d, 295, y + 80, 830, 40, ink),
    ],
    162,
    y - 6,
    968,
    154,
  )
}
export function notesSet() {
  return [
    sheet(1, '我的收件箱', '邮件太多？', '我是这样整理的', [
      group(
        '工作台剪贴',
        [
          picture(168, 663, 931, 636, false, { framePadding: 18, shadow: 'soft', radius: 3 }),
          tape(196, 640, -9),
          tape(800, 1259, -9),
        ],
        168,
        635,
        931,
        692,
        { rotate: 3 },
      ),
      note('先看待办！', 690, 1362, 373, -6),
      rect('批注箭头', 958, 1234, 151, 111, 'transparent', {
        kind: 'arrow',
        strokeWidth: 7,
        color: red,
        curve: 4,
        rotate: 223,
      }),
    ]),
    sheet(2, '先找出问题', '我以前总是', '反复查邮箱', [
      ...[
        ['起床就看一遍', '怕错过客户昨晚的回复。'],
        ['午饭后又翻一遍', '想找上午那封带附件的邮件。'],
        ['下班前还要确认', '答应今天回复的事都做完了吗？'],
      ].map(([t, d], i) => tip(627 + i * 228, '0' + (i + 1), t, d)),
      note('一封信，翻了三次……', 468, 1326, 660, -4),
    ]),
    sheet(3, '分清轻重', '现在我把来信', '分成三类', [
      ...[
        ['今天要回', '客户在等确认，先回复。', '#ffed93'],
        ['等别人回复', '发完提案，记下跟进时间。', '#c6e5ff'],
        ['有空再读', '周刊和订阅，留到周五。', '#ffd5cb'],
      ].map(([t, d, bg], i) => {
        const y = 598 + i * 263,
          x = 174 + (i % 2) * 62
        return group(
          t,
          [
            rect('便签纸', x, y, 861, 212, bg, { shadow: 'soft' }),
            text('分类', t, x + 45, y + 27, 788, 57, ink, 800),
            text('举例', d, x + 48, y + 119, 788, 40, ink),
            tape(x + 563, y - 17, 7),
          ],
          x,
          y - 17,
          862,
          229,
          { rotate: i === 1 ? 3 : -3 },
        )
      }),
    ]),
    sheet(4, '写一条待办', '收到长邮件', '只记下一件事', [
      group(
        '来信摘录',
        [
          rect('信纸', 167, 610, 920, 306, '#fff', { shadow: 'soft' }),
          tape(505, 582, 3),
          text(
            '原文',
            '“周五下午开会，麻烦你在周四\n下班前发一下修改后的提案。”',
            218,
            692,
            849,
            47,
            ink,
            500,
            { lineHeight: 1.55 },
          ),
        ],
        167,
        582,
        920,
        334,
        { rotate: 2 },
      ),
      rect('箭头', 529, 956, 124, 116, 'transparent', {
        kind: 'arrow',
        color: red,
        strokeWidth: 9,
        curve: 20,
        rotate: 58,
      }),
      text('待办', '周四 17:00 前发提案', 167, 1123, 961, 75, sky, 800, {
        highlight: '周四 17:00',
        highlightColor: yellow,
        highlightStyle: 'mark',
      }),
      note('动作和时间都要写清楚', 360, 1305, 755, -4),
    ]),
    sheet(5, '收工清单', '下班前的', '最后五分钟', [
      ...['回复今天必须确认的邮件', '给未完成的事记个时间', '把处理完的邮件归档', '关掉邮箱，明天再见'].map(
        (s, j) => {
          const y = 618 + j * 164
          return group(
            s,
            [
              rect('方框', 180, y, 61, 61, 'transparent', { borderColor: ink, borderWidth: 4, radius: 6 }),
              text('勾选', '✓', 176, y - 34, 107, 84, red, 900, { rotate: 6 }),
              text('检查项', s, 290, y - 3, 842, 52, ink, 600),
            ],
            176,
            y - 34,
            962,
            116,
          )
        },
      ),
      line(181, 1276, 862, 3, ink),
      note('收工！', 787, 1325, 281, -8),
    ]),
  ]
}
