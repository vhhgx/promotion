package main

import (
	"bytes"
	"context"
	"encoding/base64"
	"encoding/json"
	"errors"
	"fmt"
	"image"
	"image/jpeg"
	"io"
	"math"
	"net"
	"net/http"
	"os"
	"path/filepath"
	"regexp"
	"sort"
	"strconv"
	"strings"
	"sync"
	"time"
	"unicode/utf8"

	"github.com/egoist/mygo"
	xdraw "golang.org/x/image/draw"
)

const (
	mcpFirstPort = 38456
	mcpLastPort  = 38466
	appVersion   = "4.0.0"
)

type mcpServer struct {
	app     *appServer
	userDir string
	mcpFile string

	listener net.Listener
	httpSrv  *http.Server
	port     int
	url      string
	started  time.Time

	stateMu  sync.Mutex
	mu       sync.Mutex
	sessions map[string]time.Time
	drafts   map[string]*draftSession
	tools    []map[string]any
	toolMap  map[string]map[string]any
}

func startMCPServer(app *appServer) (*mcpServer, error) {
	if app.tpl == nil {
		tpl, err := loadTemplates(filepath.Join(app.resDir, "templates.json"))
		if err != nil {
			return nil, err
		}
		app.tpl = tpl
	}
	m := &mcpServer{
		app:      app,
		userDir:  app.userDir,
		mcpFile:  filepath.Join(app.userDir, "mcp.json"),
		sessions: map[string]time.Time{},
		drafts:   map[string]*draftSession{},
	}
	m.tools = m.buildTools()
	m.toolMap = map[string]map[string]any{}
	for _, t := range m.tools {
		if name, ok := t["name"].(string); ok {
			m.toolMap[name] = t
		}
	}
	var (
		l   net.Listener
		err error
	)
	for p := mcpFirstPort; p <= mcpLastPort; p++ {
		l, err = net.Listen("tcp", fmt.Sprintf("127.0.0.1:%d", p))
		if err == nil {
			m.port = p
			break
		}
	}
	if l == nil {
		return nil, fmt.Errorf("无法监听本地 MCP 端口 %d-%d: %w", mcpFirstPort, mcpLastPort, err)
	}
	m.listener = l
	m.url = fmt.Sprintf("http://127.0.0.1:%d/mcp", m.port)
	m.started = time.Now()
	mux := http.NewServeMux()
	mux.HandleFunc("/mcp", m.handleMCP)
	mux.HandleFunc("/", func(w http.ResponseWriter, r *http.Request) {
		http.NotFound(w, r)
	})
	m.httpSrv = &http.Server{
		Handler:           mux,
		ReadHeaderTimeout: 10 * time.Second,
	}
	if err := os.MkdirAll(m.userDir, 0o755); err != nil {
		l.Close()
		return nil, err
	}
	m.writeState(true)
	go func() {
		if err := m.httpSrv.Serve(l); err != nil && !errors.Is(err, http.ErrServerClosed) {
			debugf("mcp serve error: %v", err)
		}
	}()
	debugf("mcp listening on %s", m.url)
	return m, nil
}

func (m *mcpServer) stop() {
	if m == nil {
		return
	}
	m.mu.Lock()
	srv := m.httpSrv
	ln := m.listener
	m.httpSrv = nil
	m.listener = nil
	m.mu.Unlock()
	if srv != nil {
		ctx, cancel := context.WithTimeout(context.Background(), 2*time.Second)
		_ = srv.Shutdown(ctx)
		cancel()
	}
	if ln != nil {
		_ = ln.Close()
	}
	m.writeState(false)
	debugf("mcp stopped")
}

func (m *mcpServer) writeState(running bool) {
	m.stateMu.Lock()
	defer m.stateMu.Unlock()
	now := time.Now().Format(time.RFC3339)
	state := map[string]any{
		"app":       "Orbit Studio",
		"host":      "127.0.0.1",
		"port":      m.port,
		"url":       m.url,
		"running":   running,
		"pid":       os.Getpid(),
		"version":   appVersion,
		"updatedAt": now,
		"portRange": []int{mcpFirstPort, mcpLastPort},
	}
	if m.started.IsZero() {
		state["startedAt"] = now
	} else {
		state["startedAt"] = m.started.Format(time.RFC3339)
	}
	if !running {
		state["stoppedAt"] = now
	}
	data, _ := json.MarshalIndent(state, "", "  ")
	tmp := m.mcpFile + ".tmp"
	if err := os.WriteFile(tmp, append(data, '\n'), 0o644); err == nil {
		_ = os.Rename(tmp, m.mcpFile)
	}
}

func isLocalOrigin(origin string) bool {
	u := strings.ToLower(origin)
	return strings.HasPrefix(u, "http://127.0.0.1:") || u == "http://127.0.0.1" ||
		strings.HasPrefix(u, "http://localhost:") || u == "http://localhost" ||
		strings.HasPrefix(u, "https://127.0.0.1:") || strings.HasPrefix(u, "https://localhost:")
}

func (m *mcpServer) handleMCP(w http.ResponseWriter, r *http.Request) {
	if origin := r.Header.Get("Origin"); origin != "" && !isLocalOrigin(origin) {
		http.Error(w, "Forbidden origin", http.StatusForbidden)
		return
	}
	switch r.Method {
	case http.MethodOptions:
		w.Header().Set("Allow", "POST, GET, DELETE, OPTIONS")
		w.WriteHeader(http.StatusNoContent)
		return
	case http.MethodGet:
		w.Header().Set("Allow", "POST, DELETE")
		http.Error(w, "Method Not Allowed: use POST /mcp for JSON-RPC", http.StatusMethodNotAllowed)
		return
	case http.MethodDelete:
		sid := r.Header.Get("Mcp-Session-Id")
		if sid != "" {
			m.mu.Lock()
			delete(m.sessions, sid)
			m.mu.Unlock()
		}
		w.WriteHeader(http.StatusOK)
		_, _ = io.WriteString(w, `{"ok":true}`)
		return
	case http.MethodPost:
		m.handlePost(w, r)
		return
	default:
		w.Header().Set("Allow", "POST, DELETE")
		http.Error(w, "Method Not Allowed", http.StatusMethodNotAllowed)
		return
	}
}

type rpcRequest struct {
	JSONRPC string          `json:"jsonrpc"`
	ID      json.RawMessage `json:"id"`
	Method  string          `json:"method"`
	Params  json.RawMessage `json:"params"`
}

type rpcError struct {
	Code    int    `json:"code"`
	Message string `json:"message"`
	Data    any    `json:"data,omitempty"`
}

type rpcResponse struct {
	JSONRPC string          `json:"jsonrpc"`
	ID      json.RawMessage `json:"id"`
	Result  any             `json:"result,omitempty"`
	Error   *rpcError       `json:"error,omitempty"`
}

const mcpInstructions = `Orbit Studio 本地模板与渲染 MCP（运行在用户电脑上的 Orbit Studio.app 内，127.0.0.1）。
推荐工作流：
1. 理解用户主题/受众/平台，调用 list_templates 选 2–3 套风格差异明显的模板（系列模板可出多页，单页模板适合补页）。
2. 调用 get_template 查看槽位（slot id、默认文案、maxChars、字号范围）和预览图，确认视觉风格。
3. 调用 fill_template（templateId + values）创建草稿会话；values 以槽位 id 为键：文字槽位传字符串或 {text, 样式...}，图片槽位传本地文件路径（也可先 import_image）。
4. 调用 render_draft 渲染：返回每页 720×960 JPEG 预览、完整 PNG 路径与 diagnostics（文字溢出/换行/越界/缺图）。根据诊断与预览自评，用 patch_draft 微调，最多迭代 1–2 轮。
5. 最后输出 1 个最佳或 3 个差异明显的候选（每候选至少封面+1 内页），附 PNG 路径与一句风格说明；确认后用 save_result 写入作品库。
6. 需要用户继续手工改字/换图时，调用 open_in_editor(sessionId, page?) 把草稿完整载入编辑器并置前主窗口，同时输出可备份的 .orbit 工程文件；只想拿工程文件用 export_project(sessionId, filename?, outputPath?)。
7. .orbit 是自包含工程包（ZIP：project.json + 引用的 uploads 素材在 assets/ + manifest.json 区分素材），可在编辑器「导出 → 导入工程」导入继续编辑。
文案要自然、有具体信息，不堆砌形容词和 AI 味；严格遵守 maxChars / 字号约束。`

func (m *mcpServer) handlePost(w http.ResponseWriter, r *http.Request) {
	r.Body = http.MaxBytesReader(w, r.Body, 16<<20)
	body, err := io.ReadAll(r.Body)
	if err != nil {
		writeRPCErrorHTTP(w, http.StatusBadRequest, nil, -32700, "Parse error: "+err.Error())
		return
	}
	body = bytes.TrimSpace(body)
	if len(body) == 0 {
		writeRPCErrorHTTP(w, http.StatusBadRequest, nil, -32700, "Parse error: empty body")
		return
	}

	sid := r.Header.Get("Mcp-Session-Id")
	if sid != "" {
		m.mu.Lock()
		_, ok := m.sessions[sid]
		m.mu.Unlock()
		if !ok {
			// Tolerate stateless clients that reuse an arbitrary header only when
			// it looks like one we issued; otherwise ask the client to re-initialize.
			if strings.HasPrefix(sid, "orbit_") {
				writeRPCErrorHTTP(w, http.StatusNotFound, nil, -32001, "Session not found; re-initialize")
				return
			}
		}
	}

	if body[0] == '[' {
		var raws []json.RawMessage
		if err := json.Unmarshal(body, &raws); err != nil {
			writeRPCErrorHTTP(w, http.StatusBadRequest, nil, -32700, "Parse error: "+err.Error())
			return
		}
		if len(raws) == 0 {
			writeRPCErrorHTTP(w, http.StatusBadRequest, nil, -32600, "Invalid Request: empty batch")
			return
		}
		responses := make([]*rpcResponse, 0, len(raws))
		newSid := ""
		for _, raw := range raws {
			resp, created, _ := m.processMessage(raw, r)
			if created != "" {
				newSid = created
			}
			if resp != nil {
				responses = append(responses, resp)
			}
		}
		if newSid != "" {
			w.Header().Set("Mcp-Session-Id", newSid)
		}
		if len(responses) == 0 {
			w.WriteHeader(http.StatusAccepted)
			return
		}
		writeJSON(w, http.StatusOK, responses)
		return
	}

	resp, created, accepted := m.processMessage(body, r)
	if created != "" {
		w.Header().Set("Mcp-Session-Id", created)
	}
	if resp == nil || accepted {
		w.WriteHeader(http.StatusAccepted)
		return
	}
	writeJSON(w, http.StatusOK, resp)
}

