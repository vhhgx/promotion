import { centered, group, line, mono, page, picture, rect, right, text } from './series/common.ts'
import type { Item } from './types.ts'
import type { TemplateEntry } from './catalog.ts'

function refCover(
  id: string,
  name: string,
  background: string,
  [title, body, accent]: [string, string, string],
  elements: Item[],
): TemplateEntry {
  return {
    id,
    name,
    kind: '封面',
    palette: { title, body, accent },
    slides: [page(id, name, background, elements)],
  }
}

// 参考 1：任务岛 x Material 3 Expressive（同心层叠波纹 + 微倾手机模型 + 悬浮高饱和组件徽章）
function materialIsland() {
  const bg = 'linear-gradient(180deg, #f3f7ff 0%, #e4ecff 100%)'
  const ink = '#141d42',
    blue = '#2f55ef',
    sub = '#55658b',
    white = '#ffffff'
  return refCover(
    'ref-m3-island',
    '立体波纹 · 手机悬浮徽章',
    bg,
    [ink, sub, blue],
    [
      group(
        '层叠波纹底',
        [
          rect('波纹一层', -120, 610, 1440, 1120, '#d2ddff', { radius: 460, rotate: -4 }),
          rect('波纹二层', -80, 725, 1360, 1020, '#a8beff', { radius: 430, rotate: 3 }),
          rect('波纹三层', -40, 845, 1280, 920, '#7292ff', { radius: 400, rotate: -3 }),
          rect('波纹四层', 20, 980, 1160, 820, '#3a60f5', { radius: 370, rotate: 2 }),
        ],
        -120,
        610,
        1440,
        1190,
        { role: 'backdrop', locked: true },
      ),
      group(
        '顶部标识',
        [
          rect('应用图标底', 246, 98, 124, 124, white, {
            radius: 30,
            shadow: 'float',
            borderWidth: 1.5,
            borderColor: '#e2e9ff',
          }),
          rect('圆点左', 284, 152, 14, 14, '#e95d4e', { kind: 'circle' }),
          rect('圆点中', 301, 152, 14, 14, '#efb842', { kind: 'circle' }),
          rect('圆点右', 318, 152, 14, 14, '#46b877', { kind: 'circle' }),
          text('主标题', '效率', 404, 96, 220, 90, ink, 900, { letterSpacing: -3 }),
          text('主标题 · 强调', '新岛', 590, 96, 240, 90, blue, 900, { letterSpacing: -3 }),
          text('副标题', 'Material 3 Expressive', 406, 204, 520, 32, blue, 650, { letterSpacing: -0.5 }),
        ],
        246,
        96,
        680,
        146,
      ),
      text('说明条', '全新灵动视觉   ·   即将上线', 180, 290, 840, 32, sub, 600, centered),
      text('星芒点缀', '✦', 82, 362, 88, 84, blue, 800, { ...centered, rotate: -10 }),
      rect('暖黄圆球', 980, 434, 46, 46, '#eab43b', { kind: 'circle', shadow: 'soft' }),
      rect('薄荷圆球', 1028, 728, 36, 36, '#4ec17a', { kind: 'circle', shadow: 'soft' }),
      picture(196, 422, 578, 1084, true, {
        name: '手机模型',
        radius: 56,
        framePadding: 14,
        bgColor: white,
        borderWidth: 12,
        borderColor: '#1a2030',
        shadow: 'deep',
        phoneFrame: true,
        notchW: 132,
        notchH: 30,
        notchY: 16,
        rotate: -7,
      }),
      group(
        '悬浮播放徽章',
        [
          rect('底圆', 834, 536, 168, 168, '#ebf1ff', {
            radius: 56,
            borderWidth: 4,
            borderColor: white,
            shadow: 'float',
            rotate: 12,
          }),
          text('图标', '▶', 834, 586, 168, 60, blue, 800, centered),
        ],
        834,
        536,
        168,
        168,
      ),
      group(
        '悬浮倒计时徽章',
        [
          rect('徽章圆', 744, 796, 354, 354, '#f7db6e', {
            radius: 177,
            borderWidth: 10,
            borderColor: '#ffeda1',
            shadow: 'deep',
          }),
          text('徽章小标', '专注整理清单', 776, 868, 290, 26, '#5c4912', 650, centered),
          text('徽章主数字', '20:00', 762, 916, 318, 92, '#221c09', 900, {
            ...centered,
            letterSpacing: -3,
          }),
          text('徽章说明', '倒计时 · 20 分钟', 776, 1038, 290, 24, '#6d581a', 550, centered),
        ],
        744,
        796,
        354,
        354,
      ),
      group(
        '完成按钮胶囊',
        [
          rect('胶囊底', 720, 1218, 336, 108, '#3b62fa', {
            radius: 54,
            borderWidth: 4,
            borderColor: '#7a98ff',
            shadow: 'deep',
          }),
          text('按钮文字', '✓   已完成', 720, 1248, 336, 40, white, 750, centered),
        ],
        720,
        1218,
        336,
        108,
        { rotate: 3 },
      ),
    ],
  )
}

