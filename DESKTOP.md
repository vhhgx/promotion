# Orbit Studio 桌面版（macOS · MyGo）

把 Orbit Studio 打包成双击即用的 macOS 桌面应用：MyGo 嵌入系统 WKWebView，
原来的 `server.mjs` 已用 Go 重写，导出 PNG 改用 MyGo 隐藏窗口 `CapturePage()`，
不再需要 Node、Chrome、Docker 或任何本地端口。

## 产物

- `build/darwin-arm64/Orbit Studio.app`
- `build/darwin-arm64/orbit-studio-4.0.0-arm64.dmg`

## 构建

需要：macOS（Apple Silicon）、Go 1.27+、Node.js 24+ / npm、Bun（MyGo CLI 求值配置用；
也可以直接安装 `mygo` 二进制）。

```bash
npm ci
GOTOOLCHAIN=go1.27.5 go install github.com/egoist/mygo/cmd/mygo@v1.0.0-beta.15   # 若未安装 mygo
GOTOOLCHAIN=go1.27.5 ~/go/bin/mygo build
```

`mygo build` 会先执行 `npm run build`（vue-tsc + Vite 输出到 `studio/`），再把
`studio/` 嵌入应用，并把 `assets/` 与 `output/` 作为应用资源（`resources/` 清单）打包。

## 代码结构

- `main.go`：MyGo 入口，注册 `mygo://` 协议并创建主窗口；关闭最后一个窗口即退出。
- `backend.go`：重写原 `server.mjs`：
  - `GET /api/gallery`、`DELETE /api/gallery?id=exports/...`
  - `GET /api/assets`、`POST /api/upload`
  - `GET /api/fonts`（调用 `fc-list`，不存在时与原版一样返回 `unavailable`）
  - `POST /api/render`：写入临时渲染页 → 隐藏 1200×1600 窗口加载 → 等字体/图片就绪
    → `win.CapturePage()` → 归一化为 1200×1600 PNG
  - `/assets/*`、`/output/*`、前端静态文件
- `src/download.ts`：桌面版下载改为先 `fetch` 成 Blob 再保存（WebKit 无法直接从
  `mygo://` 链接带 `download` 属性下载）；`src/export.ts` 与 `src/components/Gallery.vue`
  已接入。
- `mygo.json`：应用配置（名称、标识 `com.xinbao.orbitstudio`、版本、构建命令、资源）。

## 数据位置

- 导出作品：`~/Library/Application Support/Orbit Studio/exports/`
- 上传素材：`~/Library/Application Support/Orbit Studio/uploads/`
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
- 仅构建了 arm64（Apple Silicon）。