func writeRPCErrorHTTP(w http.ResponseWriter, status int, id json.RawMessage, code int, msg string) {
	if len(id) == 0 {
		id = json.RawMessage("null")
	}
	writeJSON(w, status, rpcResponse{
		JSONRPC: "2.0",
		ID:      id,
		Error:   &rpcError{Code: code, Message: msg},
	})
}

func (m *mcpServer) processMessage(raw []byte, r *http.Request) (*rpcResponse, string, bool) {
	var req rpcRequest
	if err := json.Unmarshal(raw, &req); err != nil {
		return &rpcResponse{JSONRPC: "2.0", ID: json.RawMessage("null"), Error: &rpcError{Code: -32700, Message: "Parse error: " + err.Error()}}, "", false
	}
	idStr := strings.TrimSpace(string(req.ID))
	isNotification := len(req.ID) == 0 || idStr == "null"
	if req.Method == "" {
		if isNotification {
			return nil, "", true
		}
		return &rpcResponse{JSONRPC: "2.0", ID: req.ID, Error: &rpcError{Code: -32600, Message: "Invalid Request: missing method"}}, "", false
	}
	if strings.HasPrefix(req.Method, "notifications/") {
		return nil, "", true
	}
	if isNotification {
		return nil, "", true
	}
	if req.JSONRPC != "" && req.JSONRPC != "2.0" {
		return &rpcResponse{JSONRPC: "2.0", ID: req.ID, Error: &rpcError{Code: -32600, Message: "Invalid Request: jsonrpc must be 2.0"}}, "", false
	}

	createdSid := ""
	if req.Method == "initialize" {
		createdSid = "orbit_" + randomHex(12)
		m.mu.Lock()
		m.sessions[createdSid] = time.Now()
		m.mu.Unlock()
	}

	result, rpcErr := m.dispatch(req.Method, req.Params)
	resp := &rpcResponse{JSONRPC: "2.0", ID: req.ID}
	if rpcErr != nil {
		resp.Error = rpcErr
	} else {
		resp.Result = result
	}
	return resp, createdSid, false
}

func (m *mcpServer) dispatch(method string, rawParams json.RawMessage) (any, *rpcError) {
	switch method {
	case "initialize":
		var p struct {
			ProtocolVersion string `json:"protocolVersion"`
		}
		if len(rawParams) > 0 {
			_ = json.Unmarshal(rawParams, &p)
		}
		ver := p.ProtocolVersion
		if !regexp.MustCompile(`^\d{4}-\d{2}-\d{2}$`).MatchString(ver) {
			ver = "2025-06-18"
		}
		return map[string]any{
			"protocolVersion": ver,
			"capabilities": map[string]any{
				"tools": map[string]any{"listChanged": false},
			},
			"serverInfo": map[string]any{
				"name":    "orbit-studio",
				"title":   "Orbit Studio 本地模板 MCP",
				"version": appVersion,
			},
			"instructions": mcpInstructions,
		}, nil
	case "ping":
		return map[string]any{}, nil
	case "tools/list":
		return map[string]any{"tools": m.tools}, nil
	case "tools/call":
		var p struct {
			Name      string         `json:"name"`
			Arguments map[string]any `json:"arguments"`
		}
		if err := json.Unmarshal(rawParams, &p); err != nil || p.Name == "" {
			return nil, &rpcError{Code: -32602, Message: "Invalid params: tools/call requires name and arguments"}
		}
		if _, ok := m.toolMap[p.Name]; !ok {
			return nil, &rpcError{Code: -32602, Message: "Unknown tool: " + p.Name}
		}
		if p.Arguments == nil {
			p.Arguments = map[string]any{}
		}
		return m.callTool(p.Name, p.Arguments), nil
	case "resources/list":
		return map[string]any{"resources": []any{}}, nil
	case "prompts/list":
		return map[string]any{"prompts": []any{}}, nil
	default:
		return nil, &rpcError{Code: -32601, Message: "Method not found: " + method}
	}
}

// ---------------------------------------------------------------------------
// Tool definitions
// ---------------------------------------------------------------------------

func schemaObj(props map[string]any, required []string) map[string]any {
	s := map[string]any{"type": "object", "properties": props}
	if len(required) > 0 {
		s["required"] = required
	}
	return s
}

func propStr(desc string) map[string]any {
	return map[string]any{"type": "string", "description": desc}
}
func propBool(desc string) map[string]any {
	return map[string]any{"type": "boolean", "description": desc}
}
func propIntArr(desc string) map[string]any {
	return map[string]any{"type": "array", "items": map[string]any{"type": "integer"}, "description": desc}
}

func (m *mcpServer) buildTools() []map[string]any {
	return []map[string]any{
		{
			"name":        "list_templates",
			"title":       "列出模板",
			"description": "按分类/用途/关键词筛选 Orbit Studio 模板包（8 套系列模板 + 56 个单页模板）。返回 id、name、category（系列/封面/内页）、kind、purpose、description、tags、pageCount、pages 页名列表，信息足够选模板；选定后用 get_template 获取槽位与预览。",
			"inputSchema": schemaObj(map[string]any{
				"query":    propStr("关键词，匹配名称/简介/标签/用途，例如 黑金、教程、清单、发布"),
				"category": propStr("分类过滤：系列 / 封面 / 内页（也接受 成套）"),
				"kind":     propStr("类型过滤，例如 封面 / 内页 / 上手教程 / 品牌介绍"),
				"purpose":  propStr("用途过滤：目录/图文/步骤/清单/对比/数据/观点/问答/收尾"),
				"limit":    map[string]any{"type": "integer", "description": "返回上限，默认 200"},
			}, nil),
		},
		{
			"name":        "get_template",
			"title":       "查看模板槽位与预览",
			"description": "获取模板的槽位表（slot id、label、默认文案/图片、maxChars/maxLines/字号范围等约束）与按需渲染并缓存的预览图（JPEG）。系列模板默认返回第 1 页预览与所有页槽位；可用 pages 只看指定页槽位，用 previewPages 指定预览页（数组或 \"all\"）。",
			"inputSchema": schemaObj(map[string]any{
				"templateId":   propStr("模板 id，来自 list_templates"),
				"pages":        propIntArr("只返回这些页码（1-based）的槽位；省略返回全部页"),
				"previewPages": map[string]any{"description": "要生成预览的页码数组（1-based）或字符串 \"all\"；默认 [1]"},
				"preview":      propBool("是否返回预览图，默认 true"),
			}, []string{"templateId"}),
		},
		{
			"name":        "fill_template",
			"title":       "用槽位创建草稿会话",
			"description": "按 templateId + values 创建草稿会话，把槽位值填入模板（不改原模板）。values 的键是 slot id：文字槽位可传字符串，或 {\"text\":\"文案\", \"fontSize\":88, \"color\":\"#111\", \"fontWeight\":800, \"lineHeight\":1.2, \"letterSpacing\":0, \"textAlign\":\"left\", \"highlightColor\":\"#2563EB\"}；图片槽位可传本地图片路径或已有 /assets/ 路径，也可传 {\"path\":\"/abs/a.png\",\"fit\":\"cover\",\"focusX\":50,\"focusY\":50}。可选 options: {\"background\":\"CSS 背景\", \"accent\":\"#hex\"} 覆盖模板背景/强调色。返回 sessionId、已应用槽位与约束警告；之后用 render_draft 渲染查看。",
			"inputSchema": schemaObj(map[string]any{
				"templateId": propStr("模板 id"),
				"values": map[string]any{
					"type":                 "object",
					"description":          "slotId -> 文字（字符串或 {text, 样式...}）或图片（本地路径或 {path, fit, focusX, focusY}）",
					"additionalProperties": true,
				},
				"options": map[string]any{
					"type":        "object",
					"description": "可选模板级覆盖：background（CSS 背景字符串）、accent（强调色 hex/颜色）",
				},
			}, []string{"templateId", "values"}),
		},
		{
			"name":        "patch_draft",
			"title":       "增量修改草稿",
			"description": "对已有草稿会话（sessionId）做增量槽位/样式修改，values 格式与 fill_template 相同；只传要改的槽位即可。渲染诊断后用它迭代，最多 1–2 轮。",
			"inputSchema": schemaObj(map[string]any{
				"sessionId": propStr("fill_template 返回的 sessionId"),
				"values": map[string]any{
					"type":                 "object",
					"description":          "要增量修改的 slotId -> 新值/新样式",
					"additionalProperties": true,
				},
				"options": map[string]any{"type": "object", "description": "可选覆盖 background / accent"},
			}, []string{"sessionId", "values"}),
		},
		{
			"name":        "render_draft",
			"title":       "渲染草稿并返回预览与诊断",
			"description": "渲染草稿指定页或全部页：走 Orbit Studio 现有 Go 渲染核心（隐藏 1200×1600 窗口 + CapturePage），返回每页诊断（文字换行/溢出、越界、破图/缺图）与完整 PNG 路径（~/Library/Application Support/Orbit Studio/ai-renders/<sessionId>/pN.png，不污染作品库）。默认每页返回 720×960 JPEG 预览 image content；full=true 改回完整 PNG。",
			"inputSchema": schemaObj(map[string]any{
				"sessionId": propStr("草稿 sessionId"),
				"pages":     propIntArr("要渲染的页码（1-based）；省略渲染全部页"),
				"preview":   propBool("是否返回预览图，默认 true；full=true 时忽略"),
				"full":      propBool("true 时返回完整 1200×1600 PNG（非预览 JPEG），默认 false"),
			}, []string{"sessionId"}),
		},
		{
			"name":        "save_result",
			"title":       "把渲染结果存入作品库",
			"description": "把草稿某页（或指定 pages）已渲染的完整 PNG 复制进 Orbit Studio 作品库（exports 目录，gallery 可见），返回路径与 URL。只能保存已 render_draft 过的页；文件名为 <filename>-<时间戳>.png，filename 默认取模板名。",
			"inputSchema": schemaObj(map[string]any{
				"sessionId": propStr("草稿 sessionId"),
				"page":      map[string]any{"type": "integer", "description": "要保存的页码，默认 1"},
				"pages":     propIntArr("要保存的多个页码；给出时忽略 page"),
				"filename":  propStr("保存文件名（不含扩展名），默认模板名"),
			}, []string{"sessionId"}),
		},
		{
			"name":        "open_in_editor",
			"title":       "把草稿载入编辑器并输出工程文件",
			"description": "把草稿会话（sessionId）完整转成可编辑 Project 推入运行中的 Orbit Studio 编辑器（可指定 page，默认第 1 页），自动切页、重置撤销历史并把旧工程备份到本机恢复键，同时把主窗口置前显示。还会把该草稿打包成自包含 .orbit 工程文件写到用户数据目录 projects/<sessionId>.orbit（/assets/uploads/ 素材打进包，内置素材只记入 manifest）。返回 sessionId、page、工程文件路径、素材数与前端载入结果；失败时返回明确错误（含工程文件是否已写出）。",
			"inputSchema": schemaObj(map[string]any{
				"sessionId": propStr("草稿 sessionId（fill_template 返回）"),
				"page":      map[string]any{"type": "integer", "description": "载入后切到的页码（1-based），默认 1"},
			}, []string{"sessionId"}),
		},
		{
			"name":        "export_project",
			"title":       "导出 .orbit 工程文件",
			"description": "把草稿会话（sessionId）打包成自包含 .orbit 工程文件（ZIP：project.json + assets/ 素材 + manifest.json），不打开编辑器也不渲染 PNG。默认写到用户数据目录 projects/<filename>.orbit；outputPath 可指定绝对路径或以 ~/ 开头，但只允许 Orbit Studio 用户数据目录或 ~/Downloads 下且以 .orbit 结尾。返回绝对路径、文件大小、素材数与素材清单（含内置素材）。",
			"inputSchema": schemaObj(map[string]any{
				"sessionId":  propStr("草稿 sessionId"),
				"filename":   propStr("默认输出文件名（不含扩展名），默认 sessionId；写到用户数据目录 projects/ 下"),
				"outputPath": propStr("可选：完整输出路径（绝对路径或 ~/...），仅允许用户数据目录或 ~/Downloads 下，扩展名 .orbit"),
			}, []string{"sessionId"}),
		},
		{
			"name":        "import_image",
			"title":       "导入本地图片到素材库",
			"description": "把本地 PNG/JPG/WEBP 文件（建议绝对路径或 ~/ 开头，≤30MB）复制进 Orbit Studio 素材库（uploads），返回可直接用于图片槽位的 /assets/uploads/... URL。也可直接把本地路径传给 fill_template/patch_draft 的图片槽位（服务端会自动导入）。",
			"inputSchema": schemaObj(map[string]any{
				"path":     propStr("本地图片路径（支持绝对路径与 ~/）"),
				"filename": propStr("可选：导入后的显示文件名（不改扩展名）"),
			}, []string{"path"}),
		},
	}
}