// 参考 2：Kubai / Aurora UI 暗黑分层波形光（暗黑主舞台 + 悬浮发光交互卡片 + 底部参数面板）
function auroraCardCover() {
  const bg =
    'radial-gradient(640px 520px at 50% 31%, #4a3a9688 0%, transparent 70%), radial-gradient(500px 380px at 50% 31%, #884f9644 0%, transparent 65%), #07080c'
  const white = '#f5f7ff',
    muted = '#98a0b8',
    accent = '#8e7dff'
  const sliders = [
    ['光晕强度', '75%', 290],
    ['色带宽度', '60 px', 218],
    ['点阵范围', '150 px', 256],
    ['呼吸流速', '100%', 352],
    ['文字保护', '55%', 204],
  ] as const
  return refCover(
    'ref-aurora-card',
    '暗夜点阵 · 分层交互光卡',
    bg,
    [white, muted, accent],
    [
      rect('外环点阵光框', 174, 96, 852, 784, 'transparent', {
        radius: 42,
        borderWidth: 2,
        borderColor: '#7c6ff038',
        role: 'backdrop',
        locked: true,
      }),
      group(
        '悬浮交互主卡',
        [
          rect('卡片底', 214, 134, 772, 708, '#171929f0', {
            radius: 30,
            borderWidth: 2,
            borderColor: '#7d73f078',
            shadow: 'deep',
          }),
          text('卡片标题', 'AI 摘要助手', 260, 178, 420, 32, white, 700),
          text('更多', '• • •', 840, 178, 100, 26, muted, 600, right),
          line(260, 236, 680, 1.5, '#ffffff18'),
          text('栏目标签', '运行指令', 260, 266, 300, 22, muted, 500),
          rect('输入框', 260, 308, 680, 148, '#23263d', {
            radius: 16,
            borderWidth: 1.5,
            borderColor: '#3d4166',
          }),
          text(
            '指令文案',
            '自动梳理本周全部重点通知，按优先级归类\n并生成一份可直接确认的行动清单。',
            288,
            340,
            624,
            26,
            '#dbe0f5',
            450,
            { lineHeight: 1.58 },
          ),
          text('模型标签', '推理模型', 260, 488, 220, 22, muted, 500),
          rect('模型选择框', 260, 526, 680, 64, '#1f2238', {
            radius: 14,
            borderWidth: 1.5,
            borderColor: '#373b5e',
          }),
          text('模型名', '✦   GPT-5 · 高精度模式', 288, 543, 500, 26, white, 600),
          text('下拉箭头', '⌄', 876, 538, 40, 28, muted, 600, right),
          rect('滑轨底', 260, 642, 680, 16, '#272a42', { radius: 8 }),
          rect('滑轨亮', 260, 642, 312, 16, accent, { radius: 8 }),
          rect('滑块', 558, 632, 36, 36, white, { radius: 18, shadow: 'soft' }),
          rect('取消钮', 610, 728, 152, 62, '#24273d', { radius: 16 }),
          text('取消字', '取消', 610, 745, 152, 24, muted, 600, centered),
          rect('主按钮', 784, 728, 156, 62, white, { radius: 16 }),
          text('主按钮字', '立即运行', 784, 745, 156, 24, '#12131d', 750, centered),
        ],
        214,
        134,
        772,
        708,
      ),
      group(
        '悬停指针与名签',
        [
          rect('光标', 572, 490, 72, 72, 'transparent', {
            kind: 'icon',
            icon: 'cursor',
            color: '#4e9eff',
            rotate: -8,
          }),
          rect('名签底', 632, 542, 134, 46, '#3988ff', { radius: 14, shadow: 'float' }),
          text('名签字', 'Koi Mail', 632, 552, 134, 24, white, 700, centered),
        ],
        572,
        490,
        194,
        98,
      ),
      group(
        '底部参数面板',
        [
          rect('面板底', 68, 944, 1064, 578, '#12141a', {
            radius: 30,
            borderWidth: 1.5,
            borderColor: '#252836',
          }),
          ...['Lagoon', 'Aurora', 'Halo', 'Spark', 'Frost'].map((tab, i) => {
            const x = 190 + i * 164,
              active = i === 1
            return group(
              '标签 · ' + tab,
              [
                rect('标签底', x, 996, 146, 52, active ? '#292c3c' : 'transparent', {
                  radius: 14,
                  borderWidth: active ? 1.5 : 0,
                  borderColor: '#454a66',
                }),
                text('标签字', tab, x, 1008, 146, 24, active ? white : '#7c8296', active ? 700 : 500, centered),
              ],
              x,
              996,
              146,
              52,
            )
          }),
          text('主标题', '分层波形光', 112, 1114, 340, 52, white, 800, { letterSpacing: -1.5 }),
          text(
            '副标题',
            '冷蓝撞柔粉的微光层次，\n让悬停卡片告别平淡。',
            112,
            1198,
            336,
            26,
            muted,
            450,
            { lineHeight: 1.65 },
          ),
          ...sliders.map(([label, val, fill], i) => {
            const y = 1106 + i * 74
            return group(
              '参数 · ' + label,
              [
                text('项名', label, 474, y + 6, 130, 23, muted, 500),
                rect('轨底', 610, y + 10, 360, 22, '#222532', { radius: 11 }),
                rect('轨亮', 610, y + 10, fill, 22, '#5a5f78', { radius: 11 }),
                rect('指示条', 610 + fill - 8, y + 4, 14, 34, white, { radius: 7 }),
                text('数值', val, 984, y + 6, 106, 22, white, 600, { fontFamily: mono, ...right }),
              ],
              474,
              y,
              616,
              42,
            )
          }),
        ],
        68,
        944,
        1064,
        578,
      ),
    ],
  )
}

