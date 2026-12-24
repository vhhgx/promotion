import { text, rect, line, group, page, mono, serif, centered, folio } from './common.ts'
import { mkImage, BG_PRESETS } from '../templates.ts'
import type { Slide } from '../types.ts'

// 山雀书店 · 2026 年度小报：森林墨绿 + 暖纸奶油 + 衬线标题的编辑杂志风。
const forest = BG_PRESETS.find((p) => p.id === 'forest')!.css
const paper =
  'radial-gradient(900px 620px at 88% 4%, rgba(201,122,90,0.12), transparent 62%), linear-gradient(180deg, #F8F2E6 0%, #F1E7D2 100%)'
const ink = '#15382D'
const muted = '#566F65'
const gold = '#F2CC7E'
const cream = '#FAF6EC'
const sage = '#DCE8DF'
const card = '#FFFBF2'
const divider = '#15382D24'

function masthead(i: number, light = false) {
  const c = light ? cream : ink
  const lineColor = light ? 'rgba(246,241,230,0.22)' : divider
  return group(
    '刊头',
    [
      text('刊头', '山雀书店 · 2026 年度小报', 76, 74, 680, 25, c, 600, { letterSpacing: 1.2 }),
      folio(i, c, 74, 880, 244),
      line(76, 132, 1048, 2, lineColor),
    ],
    76,
    74,
    1048,
    60,
  )
}

function footer(light = false) {
  const c = light ? 'rgba(246,241,230,0.65)' : muted
  return group(
    '页脚',
    [
      line(76, 1442, 1048, 2, light ? 'rgba(246,241,230,0.18)' : divider),
      text('页脚', '山雀书店 · 2026 年度小报', 76, 1474, 640, 24, c, 500),
      text('页脚右', '梧桐路 27 号', 760, 1474, 364, 24, c, 500, { textAlign: 'right' }),
    ],
    76,
    1442,
    1048,
    60,
  )
}

function button(name: string, label: string, x: number, y: number, w: number, h: number, bg: string, fg: string, size = 26) {
  return group(
    name,
    [
      rect('按钮底色', x, y, w, h, bg, { radius: h / 2, shadow: 'deep' }),
      text('按钮文字', label, x, y + (h - size * 1.2) / 2, w, size, fg, 800, centered),
    ],
    x,
    y,
    w,
    h,
  )
}