// ---------------------------------------------------------------------------
// Tool calling
// ---------------------------------------------------------------------------

type toolImage struct {
	Data     []byte
	MimeType string
	Page     int
}

type callResult struct {
	Data   map[string]any
	Images []toolImage
	Err    error
	IsErr  bool
}

func (m *mcpServer) callTool(name string, args map[string]any) map[string]any {
	var res callResult
	switch name {
	case "list_templates":
		res = m.toolListTemplates(args)
	case "get_template":
		res = m.toolGetTemplate(args)
	case "fill_template":
		res = m.toolFillTemplate(args)
	case "patch_draft":
		res = m.toolPatchDraft(args)
	case "render_draft":
		res = m.toolRenderDraft(args)
	case "save_result":
		res = m.toolSaveResult(args)
	case "open_in_editor":
		res = m.toolOpenInEditor(args)
	case "export_project":
		res = m.toolExportProject(args)
	case "import_image":
		res = m.toolImportImage(args)
	default:
		res = callResult{Err: fmt.Errorf("未知工具: %s", name), IsErr: true}
	}
	content := make([]map[string]any, 0, 1+len(res.Images))
	var payload map[string]any
	if res.Err != nil || res.IsErr {
		msg := "未知错误"
		if res.Err != nil {
			msg = res.Err.Error()
		} else if res.Data != nil {
			if s, ok := res.Data["error"].(string); ok && s != "" {
				msg = s
			}
		}
		res.IsErr = true
		payload = res.Data
		if payload == nil {
			payload = map[string]any{}
		}
		payload["error"] = msg
	} else {
		payload = res.Data
		if payload == nil {
			payload = map[string]any{}
		}
	}
	textBytes, _ := json.MarshalIndent(payload, "", "  ")
	content = append(content, map[string]any{"type": "text", "text": string(textBytes)})
	for _, img := range res.Images {
		if len(img.Data) == 0 {
			continue
		}
		content = append(content, map[string]any{
			"type":     "image",
			"data":     base64.StdEncoding.EncodeToString(img.Data),
			"mimeType": img.MimeType,
		})
	}
	out := map[string]any{"content": content}
	if res.IsErr {
		out["isError"] = true
	}
	return out
}

func argString(args map[string]any, key string) string {
	if v, ok := args[key].(string); ok {
		return strings.TrimSpace(v)
	}
	return ""
}

func argBool(args map[string]any, key string, def bool) bool {
	if v, ok := args[key].(bool); ok {
		return v
	}
	return def
}

func parseIntArg(v any) (int, bool) {
	switch x := v.(type) {
	case float64:
		return int(x), true
	case int:
		return x, true
	case json.Number:
		n, err := x.Int64()
		return int(n), err == nil
	case string:
		n, err := strconv.Atoi(strings.TrimSpace(x))
		return n, err == nil
	}
	return 0, false
}

func parseIntArray(v any) ([]int, bool) {
	arr, ok := v.([]any)
	if !ok {
		if ints, ok := v.([]int); ok {
			return ints, true
		}
		return nil, false
	}
	out := make([]int, 0, len(arr))
	for _, it := range arr {
		if n, ok := parseIntArg(it); ok {
			out = append(out, n)
		} else {
			return nil, false
		}
	}
	return out, true
}

func parsePagesArg(args map[string]any, key string, max int) ([]int, error) {
	raw, exists := args[key]
	if !exists || raw == nil {
		return nil, nil
	}
	if s, ok := raw.(string); ok {
		s = strings.ToLower(strings.TrimSpace(s))
		if s == "" || s == "all" || s == "*" {
			return nil, nil
		}
		parts := strings.Split(s, ",")
		var out []int
		for _, p := range parts {
			n, err := strconv.Atoi(strings.TrimSpace(p))
			if err != nil {
				return nil, fmt.Errorf("%s 不是有效页码: %s", key, p)
			}
			out = append(out, n)
		}
		return validatePageList(out, max)
	}
	ints, ok := parseIntArray(raw)
	if !ok {
		return nil, fmt.Errorf("%s 必须是页码数组（1-based）或 \"all\"", key)
	}
	return validatePageList(ints, max)
}

func validatePageList(nums []int, max int) ([]int, error) {
	seen := map[int]bool{}
	out := make([]int, 0, len(nums))
	for _, n := range nums {
		if n < 1 || n > max {
			return nil, fmt.Errorf("页码 %d 超出范围 1-%d", n, max)
		}
		if !seen[n] {
			seen[n] = true
			out = append(out, n)
		}
	}
	sort.Ints(out)
	return out, nil
}

func (m *mcpServer) toolListTemplates(args map[string]any) callResult {
	query := strings.ToLower(argString(args, "query"))
	if query == "" {
		query = strings.ToLower(argString(args, "q"))
	}
	if query == "" {
		query = strings.ToLower(argString(args, "keyword"))
	}
	category := strings.ToLower(argString(args, "category"))
	if category == "成套" {
		category = "系列"
	}
	kind := strings.ToLower(argString(args, "kind"))
	purpose := strings.ToLower(argString(args, "purpose"))
	limit := 200
	if v, ok := args["limit"]; ok {
		if n, ok := parseIntArg(v); ok && n > 0 && n <= 200 {
			limit = n
		}
	}
	items := make([]map[string]any, 0, 64)
	for _, t := range m.app.tpl.all {
		if category != "" {
			cat := strings.ToLower(t.Category)
			k := strings.ToLower(t.Kind)
			if category == "单页" {
				if t.Category == "系列" {
					continue
				}
			} else if cat != category && k != category {
				continue
			}
		}
		if kind != "" && !strings.Contains(strings.ToLower(t.Kind), kind) && !strings.Contains(strings.ToLower(t.Category), kind) {
			continue
		}
		if purpose != "" && !strings.Contains(strings.ToLower(t.Purpose), purpose) {
			continue
		}
		if query != "" {
			hay := strings.ToLower(strings.Join([]string{t.ID, t.Name, t.Category, t.Kind, t.Purpose, t.Source, t.Description, strings.Join(t.Tags, " ")}, " "))
			ok := true
			for _, term := range strings.Fields(query) {
				if !strings.Contains(hay, term) {
					ok = false
					break
				}
			}
			if !ok {
				continue
			}
		}
		items = append(items, t.summary())
		if len(items) >= limit {
			break
		}
	}
	return callResult{Data: map[string]any{
		"total":     len(items),
		"templates": items,
		"hint":      "选定 2–3 套风格差异明显的模板后调用 get_template(templateId) 查看槽位表与预览图。",
	}}
}