// 参考 3：Vellora 开源版 Typora 原生框架（深棕暖光暗角 + 白橙撞色主标 + 特性胶囊 + 破框白吐司卡）
function warmToastCover() {
  const bg =
    'radial-gradient(760px 660px at 84% 24%, #8f4d2796 0%, transparent 66%), radial-gradient(620px 540px at 14% 78%, #3f281a66 0%, transparent 72%), #0d0c0b'
  const white = '#ffffff',
    muted = '#d4cbc2',
    amber = '#e58e58'
  const badges = [
    ['#68df88', '所见即所得'],
    ['#e58e58', '原生丝滑流畅'],
    ['#e5b567', 'MIT 开源 · 免费'],
  ] as const
  return refCover(
    'ref-warm-toast',
    '暖光暗角 · 窗口通知吐司',
    bg,
    [white, muted, amber],
    [
      group(
        '品牌与版本',
        [
          rect('图标底', 86, 104, 62, 62, white, { radius: 16 }),
          text('图标字', 'K', 86, 112, 62, 36, '#1a1613', 900, centered),
          text('品牌名', 'Koi Mail', 166, 112, 220, 40, white, 800, { letterSpacing: -1 }),
          rect('版本底', 352, 118, 112, 38, '#26211e', {
            radius: 19,
            borderWidth: 1.5,
            borderColor: '#453932',
          }),
          text('版本号', 'v1.4.0', 352, 124, 112, 20, muted, 600, { fontFamily: mono, ...centered }),
        ],
        86,
        104,
        358,
        62,
      ),
      group(
        '标题区',
        [
          text('主标题', '开源轻量工具', 84, 224, 1032, 112, white, 900, { letterSpacing: -3 }),
          text('主标题 · 强调', '原生极速框架', 84, 364, 1032, 112, amber, 900, { letterSpacing: -3 }),
          text('副标题', '原生架构 · 不套臃肿壳 · 安装包仅 14.6 MB', 86, 520, 1020, 36, muted, 500),
        ],
        84,
        224,
        1032,
        348,
      ),
      ...badges.map(([dot, label], i) => {
        const x = 86 + i * 268
        return group(
          '特性胶囊 · ' + label,
          [
            rect('胶囊底', x, 606, 246, 56, '#231f1d', {
              radius: 28,
              borderWidth: 1.5,
              borderColor: i === 2 ? '#6e4931' : '#3d3530',
            }),
            rect('圆点', x + 26, 628, 12, 12, dot, { kind: 'circle' }),
            text('文案', label, x + 50, 619, 178, 25, '#f2ebe4', 600),
          ],
          x,
          606,
          246,
          56,
        )
      }),
      picture(104, 796, 992, 742, true, {
        name: '产品窗口',
        radius: 26,
        framePadding: 12,
        bgColor: white,
        shadow: 'deep',
        rotate: -2,
      }),
      group(
        '悬浮成功吐司卡',
        [
          rect('吐司底', 586, 718, 536, 152, white, {
            radius: 24,
            borderWidth: 1.5,
            borderColor: '#ece7e1',
            shadow: 'deep',
          }),
          rect('成功圆标', 622, 766, 56, 56, '#29a85b', { kind: 'circle' }),
          text('对勾', '✓', 622, 773, 56, 30, white, 800, centered),
          text('吐司标题', '已保存 · 仅写回改动段落', 700, 752, 396, 32, '#171514', 800),
          text('吐司说明', '其余内容逐字节保留，切换零卡顿', 700, 804, 396, 23, '#67615c', 450),
        ],
        586,
        718,
        536,
        152,
        { rotate: -2 },
      ),
    ],
  )
}

export const refCovers: TemplateEntry[] = [materialIsland(), auroraCardCover(), warmToastCover()]
