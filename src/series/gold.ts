import { text, rect, line, group, picture, page, mono, right, folio } from './common.ts'
import type { Item } from '../types.ts'

const black = '#121314',
  paper = '#f5f4ef',
  gold = '#d9bd8f',
  gray = '#bbbbb9',
  rule = '#484844'
const label = (s: string, y: number) =>
  text('栏目', s, 84, y, 1010, 29, gold, 500, { fontFamily: mono, letterSpacing: 2 })
const title = (s: string, y: number, size = 105) =>
  text('主标题', s, 78, y, 1066, size, paper, 600, { letterSpacing: -3, lineHeight: 1.17 })
const body = (s: string, y: number) => text('正文', s, 85, y, 1020, 40, gray, 400, { lineHeight: 1.55 })
function spread(i: number, name: string, content: Item[]) {
  return page('v8-obsidian-gold', name, black, [
    group(
      '刊头',
      [
        rect('方标', 84, 88, 28, 28, gold),
        text('品牌名称', 'Lumina Mail', 135, 71, 500, 46, paper, 600),
        text('栏目', name, 667, 82, 448, 31, gray, 500, right),
        line(84, 171, 1032, 2, rule),
      ],
      84,
      71,
      1032,
      103,
    ),
    ...content,
    group(
      '页脚',
      [
        line(84, 1444, 1032, 2, rule),
        text('系列', 'PRIVATE  EDITION', 84, 1484, 750, 27, gold, 500, {
          fontFamily: mono,
          letterSpacing: 3,
        }),
        folio(i, gray),
      ],
      84,
      1444,
      1032,
      92,
    ),
  ])
}
export function goldSet() {
  return [
    spread(1, '私人邮箱', [
      group(
        '桌面实拍',
        [
          picture(0, 580, 1200, 840, true, {
            name: '桌面与收件箱',
            imageUrl: '/assets/studio-desk-lumina.png',
            focusY: 88,
          }),
          rect(
            '暗部过渡',
            0,
            567,
            1200,
            868,
            'linear-gradient(180deg,#121314 5%,#12131466 37%,#12131422 64%,#121314 98%)',
            { locked: true, role: 'backdrop' },
          ),
        ],
        0,
        567,
        1200,
        868,
      ),
      title('你的邮箱，\n自己掌握。', 259, 134),
      label('SELF-HOSTED    /    自托管', 638),
    ]),
    spread(2, '统一收件箱', [
      label('01    /    INBOX', 261),
      title('三个地址，\n一个收件箱。', 355, 114),
      body('工作、私人和订阅邮件，可以一起看。', 706),
      ...[
        ['工作', '下周的项目提案', '09:12'],
        ['私人', '周末见，老地方', '11:40'],
        ['订阅', '本月新书目录', '14:25'],
      ].map(([from, subject, time], j) => {
        const y = 879 + j * 165
        return group(
          '来信 · ' + from,
          [
            line(84, y, 1032, 2, rule),
            text('账号', from, 86, y + 58, 157, 37, gold),
            text('主题', subject, 285, y + 49, 635, 49, paper, 500),
            text('时间', time, 920, y + 59, 193, 35, gray, 400, { ...right, fontFamily: mono }),
          ],
          84,
          y,
          1032,
          163,
        )
      }),
    ]),
    spread(3, '双语阅读', [
      label('02    /    READING', 261),
      title('读译文，\n也看原文。', 355, 114),
      body('对照着读，时间、地点和语气都能再确认一遍。', 705),
      group(
        '双语信件',
        [
          line(84, 863, 1032, 2, rule),
          line(85, 966, 5, 310, gold),
          text(
            '英文原文',
            'Can we move the design review\nto Friday afternoon?',
            143,
            941,
            970,
            59,
            paper,
            500,
            { lineHeight: 1.3 },
          ),
          text('中文译文', '设计评审能改到周五下午吗？', 143, 1201, 951, 52, gold, 500),
        ],
        84,
        863,
        1032,
        420,
      ),
    ]),
    spread(4, '每日简报', [
      label('03    /    DAILY BRIEF', 261),
      title('今早，先看重点。', 348, 106),
      body('把今天需要回复和跟进的事放在前面。', 542),
      ...[
        ['09', '封新邮件', '项目提案、会议邀请与日常订阅'],
        ['03', '件待办', '确认交付日期，回复两位客户'],
        ['01', '场会议', '下午三点，秋季系列评审会'],
      ].map(([count, unit, info], j) => {
        const y = 704 + j * 235
        return group(
          unit,
          [
            line(84, y, 1032, 2, rule),
            text('数字', count, 76, y + 8, 309, 155, gold, 400, { letterSpacing: -7 }),
            text('类别', unit, 405, y + 44, 688, 50, paper, 600),
            text('说明', info, 407, y + 127, 683, 35, gray),
          ],
          78,
          y,
          1038,
          228,
        )
      }),
    ]),
    spread(5, '开始使用', [
      picture(84, 254, 1032, 624, true, { radius: 8 }),
      label('GET STARTED', 983),
      title('从一个账号开始。', 1066, 102),
      body('部署 Lumina Mail，接入最常用的邮箱。', 1263),
    ]),
  ]
}
