export type PageFormat = 'slash-pad' | 'slash' | 'dash-pad' | 'p-prefix' | 'cn' | 'single-pad'
export interface Highlight {
  word: string
  color: string
  effect: string
}
export interface Item {
  // 用户命名与模板原始字段名分开，以便换版时仍能匹配内容。
  displayName?: string
  id: string
  name: string
  type: 'text' | 'image' | 'group' | 'graphic' | 'code' | 'card' | 'pill'
  x: number
  y: number
  w: number
  h: number
  rotate: number
  opacity: number
  locked: boolean
  hidden: boolean
  children?: Item[]
  groupId?: string
  kind?: string
  layout?: 'row' | 'column' | 'free'
  justify?: string
  alignItems?: 'flex-start' | 'center' | 'flex-end'
  gap?: number
  floating?: boolean
  hug?: boolean
  grow?: boolean
  role?: string
  text?: string
  text2?: string
  title?: string
  titleSize?: number
  badge?: string
  badgeColor?: string
  prefix?: string
  dotColor?: string
  fontFamily?: string
  fontSize?: number
  fontWeight?: number
  textAlign?: 'left' | 'center' | 'right'
  lineHeight?: number
  letterSpacing?: number
  color?: string
  subColor?: string
  strikeColor?: string
  bgColor?: string
  accentColor?: string
  strokeWidth?: number
  strokeColor?: string
  textShadow?: string
  shadow?: string
  radius?: number
  borderWidth?: number
  borderColor?: string
  paddingX?: number
  paddingY?: number
  highlight?: string
  highlightStyle?: string
  highlightColor?: string
  marks?: Highlight[]
  autoPage?: boolean
  pageFormat?: PageFormat
  imageUrl?: string
  fit?: 'cover' | 'contain'
  framePadding?: number
  phoneFrame?: boolean
  notchW?: number
  notchH?: number
  notchY?: number
  notchColor?: string
  cropX?: number
  cropY?: number
  cropZoom?: number
  focusX?: number
  focusY?: number
  filename?: string
  meta?: string
  cmdText?: string
  cmdHint?: string
  theme?: 'light' | 'dark'
  dash?: number
  curve?: number
  on?: boolean
  knobColor?: string
  knobPad?: number
  icon?: string
}
export interface GridPattern {
  enabled: boolean
  style: 'lines' | 'dots'
  size: number
  color: string
  opacity: number
}
export interface Slide {
  id: string
  name: string
  templateId: string
  background: string
  showGrid: boolean
  gridPattern?: GridPattern
  elements: Item[]
  stash?: Item[]
}
export interface Project {
  formatVersion?: number
  slides: Slide[]
  activeIndex: number
  title: string
}
export interface Asset {
  label: string
  url: string
}
export interface Artwork {
  id: string
  title: string
  url: string
  templateId: string | null
  filename: string
  isExport: boolean
  sizeKB: number
}
