import {
  text,
  rect,
  line,
  group,
  page,
  picture,
  monoLabel,
  centered,
  right,
  number,
  mailBrand,
  avatar,
} from './common.ts'
import type { Item } from '../types.ts'
import { BG_PRESETS } from '../templates.ts'

const sky = BG_PRESETS.find((p) => p.id === 'keynote')!.css
const blue = '#4a55df'
const white = '#ffffff',
  dim = '#f0efff',
  butter = '#fff1b3',
  navy = '#1c2442',
  gray = '#626988'

export const auroraPalette = { title: white, body: dim, accent: butter }

function auroraPage(i: number, name: string, time: string, items: Item[]) {
  return page('v7-glass-gradient', name, sky, [
    mailBrand(85, 84, white, white, 'Koi Mail'),
    monoLabel('页码', number(i), 805, 95, 310, white, { ...right, autoPage: true }),
    ...items,
    group(
      '时间线',
      [
        ...[0, 1, 2, 3, 4].map((j) =>
          rect('进度', 87 + j * 208, 1434, 187, 7, j === i - 1 ? white : '#ffffff50', { radius: 4 }),
        ),
        text('阶段', name, 85, 1481, 495, 36, dim, 600),
        monoLabel('时刻', time, 594, 1485, 519, white, right),
      ],
      85,
      1434,
      1032,
      104,
    ),
  ])
}
function timelineHeading(time: string, title: string, desc: string) {
  return group(
    '标题区',
    [
      monoLabel('时刻', time, 85, 269, 1035, butter, { fontSize: 43, letterSpacing: 1 }),
      text('主标题', title, 77, 379, 1067, 112, white, 850, { letterSpacing: -4 }),
      text('副标题', desc, 87, 570, 1051, 45, dim, 500),
    ],
    77,
    269,
    1068,
    377,
  )
}
const frost = {
  radius: 43,
  framePadding: 12,
  borderWidth: 2,
  borderColor: '#ffffff90',
  bgColor: '#ffffff50',
  shadow: 'deep',
}
export function auroraSet() {
  return [
    auroraPage(1, '产品介绍', 'A DAY WITH AI', [
      text('主标题', 'AI 邮箱的一天', 50, 291, 1100, 141, white, 850, {
        ...centered,
        letterSpacing: -4,
        highlight: 'AI',
        highlightColor: butter,
      }),
      text('副标题', '从早间简报到最后一封回信', 60, 532, 1080, 51, dim, 500, centered),
      picture(77, 706, 1046, 642, true, frost),
    ]),
    auroraPage(2, '每日简报', 'MORNING', [
      timelineHeading('08:30', '先看今天的重点', '打开工作台，把待办和日程放在一起看。'),
      group(
        '今日简报',
        [
          text('标题', '今日待办', 143, 820, 500, 42, gray, 600),
          text('统计', '03', 800, 808, 244, 53, blue, 700, right),
          line(143, 919, 909, 2, '#e1e2ef'),
          ...[
            ['10:30', '确认产品发布日期'],
            ['14:00', '更新发布计划'],
            ['15:30', '回复 Jamie 的邮件'],
          ].flatMap(([time, t], j) => [
            monoLabel('时间', time, 145, 978 + 117 * j, 212, blue, { fontSize: 40 }),
            text('事项', t, 381, 964 + 117 * j, 678, 50, navy, 650),
          ]),
        ],
        82,
        745,
        1036,
        608,
        { bgColor: '#fffffffa', shadow: 'float', radius: 37 },
      ),
    ]),
    auroraPage(3, '双语阅读', 'READING', [
      timelineHeading('11:00', '读懂海外来信', '译文跟在原文下方，读到哪里就能对照到哪里。'),
      group(
        '双语邮件',
        [
          avatar(143, 818, 89, 'J', '#4845ad', '#e6e4ff'),
          text('发件人', 'Jamie Miller', 258, 821, 602, 46, navy, 700),
          text('主题', 'Product launch', 260, 886, 592, 35, gray),
          monoLabel('时间', '10:58', 871, 844, 176, gray, right),
          line(146, 985, 906, 2, '#e1e2ef'),
          text('原文', 'Can we confirm the new\nlaunch date today?', 141, 1031, 920, 58, navy, 600, {
            lineHeight: 1.24,
          }),
          text('译文', '今天能确认新的发布日期吗？', 142, 1233, 918, 46, blue, 650),
        ],
        82,
        759,
        1036,
        606,
        { bgColor: '#fffffffa', shadow: 'float', radius: 37 },
      ),
    ]),
    auroraPage(4, '发前检查', 'REVIEW', [
      timelineHeading('15:30', '发送之前再看一眼', '附件、收件人和关键日期，一项项核对。'),
      ...[
        ['收件人', 'Jamie Miller'],
        ['附件', '发布计划.pdf'],
        ['发布日期', '10 月 16 日'],
      ].flatMap(([n, t], i) => {
        const y = 767 + 192 * i
        return [
          line(85, y, 1031, 2, '#ffffff60'),
          group(
            '核对' + n,
            [
              text('项目', n, 88, y + 66, 298, 44, dim, 500),
              text('内容', t, 403, y + 53, 594, 57, white, 700, right),
              text('状态', '✓', 1036, y + 46, 74, 66, butter, 700, centered),
            ],
            88,
            y + 44,
            1030,
            99,
          ),
        ]
      }),
    ]),
    auroraPage(5, '今日收尾', 'END OF DAY', [
      timelineHeading('18:00', '今天的事，做完了', '最后一封回复已发出，明天的安排也记好了。'),
      group(
        '今日统计',
        [
          text('数字', '3', 75, 730, 223, 307, white, 700, { letterSpacing: -4 }),
          text('单位', '件待办已完成', 316, 958, 773, 65, white, 700),
          line(86, 1160, 1026, 2, '#ffffff66'),
          text('明日安排', '明天  09:30', 88, 1240, 477, 46, butter, 650),
          text('事项', '发布前的最后确认', 534, 1232, 578, 51, white, 600, right),
        ],
        75,
        730,
        1042,
        598,
      ),
    ]),
  ]
}
