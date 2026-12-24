import { mkGraphic, mkImage, mkText, uid } from '../templates.ts'
import { wrap } from '../model.ts'
import type { Item, Slide } from '../types.ts'

export const mono = 'JBMono',
  serif = 'NotoSerif'
export function text(
  name: string,
  text: string,
  x: number,
  y: number,
  w: number,
  size: number,
  color: string,
  weight = 500,
  props: Partial<Item> = {},
) {
  return mkText({
    name,
    text,
    x,
    y,
    w,
    fontSize: size,
    fontWeight: weight,
    letterSpacing: 0,
    lineHeight: 1.22,
    textAlign: 'left',
    color,
    ...props,
  })
}
export function rect(
  name: string,
  x: number,
  y: number,
  w: number,
  h: number,
  bgColor: string,
  props: Partial<Item> = {},
) {
  return mkGraphic({ kind: 'rect', name, text: '', x, y, w, h, radius: 0, bgColor, borderWidth: 0, ...props })
}
export function line(x: number, y: number, w: number, h: number, color: string) {
  return rect('分隔线', x, y, w, h, color)
}
export function group(
  name: string,
  children: Item[],
  x: number,
  y: number,
  w: number,
  h: number,
  props: Partial<Item> = {},
) {
  return { ...wrap(children, { x, y, w, h }), name, ...props }
}
export function picture(x: number, y: number, w: number, h: number, main = true, props: Partial<Item> = {}) {
  return mkImage({
    name: main ? '收件箱' : '工作台',
    imageUrl: main ? '/assets/ui-main.png' : '/assets/ui-workbench.png',
    x,
    y,
    w,
    h,
    radius: 0,
    shadow: 'none',
    borderWidth: 0,
    framePadding: 0,
    ...props,
  })
}
export function page(templateId: string, name: string, background: string, elements: Item[]): Slide {
  return { id: uid('page'), templateId, name, showGrid: false, background, elements }
}
export const number = (i: number) => '0' + i + ' / 05'
export const centered = { textAlign: 'center' } as const
export const right = { textAlign: 'right' } as const

export function folio(i: number, color: string, y = 1482, x = 840, w = 278) {
  return text('页码', number(i), x, y, w, 28, color, 600, { autoPage: true, fontFamily: mono, ...right })
}

export function monoLabel(
  name: string,
  value: string,
  x: number,
  y: number,
  width: number,
  color: string,
  props: Partial<Item> = {},
) {
  return text(name, value, x, y, width, 30, color, 500, { fontFamily: mono, letterSpacing: 1, ...props })
}
export function mailBrand(x: number, y: number, c: string, accent: string, brand: string) {
  return group(
    '品牌',
    [
      ...[0, 1, 2].map((j) =>
        rect('图形', x + 10 + j * 19, y + [19, 3, 12][j], 14, [34, 50, 41][j], accent, {
          rotate: 24,
          radius: 7,
        }),
      ),
      text('品牌名称', brand, x + 85, y - 2, 375, 43, c, 800, { letterSpacing: -1.4 }),
    ],
    x,
    y,
    460,
    58,
  )
}
export function avatar(x: number, y: number, d: number, letter: string, fg: string, fill: string) {
  return group(
    '头像',
    [
      rect('圆形', x, y, d, d, fill, { kind: 'circle' }),
      text('首字母', letter, x, y + d * 0.15, d, d * 0.53, fg, 700, centered),
    ],
    x,
    y,
    d,
    d,
  )
}
