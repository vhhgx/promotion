import { mkText, mkGraphic, mkImage, mkPill, uid, BG_PRESETS } from '../templates.ts'
import { expand } from '../model.ts'
import { text, rect, line, group, picture, mono, centered } from './common.ts'
import type { Item, Slide } from '../types.ts'
export function cover(): Slide {
  const ink = '#141d43'
  const blue = '#304ffe'
  const text = (
    name: string,
    text: string,
    x: number,
    y: number,
    w: number,
    fontSize: number,
    color = ink,
    fontWeight = 600,
    extra: Partial<Item> = {},
  ) =>
    mkText({
      name,
      text,
      x,
      y,
      w,
      fontSize,
      fontWeight,
      color,
      textAlign: 'left',
      letterSpacing: 0,
      ...extra,
    })
  const rib = mkGraphic({
    role: 'backdrop',
    name: '蓝色弧面',
    x: 0,
    y: 0,
    w: 1200,
    h: 1600,
    kind: 'rect',
    radius: 0,
    borderWidth: 0,
    bgColor:
      'radial-gradient(ellipse 132% 66% at 100% 110%, #1d36eb 0%, #5269ff 73%, transparent 73.2%),radial-gradient(ellipse 147% 72% at 88% 113%, #4d63ff 0%,#89a7ff 74%,transparent 74.2%),radial-gradient(ellipse 120% 63% at 0% 110%, #263ff8 20%,#4763fc 77%,transparent 77.2%)',
    locked: true,
  })
  const logo = mkGraphic({
    name: '信封',
    kind: 'icon',
    icon: 'mail',
    x: 80,
    y: 71,
    w: 64,
    h: 64,
    color: blue,
    bgColor: 'transparent',
  })
  const mast = group(
    '品牌标识',
    [
      logo,
      text('品牌名称', 'Lumina Mail', 158, 80, 400, 38, ink, 800),
      text('栏目标签', 'SELF-HOSTED   /   01', 698, 91, 418, 24, ink, 600, {
        fontFamily: 'JBMono',
        textAlign: 'right',
        letterSpacing: 1.6,
      }),
    ],
    80,
    71,
    1036,
    64,
  )
  const title = group(
    '标题区',
    [
      text('主标题', '5 分钟自建', 75, 204, 1050, 133, ink, 900, { letterSpacing: -4 }),
      text('主标题 · 强调', 'AI 私人邮箱', 75, 367, 1050, 142, blue, 900, { letterSpacing: -4 }),
      text('副标题', '一次配置，多端同步。邮件数据留在自己的设备上。', 83, 579, 1045, 36, '#445177', 500),
    ],
    75,
    204,
    1050,
    425,
  )
  const photo = mkImage({
    name: '收件箱截图',
    imageUrl: '/assets/ui-main.png',
    x: 82,
    y: 704,
    w: 1036,
    h: 672,
    framePadding: 13,
    radius: 34,
    shadow: 'float',
    rotate: -3,
  })
  const pill = expand(
    mkPill({
      name: '部署命令',
      prefix: '$',
      text: 'docker compose up -d',
      x: 567,
      y: 1292,
      w: 576,
      h: 100,
      fontFamily: 'JBMono',
      fontWeight: 700,
      fontSize: 36,
      color: '#fff',
      bgColor: '#121931',
      borderWidth: 0,
      radius: 22,
      shadow: 'soft',
    }),
  )
  const foot = group(
    '页脚信息',
    [
      text('支持平台', 'Docker    /    飞牛 fnOS    /    群晖 NAS', 86, 1484, 860, 28, '#ffffff', 600),
      text('页码', '01 / 05', 919, 1484, 195, 27, '#ffffff', 700, {
        autoPage: true,
        textAlign: 'right',
        fontFamily: 'JBMono',
      }),
    ],
    86,
    1484,
    1028,
    50,
  )
  return {
    name: '封面',
    id: uid(),
    templateId: 'blue',
    showGrid: false,
    background: BG_PRESETS.find((p) => p.id === 'sky-blue')!.css,
    elements: [rib, mast, title, photo, pill, foot],
  }
}
// 蓝调手册。沿用原有封面的图层与页脚形状，按任务安排正文。
const cobalt = '#304ffe',
  navy = '#141d43',
  slate = '#445177'
