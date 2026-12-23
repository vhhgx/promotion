import { text, rect, line, group, picture, page, number, mono, centered, right } from './common.ts'
import type { Item } from '../types.ts'

// 瑞士网格。固定印刷框、栏线与章号，内部按信息类型改变分栏。
const paper = '#f1f0e8',
  black = '#171717',
  blue = '#183fe1',
  green = '#d2f762'
function swissPage(i: number, name: string, a: string, b: string, content: Item[]) {
  const frame = rect('轮廓', 57, 60, 1086, 1480, 'transparent', {
    borderWidth: 4,
    borderColor: black,
    locked: true,
    role: 'backdrop',
  })
  const mast = group(
    '手册刊头',
    [
      text('品牌', 'LUMINA MAIL', 88, 88, 372, 33, black, 900),
      text('栏目', '部署手册     /     ' + name, 446, 94, 470, 27, black, 700),
      text('页码', number(i), 920, 91, 189, 29, black, 700, { fontFamily: mono, ...right, autoPage: true }),
      line(58, 156, 1084, 5, black),
    ],
    56,
    60,
    1088,
    100,
  )
  const header = group(
    '标题区',
    [
      text('主标题', a, 87, 197, 755, 113, black, 900, { letterSpacing: -4 }),
      text('主标题 · 强调', b, 87, 338, 755, 113, blue, 900, { letterSpacing: -4 }),
      rect('章节色块', 830, 157, 309, 367, blue),
      text('章节号', '0' + i, 830, 192, 310, 188, paper, 900, { ...centered, letterSpacing: -9 }),
      text(
        '英文标题',
        ['MANUAL', 'LAUNCH', 'CONNECT', 'PREVIEW', 'CHECK'][i - 1],
        830,
        439,
        310,
        30,
        green,
        700,
        { fontFamily: mono, ...centered, letterSpacing: 3 },
      ),
      line(58, 520, 1084, 5, black),
    ],
    57,
    156,
    1086,
    370,
  )
  const foot = group(
    '手册页脚',
    [
      rect('黑底', 57, 1449, 1086, 90, black),
      text('标记', 'LM   /   SELF-HOSTED', 88, 1473, 503, 30, green, 700, { fontFamily: mono }),
      text(
        '下一节',
        ['启动服务  ↗', '接入邮箱  ↗', '查看来信  ↗', '上线检查  ↗', '检查完成  ✓'][i - 1],
        610,
        1470,
        492,
        33,
        paper,
        700,
        right,
      ),
    ],
    57,
    1449,
    1086,
    90,
  )
  return page('v7-swiss-blueprint', name, paper, [frame, mast, header, ...content, foot])
}
export function swissSet() {
  return [
    swissPage(1, '目录', '自建一个', 'AI 邮箱', [
      group(
        '信封海报',
        [
          rect('底色', 61, 525, 1078, 609, blue),
          rect('信封轮廓', 297, 635, 606, 386, paper),
          rect('左信折', 238, 729, 400, 25, blue, { rotate: 34 }),
          rect('右信折', 562, 729, 400, 25, blue, { rotate: -34 }),
          rect('新邮件', 795, 592, 182, 182, green, { kind: 'circle', borderWidth: 14, borderColor: blue }),
          text('未读数', '1', 793, 614, 182, 102, blue, 900, centered),
        ],
        61,
        525,
        1078,
        609,
      ),
      line(58, 1130, 1080, 5, black),
      ...[
        ['01', '部署服务'],
        ['02', '接入邮箱'],
        ['03', '收发验证'],
      ].map(([n, title], j) => {
        const x = 60 + 360 * j
        return group(
          '目录 · ' + title,
          [
            line(x, 1130, 4, 320, black),
            text('序号', '/ ' + n, x + 32, 1183, 278, 43, blue, 800, { fontFamily: mono }),
            text('名称', title, x + 32, 1303, 303, 61, black, 900),
          ],
          x,
          1130,
          360,
          320,
        )
      }),
    ]),
    swissPage(2, '启动', '先把服务', '跑起来', [
      text(
        '说明',
        '先准备项目的 Compose 文件和环境配置，\n再进入项目目录，依次执行两条命令。',
        98,
        588,
        1010,
        46,
        black,
        600,
        { lineHeight: 1.52 },
      ),
      ...[
        ['启动服务', 'docker compose up -d'],
        ['查看状态', 'docker compose ps'],
      ].map(([label, cmd], j) => {
        const y = 821 + j * 245
        return group(
          '命令 · ' + label,
          [
            line(60, y, 1080, 4, black),
            text('操作', label, 100, y + 38, 800, 36, blue, 800),
            text('命令', cmd, 95, y + 110, 1000, 66, black, 700, { fontFamily: mono, letterSpacing: -2 }),
          ],
          60,
          y,
          1080,
          244,
        )
      }),
      rect('提示条', 61, 1310, 1078, 139, green),
      line(60, 1307, 1080, 4, black),
      text('提示', '检查容器状态和映射端口，再打开网页。', 98, 1350, 1000, 41, black, 800),
    ]),
    swissPage(3, '连接', '接入你的', '第一个账号', [
      ...[
        ['A', '准备账号', '在邮箱设置里确认登录方式。'],
        ['B', '添加邮箱', '选好服务商，输入邮箱地址。'],
        ['C', '完成授权', '完成授权，同步第一批邮件。'],
      ].map(([n, t, d], j) => {
        const y = 525 + j * 308
        return group(
          '步骤 · ' + t,
          [
            rect('栏底', 61, y, 246, 308, j === 1 ? blue : paper),
            text('索引', n, 60, y + 48, 240, 157, j === 1 ? paper : blue, 900, centered),
            line(305, y, 4, 308, black),
            text('步骤名称', t, 357, y + 51, 746, 68, black, 900),
            text('说明', d, 359, y + 161, 698, 38, black, 500, { lineHeight: 1.46 }),
            line(58, y - 4, 1082, 4, black),
          ],
          61,
          y,
          1080,
          308,
        )
      }),
    ]),
    swissPage(4, '验收', '发封测试信', '看看收件箱', [
      picture(105, 575, 990, 600, true, { borderWidth: 4, borderColor: black }),
      line(60, 1222, 1080, 4, black),
      line(597, 1222, 4, 229, black),
      ...['确认收到来信', '回复并核对发件人'].map((t, j) =>
        group(
          '验收条件',
          [
            text('序号', '0' + (j + 1), 98 + j * 540, 1262, 300, 36, blue, 800, { fontFamily: mono }),
            text('操作', t, 98 + j * 540, 1336, 475, 51, black, 800),
          ],
          98 + j * 540,
          1262,
          475,
          154,
        ),
      ),
    ]),
    swissPage(5, '收尾', '上线之前', '再查一遍', [
      rect('验收底色', 61, 525, 1078, 924, blue),
      ...['网页可以打开', '账号同步正常', '测试信已收到', '回复成功送达'].map((t, j) => {
        const y = 535 + j * 226
        return group(
          '验收 · ' + t,
          [
            text('序号', '0' + (j + 1), 105, y + 90, 120, 40, green, 700, { fontFamily: mono }),
            text('检查项', t, 250, y + 59, 780, 75, paper, 800),
            rect('复选框', 985, y + 78, 74, 74, 'transparent', { borderWidth: 6, borderColor: green }),
            ...(j === 3 ? [] : [line(102, y + 224, 995, 3, paper)]),
          ],
          102,
          y,
          995,
          226,
        )
      }),
    ]),
  ]
}
