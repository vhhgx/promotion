<div align="center">

# Orbit Studio

**面向独立开发者与内容创作者的本地化图文卡片设计工作台**

专为小红书、技术社区与开源项目宣发打造 —— 1200 × 1600 高清画布、成套模板引擎、矢量图标库与无损 PNG / ZIP 批量导出，全部运行在你自己的机器上。

![Vue 3](https://img.shields.io/badge/Vue-3.5-42b883?style=flat-square&logo=vue.js&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178c6?style=flat-square&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-7-646cff?style=flat-square&logo=vite&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-24+-339933?style=flat-square&logo=node.js&logoColor=white)
![Local First](https://img.shields.io/badge/Local--First-Zero%20Cloud-141d43?style=flat-square)

[核心特性](#-核心特性) · [快速开始](#-快速开始) · [模板体系](#-模板体系) · [快捷键](#-快捷键速查) · [架构与目录](#-架构与项目结构) · [开发与测试](#-开发与测试)

</div>

---

## 为什么做 Orbit Studio？

给开源项目写宣传图文时，常见工具总有两难：在线设计平台模板同质化严重、字体和高清导出受会员限制，而手写 HTML / Figma 每次改文案和翻页又太费时间。

**Orbit Studio** 把「代码级精准排版」和「可视化画布编辑」结合在一个零云端依赖的本地应用中：

- **本地优先，无水印无订阅**：内置免费可商用字体（阿里巴巴普惠体 3.0、JetBrains Mono）并直接枚举本机系统字体，导出调用本地 Headless Chrome 渲染 `1200 × 1600` 无损 PNG。
- **真正面向多页图文流**：封面与内页成套联动、一键换风格 / 换版式保留原稿文案、拖拽排序自动更新全套页码。
- **所见即所得，架构轻量**：画布、缩略图、预览与服务端导出共用同一套 Vue 渲染组件，前端产物可直接由单个原生 Node 服务托管。

---

## ✨ 核心特性

### 1. 专业级画布与图层编辑
- **层级组合与自动布局**：支持嵌套组合、`free / row / column` 自动布局、九宫格内容对齐、组内深选（`Ctrl/⌘ + 单击`）与 `Shift` 等比缩放。
- **精细交互体验**：纯文字紧贴字形选框、双击原位改字与图片拖拽裁剪、`Shift` 锁轴移动、`Alt` 拖拽复制、智能吸附参考线、`Esc` 取消拖拽。
- **多页画廊管理**：底部缩略图支持鼠标拖拽排序（带悬浮预览与落点指示线）、行内改名、右键菜单（复制、插入、置顶、存为模板、两段式防误删确认）以及 `+` 号直达模板中心。
- **60 步撤销 / 重做**：支持输入与方向键微调自动合并，工程数据实时保存在浏览器本地，并支持 `.orbit.json` 一键备份与导入恢复。

### 2. 模板中心与智能换肤（`Ctrl / ⌘ + K`）
- **8 套多页主题系列**（每套 5 页完整叙事结构）+ **56 个精选去重单页模板**（22 张封面 + 34 张通用内页，覆盖目录、图文、步骤、清单、对比、数据、观点、问答、收尾 9 大用途）。
- **三种套用模式**：
  - `完整模板`：直接载入模板的完整版式与示例内容。
  - `只换风格`：保留你当前的布局、文案和图片，仅同步主题配色与字体。
  - `只换版式`：智能迁移当前页的标题、正文与截图到新版式，自动缩字防溢出，未匹配内容进入「暂存区」随时一键恢复。
- **19 款智能背景预设**：悬停实时试色不污染撤销栈；开启「同步文字配色」后，切换深浅背景自动联动标题、正文与强调色（保留锁定图层、独立实色卡片与代码块配色）。
- **双轨网格系统**：区分「对齐参考网格（仅编辑时）」与「背景网格底纹（导出可见，支持方格线 / 点阵、间距、颜色与透明度）」。

### 3. 创作增强工具
- **Lucide 矢量图标库**：内置 119 款精选高频 Lucide 矢量图标（7 大分类 + 中英文关键词检索），支持自定义颜色、线宽、留白内边距、圆角底色与阴影，原生内联 SVG 无损导出。
- **自动页码插件**：顶部工具栏一键插入自动页码，支持 6 种格式（`01 / 05`、`1 / 5`、`01 – 05`、`P01 / 05`、`第 1 / 5 页`、`01`）、自定义颜色与四季摆角、一键「同步样式到全部页面」，页面增删或拖拽重排时自动实时更新。
- **本机字体发现**：Linux 下通过 Fontconfig（`fc-list`）直接枚举本机已安装字体（并回退支持浏览器 `queryLocalFonts`），支持按中英文名搜索与分类筛选。
- **高清渲染与作品库**：支持单页导出 PNG 或整套打包 ZIP（`fflate`），导出成品自动收录进内置作品库，随时对比、预览、下载或清理。

---

## 🚀 快速开始

### 环境要求
- **Node.js** `>= 24`（用于原生 TypeScript 测试与内置服务）
- **Google Chrome**（用于服务端 Headless 无损截图渲染；可通过环境变量 `CHROME_BIN` 指定路径）
- *可选*：`fontconfig`（`fc-list`，用于枚举 Linux 本机已安装字体）

### 安装与启动

```bash
# 1. 克隆仓库并安装依赖
git clone https://github.com/vhhgx/promotion.git orbit-studio
cd orbit-studio
npm ci

# 2. 直接启动已构建的正式版（推荐日常使用）
npm start
# 打开浏览器访问 http://127.0.0.1:3456
```

如果你需要修改源码并实时热更新开发：

```bash
# 一条命令同时启动后端 API（3456）+ Vite 前端热更新（5173）
npm run dev
```

常用命令一览：

| 命令 | 说明 |
| :--- | :--- |
| `npm start` | 启动本地服务，访问 `http://127.0.0.1:3456` |
| `npm run dev` | 一键并行启动 `server.mjs` + Vite 开发服务器（支持自动复用已运行后端） |
| `npm run serve` | 先执行类型检查与生产构建，再启动正式服务 |
| `npm run build` | 运行 `vue-tsc --noEmit` 与 `vite build`，输出到 `studio/` |
| `npm run check` | 仅执行 TypeScript 静态类型检查 |
| `npm test` | 运行核心数据模型与背景配色单元测试 |
| `npm run test:browser` | 运行 Playwright 全量浏览器端到端回归测试 |

---

## 🎨 模板体系

### 8 套多页主题系列（每套 5 页）

| 系列名称 | 适用场景 | 视觉风格 |
| :--- | :--- | :--- |
| **蓝调手册** | 上手教程 / 工具实测 | 清透冰蓝 + 底部弧面 + 终端命令条 |
| **黑金典藏** | 品牌介绍 / 高质感展示 | 深黑暗金 + 杂志留白 + 指标简报 |
| **手帐笔记** | 经验分享 / 效率复盘 | 方格手帐 + 荧光笔划重点 + 便签贴纸 |
| **功能速览** | 产品介绍 / 特性目录 | Apple Bento 便当格 + 高对比数据卡 |
| **复古桌面** | 开发日志 / 踩坑记录 | 经典 Mac 像素点阵 + 复古窗口叠层 |
| **蜜桃奶油** | 写作指南 / 软性干货 | 奶油暖桃渐变 + 信纸卡片 + 精致衬线 |
| **瑞士网格** | 部署手册 / 工程清单 | 瑞士印刷粗框线 + 钴蓝高对比编号 |
| **极光蓝紫** | 新品推广 / 场景叙事 | 蓝紫极光渐变 + 悬浮玻璃卡片 + 时间线 |

### 精选单页模板（56 张）
- **22 张封面**：包含 19 款经典风格封面 + 3 款爆款参考风格封面（`立体波纹 · 手机悬浮徽章`、`暗夜点阵 · 分层交互光卡`、`暖光暗角 · 窗口通知吐司`）。
- **34 张通用内页**：去除重复骨架与业务硬编码命名，按 **目录 / 图文 / 步骤 / 清单 / 对比 / 数据 / 观点 / 问答 / 收尾** 9 大用途分类，开箱适配任意主题内容。

---

## ⌨️ 快捷键速查

> macOS 用户请使用 `⌘` 替代 `Ctrl`。

| 快捷键 | 功能 |
| :--- | :--- |
| `Ctrl + K` | 打开 / 切换模板中心 |
| `双击文字 / 图片` | 原位编辑文字 / 进入图片拖拽裁剪 |
| `Ctrl + 单击` | 穿透组合，直接选中内部子图层 |
| `Shift + 单击 / 框选` | 多选图层 |
| `Esc` | 退出编辑 / 取消拖拽 / 返回上一级组合 |
| `Ctrl + G` / `Ctrl + Shift + G` | 成组 / 散组 |
| `Ctrl + Z` / `Ctrl + Shift + Z` | 撤销 / 重做 |
| `Ctrl + C` / `V` / `D` | 复制 / 粘贴 / 快速创建副本 |
| `Ctrl + [` / `]`（加 `Shift`） | 下移 / 上移一层（加 `Shift` 置底 / 置顶） |
| `Ctrl + L` / `Delete` | 锁定或解锁图层 / 删除所选图层 |
| `方向键` / `Shift + 方向键` | 微调 1px / 10px（连续微调自动合并撤销） |
| `Shift + 拖动` / `Alt + 拖动` | 锁定水平或垂直轴 / 拖出副本（可组合使用） |
| `拖动时按 Ctrl` | 临时关闭吸附对齐 |
| `Ctrl + +` / `-` / `0` | 放大 / 缩小 / 适应窗口 |

---

## 🏗️ 架构与项目结构

```mermaid
flowchart LR
  UI["Vue 3 前端工作台 (src/)"] -->|共享渲染组件| Scene["Scene.vue + Layer.vue"]
  Scene --> Canvas["画布编辑 / 缩略图 / 预览"]
  Scene -->|序列化内联 HTML + SVG| Export["src/export.ts"]
  Export -->|POST /api/render| Server["Node 本地服务 (server.mjs)"]
  Server -->|串行队列 + 30s 超时| Chrome["Headless Chrome (1200×1600)"]
  Chrome -->|无损 PNG| Output["output/exports/ & 作品库"]
```

```text
orbit-studio/
├── server.mjs               # 本地 HTTP 服务（静态托管、上传、字体枚举、Chrome 渲染队列）
├── scripts/
│   └── dev.mjs              # 一键开发启动脚本（自动协同后端 API 与 Vite HMR）
├── src/
│   ├── App.vue              # 顶栏、工具栏、快捷键调度与导出/工程备份入口
│   ├── store.ts             # 响应式工程状态、选区、历史栈、导入/导出与持久化
│   ├── model.ts             # 组合层级拆分、旧稿迁移、版式内容迁移与自动页码引擎
│   ├── background.ts        # 19 款背景预设与深浅文字智能配色算法
│   ├── fit.ts               # 换版后文字防溢出二分自适应缩放
│   ├── export.ts            # 单页 PNG 与整套 ZIP 批量导出
│   ├── fontFamilies.ts      # 内置字体与本机 Fontconfig / 浏览器字体发现
│   ├── lucideIcons.ts       # 119 款精选 Lucide 矢量图标注册表与中英检索
│   ├── localTemplates.ts    # 浏览器本地收藏与自定义模板持久化
│   ├── catalog.ts           # 8 套系列与 56 张单页模板目录编排及换肤逻辑
│   ├── templates.ts         # 基础元素工厂与 26 套核心版式定义
│   ├── singlePages.ts       # 10 张通用高质感单页内页模板
│   ├── refCovers.ts         # 3 张现代参考风格封面模板
│   ├── series/              # 8 套主题多页系列编排（blue / gold / notes / bento / retro / peach / swiss / aurora）
│   └── components/          # Canvas / Film / Inspector / Library / IconPicker / FontPicker / Gallery 等组件
├── assets/
│   └── fonts/               # 内置免费可商用字体（阿里巴巴普惠体 3.0、JetBrains Mono）
├── studio/                  # Vite 生产构建产物（由 npm run build 自动生成）
├── output/                  # 作品库展示图与本地导出成品（output/exports/ 已忽略）
└── tests/                   # 单元测试（*.test.ts）与 Playwright 端到端测试（browser.mjs / drag.mjs / series.mjs）
```

---

## 🔒 安全与数据说明

- **仅限本机访问**：`server.mjs` 默认监听 `127.0.0.1:3456`，并对 `/api/render`、`/api/upload`、`DELETE /api/gallery`、`/api/fonts` 和 `/__render/*` 强制执行本地回环 + 同站校验（拒绝 `sec-fetch-site: cross-site` 与非 `application/json` 跨站 POST），Chrome 渲染具备串行队列与 30 秒超时保护。
- **本地存储与备份**：
  - 工程自动保存在浏览器 `localStorage`（`orbit_studio_scene_v4`，向下兼容旧版草稿键自动迁移）；若检测到草稿损坏会自动暂停写入并弹出顶部恢复横幅。
  - 可随时在右上角「导出 → 备份工程（JSON）」下载 `.orbit.json` 文件，跨设备或清缓存后直接导入恢复。
- **导出说明**：使用本机系统字体时，工程仅记录字体家族名而不嵌入字体文件；跨设备打开同一份工程需在目标设备安装相应字体，否则自动回退到内置普惠体。

---

## 🧪 开发与测试

项目自带两层自动化测试：

```bash
# 1. 单元测试：校验模板结构、自动页码格式、换版内容迁移、深浅背景配色
npm test

# 2. 端到端浏览器回归（需先 npm run build）
# 覆盖：字体枚举、背景悬停与撤销、拖拽锁轴与复制、全部 8 套 40 页 + 56 单页防溢出/防意外换行、移动端触控及 PNG/ZIP 导出
npm run test:browser
```

---

<div align="center">
Made with Vue 3 + TypeScript + Vite · Local-First Design Studio
</div>