func (m *mcpServer) toolGetTemplate(args map[string]any) callResult {
	id := argString(args, "templateId")
	if id == "" {
		return callResult{Err: errors.New("缺少 templateId"), IsErr: true}
	}
	t := m.app.tpl.get(id)
	if t == nil {
		return callResult{Err: fmt.Errorf("模板不存在: %s。先用 list_templates 查看可用 id", id), IsErr: true}
	}
	pages, err := parsePagesArg(args, "pages", len(t.Slides))
	if err != nil {
		return callResult{Err: err, IsErr: true}
	}
	showPreview := argBool(args, "preview", true)
	var previewPages []int
	if showPreview {
		if raw, ok := args["previewPages"]; ok && raw != nil {
			if s, ok := raw.(string); ok && (strings.EqualFold(strings.TrimSpace(s), "all") || strings.TrimSpace(s) == "*") {
				previewPages = t.previewPages()
			} else if list, err := parsePagesArg(args, "previewPages", len(t.Slides)); err == nil && len(list) > 0 {
				previewPages = list
			} else {
				return callResult{Err: fmt.Errorf("previewPages 无效：需为页码数组或 \"all\"（%v）", err), IsErr: true}
			}
		} else {
			previewPages = []int{1}
		}
	}
	slots := t.slotsForPages(pages)
	pageMap := map[int][]Slot{}
	for _, s := range slots {
		pageMap[s.Page] = append(pageMap[s.Page], s)
	}
	selectedPages := make([]int, 0, len(t.Slides))
	if len(pages) == 0 {
		for i := range t.Slides {
			selectedPages = append(selectedPages, i+1)
		}
	} else {
		selectedPages = pages
	}
	pageOut := make([]map[string]any, 0, len(selectedPages))
	for _, p := range selectedPages {
		info := map[string]any{"page": p, "name": "", "purpose": "", "slots": pageMap[p]}
		for _, pi := range t.Pages {
			if pi.Page == p {
				info["name"] = pi.Name
				info["purpose"] = pi.Purpose
				break
			}
		}
		if pageMap[p] == nil {
			info["slots"] = []any{}
		}
		pageOut = append(pageOut, info)
	}
	previewInfo := make([]map[string]any, 0, len(previewPages))
	images := make([]toolImage, 0, len(previewPages))
	for _, p := range previewPages {
		jpg, err := m.previewForPage(t, p)
		if err != nil {
			msg := fmt.Sprintf("生成模板预览失败（%s 第 %d 页）：%v", t.ID, p, err)
			debugf("%s", msg)
			return callResult{Err: errors.New(msg), IsErr: true}
		}
		previewInfo = append(previewInfo, map[string]any{
			"page": p, "mimeType": "image/jpeg", "width": 540, "height": 720,
		})
		images = append(images, toolImage{Data: jpg, MimeType: "image/jpeg", Page: p})
	}
	meta := t.summary()
	meta["palette"] = t.Palette
	meta["background"] = t.Background
	delete(meta, "pages")
	data := map[string]any{
		"template":  meta,
		"pages":     pageOut,
		"previews":  previewInfo,
		"slotCount": len(slots),
		"valueGuide": map[string]any{
			"text":    "字符串，或 {\"text\":\"新文案\",\"fontSize\":96,\"color\":\"#111\",\"fontWeight\":800,\"lineHeight\":1.2,\"letterSpacing\":0,\"textAlign\":\"center\",\"highlightColor\":\"#2563EB\"}；超出 constraints 的值会被限制并给出 warnings，超 maxChars/maxLines 仍会应用但会在 render_draft 诊断中提示。",
			"image":   "本地图片绝对路径（或 ~/...），或 {\"path\":\"/abs/a.png\",\"fit\":\"cover\",\"focusX\":50,\"focusY\":50}；也可传已有 /assets/ 路径或先 import_image 得到 /assets/uploads/...。",
			"options": "fill_template/patch_draft 可选 options: {\"background\":\"CSS 背景\", \"accent\":\"#hex\"}",
		},
		"next": "调用 fill_template(templateId, values) 创建草稿，再 render_draft(sessionId) 查看预览与诊断。",
	}
	return callResult{Data: data, Images: images}
}

// ---------------------------------------------------------------------------
// Drafts, values and rendering
// ---------------------------------------------------------------------------

type slotWarning struct {
	SlotID  string `json:"slotId,omitempty"`
	Page    int    `json:"page,omitempty"`
	Type    string `json:"type"`
	Message string `json:"message"`
}

type draftSession struct {
	ID         string           `json:"id"`
	TemplateID string           `json:"templateId"`
	CreatedAt  time.Time        `json:"createdAt"`
	UpdatedAt  time.Time        `json:"updatedAt"`
	Revision   int              `json:"revision"`
	Accent     string           `json:"accent,omitempty"`
	Background string           `json:"background,omitempty"`
	Slides     []map[string]any `json:"slides"`
}

func deepCloneSlides(slides []map[string]any) ([]map[string]any, error) {
	data, err := json.Marshal(slides)
	if err != nil {
		return nil, err
	}
	var out []map[string]any
	if err := json.Unmarshal(data, &out); err != nil {
		return nil, err
	}
	return out, nil
}

func (m *mcpServer) draftPath(id string) string {
	return filepath.Join(m.userDir, "ai-sessions", id+".json")
}

func (m *mcpServer) saveDraft(d *draftSession) {
	dir := filepath.Join(m.userDir, "ai-sessions")
	if err := os.MkdirAll(dir, 0o755); err != nil {
		debugf("save draft mkdir: %v", err)
		return
	}
	data, err := json.MarshalIndent(d, "", "  ")
	if err != nil {
		return
	}
	path := m.draftPath(d.ID)
	tmp := path + ".tmp"
	if err := os.WriteFile(tmp, data, 0o644); err == nil {
		_ = os.Rename(tmp, path)
	}
}

func (m *mcpServer) getDraft(id string) (*draftSession, error) {
	if id == "" {
		return nil, errors.New("缺少 sessionId")
	}
	m.mu.Lock()
	d, ok := m.drafts[id]
	m.mu.Unlock()
	if ok {
		return d, nil
	}
	data, err := os.ReadFile(m.draftPath(id))
	if err != nil {
		return nil, fmt.Errorf("草稿会话不存在: %s（可能已过期，请重新 fill_template）", id)
	}
	var loaded draftSession
	if err := json.Unmarshal(data, &loaded); err != nil {
		return nil, fmt.Errorf("读取草稿失败: %w", err)
	}
	if len(loaded.Slides) == 0 {
		return nil, fmt.Errorf("草稿 %s 没有幻灯片", id)
	}
	m.mu.Lock()
	if existing, ok := m.drafts[id]; ok {
		m.mu.Unlock()
		return existing, nil
	}
	m.drafts[id] = &loaded
	m.mu.Unlock()
	return &loaded, nil
}

func (m *mcpServer) toolFillTemplate(args map[string]any) callResult {
	id := argString(args, "templateId")
	if id == "" {
		return callResult{Err: errors.New("缺少 templateId"), IsErr: true}
	}
	t := m.app.tpl.get(id)
	if t == nil {
		return callResult{Err: fmt.Errorf("模板不存在: %s。先用 list_templates 查看可用 id", id), IsErr: true}
	}
	values, _ := args["values"].(map[string]any)
	if values == nil {
		values = map[string]any{}
	}
	options, _ := args["options"].(map[string]any)
	slides, err := deepCloneSlides(t.Slides)
	if err != nil {
		return callResult{Err: fmt.Errorf("复制模板失败: %w", err), IsErr: true}
	}
	now := time.Now()
	d := &draftSession{
		ID:         "draft_" + randomHex(8),
		TemplateID: t.ID,
		CreatedAt:  now,
		UpdatedAt:  now,
		Revision:   1,
		Slides:     slides,
	}
	applied, warnings, err := m.applyValues(d, t, values, options)
	if err != nil {
		return callResult{Err: err, IsErr: true}
	}
	m.mu.Lock()
	m.drafts[d.ID] = d
	m.mu.Unlock()
	m.saveDraft(d)
	return callResult{Data: map[string]any{
		"sessionId":    d.ID,
		"templateId":   t.ID,
		"templateName": t.Name,
		"revision":     d.Revision,
		"pageCount":    len(d.Slides),
		"pages":        t.Pages,
		"applied":      applied,
		"warnings":     warnings,
		"next":         "调用 render_draft(sessionId) 渲染预览并查看 diagnostics；微调用 patch_draft。",
	}}
}

func (m *mcpServer) toolPatchDraft(args map[string]any) callResult {
	sid := argString(args, "sessionId")
	d, err := m.getDraft(sid)
	if err != nil {
		return callResult{Err: err, IsErr: true}
	}
	t := m.app.tpl.get(d.TemplateID)
	if t == nil {
		return callResult{Err: fmt.Errorf("模板不存在: %s", d.TemplateID), IsErr: true}
	}
	values, _ := args["values"].(map[string]any)
	if values == nil {
		values = map[string]any{}
	}
	options, _ := args["options"].(map[string]any)
	applied, warnings, err := m.applyValues(d, t, values, options)
	if err != nil {
		return callResult{Err: err, IsErr: true}
	}
	if len(applied) == 0 && len(options) == 0 {
		return callResult{Err: errors.New("没有可应用的 values/options"), IsErr: true}
	}
	d.Revision++
	d.UpdatedAt = time.Now()
	m.mu.Lock()
	m.drafts[d.ID] = d
	m.mu.Unlock()
	m.saveDraft(d)
	return callResult{Data: map[string]any{
		"sessionId":    d.ID,
		"templateId":   t.ID,
		"templateName": t.Name,
		"revision":     d.Revision,
		"applied":      applied,
		"warnings":     warnings,
		"next":         "再次调用 render_draft(sessionId) 查看修改后的预览与诊断。",
	}}
}

