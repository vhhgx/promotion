---
name: orbit-studio
description: 通过 Orbit Studio 桌面版内置的本地 MCP 服务，用模板包快速做出成套图文海报（小红书 / 公众号 3:4 竖图）。先启动 Orbit Studio.app，再通过 MCP 选模板、填槽位、渲染看预览与诊断、迭代并保存候选。触发词：Orbit Studio、做海报、图文卡片、小红书封面、用本地模板出图。
---

# Orbit Studio 本地 MCP

## 连接方式

- 地址固定为 `http://127.0.0.1:38456/mcp`（Streamable HTTP，JSON-RPC 2.0，POST）。
- 先打开 `Orbit Studio.app`：MCP 随应用启动而启动、随应用退出（关闭最后一个窗口或退出应用）而关闭。不要尝试启动独立的 stdio MCP 进程。
- 如果 38456 被占用，应用会自动顺延到 38457–38466；实际地址以 `~/Library/Application Support/Orbit Studio/mcp.json` 里的 `url` / `port` 为准（同时有 `running`、`pid`）。也可以执行 `lsof -nP -iTCP -sTCP:LISTEN | grep -i orbit` 查看当前监听端口。
- 若连接被拒绝：先确认 Orbit Studio.app 在运行；若 `mcp.json` 中 `running` 为 false 或端口不同，按上面的实际端口更新客户端配置后重试。

### 客户端配置示例

OpenCode（`~/.config/opencode/opencode.json`，合并进已有 `mcp` 对象）：

```json
{
  "mcp": {
    "orbit-studio": {
      "type": "remote",
      "url": "http://127.0.0.1:38456/mcp",
      "enabled": true
    }
  }
}
```

Claude Code（终端命令）：

```bash
claude mcp add --transport http orbit-studio http://127.0.0.1:38456/mcp
```

或在项目的 `.mcp.json` 中：

```json
{
  "mcpServers": {
    "orbit-studio": {
      "type": "http",
      "url": "http://127.0.0.1:38456/mcp"
    }
  }
}
```

Codex（`~/.codex/config.toml`）：

```toml
[mcp_servers.orbit-studio]
url = "http://127.0.0.1:38456/mcp"
enabled = true
```

## 工作流约定

1. **理解主题**：先想清楚主题、受众、平台和想强调的一句话；不确定的偏好可以只问最少的必要问题，或直接给出差异化方向。
2. **选模板**：调用 `list_templates`，按风格/用途挑 2–3 套差异明显的模板（可用 `category` / `purpose` / `query` 过滤）。常用 10 套系列：蓝调手册 `set-blue`、黑金典藏 `set-v8-obsidian-gold`、手帐笔记 `set-v5-notion-sketch`、功能速览 `set-v8-bento-4grid`、复古桌面 `set-v8-retro-mac`、蜜桃奶油 `set-v8-soft-pink-cream`、瑞士网格 `set-v7-swiss-blueprint`、极光蓝紫 `set-v7-glass-gradient`，以及两套去 Koi 化的中性样板：山雀书店 · 2026 年度小报 `set-yearbook-shangque`、FlowNote · 新品发布 `set-launch-flownote`。
3. **看槽位与预览**：对候选模板调用 `get_template`，读清每个 slot 的 `id`、默认值、`maxChars` / `maxLines` / 字号范围，并参考返回的预览图。只改需要的槽位，不要把整套占位文案留在成图里。
4. **生成草稿**：调用 `fill_template({ templateId, values })`。文字槽位传字符串或 `{ text, fontSize, color, fontWeight, lineHeight, letterSpacing, textAlign, highlightColor, highlight }`；图片槽位可传本地图片路径（自动导入素材库），或先 `import_image`；可选 `options.background` / `options.accent` 覆盖模板底色或强调色。检查返回的 `warnings`。
5. **渲染自评**：调用 `render_draft({ sessionId, pages })`，认真看返回的 720×960 JPEG 预览与每页 `diagnostics`（文字换行/溢出、越界、破图/缺图），对照画面检查层级、留白、对齐和文案是否仍有占位感。
6. **迭代**：用 `patch_draft({ sessionId, values })` 做增量微调（改文案长度、字号、颜色、强调词、换图等），再次 `render_draft`。最多迭代 1–2 轮，不要反复折腾。
7. **交付**：默认给出 **1 个最佳**；如果风格差异值得让人选，就给 **3 个差异明显的候选**（每套至少封面 + 1 页内页，可用系列模板精选页）。每个候选给：成图 PNG（用 `save_result` 写入作品库后附路径/URL，或渲染返回的完整 PNG 路径）+ 一句风格说明。人只做选择和反馈，过程调整尽量都用模板参数完成。
8. **文案标准**：自然、具体、有信息量，像真人写的分享，不堆形容词、不写空洞的 AI 味口号；优先写清楚“是什么 / 为什么 / 怎么做”。严格遵守槽位 `maxChars` / `maxLines`，超限先精简而不是硬塞；不要把品牌名、页脚、页码等装饰槽位改坏。
9. **保存**：定稿后调用 `save_result({ sessionId, page, filename })` 把完整 PNG 存入 Orbit Studio 作品库（`exports/`，UI 作品库可见），需要多页就分别保存；草稿和迭代产物留在 `ai-renders/`，不会污染作品库。
10. **进编辑器继续改**：用户想在 Orbit Studio 里改字/换图/微调时，调用 `open_in_editor({ sessionId, page? })`：草稿会完整转成可编辑 Project 推入运行中的编辑器（自动切页、置前主窗口、旧工程备份到本机恢复键），同时在用户数据目录 `projects/<sessionId>.orbit` 写一份带素材的自包含工程文件并返回路径。
11. **导出工程文件（可二次编辑）**：不打开编辑器只想拿工程文件时，调用 `export_project({ sessionId, filename?, outputPath? })` 导出 `.orbit`（ZIP：`project.json` + `assets/` 引用的 `/assets/uploads/` 素材 + `manifest.json` 区分 uploads 与内置素材）。默认写 `~/Library/Application Support/Orbit Studio/projects/<filename>.orbit`；`outputPath` 仅允许用户数据目录或 `~/Downloads` 下且以 `.orbit` 结尾。返回绝对路径、大小与素材数。`.orbit` 可在编辑器右上角「导出 → 导入工程」重新打开继续编辑，旧 `.orbit.json` 备份也仍可导入。
12. **兜底**：如果用户想手工微调，优先用 `open_in_editor` 把草稿完整载入自带编辑器；MCP 负责把候选做到接近成品，编辑器负责二次编辑与导出 PNG/整套 ZIP/`.orbit`。
