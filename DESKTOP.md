# Orbit Studio 桌面版（macOS / Windows · MyGo）

把 Orbit Studio 打包成双击即用的桌面应用：MyGo 在 macOS 嵌入系统 WKWebView、
在 Windows 使用 WebView2；原来的 `server.mjs` 已用 Go 重写，导出 PNG 改用 MyGo
隐藏窗口 `CapturePage()`，不再需要 Node、Chrome、Docker 或任何本地端口。

## 产物

- macOS：`build/darwin-arm64/Orbit Studio.app`
- macOS：`build/darwin-arm64/orbit-studio-4.0.0-arm64.dmg`
- Windows：`build/windows-amd64/Orbit Studio.exe`（可直接运行的发布目录，含
  `assets/`、`output/`、`templates.json`、`icon.png` 等旁置资源）
- Windows：`build/windows-amd64/orbit-studio-setup-4.0.0-amd64.exe`（NSIS 安装包）

## 构建

需要：macOS（Apple Silicon）、Go 1.27+、Node.js 24+ / npm、Bun（MyGo CLI 求值配置用；
也可以直接安装 `mygo` 二进制）。

```bash
npm ci
GOTOOLCHAIN=go1.27.5 go install github.com/egoist/mygo/cmd/mygo@v1.0.0-beta.15   # 若未安装 mygo
GOTOOLCHAIN=go1.27.5 ~/go/bin/mygo build
```

`mygo build` 会先执行 `npm run build`（`templates:export` + vue-tsc + Vite 输出到 `studio/`），
再把 `studio/` 嵌入应用，并把项目 `resources/` 目录（`icon.png`、`templates.json`）
以及 `mygo.json` 的 `resources` 清单（`assets/`、`output/`）作为应用资源打包。

模板包由 `scripts/export-templates.mjs` 在构建前生成（`npm run templates:export`）：
读取 `src/catalog.ts` 的 `sets` / `singles`，导出 8 套系列模板（每套 5 页）与 56 个单页模板
共 64 套、96 页 Slide JSON、1082 个槽位到 `resources/templates.json`。每个模板带
`id / name / category / kind / purpose / description / tags / palette / pages / slides / slots`；
槽位包含稳定可读的 slot id（如 `p1-title`、`p1-title-accent`、`p2-step-desc`）、默认值、
`maxChars` / `maxLines` 与字号/字重/行高/对齐等约束。若要更新模板，改 `src/` 后重新
`npm run build` 或 `mygo build` 即可自动重新生成。

### Windows 交叉构建

```bash
npm ci
GOTOOLCHAIN=go1.27.5 ~/go/bin/mygo build -platform windows/amd64
```

Windows 安装包由 NSIS（`makensis`）生成。`mygo` 只在 Windows 上自动下载 NSIS；
在 macOS 上需要本机 PATH 中有可用的 `makensis`。

注意：Homebrew 的 `makensis 3.11` bottle 在本机 macOS 上会因 macOS libiconv 的
`"wchar_t"` 编码无法转换 NSIS 预处理产生的码点（如 U+2081）而报
`std::bad_alloc` 崩溃（连最简 `.nsi` 都失败）。解决方法是自行从 NSIS 3.11 源码
构建 `makensis`，把 `Source/utf.cpp` 的 `CharEncConv::Initialize()` 中两处
`"wchar_t"` 换成 `nsis_iconv_get_host_endian_ucs4_code()`（即 `UCS-4-INTERNAL`
/ `UTF-32LE`），再覆盖安装到
`/opt/homebrew/Cellar/makensis/3.11/bin/makensis`（原 bottle 二进制备份为同目录
`makensis.brew-orig`）。`brew reinstall makensis` 会还原成损坏的 bottle。

### Windows 运行前提与已知限制

- **WebView2 Runtime 是必需依赖**：Windows 11 自带；Windows 10 可能没有，需要
  安装 Microsoft Edge WebView2 Runtime（Evergreen）。
- **安装器不检测也不捆绑 WebView2**：`mygo` 生成的 NSIS 脚本只安装应用与
  `assets/`、`output/`、`templates.json` 等资源，没有 WebView2 检测/引导页面，
  也没有下载 WebView2 Bootstrapper。缺少 Runtime 时应用会在启动阶段报错。
- Windows 产物为 macOS 交叉编译的**未签名** exe/安装包，SmartScreen 可能提示
  「Windows 已保护你的电脑」，需要用户放行；未做 Windows 实机运行验证。

## 代码结构

- `main.go`：MyGo 入口，注册 `mygo://` 协议并创建主窗口；应用就绪时启动本地 MCP，
  退出流程（`OnWillQuit` / `OnQuit`）关闭监听；关闭最后一个窗口即退出。
- `backend.go`：重写原 `server.mjs`：
  - `GET /api/gallery`、`DELETE /api/gallery?id=exports/...`
  - `GET /api/assets`、`POST /api/upload`
  - `GET /api/fonts`（调用 `fc-list`，不存在时与原版一样返回 `unavailable`）
  - `POST /api/render`：写入临时渲染页 → 隐藏 1200×1600 窗口加载 → 等字体/图片就绪
    → `win.CapturePage()` → 归一化为 1200×1600 PNG
  - `/assets/*`、`/output/*`、前端静态文件
- `mcp_server.go`：内嵌本地 MCP 服务（Streamable HTTP，仅监听 `127.0.0.1`），
  协议会话、草稿会话、工具实现与预览缓存；详见下文「本地 MCP 服务」。