func (m *mcpServer) applyValues(d *draftSession, t *Template, values map[string]any, options map[string]any) ([]string, []slotWarning, error) {
	warnings := make([]slotWarning, 0)
	if options != nil {
		if bg, ok := options["background"].(string); ok && strings.TrimSpace(bg) != "" {
			bg = strings.TrimSpace(bg)
			if len(bg) > 2000 || strings.ContainsAny(bg, "<>{};") {
				return nil, warnings, errors.New("options.background 含有不允许的字符（< > { } ;）")
			}
			d.Background = bg
			for _, slide := range d.Slides {
				slide["background"] = bg
			}
		}
		accentRaw := ""
		for _, k := range []string{"accent", "accentColor"} {
			if s, ok := options[k].(string); ok && strings.TrimSpace(s) != "" {
				accentRaw = strings.TrimSpace(s)
				break
			}
		}
		if accentRaw != "" {
			if !validColor(accentRaw) {
				return nil, warnings, fmt.Errorf("options.accent 不是有效颜色: %s", accentRaw)
			}
			old := d.Accent
			if old == "" && t.Palette != nil {
				old = t.Palette.Accent
			}
			if old != "" {
				replaceAccentInSlides(d.Slides, old, accentRaw)
			}
			d.Accent = accentRaw
		}
	}
	ids := make([]string, 0, len(values))
	for k := range values {
		ids = append(ids, k)
	}
	sort.Strings(ids)
	var unknown []string
	for _, sid := range ids {
		if _, ok := t.slotByID[sid]; !ok {
			unknown = append(unknown, sid)
		}
	}
	if len(unknown) > 0 {
		var hints []string
		seenHint := map[string]bool{}
		addHint := func(id string) {
			if !seenHint[id] && len(hints) < 12 {
				seenHint[id] = true
				hints = append(hints, id)
			}
		}
		for _, u := range unknown {
			// Same-page slots are usually what the caller meant to type.
			if i := strings.Index(u, "-"); i > 1 && u[0] == 'p' {
				pagePrefix := u[:i+1]
				for _, s := range t.Slots {
					if strings.HasPrefix(s.ID, pagePrefix) {
						addHint(s.ID)
					}
				}
			}
		}
		for _, u := range unknown {
			for _, s := range t.Slots {
				if strings.Contains(s.ID, strings.ToLower(u)) || strings.Contains(u, s.ID) {
					addHint(s.ID)
				}
			}
		}
		sort.Strings(hints)
		return nil, warnings, fmt.Errorf("未知槽位: %s；该页可用槽位示例: %s（先调用 get_template 查看完整槽位表）", strings.Join(unknown, ", "), strings.Join(hints, ", "))
	}
	applied := make([]string, 0, len(ids))
	for _, sid := range ids {
		slot := t.slotByID[sid]
		ws, err := m.applySlotValue(d, slot, values[sid])
		if err != nil {
			return nil, warnings, fmt.Errorf("槽位 %s: %w", sid, err)
		}
		warnings = append(warnings, ws...)
		applied = append(applied, sid)
	}
	if len(warnings) == 0 {
		warnings = []slotWarning{}
	}
	return applied, warnings, nil
}

var colorRe = regexp.MustCompile(`(?i)^(#[0-9a-f]{3,8}|rgba?\(\s*[0-9.,%\s]+\)|hsla?\(\s*[0-9.,%\sdeg]+\)|[a-z]{3,20})$`)

func validColor(s string) bool {
	s = strings.TrimSpace(s)
	if s == "" || len(s) > 80 {
		return false
	}
	return colorRe.MatchString(s)
}

func replaceAccentInSlides(slides []map[string]any, oldAccent, newAccent string) {
	oldLower := strings.ToLower(oldAccent)
	var walk func(v any)
	walk = func(v any) {
		switch x := v.(type) {
		case map[string]any:
			for k, val := range x {
				if s, ok := val.(string); ok {
					low := strings.ToLower(s)
					if low == oldLower {
						x[k] = newAccent
					} else if strings.HasPrefix(low, oldLower) && len(s) == len(oldAccent)+2 {
						x[k] = newAccent + s[len(oldAccent):]
					}
				} else {
					walk(val)
				}
			}
		case []any:
			for i, val := range x {
				if s, ok := val.(string); ok {
					low := strings.ToLower(s)
					if low == oldLower {
						x[i] = newAccent
					} else if strings.HasPrefix(low, oldLower) && len(s) == len(oldAccent)+2 {
						x[i] = newAccent + s[len(oldAccent):]
					}
				} else {
					walk(val)
				}
			}
		}
	}
	for _, sl := range slides {
		walk(sl)
	}
}

func findItemByID(slide map[string]any, itemID string) map[string]any {
	var found map[string]any
	var walk func(items any)
	walk = func(items any) {
		arr, ok := items.([]any)
		if !ok {
			return
		}
		for _, it := range arr {
			m, ok := it.(map[string]any)
			if !ok {
				continue
			}
			if id, _ := m["id"].(string); id == itemID {
				found = m
				return
			}
			if ch, ok := m["children"]; ok {
				walk(ch)
				if found != nil {
					return
				}
			}
		}
	}
	walk(slide["elements"])
	return found
}

func toFloat(v any) (float64, bool) {
	switch x := v.(type) {
	case float64:
		return x, true
	case int:
		return float64(x), true
	case json.Number:
		f, err := x.Float64()
		return f, err == nil
	case string:
		f, err := strconv.ParseFloat(strings.TrimSpace(x), 64)
		return f, err == nil
	}
	return 0, false
}

func prettyNum(f float64) any {
	if math.Abs(f-math.Round(f)) < 0.001 {
		return int(math.Round(f))
	}
	return math.Round(f*100) / 100
}

func clampRange(warnings *[]slotWarning, slot *Slot, field string, v float64, rc *RangeConstraint, hardMin, hardMax float64) float64 {
	lo, hi := rc.Min, rc.Max
	if hardMin != 0 || hardMax != 0 {
		if hardMin != 0 && lo < hardMin {
			lo = hardMin
		}
		if hardMax != 0 && hi > hardMax {
			hi = hardMax
		}
	}
	if v < lo {
		*warnings = append(*warnings, slotWarning{SlotID: slot.ID, Page: slot.Page, Type: "style_clamped", Message: fmt.Sprintf("%s=%v 低于下限，已调整为 %v", field, prettyNum(v), prettyNum(lo))})
		return lo
	}
	if v > hi {
		*warnings = append(*warnings, slotWarning{SlotID: slot.ID, Page: slot.Page, Type: "style_clamped", Message: fmt.Sprintf("%s=%v 超出上限，已调整为 %v", field, prettyNum(v), prettyNum(hi))})
		return hi
	}
	return v
}

var styleKeys = map[string]bool{
	"fontSize": true, "color": true, "fontWeight": true, "lineHeight": true,
	"letterSpacing": true, "textAlign": true, "highlightColor": true,
	"bgColor": true, "strokeColor": true, "opacity": true, "highlight": true,
}