function bluePage(i: number, name: string, a: string, b: string, content: Item[]) {
  const s = cover()
  s.name = name
  const [wave, brand, heading, , , footer] = s.elements
  wave.y = 109
  wave.bgColor = wave
    .bgColor!.replaceAll('66% at', '43% at')
    .replaceAll('72% at', '48% at')
    .replaceAll('63% at', '45% at')
  brand.children![2].text = ['', 'DEPLOY   /   02', 'CONNECT   /   03', 'INBOX   /   04', 'DAILY   /   05'][
    i - 1
  ]
  heading.children!.pop()
  heading.children!.forEach((n, j) => {
    n.text = j ? b : a
    n.fontSize = 107
    n.y = j * 134
  })
  heading.h = 274
  footer.children![0].text = 'Lumina Mail    /    ' + name
  s.elements = [wave, brand, heading, ...content, footer]
  return s
}
export function blueSet() {
  return [
    cover(),
    bluePage(2, '启动服务', '两条命令', '启动邮箱服务', [
      text('说明', '准备好项目提供的配置文件，在项目目录打开终端。', 82, 538, 1040, 40, slate),
      group(
        '终端',
        [
          rect('命令窗口', 80, 706, 1040, 464, 'linear-gradient(130deg,#1f2d60,#0b132f)', {
            radius: 32,
            shadow: 'float',
          }),
          ...['#ff796a', '#fed267', '#51d196'].map((c, j) =>
            rect('圆点', 128 + 37 * j, 758, 22, 22, c, { kind: 'circle' }),
          ),
          text('窗口标题', 'Terminal', 425, 744, 350, 36, '#b3c4ff', 500, { ...centered, fontFamily: mono }),
          ...['docker compose up -d', 'docker compose ps'].flatMap((t, j) => [
            text('提示符', '$', 133, 868 + 131 * j, 64, 48, '#8eafff', 700, { fontFamily: mono }),
            text('命令', t, 219, 868 + 131 * j, 872, 52, '#fff', 700, { fontFamily: mono }),
          ]),
        ],
        80,
        706,
        1040,
        464,
        { rotate: -3 },
      ),
      text('提示', '服务启动后，用浏览器打开映射的地址。', 85, 1224, 1030, 38, navy, 650),
    ]),
    bluePage(3, '添加邮箱', '添加账号', '接收第一封信', [
      ...[
        ['选择服务商', '在添加邮箱页面选择你的邮箱类型。'],
        ['按提示完成授权', '根据服务商要求，使用授权码或网页登录。'],
        ['同步收件箱', '给新账号发封测试邮件，确认可以收到。'],
      ].map(([t, d], j) => {
        const y = 570 + j * 243
        return group(
          '步骤 · ' + t,
          [
            rect('步骤圆点', 84, y, 108, 108, cobalt, { kind: 'circle' }),
            text('序号', String(j + 1), 84, y + 13, 108, 63, '#fff', 800, centered),
            text('步骤名称', t, 247, y + 5, 880, 61, navy, 800),
            text('步骤说明', d, 247, y + 107, 873, 38, slate, 500),
            ...(j === 2 ? [] : [line(247, y + 198, 854, 2, '#9db2e1')]),
          ],
          84,
          y,
          1020,
          209,
        )
      }),
    ]),
    bluePage(4, '双语阅读', '打开英文来信', '逐段对照着读', [
      text('说明', '打开翻译后，译文紧跟原文，读到哪里就能对照到哪里。', 83, 527, 1070, 39, slate),
      picture(78, 689, 1044, 638, true, { framePadding: 12, radius: 30, rotate: -3, shadow: 'float' }),
    ]),
    bluePage(5, '每日简报', '每天打开邮箱', '先看这份简报', [
      text('说明', '从工作台查看新邮件、待办事项和即将到来的日程。', 83, 518, 1050, 39, slate),
      picture(86, 638, 1028, 715, false, { framePadding: 12, radius: 31, shadow: 'float', rotate: -3 }),
      group(
        '提示标签',
        [
          rect('标签底色', 630, 1257, 513, 114, navy, { radius: 22, shadow: 'soft' }),
          text('提示', '先处理临近的截止日期', 630, 1287, 513, 40, '#ffffff', 700, centered),
        ],
        630,
        1257,
        513,
        114,
      ),
    ]),
  ]
}