- `templates.go`：读取 `resources/templates.json`，提供模板/槽位查询。
- `diagnostics.go`：在隐藏渲染窗口内运行的 DOM 诊断脚本与诊断结构（文字换行/溢出/裁切、
  图层越界、破图/缺图），`backend.go` 的 `captureHTML` 在隐藏窗口截图前执行。
- `scripts/export-templates.mjs`：构建期模板包生成脚本。
- `src/download.ts`：桌面版下载改为先 `fetch` 成 Blob 再保存（WebKit 无法直接从
  `mygo://` 链接带 `download` 属性下载）；`src/export.ts` 与 `src/components/Gallery.vue`
  已接入。
- `src/export.ts`：额外挂载 `window.__orbitRenderHTML(slide, page, count)`，复用
  `html()` 与 `Scene.vue` 给 Go 侧 MCP 渲染生成 HTML；`Layer.vue` 增加 `data-type/name/role/flow`
  供诊断使用。
- `skills/orbit-studio/SKILL.md`：AI 使用约定与 MCP 客户端配置，已同步安装到
  `~/.agents/skills/orbit-studio/SKILL.md`，并在 `~/.claude/skills/orbit-studio` 建了软链。
- `mygo.json`：应用配置（名称、标识 `com.xinbao.orbitstudio`、版本、构建命令、资源）。

## 本地 MCP 服务

- 地址：`http://127.0.0.1:38456/mcp`（Streamable HTTP，JSON-RPC 2.0，POST）；
  端口 38456 被占用时自动顺延 38457–38466。实际地址/端口写入用户数据目录
  `~/Library/Application Support/Orbit Studio/mcp.json`（含 `running`、`pid`、`portRange`）。
- 生命周期：跟随 `Orbit Studio.app` 启动/退出，**没有独立 stdio 进程**；关闭最后一个窗口
  或退出应用时关闭监听并更新 `mcp.json`（`running: false`），不留后台进程。除 MCP 外
  应用不监听其他端口（UI 走 `mygo://` 协议）。
- 协议：`initialize`（返回 `protocolVersion`、`capabilities.tools`、`serverInfo`、
  `instructions`，响应头带 `Mcp-Session-Id`）、`notifications/initialized`（202）、`ping`、
  `tools/list`、`tools/call`、`DELETE` 会话；JSON 响应（`Content-Type: application/json`）。
- 工具：
  - `list_templates`：按 `category` / `kind` / `purpose` / `query` / `limit` 过滤，返回模板简介与页名。
  - `get_template`：返回槽位表（id、默认值、约束）、可选页过滤与按需渲染并缓存的 JPEG 预览
    （默认第 1 页，`previewPages: "all"` 可看全部页；缓存于 `previews/`）。
  - `fill_template`：按 `templateId + values` 创建草稿，支持文字/样式覆盖、本地图片导入或
    已有素材路径、`options.background` / `options.accent`；返回 `sessionId` 与约束 `warnings`。
  - `patch_draft`：对草稿增量修改槽位/样式。
  - `render_draft`：用现有 Go 渲染核心（隐藏 1200×1600 窗口 + `CapturePage`）渲染指定页或
    全部页；返回 720×960 JPEG 预览（`full: true` 时返回完整 PNG）、每页 `diagnostics`
    与完整 PNG 路径（`ai-renders/<sessionId>/pN.png`，不写入作品库）。
  - `save_result`：把已渲染的页复制进作品库 `exports/`（UI 作品库可见），返回路径/URL。
  - `import_image`：把本地 PNG/JPG/WEBP 导入素材库 `uploads/`，返回 `/assets/uploads/...`。
- 渲染 HTML 由主窗口 `Page.Eval` 调 `window.__orbitRenderHTML` 生成；隐藏窗口截图前运行
  诊断脚本，渲染窗口通过互斥复用，主窗口未就绪时返回明确错误。

## 数据位置

- 导出作品：`~/Library/Application Support/Orbit Studio/exports/`
- 上传素材：`~/Library/Application Support/Orbit Studio/uploads/`
- MCP 状态：`~/Library/Application Support/Orbit Studio/mcp.json`
- MCP 草稿会话：`~/Library/Application Support/Orbit Studio/ai-sessions/<sessionId>.json`
- MCP 渲染完整 PNG：`~/Library/Application Support/Orbit Studio/ai-renders/<sessionId>/pN.png`
- 模板预览缓存：`~/Library/Application Support/Orbit Studio/previews/`
- 自动保存的工程（localStorage）：`~/Library/WebKit/com.xinbao.orbitstudio/`
- 窗口位置：`~/Library/Application Support/Orbit Studio/window-state.json`
- 下载文件（单页 PNG / ZIP / 工程备份 / 作品库下载）：`~/Downloads/`

## 调试

设置环境变量 `ORBIT_DEBUG=/tmp/orbit-debug.log` 可记录渲染与下载日志；
`ORBIT_LOG_DIR=/tmp/orbit-logs` 可记录页面 console 输出。

## 说明

- 本仓库上游没有开源协议，这里只做本地自用打包，未修改上游远程配置。
- DMG 为 ad-hoc 签名（未公证），本机构建本机可直接打开；拷贝到其他 Mac 若被
  Gatekeeper 拦截，需右键打开或在「隐私与安全性」中放行。
- macOS 仅构建了 arm64（Apple Silicon）；Windows 构建了 amd64。