func (m *mcpServer) applySlotValue(d *draftSession, slot *Slot, raw any) ([]slotWarning, error) {
	warnings := make([]slotWarning, 0)
	if slot.Page < 1 || slot.Page > len(d.Slides) {
		return nil, fmt.Errorf("页码 %d 超出草稿范围", slot.Page)
	}
	item := findItemByID(d.Slides[slot.Page-1], slot.ItemID)
	if item == nil {
		return nil, fmt.Errorf("找不到模板图层 %s", slot.ItemID)
	}
	if slot.Type == "image" {
		return m.applyImageSlot(item, slot, raw)
	}
	// ---- text slot ----
	var newText *string
	style := map[string]any{}
	switch v := raw.(type) {
	case string:
		s := v
		newText = &s
	case map[string]any:
		if tv, exists := v["text"]; exists {
			s, ok := tv.(string)
			if !ok {
				return nil, errors.New("text 必须是字符串")
			}
			newText = &s
		} else if vv, exists := v["value"]; exists {
			s, ok := vv.(string)
			if !ok {
				return nil, errors.New("value 必须是字符串")
			}
			newText = &s
		}
		if nested, ok := v["style"].(map[string]any); ok {
			for k, val := range nested {
				style[k] = val
			}
		}
		for k, val := range v {
			if k == "text" || k == "value" || k == "style" {
				continue
			}
			style[k] = val
		}
		if newText == nil && len(style) == 0 {
			return nil, errors.New("值对象需包含 text 或样式字段")
		}
	default:
		return nil, errors.New("文字槽位应传字符串或 {text, ...style} 对象")
	}

	if newText != nil {
		text := *newText
		c := slot.Constraints
		nChars := utf8.RuneCountInString(text)
		lines := 1 + strings.Count(text, "\n")
		if c.MaxChars > 0 && nChars > c.MaxChars {
			warnings = append(warnings, slotWarning{SlotID: slot.ID, Page: slot.Page, Type: "text_length", Message: fmt.Sprintf("字数 %d 超过建议上限 maxChars=%d，渲染时可能换行或溢出", nChars, c.MaxChars)})
		}
		if c.MaxLines > 0 && lines > c.MaxLines {
			warnings = append(warnings, slotWarning{SlotID: slot.ID, Page: slot.Page, Type: "text_lines", Message: fmt.Sprintf("行数 %d 超过建议上限 maxLines=%d，可能挤压相邻元素", lines, c.MaxLines)})
		}
		if strings.TrimSpace(text) == "" {
			warnings = append(warnings, slotWarning{SlotID: slot.ID, Page: slot.Page, Type: "text_empty", Message: "文字为空，渲染时该图层可能隐藏或留白"})
		}
		item[slot.Field] = text
	}

	for k, val := range style {
		if !styleKeys[k] {
			warnings = append(warnings, slotWarning{SlotID: slot.ID, Page: slot.Page, Type: "style_ignored", Message: "不支持的样式字段: " + k})
			continue
		}
		switch k {
		case "fontSize":
			f, ok := toFloat(val)
			if !ok {
				warnings = append(warnings, slotWarning{SlotID: slot.ID, Page: slot.Page, Type: "style_ignored", Message: "fontSize 必须是数字"})
				continue
			}
			if slot.Constraints.FontSize != nil {
				f = clampRange(&warnings, slot, "fontSize", f, slot.Constraints.FontSize, 10, 400)
			}
			key := "fontSize"
			if t, _ := item["type"].(string); t == "card" && slot.Field == "title" {
				key = "titleSize"
			}
			item[key] = prettyNum(f)
			if t, _ := item["type"].(string); t == "card" && slot.Field == "badge" {
				warnings = append(warnings, slotWarning{SlotID: slot.ID, Page: slot.Page, Type: "style_ignored", Message: "角标不支持单独调整 fontSize"})
			}
		case "fontWeight":
			f, ok := toFloat(val)
			if !ok {
				warnings = append(warnings, slotWarning{SlotID: slot.ID, Page: slot.Page, Type: "style_ignored", Message: "fontWeight 必须是数字"})
				continue
			}
			if slot.Constraints.FontWeight != nil {
				f = clampRange(&warnings, slot, "fontWeight", f, slot.Constraints.FontWeight, 100, 900)
			}
			item["fontWeight"] = prettyNum(f)
		case "lineHeight":
			f, ok := toFloat(val)
			if !ok {
				warnings = append(warnings, slotWarning{SlotID: slot.ID, Page: slot.Page, Type: "style_ignored", Message: "lineHeight 必须是数字"})
				continue
			}
			if slot.Constraints.LineHeight != nil {
				f = clampRange(&warnings, slot, "lineHeight", f, slot.Constraints.LineHeight, 0, 0)
			}
			item["lineHeight"] = prettyNum(f)
		case "letterSpacing":
			f, ok := toFloat(val)
			if !ok {
				warnings = append(warnings, slotWarning{SlotID: slot.ID, Page: slot.Page, Type: "style_ignored", Message: "letterSpacing 必须是数字"})
				continue
			}
			if slot.Constraints.LetterSpacing != nil {
				f = clampRange(&warnings, slot, "letterSpacing", f, slot.Constraints.LetterSpacing, 0, 0)
			}
			item["letterSpacing"] = prettyNum(f)
		case "textAlign":
			s, ok := val.(string)
			if !ok {
				warnings = append(warnings, slotWarning{SlotID: slot.ID, Page: slot.Page, Type: "style_ignored", Message: "textAlign 必须是字符串"})
				continue
			}
			valid := []string{"left", "center", "right"}
			if slot.Constraints.TextAlign != nil && len(slot.Constraints.TextAlign.Options) > 0 {
				valid = slot.Constraints.TextAlign.Options
			}
			okAlign := false
			for _, a := range valid {
				if s == a {
					okAlign = true
				}
			}
			if !okAlign {
				warnings = append(warnings, slotWarning{SlotID: slot.ID, Page: slot.Page, Type: "style_ignored", Message: fmt.Sprintf("textAlign=%s 无效，可选 %s", s, strings.Join(valid, "/"))})
				continue
			}
			item["textAlign"] = s
		case "color", "highlightColor", "bgColor", "strokeColor":
			s, ok := val.(string)
			if !ok || !validColor(s) {
				warnings = append(warnings, slotWarning{SlotID: slot.ID, Page: slot.Page, Type: "style_ignored", Message: fmt.Sprintf("%s 不是有效颜色: %v", k, val)})
				continue
			}
			key := k
			if t, _ := item["type"].(string); t == "card" {
				if k == "color" {
					if slot.Field == "text" {
						key = "subColor"
					} else if slot.Field == "badge" {
						key = "badgeColor"
					}
				} else if (k == "bgColor" || k == "strokeColor") && slot.Field != "text" && slot.Field != "title" {
					warnings = append(warnings, slotWarning{SlotID: slot.ID, Page: slot.Page, Type: "style_ignored", Message: k + " 不适用于该字段"})
					continue
				}
			}
			item[key] = s
		case "opacity":
			f, ok := toFloat(val)
			if !ok {
				warnings = append(warnings, slotWarning{SlotID: slot.ID, Page: slot.Page, Type: "style_ignored", Message: "opacity 必须是数字"})
				continue
			}
			if f < 0.1 {
				f = 0.1
			}
			if f > 1 {
				f = 1
			}
			item["opacity"] = prettyNum(f)
		case "highlight":
			s, ok := val.(string)
			if !ok {
				warnings = append(warnings, slotWarning{SlotID: slot.ID, Page: slot.Page, Type: "style_ignored", Message: "highlight 必须是字符串"})
				continue
			}
			item["highlight"] = s
		}
	}
	return warnings, nil
}

func (m *mcpServer) applyImageSlot(item map[string]any, slot *Slot, raw any) ([]slotWarning, error) {
	warnings := make([]slotWarning, 0)
	path := ""
	var opts map[string]any
	switch v := raw.(type) {
	case string:
		path = strings.TrimSpace(v)
	case map[string]any:
		opts = v
		for _, k := range []string{"path", "file", "imageUrl", "url", "src", "text", "value"} {
			if s, ok := v[k].(string); ok && strings.TrimSpace(s) != "" {
				path = strings.TrimSpace(s)
				break
			}
		}
		if nested, ok := v["style"].(map[string]any); ok {
			if opts == nil {
				opts = map[string]any{}
			}
			for k, val := range nested {
				if _, exists := opts[k]; !exists {
					opts[k] = val
				}
			}
		}
	default:
		return nil, errors.New("图片槽位应传本地路径字符串或 {path, fit, focusX, focusY} 对象")
	}
	if path == "" {
		return nil, errors.New("缺少图片路径")
	}
	url, err := m.resolveImageURL(path)
	if err != nil {
		return nil, err
	}
	item["imageUrl"] = url
	if opts != nil {
		for k, val := range opts {
			switch k {
			case "path", "file", "imageUrl", "url", "src", "text", "value", "style":
				continue
			case "fit":
				s, _ := val.(string)
				valid := []string{"cover", "contain"}
				if slot.Constraints.Fit != nil && len(slot.Constraints.Fit.Options) > 0 {
					valid = slot.Constraints.Fit.Options
				}
				ok := false
				for _, a := range valid {
					if s == a {
						ok = true
					}
				}
				if !ok {
					warnings = append(warnings, slotWarning{SlotID: slot.ID, Page: slot.Page, Type: "style_ignored", Message: fmt.Sprintf("fit=%v 无效，可选 cover/contain", val)})
					continue
				}
				item["fit"] = s
			case "focusX", "focusY":
				f, ok := toFloat(val)
				if !ok {
					warnings = append(warnings, slotWarning{SlotID: slot.ID, Page: slot.Page, Type: "style_ignored", Message: k + " 必须是 0-100 数字"})
					continue
				}
				if f < 0 {
					f = 0
				}
				if f > 100 {
					f = 100
				}
				item[k] = prettyNum(f)
			default:
				warnings = append(warnings, slotWarning{SlotID: slot.ID, Page: slot.Page, Type: "style_ignored", Message: "图片槽位忽略未知字段: " + k})
			}
		}
	}
	return warnings, nil
}

func (m *mcpServer) resolveImageURL(path string) (string, error) {
	if strings.HasPrefix(path, "/assets/") || strings.HasPrefix(path, "/output/") {
		clean := strings.ReplaceAll(path, "..", "")
		return clean, nil
	}
	if strings.HasPrefix(path, "http://") || strings.HasPrefix(path, "https://") || strings.HasPrefix(path, "data:") {
		return "", errors.New("仅支持本地图片路径或已有 /assets/ 素材（不支持远程 URL / data URL；可先下载到本地或调用 import_image）")
	}
	item, err := m.app.importLocalImage(path, "")
	if err != nil {
		return "", err
	}
	return item.URL, nil
}

func (s *appServer) importLocalImage(rawPath, filename string) (assetItem, error) {
	p := strings.TrimSpace(rawPath)
	if p == "" {
		return assetItem{}, errors.New("图片路径为空")
	}
	if strings.HasPrefix(p, "~/") {
		home, err := os.UserHomeDir()
		if err == nil {
			p = filepath.Join(home, p[2:])
		}
	}
	if !filepath.IsAbs(p) {
		if abs, err := filepath.Abs(p); err == nil {
			p = abs
		}
	}
	p = filepath.Clean(p)
	st, err := os.Stat(p)
	if err != nil {
		return assetItem{}, fmt.Errorf("读取图片失败: %s (%v)", rawPath, err)
	}
	if st.IsDir() {
		return assetItem{}, fmt.Errorf("这是目录不是图片文件: %s", rawPath)
	}
	if st.Size() > 30*1024*1024 {
		return assetItem{}, fmt.Errorf("图片过大（%.1f MB，上限 30 MB）", float64(st.Size())/(1024*1024))
	}
	ext := strings.ToLower(strings.TrimPrefix(filepath.Ext(p), "."))
	if ext == "jpeg" {
		ext = "jpg"
	}
	if ext != "png" && ext != "jpg" && ext != "webp" {
		return assetItem{}, fmt.Errorf("仅支持 PNG/JPG/WEBP 图片，收到 .%s", ext)
	}
	data, err := os.ReadFile(p)
	if err != nil {
		return assetItem{}, fmt.Errorf("读取图片失败: %w", err)
	}
	base := ""
	if strings.TrimSpace(filename) != "" {
		base = stripExtension(filename)
	}
	if base == "" {
		base = stripExtension(filepath.Base(p))
	}
	base = sanitizeName(base, 40)
	if base == "" {
		base = "image"
	}
	if err := os.MkdirAll(s.uploadDir, 0o755); err != nil {
		return assetItem{}, err
	}
	now := time.Now().UnixMilli()
	finalName := fmt.Sprintf("%d-%s.%s", now, base, ext)
	candidate := finalName
	for i := 1; ; i++ {
		if _, err := os.Stat(filepath.Join(s.uploadDir, candidate)); errors.Is(err, os.ErrNotExist) {
			break
		}
		candidate = fmt.Sprintf("%d-%d-%s.%s", now, i, base, ext)
	}
	if err := os.WriteFile(filepath.Join(s.uploadDir, candidate), data, 0o644); err != nil {
		return assetItem{}, err
	}
	return assetItem{
		Name:     candidate,
		Label:    base + "." + ext,
		URL:      "/assets/uploads/" + pathEscapeSegment(candidate),
		Uploaded: true,
	}, nil
}

