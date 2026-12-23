import { text, rect, group, picture, page, mono, centered, folio } from './common.ts'
import type { Item } from '../types.ts'
const paper = '#e9e9e4',
  ink = '#131313',
  blue = '#2443cd',
  white = '#fff'
const desk = 'radial-gradient(#1515144a 1.8px,transparent 2px) 0 0 / 15px 15px,' + paper
function win(label: string, x: number, y: number, w: number, h: number, items: Item[], bgColor = white) {
  return group(
    label,
    [
      rect('标题栏', x, y, w - 8, 80, white),
      rect('条纹', x + 21, y + 17, w - 49, 44, 'repeating-linear-gradient(0deg,#101010 0 4px,#fff 4px 10px)'),
      rect('关闭框', x + 44, y + 14, 47, 47, white, { borderColor: ink, borderWidth: 5 }),
      text('窗口名', label, x + w / 2 - 236, y + 11, 461, 39, ink, 700, {
        fontFamily: mono,
        ...centered,
        bgColor: white,
      }),
      rect('分隔', x, y + 78, w - 8, 5, ink),
      ...items,
    ],
    x,
    y,
    w,
    h,
    { borderWidth: 4, borderColor: ink, bgColor, shadow: 'hard' },
  )
}
function desktop(i: number, name: string, a: string, b: string, content: Item[]) {
  return page('v8-retro-mac', name, desk, [
    group(
      '系统菜单',
      [
        rect('菜单底', 0, 0, 1200, 108, white),
        rect('菜单边', 0, 101, 1200, 7, ink),
        text('菜单', '◆   Lumina     File     Edit     View', 61, 26, 935, 37, ink, 700, {
          fontFamily: mono,
        }),
        folio(i, ink, 33, 895, 244),
      ],
      0,
      0,
      1200,
      108,
    ),
    text('主标题', a, 69, 208, 1080, 114, ink, 900, { letterSpacing: -4 }),
    text('主标题 · 强调', b, 70, 351, 1080, 113, blue, 900, { letterSpacing: -4 }),
    ...content,
    text('项目', 'LUMINA   /   DEV LOG', 70, 1473, 725, 34, ink, 700, { fontFamily: mono }),
    text('栏目', name, 747, 1455, 377, 36, white, 700, {
      ...centered,
      paddingY: 13,
      bgColor: blue,
      borderWidth: 4,
      borderColor: ink,
      shadow: 'hard',
    }),
  ])
}
function cursor(x: number, y: number) {
  return rect('鼠标', x, y, 156, 156, 'transparent', { kind: 'icon', icon: 'cursor', color: ink, rotate: -6 })
}
export function retroSet() {
  return [
    desktop(1, '开发日志', '我给小主机', '装了个邮箱', [
      win('Inbox', 73, 581, 1044, 733, [picture(78, 669, 1025, 632)]),
      cursor(921, 1207),
    ]),
    desktop(2, '启动记录', '在终端里', '启动服务', [
      win(
        'Terminal',
        76,
        611,
        1040,
        582,
        [
          text('目录', '~/lumina-mail', 136, 776, 914, 44, '#a5baff', 500, { fontFamily: mono }),
          text('启动命令', '$ docker compose up -d', 136, 886, 910, 56, white, 700, { fontFamily: mono }),
          text('状态', '[+] Running   1/1', 136, 1035, 906, 46, '#a4fa9b', 600, { fontFamily: mono }),
        ],
        ink,
      ),
      text('备注', '启动前先在项目目录准备好配置文件。', 82, 1294, 1051, 44, ink, 700),
    ]),
    desktop(3, '调试记录', '第一次启动', '端口被占用了', [
      win('Error', 78, 568, 940, 412, [
        text('警告', '!', 136, 709, 126, 101, white, 900, { ...centered, bgColor: ink }),
        text('错误说明', 'Port 3000 is in use.', 305, 742, 672, 45, ink, 700, { fontFamily: mono }),
      ]),
      win('Compose', 184, 910, 927, 425, [
        text('解决方案', '改用空闲的宿主机端口', 234, 1052, 836, 51, ink, 800),
        text('端口映射', '3001  →  3000', 239, 1162, 802, 73, blue, 700, { fontFamily: mono }),
      ]),
      cursor(881, 1211),
    ]),
    desktop(4, '运行记录', '打开浏览器', '收到了第一封信', [
      win('Mail', 77, 559, 1036, 742, [picture(83, 648, 1016, 639)]),
      win('Status', 341, 1053, 741, 311, [
        text('提示', '1 封新邮件', 393, 1205, 409, 56, ink, 800),
        text('按钮', 'OK', 845, 1203, 171, 48, white, 700, {
          ...centered,
          bgColor: blue,
          paddingY: 6,
          fontFamily: mono,
        }),
      ]),
      cursor(944, 1236),
    ]),
    desktop(5, '收尾记录', '把踩过的坑', '记进项目笔记', [
      win('Notes.txt', 79, 595, 1037, 722, [
        ...['把端口改动写进配置说明', '记下本地数据目录', '更新服务前先做备份'].map((t, j) =>
          text('笔记', '[x]   ' + t, 138, 778 + j * 129, 913, 50, ink, 700, { fontFamily: mono }),
        ),
        text('保存状态', 'Saved.', 137, 1183, 837, 49, blue, 700, { fontFamily: mono }),
      ]),
    ]),
  ]
}
