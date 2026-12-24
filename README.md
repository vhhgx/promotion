<div align="center">

# Orbit Studio

**面向小红书与新媒体创作者的本地化图文卡片创作器**

专为 `3:4` 竖屏图文（`1200 × 1600`）打造 —— 封面与多页内页成套编排、一键换风格保留原稿、矢量图标与自动页码联动、无损 PNG / ZIP 批量导出，开箱即用，零水印零订阅。

![Vue 3](https://img.shields.io/badge/Vue-3.5-42b883?style=flat-square&logo=vue.js&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178c6?style=flat-square&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-7-646cff?style=flat-square&logo=vite&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-24+-339933?style=flat-square&logo=node.js&logoColor=white)
![Local First](https://img.shields.io/badge/Local--First-Zero%20Watermark-141d43?style=flat-square)

[核心特性](#-核心特性) · [快速开始](#-快速开始) · [模板体系](#-模板体系) · [快捷键](#-快捷键速查) · [架构与目录](#-架构与项目结构) · [开发与测试](#-开发与测试)

<br />

<img src="docs/workspace.jpg" alt="Orbit Studio 工作台界面" width="100%" />

</div>

---

## 为什么做 Orbit Studio？

做小红书、即刻、知乎或公众号竖屏图文时，创作者常常会遇到这些痛点：

- 在线作图平台模板千篇一律，好看的字体、高清无损导出与批量下载往往被会员锁定；
- 做一套 5–9 页的干货/攻略长帖，封面与内页配色难统一，调整顺序后页码还得一页页手改；
- 换一个视觉风格就得把标题、正文、配图重新复制粘贴一遍，日更效率极低。

**Orbit Studio** 为高频图文创作而生，把「精致的排版美学」和「顺手的画布编辑」全部装进本地工作台：

- **本地优先，永久无水印**：内置免费可商用字体（阿里巴巴普惠体 3.0、JetBrains Mono），并直接读取本机全部已安装字体；本地渲染 `1200 × 1600` 高清无损 PNG，直接上传小红书不发糊。
- **为多页笔记流设计**：成套模板开箱即用，支持一键换风格 / 换版式并自动保留你的文案和配图，鼠标拖拽调序自动联动全套页码。
- **高自由度可视化编辑**：每一个文字、卡片、徽章、图标和背景细节都可自由微调，既能套模板 3 分钟出图，也能深度定制出自己的专属账号视觉。

---

## ✨ 核心特性

### 1. 高效多页图文画布
- **自由组合与自动布局**：支持嵌套图层组合、`free / row / column` 自动布局、九宫格内容对齐、穿透选子图层（`Ctrl/⌘ + 单击`）与 `Shift` 等比缩放。
- **顺手的编辑细节**：纯文字紧贴字形选框、双击原位改字与图片拖拽裁剪（支持放大聚焦局部功能/细节）、`Shift` 锁轴移动、`Alt` 拖拽复制、智能磁吸参考线、`Esc` 取消拖拽。
- **底部多页缩略图栏**：支持鼠标拖拽排序（带悬浮卡片预览与落点指示线）、双击行内改名、右键快捷菜单（重命名、复制、插入空白页、移到首页、存为我的模板、两段式防误删确认），点击 `+` 号直达模板中心插新页。
- **60 步撤销 / 重做与工程备份**：编辑实时自动保存至本机，连续输入与方向键微调自动合并撤销步数；支持 `.orbit.json` 一键导出备份与跨机导入，也支持自包含工程包 `.orbit`（ZIP：`project.json` + `assets/` 素材 + `manifest.json`，换机器/单发文件不缺图），以及导入后「恢复上一个工程」。

### 2. 模板中心与一键换肤（`Ctrl / ⌘ + K`）
- **10 套多页主题系列**（每套 5 页完整叙事节奏，含去 Koi 化的中性样板「山雀书店 · 2026 年度小报」「FlowNote · 新品发布」）+ **56 张精选去重单页模板**（22 张高点击率封面 + 34 张通用内页，覆盖目录、图文、步骤、清单、对比、数据、观点、问答、收尾 9 大高频内容形态）。
- **三种套用模式**：
  - `完整模板`：快速载入整套或单页的完整版式与排版示范。
  - `只换风格`：保留你写好的文案、配图和版面结构，一键切换全套配色与字体，轻松实现同一内容多风格 A/B 测图。
  - `只换版式`：把当前页的标题、正文与图片自动迁移到新版式，内置防溢出自动缩字；未匹配到的原内容会放入「暂存区」，随时一键找回。
- **19 款智能背景预设**：鼠标悬停即可实时预览，点击才写入撤销栈；默认开启「同步文字配色」，切换深浅底色时自动联动标题、正文与强调色，同时保护锁定图层与独立底色卡片。
- **双轨网格系统**：区分「对齐参考网格（仅编辑时）」与「背景网格底纹（导出可见，支持方格线 / 点阵、自定义间距、颜色与不透明度）」，轻松做出手帐纸感或清爽格纹背景。

<p align="center">
  <img src="docs/theme-sync.jpg" alt="一键切换深浅背景与智能配色联动" width="100%" />
</p>

### 3. 新媒体创作增强组件
- **Lucide 矢量图标库**：精选 **119 款**高频矢量图标（常用 / 办公 / 开发 / 界面 / 箭头 / 状态 / 媒体 7 大分类，支持中英文及场景关键词检索），可自由调色、调线宽、加留白底色与圆角做成精致图标徽章，无损矢量导出。
- **自动页码插件**：顶部工具栏一键插入自动页码，内置 6 种常用样式（`01 / 05`、`1 / 5`、`01 – 05`、`P01 / 05`、`第 1 / 5 页`、`01`），支持自定义颜色、四角快捷定位以及一键「同步样式到全部页面」；新增、删除或拖拽重排页面时，全套页码实时自动更新。
- **本机字体直读**：自动读取本机系统已安装字体（Linux Fontconfig / 浏览器 Local Font Access），支持按中文名、英文名搜索及「中文 / 本机 / 内置」筛选。
- **高清批量导出与作品库**：支持单页导出 `1200 × 1600` 无损 PNG，或一键打包整套笔记为 ZIP；历史导出自动归档到作品库，随时大图对比、下载或管理。

---

## 🚀 快速开始

### 环境要求
- **Node.js** `>= 24`
- **Google Chrome**（用于本地 Headless 高清无损截图导出；可通过 `CHROME_BIN` 环境变量自定义路径）
- *可选*：`fontconfig`（`fc-list`，用于在 Linux 下枚举本机已安装字体）

### 安装与启动

```bash
# 1. 克隆仓库并安装依赖
git clone https://github.com/vhhgx/promotion.git orbit-studio
cd orbit-studio
npm ci

# 2. 直接启动工作台（日常作图推荐）
npm start
# 在浏览器打开 http://127.0.0.1:3456
```

如果你要修改源码或新增自己的模板：

```bash
# 一条命令同时启动后端服务（3456）+ Vite 热更新（5173）
npm run dev
```

常用命令一览：

| 命令 | 说明 |
| :--- | :--- |
| `npm start` | 启动本地工作台，访问 `http://127.0.0.1:3456` |
| `npm run dev` | 一键协同启动后端服务 + Vite 前端热更新（自动复用已运行的 3456 服务） |
| `npm run serve` | 构建最新前端产物并启动正式版 |
| `npm run build` | 执行 TypeScript 校验与生产构建，输出至 `studio/` |
| `npm run check` | 仅执行 `vue-tsc --noEmit` 类型检查 |
| `npm test` | 运行数据模型、自动页码与背景配色单元测试 |
| `npm run test:browser` | 运行 Playwright 浏览器端到端回归测试 |
| `npm run templates:export` | 从 `src/catalog.ts` 生成 `resources/templates.json` 模板包（构建前自动执行） |

### 桌面版与本地 MCP（macOS）

桌面版把 Orbit Studio 打包为双击即用的 `Orbit Studio.app`：内置 Go 重写的本地 API 与渲染核心，
并在应用运行期间于 `http://127.0.0.1:38456/mcp` 提供本地 MCP 服务（Streamable HTTP，随应用启动和退出，
不常驻后台；端口被占用时顺延 38457–38466，实际地址见
`~/Library/Application Support/Orbit Studio/mcp.json`）。

- 构建与打包、代码结构、数据位置见 [DESKTOP.md](DESKTOP.md)。
- AI 使用约定与客户端配置见 [skills/orbit-studio/SKILL.md](skills/orbit-studio/SKILL.md)（已安装到
  `~/.agents/skills/orbit-studio/`，并在 `~/.claude/skills/` 建了软链）。
- MCP 工具：`list_templates` / `get_template` / `fill_template` / `patch_draft` /
  `render_draft` / `save_result` / `open_in_editor` / `export_project` / `import_image`，
  支持选模板、填槽位、渲染预览与诊断、迭代微调并把定稿写入作品库，也能把草稿完整载入
  编辑器继续改字/换图（`open_in_editor`）或导出可再次编辑的自包含 `.orbit` 工程文件
  （`export_project`，编辑器「导出 → 导入工程」可重新导入）。
- 工程包 `.orbit` 格式、MCP 新工具与数据位置详见 [DESKTOP.md](DESKTOP.md)。
- 三个候选示例与对比图见 [demo/](demo/)。

---

## 🎨 模板体系

### 10 套多页主题系列（每套 5 页）

<p align="center">
  <img src="docs/templates-sets.jpg" alt="模板中心 · 10 套多页主题系列" width="100%" />
</p>

| 系列名称 | 常见内容类型 | 视觉氛围 |
| :--- | :--- | :--- |
| **蓝调手册** | 干货教程 / 工具测评 / 保姆级攻略 | 清透冰蓝 + 底部弧面 + 清晰信息层级 |
| **黑金典藏** | 高级感盘点 / 品牌故事 / 质感榜单 | 深黑暗金 + 杂志级留白 + 重点数字简报 |
| **手帐笔记** | 经验复盘 / 效率方法论 / 避坑心得 | 笔记手帐感 + 荧光笔批注 + 便签贴纸 |
| **功能速览** | 卖点拆解 / 好物清单 / 四宫格对比 | Bento 便当格 + 清爽色块 + 高对比指标卡 |
| **复古桌面** | 创作日记 / 折腾记录 / 极客向分享 | 经典像素点阵 + 复古弹窗叠层 + 记事本 |
| **蜜桃奶油** | 职场沟通 / 写作模板 / 温柔治愈系干货 | 暖桃奶油渐变 + 信纸卡片 + 雅致排版 |
| **瑞士网格** | 步骤手册 / 核对清单 / 强逻辑攻略 | 瑞士平面粗框线 + 钴蓝高对比编号 |
| **极光蓝紫** | 场景叙事 / 时间轴复盘 / 沉浸式种草 | 蓝紫极光氛围 + 悬浮玻璃卡 + 底部进度条 |
| **山雀书店 · 2026 年度小报** | 年度回顾 / 书店与品牌年报 / 活动总结 | 森林墨绿 + 暖纸奶油 + 衬线标题，中性书店插画与数据卡 |
| **FlowNote · 新品发布** | 新品发布 / 工具介绍 / 功能与上手教程 | 浅蓝薄荷底 + Bento 色块，中性产品示意图与三步流程 |

### 56 张精选单页模板

- **22 张封面模板**：涵盖大字报冲击、反差对比、全端同框、杂志实拍、立体波纹手机徽章、暗夜分层光卡、暖光窗口吐司等小红书高点击率封面结构。

<p align="center">
  <img src="docs/covers-showcase.jpg" alt="精选多风格封面成图展示" width="100%" />
</p>

- **34 张通用内页模板**：按 **目录 / 图文 / 步骤 / 清单 / 对比 / 数据 / 观点 / 问答 / 收尾** 9 大创作用途归类，去重整合、通用命名，可自由混搭拼装任意长图文。

<p align="center">
  <img src="docs/interiors-showcase.jpg" alt="精选通用内页成图展示" width="100%" />
</p>

<p align="center">
  <img src="docs/templates-singles.jpg" alt="模板中心 · 56 张精选单页模板" width="100%" />
</p>

---

## ⌨️ 快捷键速查

> macOS 用户请使用 `⌘` 替代 `Ctrl`。

| 快捷键 | 功能 |
| :--- | :--- |
| `Ctrl + K` | 打开 / 切换模板中心 |
| `双击文字 / 图片` | 原位改字 / 进入图片拖拽裁剪 |
| `Ctrl + 单击` | 选中组合内部的单个子图层 |
| `Shift + 单击 / 框选` | 选择多个图层 |
| `Esc` | 退出编辑 / 取消拖拽 / 返回上一层组合 |
| `Ctrl + G` / `Ctrl + Shift + G` | 成组 / 散组 |
| `Ctrl + Z` / `Ctrl + Shift + Z` | 撤销 / 重做 |
| `Ctrl + C` / `V` / `D` | 复制 / 粘贴 / 创建副本 |
| `Ctrl + [` / `]`（加 `Shift`） | 下移 / 上移一层（加 `Shift` 置底 / 置顶） |
| `Ctrl + L` / `Delete` | 锁定或解锁 / 删除所选图层 |
| `方向键` / `Shift + 方向键` | 移动 1px / 10px（连续微调自动合并撤销） |
| `Shift + 拖动` / `Alt + 拖动` | 水平或垂直锁轴移动 / 拖出副本 |
| `拖动时按 Ctrl` | 暂时关闭磁吸对齐 |
| `Ctrl + +` / `-` / `0` | 放大 / 缩小 / 适应画布窗口 |

---

## 🏗️ 架构与项目结构

画布编辑、底部缩略图、全屏预览与服务端导出共用同一套渲染组件（`Scene.vue` + `Layer.vue`），确保编辑时看到的每一像素都与导出的小红书成图严格一致：

```mermaid
flowchart LR
  Editor["Vue 3 创作工作台 (src/)"] -->|共用渲染层| Scene["Scene.vue + Layer.vue"]
  Scene --> Preview["实时画布 / 缩略图 / 预览"]
  Scene -->|生成完整内联 HTML + SVG| Export["src/export.ts"]
  Export -->|POST /api/render| Server["本地 Node 服务 (server.mjs)"]
  Server -->|串行渲染队列 + 30s 超时| Chrome["Headless Chrome (1200×1600)"]
  Chrome -->|无损成图| Gallery["PNG / ZIP 下载 & 作品库"]
```

```text
orbit-studio/
├── server.mjs               # 本地服务（静态托管、图片上传、本机字体枚举、Chrome 无损渲染）
├── scripts/
│   └── dev.mjs              # 一键开发启动脚本（同时拉起后端服务与 Vite 热更新）
├── src/
│   ├── App.vue              # 顶栏工具条、快捷键调度与导出 / 工程备份菜单
│   ├── store.ts             # 工程状态、选区、60 步历史栈、导入导出与自动持久化
│   ├── projectFile.ts       # .orbit 自包含工程包纯函数（fflate 打包/解包、素材路径重写）
│   ├── model.ts             # 图层组合模型、旧稿迁移、换版内容匹配与自动页码引擎
│   ├── background.ts        # 19 款背景预设与深浅文字智能配色算法
│   ├── fit.ts               # 换版文字防溢出自适应缩字
│   ├── export.ts            # 单页 PNG 与整套 ZIP 批量导出
│   ├── fontFamilies.ts      # 内置字体与本机字体发现
│   ├── lucideIcons.ts       # 119 款精选 Lucide 矢量图标库与中英文检索
│   ├── localTemplates.ts    # 本地收藏与「我的模板」存储
│   ├── catalog.ts           # 10 套多页系列与 56 张单页模板目录与换肤编排
│   ├── templates.ts         # 基础元素工厂与经典版式定义
│   ├── singlePages.ts       # 10 张通用高质感单页内页模板
│   ├── refCovers.ts         # 3 张现代风格参考封面模板
│   ├── series/              # 10 套主题多页系列（blue / gold / notes / bento / retro / peach / swiss / aurora / shangque / flownote）
│   └── components/          # Canvas / Film / Inspector / Library / IconPicker / FontPicker / Gallery 等界面组件
├── assets/
│   └── fonts/               # 内置免费可商用字体（阿里巴巴普惠体 3.0、JetBrains Mono）
├── docs/                    # README 展示截图
├── studio/                  # Vite 构建产物（npm run build 自动生成）
├── output/                  # 作品库展示图与本地导出目录（output/exports/ 已忽略）
└── tests/                   # 单元测试（*.test.ts）与 Playwright 端到端测试
```

---

## 🔒 隐私、安全与数据备份

- **100% 本地运行**：草稿、上传的配图与导出的成图全部留在你自己的硬盘与浏览器中，不经过任何第三方云端。
- **本机接口防护**：`server.mjs` 默认仅监听 `127.0.0.1:3456`，并对渲染、上传、删除、字体枚举等接口统一执行本地回环与同站校验（拦截跨站请求与非 JSON POST），渲染进程具备串行队列与超时保护。
- **防丢与备份**：草稿自动保存在浏览器 `localStorage`（`orbit_studio_scene_v4`），如检测草稿损坏会自动暂停覆盖并提供恢复下载；建议重要长帖随时通过右上角「导出 → 备份工程（JSON）」保存 `.orbit.json` 文件，或「导出工程文件 (.orbit)」保存带素材的自包含工程包；导入/打开新工程前旧工程会自动备份到本机恢复键，可从「导出 → 恢复上一个工程」找回。
- **关于本机字体**：使用本机系统字体时工程仅记录字体名称；若将工程 JSON 拷贝到另一台电脑打开，需目标机器也安装对应字体，否则自动回退为内置阿里巴巴普惠体 3.0。

---

## 🧪 开发与测试

```bash
# 单元测试：校验模板结构、自动页码格式、换版内容迁移与深浅配色
npm test

# 端到端浏览器测试（需先 npm run build）
# 覆盖：字体检索、背景悬停与撤销、画布拖拽与复制、全部 10 套 50 页 + 56 单页防溢出检查、移动端触控及 PNG/ZIP 导出
npm run test:browser
```

---

<div align="center">
Made with Vue 3 + TypeScript + Vite · Local-First Social Media Visual Studio
</div>