func (m *mcpServer) toolImportImage(args map[string]any) callResult {
	path := argString(args, "path")
	if path == "" {
		return callResult{Err: errors.New("缺少 path（本地图片路径）"), IsErr: true}
	}
	filename := argString(args, "filename")
	item, err := m.app.importLocalImage(path, filename)
	if err != nil {
		return callResult{Err: err, IsErr: true}
	}
	return callResult{Data: map[string]any{
		"ok":   true,
		"item": item,
		"note": "可把 item.url 直接作为图片槽位值，或在 fill_template/patch_draft 中直接传本地路径由服务端自动导入。",
	}}
}

func (m *mcpServer) toolRenderDraft(args map[string]any) callResult {
	sid := argString(args, "sessionId")
	d, err := m.getDraft(sid)
	if err != nil {
		return callResult{Err: err, IsErr: true}
	}
	t := m.app.tpl.get(d.TemplateID)
	if t == nil {
		return callResult{Err: fmt.Errorf("模板不存在: %s", d.TemplateID), IsErr: true}
	}
	pages, err := parsePagesArg(args, "pages", len(d.Slides))
	if err != nil {
		return callResult{Err: err, IsErr: true}
	}
	if len(pages) == 0 {
		for i := range d.Slides {
			pages = append(pages, i+1)
		}
	}
	full := argBool(args, "full", false)
	wantPreview := argBool(args, "preview", true)
	outDir := filepath.Join(m.userDir, "ai-renders", d.ID)
	if err := os.MkdirAll(outDir, 0o755); err != nil {
		return callResult{Err: fmt.Errorf("无法创建渲染输出目录: %w", err), IsErr: true}
	}
	pageResults := make([]map[string]any, 0, len(pages))
	images := make([]toolImage, 0, len(pages))
	for _, p := range pages {
		html, err := m.app.slideHTML(d.Slides[p-1], p, len(d.Slides))
		if err != nil {
			return callResult{Err: fmt.Errorf("第 %d 页生成 HTML 失败: %w", p, err), IsErr: true}
		}
		cap, err := m.app.captureHTML(html, true)
		if err != nil {
			return callResult{Err: fmt.Errorf("第 %d 页渲染失败: %w", p, err), IsErr: true}
		}
		pngPath := filepath.Join(outDir, fmt.Sprintf("p%d.png", p))
		if err := os.WriteFile(pngPath, cap.PNG, 0o644); err != nil {
			return callResult{Err: fmt.Errorf("写入完整 PNG 失败: %w", err), IsErr: true}
		}
		diag := cap.Diag
		if diag == nil {
			diag = &diagReport{OK: true, Issues: []diagIssue{}}
		}
		for i := range diag.Issues {
			if diag.Issues[i].ItemID != "" {
				diag.Issues[i].SlotIDs = t.slotIDsForItem(p, diag.Issues[i].ItemID)
			}
		}
		if diag.Issues == nil {
			diag.Issues = []diagIssue{}
		}
		pageName := ""
		for _, pi := range t.Pages {
			if pi.Page == p {
				pageName = pi.Name
				break
			}
		}
		itemOut := map[string]any{
			"page":        p,
			"name":        pageName,
			"pngPath":     pngPath,
			"pngSizeKB":   int(math.Round(float64(len(cap.PNG)) / 1024)),
			"diagnostics": diag,
		}
		if full {
			images = append(images, toolImage{Data: cap.PNG, MimeType: "image/png", Page: p})
			itemOut["image"] = map[string]any{"mimeType": "image/png", "size": "1200x1600", "full": true}
		} else if wantPreview {
			jpg, err := encodeJPEGResize(cap.PNG, 720, 960, 82)
			if err != nil {
				debugf("preview encode failed: %v", err)
				itemOut["previewError"] = err.Error()
			} else {
				images = append(images, toolImage{Data: jpg, MimeType: "image/jpeg", Page: p})
				itemOut["image"] = map[string]any{"mimeType": "image/jpeg", "width": 720, "height": 960}
			}
		}
		pageResults = append(pageResults, itemOut)
	}
	data := map[string]any{
		"sessionId":    d.ID,
		"templateId":   t.ID,
		"templateName": t.Name,
		"revision":     d.Revision,
		"renderedAt":   time.Now().Format(time.RFC3339),
		"pages":        pageResults,
		"imagesOrder":  "image content 按 pages 顺序排列，与 pages[].page 一一对应",
		"next":         "检查 diagnostics 与预览：若需调整用 patch_draft 后再次 render_draft（最多 1–2 轮）；定稿用 save_result 写入作品库。",
	}
	return callResult{Data: data, Images: images}
}

func (m *mcpServer) toolSaveResult(args map[string]any) callResult {
	sid := argString(args, "sessionId")
	d, err := m.getDraft(sid)
	if err != nil {
		return callResult{Err: err, IsErr: true}
	}
	t := m.app.tpl.get(d.TemplateID)
	if t == nil {
		return callResult{Err: fmt.Errorf("模板不存在: %s", d.TemplateID), IsErr: true}
	}
	var pages []int
	if rawPages, exists := args["pages"]; exists && rawPages != nil {
		pages, err = parsePagesArg(args, "pages", len(d.Slides))
		if err != nil {
			return callResult{Err: err, IsErr: true}
		}
	}
	if len(pages) == 0 {
		p := 1
		if raw, ok := args["page"]; ok {
			if n, ok := parseIntArg(raw); ok {
				p = n
			}
		}
		if p < 1 || p > len(d.Slides) {
			return callResult{Err: fmt.Errorf("page=%d 超出范围 1-%d", p, len(d.Slides)), IsErr: true}
		}
		pages = []int{p}
	}
	base := argString(args, "filename")
	if base == "" {
		base = sanitizeName(t.Name, 30)
		if base == "" {
			base = t.ID
		}
	}
	base = stripExtension(base)
	if err := os.MkdirAll(m.app.exportDir, 0o755); err != nil {
		return callResult{Err: err, IsErr: true}
	}
	stamp := time.Now().UTC().Format("20060102150405")
	saved := make([]map[string]any, 0, len(pages))
	for _, p := range pages {
		src := filepath.Join(m.userDir, "ai-renders", d.ID, fmt.Sprintf("p%d.png", p))
		data, err := os.ReadFile(src)
		if err != nil {
			return callResult{Err: fmt.Errorf("第 %d 页尚未渲染或渲染文件已丢失（%s），请先调用 render_draft", p, src), IsErr: true}
		}
		nameBase := base
		if len(pages) > 1 {
			nameBase = fmt.Sprintf("%s-p%d", base, p)
		}
		nameBase = sanitizeName(nameBase, 50)
		if nameBase == "" {
			nameBase = "orbit-card"
		}
		outName := fmt.Sprintf("%s-%s.png", nameBase, stamp)
		if _, err := os.Stat(filepath.Join(m.app.exportDir, outName)); err == nil {
			outName = fmt.Sprintf("%s-%s-p%d.png", nameBase, stamp, p)
		}
		outPath := filepath.Join(m.app.exportDir, outName)
		if err := os.WriteFile(outPath, data, 0o644); err != nil {
			return callResult{Err: fmt.Errorf("写入作品库失败: %w", err), IsErr: true}
		}
		saved = append(saved, map[string]any{
			"page":      p,
			"path":      outPath,
			"filename":  outName,
			"title":     strings.TrimSuffix(outName, filepath.Ext(outName)),
			"url":       "/output/exports/" + pathEscapeSegment(outName),
			"sizeKB":    int(math.Round(float64(len(data)) / 1024)),
			"inGallery": true,
		})
	}
	return callResult{Data: map[string]any{
		"saved": saved,
		"note":  "已复制进作品库（我的导出），打开 Orbit Studio 作品库即可看到，可继续下载或删除。",
	}}
}