export function shangqueSet(): Slide[] {
  return [
    // 1. 封面
    page('yearbook-shangque', '封面', forest, [
      masthead(1, true),
      text('主标题', '山雀书店', 70, 170, 1060, 142, cream, 700, {
        fontFamily: serif,
        letterSpacing: -4,
      }),
      text('主标题 · 强调', '2026 年度小报', 76, 326, 1050, 92, gold, 700, {
        fontFamily: serif,
        letterSpacing: -2,
      }),
      text('副标题', '借出与售出、共读与重逢，都记在这份小报里。', 80, 456, 1040, 28, 'rgba(246,241,230,0.82)', 400),
      mkImage({
        name: '书架插画',
        imageUrl: '/assets/bookstore-shelf.png',
        x: 76,
        y: 548,
        w: 1048,
        h: 686,
        rotate: -1.2,
        framePadding: 14,
        bgColor: cream,
        radius: 30,
        shadow: 'deep',
        fit: 'cover',
      }),
      text('卷首语', '把一年里读过的书、见过的人，订成一份可以慢慢翻的小报。', 80, 1290, 1000, 31, 'rgba(246,241,230,0.86)', 400, {
        fontFamily: serif,
        lineHeight: 1.5,
      }),
      text('底部说明', '山雀书店 · 梧桐路 27 号', 76, 1480, 600, 25, 'rgba(246,241,230,0.84)', 500),
      button('导览按钮', '本期导览 →', 866, 1462, 258, 62, '#F5EBD6', '#14362B'),
    ]),

    // 2. 年度数字
    page('yearbook-shangque', '年度数字', paper, [
      masthead(2),
      text('主标题', '一年，借出与卖出', 72, 172, 1056, 80, ink, 700, {
        fontFamily: serif,
        letterSpacing: -2.5,
      }),
      text('副标题', '从借阅卡到收银台，数字不大，却都是街坊们留下的。', 78, 274, 1040, 28, muted, 400),
      ...[
        {
          x: 72,
          y: 360,
          bg: '#1D4A3C',
          fg: cream,
          label: gold,
          note: 'rgba(246,241,230,0.72)',
          labelText: '年度借出与售出',
          value: '12,480',
          unit: '册',
          noteText: '借阅 + 售出 · 含旧书交换',
        },
        {
          x: 612,
          y: 360,
          bg: gold,
          fg: '#14362B',
          label: '#365314',
          note: '#365314',
          labelText: '活动与夜读场次',
          value: '236',
          unit: '场',
          noteText: '读书会 48 场 · 夜读 120 场',
        },
        {
          x: 72,
          y: 700,
          bg: card,
          fg: ink,
          label: '#8A5A32',
          note: muted,
          labelText: '全年共读参与',
          value: '1,860',
          unit: '人次',
          noteText: '共读签到与线上打卡合计',
        },
        {
          x: 612,
          y: 700,
          bg: sage,
          fg: ink,
          label: '#4D6A5E',
          note: muted,
          labelText: '年度新会员',
          value: '92',
          unit: '位',
          noteText: '最小的 6 岁，最年长的 78 岁',
        },
      ].map((m) =>
        group(
          '数据卡 · ' + m.labelText,
          [
            rect('卡片底色', m.x, m.y, 516, 308, m.bg, {
              radius: 30,
              shadow: m.bg === card ? 'soft' : 'none',
              borderWidth: m.bg === card ? 1 : 0,
              borderColor: '#DCCFB6',
            }),
            text('数据标签', m.labelText, m.x + 38, m.y + 32, 440, 26, m.label, 600),
            text('数据', m.value, m.x + 34, m.y + 84, 380, 104, m.fg, 700, {
              fontFamily: mono,
              letterSpacing: -5,
            }),
            text('单位', m.unit, m.x + 418, m.y + 154, 72, 28, m.fg, 700, { textAlign: 'right' }),
            text('数据说明', m.noteText, m.x + 38, m.y + 250, 440, 23, m.note, 500),
          ],
          m.x,
          m.y,
          516,
          308,
        ),
      ),
      line(76, 1086, 1048, 2, divider),
      text('统计说明', '统计周期：2026 年 1 月 1 日 – 12 月 20 日\n包含借阅、售出、旧书交换与所有门店共读活动。', 78, 1118, 1040, 26, muted, 400, {
        lineHeight: 1.62,
      }),
      text('年度金句', '“书架上的每一本，都被人认真翻开过。”', 180, 1310, 840, 38, ink, 600, {
        fontFamily: serif,
        textAlign: 'center',
      }),
      footer(),
    ]),

    // 3. 年度选书
    page('yearbook-shangque', '年度选书', paper, [
      masthead(3),
      text('主标题', '年度选书三本', 72, 172, 1056, 80, ink, 700, {
        fontFamily: serif,
        letterSpacing: -2.5,
      }),
      text('副标题', '店员各自挑了一本，写给不同时刻的你。', 78, 274, 1040, 28, muted, 400),
      ...[
        {
          x: 76,
          img: '/assets/bookstore-book-1.png',
          imgName: '书封 1',
          no: 'NO. 01 / 店员推荐',
          title: '《慢读的下午》',
          note: '给忙碌按下暂停，\n适合周末午后慢慢读。',
          staff: '—— 店员 阿栗',
          color: '#2F6554',
        },
        {
          x: 438,
          img: '/assets/bookstore-book-2.png',
          imgName: '书封 2',
          no: 'NO. 02 / 店员推荐',
          title: '《一个人的菜园》',
          note: '从播种到收成，\n记录四季里的小事。',
          staff: '—— 店员 小满',
          color: '#A0623E',
        },
        {
          x: 800,
          img: '/assets/bookstore-book-3.png',
          imgName: '书封 3',
          no: 'NO. 03 / 店员推荐',
          title: '《写信给远方》',
          note: '十二封短信，\n写给久未联系的人。',
          staff: '—— 店员 山雀',
          color: '#B9694B',
        },
      ].map((b) =>
        group(
          '选书 · ' + b.title,
          [
            rect('书卡底色', b.x, 370, 324, 780, card, {
              radius: 28,
              shadow: 'soft',
              borderWidth: 1,
              borderColor: '#E4D8C2',
            }),
            mkImage({
              name: b.imgName,
              imageUrl: b.img,
              x: b.x + 18,
              y: 388,
              w: 288,
              h: 360,
              framePadding: 0,
              borderWidth: 0,
              bgColor: 'transparent',
              radius: 16,
              shadow: 'soft',
              fit: 'cover',
            }),
            text('选书序号', b.no, b.x + 24, 772, 276, 21, b.color, 700, {
              fontFamily: mono,
              letterSpacing: 0.4,
            }),
            text('书名', b.title, b.x + 22, 808, 280, 33, ink, 700, { fontFamily: serif }),
            line(b.x + 24, 864, 42, 3, gold),
            text('推荐语', b.note, b.x + 24, 886, 276, 24, muted, 400, { lineHeight: 1.6 }),
            text('推荐店员', b.staff, b.x + 24, 1012, 276, 21, '#6D857A', 500),
          ],
          b.x,
          370,
          324,
          780,
        ),
      ),
      line(76, 1204, 1048, 2, divider),
      text('选书说明', '选书不是榜单，只是今年我们反复想起的三本。', 130, 1250, 940, 34, ink, 500, {
        fontFamily: serif,
        textAlign: 'center',
      }),
      footer(),
    ]),

    // 4. 活动回顾
    page('yearbook-shangque', '活动回顾', paper, [
      masthead(4),
      text('主标题', '书店亮着灯的那些晚上', 72, 172, 1056, 76, ink, 700, {
        fontFamily: serif,
        letterSpacing: -2.5,
      }),
      text('副标题', '周末读书会、夜读计划和旧书交换，让书店不只卖书。', 78, 274, 1040, 28, muted, 400),
      mkImage({
        name: '读书会插画',
        imageUrl: '/assets/bookstore-club.png',
        x: 76,
        y: 354,
        w: 1048,
        h: 540,
        framePadding: 12,
        bgColor: card,
        radius: 28,
        shadow: 'soft',
        fit: 'cover',
      }),
      ...[
        {
          x: 76,
          bg: '#1D4A3C',
          fg: cream,
          sub: 'rgba(246,241,230,0.68)',
          label: 'WEEKEND  /  01',
          labelColor: gold,
          name: '周末读书会',
          time: '每周六 15:00',
          desc: '每期 12 人，\n围坐读完同一本书。',
        },
        {
          x: 434,
          bg: gold,
          fg: '#14362B',
          sub: '#365314',
          label: 'NIGHT READING  /  02',
          labelColor: '#365314',
          name: '夜读计划',
          time: '每周三 19:30–21:00',
          desc: '把灯留到九点，\n带一本正在读的书来。',
        },
        {
          x: 792,
          bg: card,
          fg: ink,
          sub: muted,
          label: 'BOOK SWAP  /  03',
          labelColor: '#A0623E',
          name: '旧书交换',
          time: '每月最后一个周日',
          desc: '带两本旧书，\n换一本别人读过的故事。',
        },
      ].map((e) =>
        group(
          '活动 · ' + e.name,
          [
            rect('活动底色', e.x, 938, 332, 356, e.bg, {
              radius: 26,
              shadow: e.bg === card ? 'soft' : 'none',
              borderWidth: e.bg === card ? 1 : 0,
              borderColor: '#E4D8C2',
            }),
            text('活动标签', e.label, e.x + 28, 964, 276, 19, e.labelColor, 700, {
              fontFamily: mono,
              letterSpacing: 0.8,
            }),
            text('活动名称', e.name, e.x + 26, 1000, 280, 38, e.fg, 700, { fontFamily: serif }),
            text('活动时间', e.time, e.x + 28, 1064, 276, 24, e.sub, 600),
            text('活动说明', e.desc, e.x + 28, 1120, 276, 24, e.fg, 400, { lineHeight: 1.55 }),
          ],
          e.x,
          938,
          332,
          356,
        ),
      ),
      text('活动备注', '活动免费，报名方式见店内公告。', 76, 1340, 1048, 25, muted, 500, centered),
      footer(),
    ]),

    // 5. 收尾
    page('yearbook-shangque', '2027 见', forest, [
      masthead(5, true),
      text('主标题', '2027 见', 68, 186, 620, 148, cream, 700, {
        fontFamily: serif,
        letterSpacing: -4,
        highlight: '2027',
        highlightColor: gold,
      }),
      text('副标题', '新一年的书架，已经留好了位置。', 76, 390, 560, 30, 'rgba(246,241,230,0.85)', 400, {
        lineHeight: 1.45,
      }),
      group(
        '到店信息',
        [
          rect('信息底色', 76, 522, 560, 420, 'rgba(250,246,236,0.08)', {
            radius: 26,
            borderWidth: 1.5,
            borderColor: 'rgba(250,246,236,0.24)',
          }),
          text('到店地址标签', '到店地址', 108, 556, 480, 22, gold, 600, {
            fontFamily: mono,
            letterSpacing: 1.2,
          }),
          text('地址', '梧桐路 27 号 · 山雀书店', 108, 590, 496, 32, cream, 600),
          line(108, 662, 496, 2, 'rgba(250,246,236,0.18)'),
          text('营业时间标签', '营业时间', 108, 690, 480, 22, gold, 600, {
            fontFamily: mono,
            letterSpacing: 1.2,
          }),
          text('营业时间', '周一至周日 10:00 – 21:00', 108, 724, 496, 32, cream, 600),
          line(108, 796, 496, 2, 'rgba(250,246,236,0.18)'),
          text('夜读标签', '夜读计划', 108, 824, 480, 22, gold, 600, {
            fontFamily: mono,
            letterSpacing: 1.2,
          }),
          text('夜读时间', '每周三延长营业至 22:00', 108, 858, 496, 32, cream, 600),
        ],
        76,
        522,
        560,
        420,
      ),
      text('结语', '谢谢每一位推开店门的人。\n明年，接着一起读书。', 78, 1020, 560, 34, 'rgba(246,241,230,0.9)', 400, {
        fontFamily: serif,
        lineHeight: 1.66,
      }),
      mkImage({
        name: '书店门头',
        imageUrl: '/assets/bookstore-postcard.png',
        x: 676,
        y: 228,
        w: 448,
        h: 616,
        rotate: 1.5,
        framePadding: 14,
        bgColor: cream,
        radius: 26,
        shadow: 'deep',
        fit: 'cover',
      }),
      button('结尾按钮', '2027 一起读书 →', 76, 1320, 320, 70, gold, '#14362B', 27),
      footer(true),
    ]),
  ]
}