func (m *mcpServer) toolOpenInEditor(args map[string]any) callResult {
	sid := argString(args, "sessionId")
	d, err := m.getDraft(sid)
	if err != nil {
		return callResult{Err: err, IsErr: true}
	}
	page := 1
	if raw, ok := args["page"]; ok && raw != nil {
		n, ok := parseIntArg(raw)
		if !ok {
			return callResult{Err: errors.New("page 必须是整数页码（1-based）"), IsErr: true}
		}
		page = n
	}
	if page < 1 || page > len(d.Slides) {
		return callResult{Err: fmt.Errorf("page=%d 超出范围 1-%d", page, len(d.Slides)), IsErr: true}
	}
	zipBytes, manifest, project, err := m.buildDraftOrbit(d, page-1)
	if err != nil {
		return callResult{Err: err, IsErr: true}
	}
	if err := os.MkdirAll(m.app.projectDir, 0o755); err != nil {
		return callResult{Err: fmt.Errorf("无法创建工程目录: %w", err), IsErr: true}
	}
	projectPath := filepath.Join(m.app.projectDir, orbitSessionFileName(d.ID))
	if err := writeOrbitFileAtomic(projectPath, zipBytes); err != nil {
		return callResult{Err: fmt.Errorf("写入工程文件失败: %w", err), IsErr: true}
	}
	pushRes, err := m.app.openProjectInEditor(project)
	if err != nil {
		return callResult{
			Err:   fmt.Errorf("工程文件已保存到 %s，但推入编辑器失败: %w", projectPath, err),
			IsErr: true,
			Data: map[string]any{
				"sessionId":   d.ID,
				"projectPath": projectPath,
				"path":        projectPath,
				"assetCount":  len(manifest.Assets),
				"saved":       true,
			},
		}
	}
	m.app.focusMainWindow()
	return callResult{Data: map[string]any{
		"ok":                true,
		"sessionId":         d.ID,
		"templateId":        d.TemplateID,
		"title":             manifest.Title,
		"revision":          d.Revision,
		"page":              page,
		"activeIndex":       page - 1,
		"pageCount":         len(d.Slides),
		"projectPath":       projectPath,
		"path":              projectPath,
		"sizeBytes":         len(zipBytes),
		"sizeKB":            int(math.Round(float64(len(zipBytes)) / 1024)),
		"assetCount":        len(manifest.Assets),
		"assets":            manifest.Assets,
		"builtinAssetCount": len(manifest.BuiltinAssets),
		"builtinAssets":     manifest.BuiltinAssets,
		"editor":            pushRes,
		"note":              "草稿已载入 Orbit Studio 编辑器，可继续改字/换图/导出；旧工程已备份到本机恢复键，.orbit 工程文件已写入 projectPath。",
	}}
}

func (m *mcpServer) toolExportProject(args map[string]any) callResult {
	sid := argString(args, "sessionId")
	d, err := m.getDraft(sid)
	if err != nil {
		return callResult{Err: err, IsErr: true}
	}
	zipBytes, manifest, _, err := m.buildDraftOrbit(d, 0)
	if err != nil {
		return callResult{Err: err, IsErr: true}
	}
	outputPath := argString(args, "outputPath")
	var target string
	if outputPath != "" {
		target, err = resolveAllowedOrbitPath(outputPath, m.userDir)
		if err != nil {
			return callResult{Err: err, IsErr: true}
		}
	} else {
		base := argString(args, "filename")
		if base == "" {
			base = d.ID
		}
		base = stripExtension(base)
		base = sanitizeName(base, 60)
		if base == "" {
			base = "orbit-project"
		}
		target = filepath.Join(m.app.projectDir, base+orbitFileExtension)
	}
	if err := writeOrbitFileAtomic(target, zipBytes); err != nil {
		return callResult{Err: fmt.Errorf("写入工程文件失败: %w", err), IsErr: true}
	}
	return callResult{Data: map[string]any{
		"ok":                true,
		"sessionId":         d.ID,
		"templateId":        d.TemplateID,
		"title":             manifest.Title,
		"revision":          d.Revision,
		"format":            manifest.Format,
		"formatVersion":     manifest.FormatVersion,
		"pageCount":         len(d.Slides),
		"projectPath":       target,
		"path":              target,
		"filename":          filepath.Base(target),
		"sizeBytes":         len(zipBytes),
		"sizeKB":            int(math.Round(float64(len(zipBytes)) / 1024)),
		"assetCount":        len(manifest.Assets),
		"assets":            manifest.Assets,
		"builtinAssetCount": len(manifest.BuiltinAssets),
		"builtinAssets":     manifest.BuiltinAssets,
		"note":              "自包含 .orbit 工程文件已生成，可在编辑器「导出 → 导入工程」导入继续编辑；/assets/uploads/ 素材已打进包，内置素材只记入 manifest。",
	}}
}

// ---------------------------------------------------------------------------
// Preview generation & rendering helpers
// ---------------------------------------------------------------------------

func (m *mcpServer) previewForPage(t *Template, page int) ([]byte, error) {
	if page < 1 || page > len(t.Slides) {
		return nil, fmt.Errorf("页码 %d 超出范围 1-%d", page, len(t.Slides))
	}
	dir := filepath.Join(m.userDir, "previews")
	if err := os.MkdirAll(dir, 0o755); err != nil {
		return nil, err
	}
	hash := t.slideHash(page)
	if len(hash) > 12 {
		hash = hash[:12]
	}
	cachePath := filepath.Join(dir, fmt.Sprintf("%s-p%d-%s.jpg", sanitizeName(t.ID, 60), page, hash))
	if data, err := os.ReadFile(cachePath); err == nil && len(data) > 0 {
		return data, nil
	}
	slide, err := deepCloneSlides([]map[string]any{t.Slides[page-1]})
	if err != nil {
		return nil, err
	}
	html, err := m.app.slideHTML(slide[0], page, len(t.Slides))
	if err != nil {
		return nil, err
	}
	cap, err := m.app.captureHTML(html, false)
	if err != nil {
		return nil, err
	}
	jpg, err := encodeJPEGResize(cap.PNG, 540, 720, 80)
	if err != nil {
		return nil, err
	}
	if err := os.WriteFile(cachePath, jpg, 0o644); err != nil {
		debugf("preview cache write: %v", err)
	}
	return jpg, nil
}

func encodeJPEGResize(pngData []byte, w, h, quality int) ([]byte, error) {
	src, _, err := image.Decode(bytes.NewReader(pngData))
	if err != nil {
		return nil, fmt.Errorf("解码渲染 PNG 失败: %w", err)
	}
	dst := image.NewRGBA(image.Rect(0, 0, w, h))
	xdraw.CatmullRom.Scale(dst, dst.Bounds(), src, src.Bounds(), xdraw.Src, nil)
	var buf bytes.Buffer
	if err := jpeg.Encode(&buf, dst, &jpeg.Options{Quality: quality}); err != nil {
		return nil, err
	}
	return buf.Bytes(), nil
}

// openProjectInEditor pushes a full Project JSON into the running editor by
// calling the frontend helper window.__orbitOpenProject(projectJson). The JSON
// is embedded as a quoted JS string so large projects transfer safely.
func (s *appServer) openProjectInEditor(project map[string]any) (map[string]any, error) {
	win := s.getMainWindow()
	if win == nil {
		return nil, errors.New("Orbit Studio 主窗口尚未就绪，请稍后重试")
	}
	projectJSON, err := json.Marshal(project)
	if err != nil {
		return nil, fmt.Errorf("序列化 Project 失败: %w", err)
	}
	quoted, err := json.Marshal(string(projectJSON))
	if err != nil {
		return nil, err
	}
	code := fmt.Sprintf(`(() => {
  if (typeof window.__orbitOpenProject !== 'function') return { ok: false, __error: 'helper_not_ready' };
  try {
    const res = window.__orbitOpenProject(%s);
    return res || { ok: false, __error: 'empty_result' };
  } catch (e) {
    return { ok: false, __error: String((e && e.message) || e) };
  }
})()`, string(quoted))
	ctx, cancel := context.WithTimeout(context.Background(), 30*time.Second)
	defer cancel()
	v, err := win.Page().EvalContext(ctx, code)
	if err != nil {
		return nil, fmt.Errorf("前端打开工程失败（窗口可能未就绪或已关闭）: %w", err)
	}
	m, ok := v.(map[string]any)
	if !ok {
		return nil, errors.New("前端打开工程返回格式异常")
	}
	if okVal, _ := m["ok"].(bool); !okVal {
		msg, _ := m["error"].(string)
		if msg == "" {
			msg, _ = m["__error"].(string)
		}
		if msg == "" {
			msg = "未知错误"
		}
		if msg == "helper_not_ready" {
			msg = "前端工程助手尚未就绪（页面可能仍在加载），请稍后重试"
		}
		return nil, fmt.Errorf("前端打开工程失败: %s", msg)
	}
	debugf("openProjectInEditor project=%d bytes ok title=%v", len(projectJSON), m["title"])
	return m, nil
}

func (s *appServer) focusMainWindow() {
	win := s.getMainWindow()
	if win == nil {
		return
	}
	mygo.App.Focus()
	win.Show()
	win.Restore()
	win.Focus()
}

func (s *appServer) slideHTML(slide map[string]any, page, count int) (string, error) {
	win := s.getMainWindow()
	if win == nil {
		return "", errors.New("Orbit Studio 主窗口尚未就绪，请稍后重试")
	}
	slideJSON, err := json.Marshal(slide)
	if err != nil {
		return "", fmt.Errorf("序列化 Slide 失败: %w", err)
	}
	quoted, err := json.Marshal(string(slideJSON))
	if err != nil {
		return "", err
	}
	code := fmt.Sprintf(`(() => {
  if (typeof window.__orbitRenderHTML !== 'function') return { __error: 'helper_not_ready' };
  try {
    const slide = JSON.parse(%s);
    return { html: window.__orbitRenderHTML(slide, %d, %d) };
  } catch (e) {
    return { __error: String((e && e.message) || e) };
  }
})()`, string(quoted), page, count)
	ctx, cancel := context.WithTimeout(context.Background(), 20*time.Second)
	defer cancel()
	v, err := win.Page().EvalContext(ctx, code)
	if err != nil {
		return "", fmt.Errorf("前端生成渲染 HTML 失败（窗口可能未就绪或已关闭）: %w", err)
	}
	m, ok := v.(map[string]any)
	if !ok {
		return "", errors.New("前端渲染助手返回格式异常")
	}
	if e, ok := m["__error"].(string); ok && e != "" {
		if e == "helper_not_ready" {
			return "", errors.New("前端渲染助手尚未就绪（页面可能仍在加载），请稍后重试")
		}
		return "", fmt.Errorf("前端生成渲染 HTML 失败: %s", e)
	}
	html, _ := m["html"].(string)
	if html == "" {
		return "", errors.New("前端生成渲染 HTML 为空")
	}
	if len(html) > 8<<20 {
		return "", fmt.Errorf("渲染 HTML 过大（%d bytes）", len(html))
	}
	debugf("slideHTML page=%d count=%d slide=%d bytes html=%d bytes", page, count, len(slideJSON), len(html))
	return html, nil
}
