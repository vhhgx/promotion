package main

import (
	"bytes"
	"crypto/rand"
	"embed"
	"encoding/base64"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"image"
	"image/png"
	"io"
	"io/fs"
	"log"
	"math"
	"mime"
	"net/http"
	"os"
	"os/exec"
	"path"
	"path/filepath"
	"regexp"
	"sort"
	"strings"
	"sync"
	"time"
	"unicode"

	"github.com/egoist/mygo"
	xdraw "golang.org/x/image/draw"
)

const (
	renderWidth  = 1200
	renderHeight = 1600
)

var mimeTypes = map[string]string{
	".html":  "text/html; charset=utf-8",
	".css":   "text/css; charset=utf-8",
	".js":    "application/javascript; charset=utf-8",
	".mjs":   "application/javascript; charset=utf-8",
	".json":  "application/json; charset=utf-8",
	".png":   "image/png",
	".jpg":   "image/jpeg",
	".jpeg":  "image/jpeg",
	".webp":  "image/webp",
	".svg":   "image/svg+xml",
	".ttf":   "font/ttf",
	".otf":   "font/otf",
	".woff2": "font/woff2",
	".ico":   "image/x-icon",
}

type galleryMeta struct {
	Title      string
	Group      string
	TemplateID *string
}

func sid(s string) *string { return &s }

var galleryMetaMap = map[string]galleryMeta{
	"v8-bento-4grid.png":             {"V8-1 Apple Bento 便当格", "V8 全新模板", sid("v8-bento-4grid")},
	"v8-retro-mac.png":               {"V8-2 复古 Mac 极客窗", "V8 全新模板", sid("v8-retro-mac")},
	"v8-obsidian-gold.png":           {"V8-3 黑金奢华高定风", "V8 全新模板", sid("v8-obsidian-gold")},
	"v8-soft-pink-cream.png":         {"V8-4 奶油蜜桃温柔破圈", "V8 全新模板", sid("v8-soft-pink-cream")},
	"v8-mcp-flow.png":                {"V8-5 MCP 安全架构图解", "V8 全新模板", sid("inner-mcp-flow")},
	"v8-changelog.png":               {"V8-6 听劝版本更新日志", "V8 全新模板", sid("inner-changelog")},
	"v7-big-stat.png":                {"V7-1 巨型数字强冲击 (18→1)", "V7 阿里普惠体3.0", sid("v7-big-stat")},
	"v7-phone-desktop.png":           {"V7-2 桌面+手机 PWA 全端同框", "V7 阿里普惠体3.0", sid("v7-phone-desktop")},
	"v7-glass-gradient.png":          {"V7-3 极光彩底液态玻璃", "V7 阿里普惠体3.0", sid("v7-glass-gradient")},
	"v7-steps-3.png":                 {"V7-4 授权码 3 步流程清单", "V7 阿里普惠体3.0", sid("inner-steps-3")},
	"v7-before-after.png":            {"V7-5 痛点对比红黑榜", "V7 阿里普惠体3.0", sid("inner-before-after")},
	"v7-faq-end.png":                 {"V7-6 避坑 FAQ 开源收尾卡", "V7 阿里普惠体3.0", sid("inner-faq-end")},
	"v6-glass-prism.png":             {"V6-1 珍珠虹彩棱镜", "V6 视觉探索", sid("v6-prism")},
	"v6-monochrome-contrast.png":     {"V6-2 黑白骑跨电光黄", "V6 视觉探索", sid("v6-mono-acid")},
	"v6-soft-split-cards.png":        {"V6-3 痛点划掉反差对比", "V6 视觉探索", sid("v6-pain-after")},
	"v5-apple-bento-clean.png":       {"V5-1 苹果冷银液态浮标", "V5 拓展风格", sid("v5-apple-silver")},
	"v5-notion-sketch.png":           {"V5-2 Notion 手账红笔批注", "V5 拓展风格", sid("v5-notion-sketch")},
	"v5-midnight-aurora.png":         {"V5-3 午夜丝绒极光暗黑", "V5 拓展风格", sid("v5-midnight-aurora")},
	"v5-editorial-colorblock.png":    {"V5-4 复古森林墨绿奶油金", "V5 拓展风格", sid("v5-forest-cream")},
	"v4-ref-tt.png":                  {"V4-1 清透弥散 · 鼠标点击", "V4 参考爆款", sid("v4-tt-cursor")},
	"v4-ref-yesheng.png":             {"V4-2 柔光双层 · 交互开关", "V4 参考爆款", sid("v4-yesheng-switch")},
	"v4-ref-hermes.png":              {"V4-3 暖米贴纸 · 荧光笔刷", "V4 参考爆款", sid("v4-hermes-sticker")},
	"v3-style1-spatial3d.jpg":        {"V3-1 Apple 3D 液态玻璃大片", "V3 先锋探索", nil},
	"v3-style2-swiss-print.png":      {"V3-2 瑞士印刷 · 工程图纸", "V3 先锋探索", sid("v7-swiss-blueprint")},
	"v3-style3-braun-industrial.png": {"V3-3 博朗工业硬件面板", "V3 先锋探索", nil},
	"v2-style1-magazine.png":         {"V2-1 午后实拍杂志风", "V2 高定实拍", nil},
	"v2-style2-gallery.png":          {"V2-2 丝绸雾面玻璃画册", "V2 高定实拍", sid("inner-feature-guide")},
	"v2-style3-refined-step.png":     {"V2-3 云白玻璃代码步骤页", "V2 高定实拍", sid("inner-code-step")},
	"demo-A-cover.png":               {"V1-A 奶白多端同框封面", "V1 初始草稿", nil},
	"demo-A-step1.png":               {"V1-A 深色终端代码步骤", "V1 初始草稿", sid("inner-code-step")},
	"demo-B-cover.png":               {"V1-B 暗夜极客撞色封面", "V1 初始草稿", sid("v5-midnight-aurora")},
}

var builtinAssetNames = map[string]string{
	"ui-workbench.png":       "Koi Mail 工作台（AI 回顾）",
	"ui-main.png":            "Koi Mail 主界面（三栏双语）",
	"studio-desk-lumina.png": "午后桌面实拍（嵌 Koi Mail）",
	"studio-desk-bg.jpg":     "午后桌面实拍底图",
}

var groupRank = map[string]int{
	"我的导出":        0,
	"V8 全新模板":     1,
	"V7 阿里普惠体3.0": 2,
	"V6 视觉探索":     3,
	"V5 拓展风格":     4,
	"V4 参考爆款":     5,
	"V3 先锋探索":     6,
	"V2 高定实拍":     7,
	"V1 初始草稿":     8,
	"其他生成":        9,
}

type artwork struct {
	ID         string  `json:"id"`
	Filename   string  `json:"filename"`
	URL        string  `json:"url"`
	Title      string  `json:"title"`
	Group      string  `json:"group"`
	TemplateID *string `json:"templateId"`
	SizeKB     int64   `json:"sizeKB"`
	Mtime      float64 `json:"mtime"`
	IsExport   bool    `json:"isExport"`
}

type assetItem struct {
	Name     string `json:"name"`
	Label    string `json:"label"`
	URL      string `json:"url"`
	Uploaded bool   `json:"uploaded"`
}

type fontItem struct {
	Family  string `json:"family"`
	Label   string `json:"label"`
	Chinese bool   `json:"chinese"`
}

type appServer struct {
	studio     fs.FS
	resDir     string
	userDir    string
	uploadDir  string
	exportDir  string
	projectDir string

	renderMu sync.Mutex

	renderCacheMu sync.Mutex
	renderCache   map[string]string

	windowsMu sync.Mutex
	windows   map[*mygo.Window]struct{}

	tpl     *templateStore
	mainMu  sync.RWMutex
	mainWin *mygo.Window
	mcp     *mcpServer
}

func newAppServer(studio embed.FS, resourcesDir, userDataDir string) *appServer {
	sub, err := fs.Sub(studio, "studio")
	if err != nil {
		log.Fatal(err)
	}
	return &appServer{
		studio:      sub,
		resDir:      resourcesDir,
		userDir:     userDataDir,
		uploadDir:   filepath.Join(userDataDir, "uploads"),
		exportDir:   filepath.Join(userDataDir, "exports"),
		projectDir:  filepath.Join(userDataDir, "projects"),
		renderCache: map[string]string{},
		windows:     map[*mygo.Window]struct{}{},
	}
}

func (s *appServer) init() error {
	for _, d := range []string{s.uploadDir, s.exportDir, s.projectDir} {
		if err := os.MkdirAll(d, 0o755); err != nil {
			return err
		}
	}
	tpl, err := loadTemplates(filepath.Join(s.resDir, "templates.json"))
	if err != nil {
		// mygo's build-time client generation runs the binary from a temp
		// directory without app resources; keep the app usable there and let
		// the MCP server report a clear error instead.
		log.Printf("templates bundle unavailable at startup: %v", err)
	} else {
		s.tpl = tpl
	}
	return nil
}

func (s *appServer) setMainWindow(w *mygo.Window) {
	s.mainMu.Lock()
	s.mainWin = w
	s.mainMu.Unlock()
}

func (s *appServer) getMainWindow() *mygo.Window {
	s.mainMu.RLock()
	defer s.mainMu.RUnlock()
	return s.mainWin
}

func debugf(format string, args ...any) {
	if os.Getenv("ORBIT_DEBUG") == "" {
		return
	}
	f, err := os.OpenFile(os.Getenv("ORBIT_DEBUG"), os.O_CREATE|os.O_APPEND|os.O_WRONLY, 0o644)
	if err != nil {
		return
	}
	defer f.Close()
	fmt.Fprintf(f, "%s %s\n", time.Now().Format("15:04:05.000"), fmt.Sprintf(format, args...))
}

func (s *appServer) trackWindow(w *mygo.Window) {
	s.windowsMu.Lock()
	s.windows[w] = struct{}{}
	s.windowsMu.Unlock()
}

func (s *appServer) untrackWindow(w *mygo.Window) {
	s.windowsMu.Lock()
	delete(s.windows, w)
	s.windowsMu.Unlock()
}

func (s *appServer) shutdown() {
	s.closeRenderWindows()
	if s.mcp != nil {
		s.mcp.stop()
		s.mcp = nil
	}
}

func (s *appServer) closeRenderWindows() {
	s.windowsMu.Lock()
	ws := make([]*mygo.Window, 0, len(s.windows))
	for w := range s.windows {
		ws = append(ws, w)
	}
	s.windowsMu.Unlock()
	for _, w := range ws {
		w.Destroy()
	}
}

func writeJSON(w http.ResponseWriter, status int, data any) {
	body, err := json.Marshal(data)
	if err != nil {
		http.Error(w, `{"error":"Internal Server Error"}`, http.StatusInternalServerError)
		return
	}
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.Header().Set("Cache-Control", "no-store")
	w.WriteHeader(status)
	w.Write(body)
}

func writeError(w http.ResponseWriter, status int, msg string) {
	writeJSON(w, status, map[string]string{"error": msg})
}

func (s *appServer) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	p := r.URL.Path
	switch {
	case p == "/api/gallery":
		s.handleGallery(w, r)
	case p == "/api/fonts":
		s.handleFonts(w, r)
	case p == "/api/assets":
		s.handleAssets(w, r)
	case p == "/api/upload":
		s.handleUpload(w, r)
	case p == "/api/render":
		s.handleRender(w, r)
	case strings.HasPrefix(p, "/__render/"):
		s.handleRenderPage(w, r)
	case strings.HasPrefix(p, "/assets/uploads/"):
		if r.Method != http.MethodGet && r.Method != http.MethodHead {
			http.Error(w, "Method Not Allowed", http.StatusMethodNotAllowed)
			return
		}
		s.serveOSFile(w, r, s.uploadDir, strings.TrimPrefix(p, "/assets/uploads/"), false)
	case strings.HasPrefix(p, "/assets/"):
		if r.Method != http.MethodGet && r.Method != http.MethodHead {
			http.Error(w, "Method Not Allowed", http.StatusMethodNotAllowed)
			return
		}
		s.serveOSFile(w, r, filepath.Join(s.resDir, "assets"), strings.TrimPrefix(p, "/assets/"), false)
	case strings.HasPrefix(p, "/output/exports/"):
		if r.Method != http.MethodGet && r.Method != http.MethodHead {
			http.Error(w, "Method Not Allowed", http.StatusMethodNotAllowed)
			return
		}
		s.serveOSFile(w, r, s.exportDir, strings.TrimPrefix(p, "/output/exports/"), false)
	case strings.HasPrefix(p, "/output/"):
		if r.Method != http.MethodGet && r.Method != http.MethodHead {
			http.Error(w, "Method Not Allowed", http.StatusMethodNotAllowed)
			return
		}
		s.serveOSFile(w, r, filepath.Join(s.resDir, "output"), strings.TrimPrefix(p, "/output/"), false)
	default:
		if r.Method != http.MethodGet && r.Method != http.MethodHead {
			http.Error(w, "Method Not Allowed", http.StatusMethodNotAllowed)
			return
		}
		s.serveStudio(w, r)
	}
}

func (s *appServer) serveStudio(w http.ResponseWriter, r *http.Request) {
	name := strings.TrimPrefix(r.URL.Path, "/")
	if name == "" {
		name = "index.html"
	}
	clean, ok := safeRel(name)
	if !ok {
		http.Error(w, "Forbidden", http.StatusForbidden)
		return
	}
	data, err := fs.ReadFile(s.studio, clean)
	if err != nil && !strings.Contains(path.Base(clean), ".") {
		clean = "index.html"
		data, err = fs.ReadFile(s.studio, clean)
	}
	if err != nil {
		http.Error(w, "Not Found", http.StatusNotFound)
		return
	}
	serveBytes(w, r, clean, data, false)
}

func safeRel(p string) (string, bool) {
	p = strings.TrimPrefix(p, "/")
	clean := path.Clean(p)
	if clean == "." || clean == ".." || strings.HasPrefix(clean, "../") || !fs.ValidPath(clean) {
		return "", false
	}
	return clean, true
}

func serveBytes(w http.ResponseWriter, r *http.Request, name string, data []byte, cacheFont bool) {
	ext := strings.ToLower(path.Ext(name))
	ct := mimeTypes[ext]
	if ct == "" {
		ct = mime.TypeByExtension(ext)
	}
	if ct == "" {
		ct = http.DetectContentType(data)
	}
	w.Header().Set("Content-Type", ct)
	if cacheFont && (ext == ".ttf" || ext == ".woff2" || ext == ".otf") {
		w.Header().Set("Cache-Control", "public, max-age=86400")
	} else {
		w.Header().Set("Cache-Control", "no-cache")
	}
	http.ServeContent(w, r, name, time.Time{}, bytes.NewReader(data))
}

func (s *appServer) serveOSFile(w http.ResponseWriter, r *http.Request, baseDir, rel string, cacheFont bool) {
	clean, ok := safeRel(rel)
	if !ok {
		http.Error(w, "Forbidden", http.StatusForbidden)
		return
	}
	full := filepath.Join(baseDir, filepath.FromSlash(clean))
	st, err := os.Stat(full)
	if err != nil || st.IsDir() {
		http.Error(w, "Not Found", http.StatusNotFound)
		return
	}
	data, err := os.ReadFile(full)
	if err != nil {
		http.Error(w, "Internal Server Error", http.StatusInternalServerError)
		return
	}
	serveBytes(w, r, clean, data, cacheFont)
}

func isImageName(name string) bool {
	switch strings.ToLower(filepath.Ext(name)) {
	case ".png", ".jpg", ".jpeg", ".webp":
		return true
	}
	return false
}

func (s *appServer) listGallery() []artwork {
	items := []artwork{}

	if entries, err := os.ReadDir(s.exportDir); err == nil {
		for _, e := range entries {
			if e.IsDir() || !isImageName(e.Name()) {
				continue
			}
			full := filepath.Join(s.exportDir, e.Name())
			st, err := os.Stat(full)
			if err != nil {
				continue
			}
			f := e.Name()
			items = append(items, artwork{
				ID:         "exports/" + f,
				Filename:   f,
				URL:        "/output/exports/" + pathEscapeSegment(f),
				Title:      strings.TrimSuffix(f, filepath.Ext(f)),
				Group:      "我的导出",
				TemplateID: nil,
				SizeKB:     int64(math.Round(float64(st.Size()) / 1024)),
				Mtime:      float64(st.ModTime().UnixNano()) / 1e6,
				IsExport:   true,
			})
		}
	}

	outDir := filepath.Join(s.resDir, "output")
	if entries, err := os.ReadDir(outDir); err == nil {
		for _, e := range entries {
			if e.IsDir() || !isImageName(e.Name()) {
				continue
			}
			full := filepath.Join(outDir, e.Name())
			st, err := os.Stat(full)
			if err != nil {
				continue
			}
			f := e.Name()
			meta, ok := galleryMetaMap[f]
			if !ok {
				meta = galleryMeta{Title: strings.TrimSuffix(f, filepath.Ext(f)), Group: "其他生成"}
			}
			items = append(items, artwork{
				ID:         f,
				Filename:   f,
				URL:        "/output/" + pathEscapeSegment(f),
				Title:      meta.Title,
				Group:      meta.Group,
				TemplateID: meta.TemplateID,
				SizeKB:     int64(math.Round(float64(st.Size()) / 1024)),
				Mtime:      float64(st.ModTime().UnixNano()) / 1e6,
				IsExport:   false,
			})
		}
	}

	rank := func(g string) int {
		if r, ok := groupRank[g]; ok {
			return r
		}
		return 99
	}
	sort.SliceStable(items, func(i, j int) bool {
		a, b := items[i], items[j]
		ra, rb := rank(a.Group), rank(b.Group)
		if ra != rb {
			return ra < rb
		}
		if a.IsExport && b.IsExport {
			return a.Mtime > b.Mtime
		}
		return a.Filename < b.Filename
	})
	return items
}

// pathEscapeSegment percent-encodes a URL path segment like encodeURIComponent
// does for the file names this app produces.
func pathEscapeSegment(s string) string {
	var b strings.Builder
	for i := 0; i < len(s); i++ {
		c := s[i]
		if (c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z') || (c >= '0' && c <= '9') ||
			c == '-' || c == '_' || c == '.' || c == '~' {
			b.WriteByte(c)
		} else {
			fmt.Fprintf(&b, "%%%02X", c)
		}
	}
	return b.String()
}

func (s *appServer) listAssets() []assetItem {
	items := []assetItem{}
	type upFile struct {
		name  string
		mtime int64
	}
	ups := []upFile{}
	if entries, err := os.ReadDir(s.uploadDir); err == nil {
		for _, e := range entries {
			if e.IsDir() || !isImageName(e.Name()) {
				continue
			}
			st, err := os.Stat(filepath.Join(s.uploadDir, e.Name()))
			if err != nil {
				continue
			}
			ups = append(ups, upFile{e.Name(), st.ModTime().UnixNano()})
		}
	}
	sort.SliceStable(ups, func(i, j int) bool { return ups[i].mtime > ups[j].mtime })
	leadingNum := regexp.MustCompile(`^\d+-`)
	for _, u := range ups {
		items = append(items, assetItem{
			Name:     u.name,
			Label:    leadingNum.ReplaceAllString(u.name, ""),
			URL:      "/assets/uploads/" + pathEscapeSegment(u.name),
			Uploaded: true,
		})
	}

	assetsDir := filepath.Join(s.resDir, "assets")
	if entries, err := os.ReadDir(assetsDir); err == nil {
		for _, e := range entries {
			if e.IsDir() || !isImageName(e.Name()) {
				continue
			}
			f := e.Name()
			label := builtinAssetNames[f]
			if label == "" {
				label = f
			}
			items = append(items, assetItem{
				Name:     f,
				Label:    label,
				URL:      "/assets/" + pathEscapeSegment(f),
				Uploaded: false,
			})
		}
	}
	return items
}

func (s *appServer) handleGallery(w http.ResponseWriter, r *http.Request) {
	switch r.Method {
	case http.MethodGet:
		writeJSON(w, 200, map[string]any{"items": s.listGallery()})
	case http.MethodDelete:
		id := r.URL.Query().Get("id")
		if !strings.HasPrefix(id, "exports/") {
			writeError(w, 400, "仅支持删除自己导出的图片")
			return
		}
		rel := strings.TrimPrefix(id, "exports/")
		clean, ok := safeRel(rel)
		if !ok || strings.Contains(rel, "/") {
			writeError(w, 400, "Invalid id")
			return
		}
		target := filepath.Join(s.exportDir, clean)
		if err := os.Remove(target); err != nil && !errors.Is(err, os.ErrNotExist) {
			writeError(w, 500, err.Error())
			return
		}
		writeJSON(w, 200, map[string]any{"ok": true})
	default:
		writeError(w, 405, "Method Not Allowed")
	}
}

func (s *appServer) handleAssets(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet {
		writeError(w, 405, "Method Not Allowed")
		return
	}
	writeJSON(w, 200, map[string]any{"items": s.listAssets()})
}

func (s *appServer) handleFonts(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet {
		writeError(w, 405, "Method Not Allowed")
		return
	}
	items, err := listFonts()
	if err != nil {
		writeJSON(w, 200, map[string]any{"items": []fontItem{}, "unavailable": true})
		return
	}
	writeJSON(w, 200, map[string]any{"items": items})
}

func listFonts() ([]fontItem, error) {
	out, err := exec.Command("fc-list", "--format", "%{family[0]}\t%{family}\t%{lang}\n").Output()
	if err != nil {
		return nil, err
	}
	items := []fontItem{}
	index := map[string]int{}
	for _, line := range strings.Split(string(out), "\n") {
		parts := strings.Split(line, "\t")
		if len(parts) < 3 || parts[0] == "" || parts[1] == "" {
			continue
		}
		family, names, langs := parts[0], parts[1], parts[2]
		label := ""
		for _, n := range strings.Split(names, ",") {
			if strings.IndexFunc(n, func(r rune) bool { return unicode.Is(unicode.Han, r) }) >= 0 {
				label = n
				break
			}
		}
		idx, ok := index[family]
		if !ok {
			idx = len(items)
			index[family] = idx
			items = append(items, fontItem{Family: family, Label: family})
		}
		if label != "" {
			items[idx].Label = label
		}
		if label != "" || hasZhLang(langs) {
			items[idx].Chinese = true
		}
	}
	return items, nil
}

var zhLangRe = regexp.MustCompile(`(^|\|)zh(-|\||$)`)

func hasZhLang(langs string) bool { return zhLangRe.MatchString(langs) }

func (s *appServer) handleUpload(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		writeError(w, 405, "Method Not Allowed")
		return
	}
	r.Body = http.MaxBytesReader(w, r.Body, 30*1024*1024)
	var payload struct {
		Filename string `json:"filename"`
		DataURL  string `json:"dataUrl"`
	}
	if err := json.NewDecoder(r.Body).Decode(&payload); err != nil {
		writeError(w, 400, "Invalid payload")
		return
	}
	if payload.DataURL == "" {
		writeError(w, 400, "Invalid image payload")
		return
	}
	m := uploadDataRe.FindStringSubmatch(payload.DataURL)
	if m == nil {
		writeError(w, 400, "仅支持 PNG / JPG / WEBP 图片")
		return
	}
	ext := strings.ToLower(m[1])
	if ext == "jpeg" {
		ext = "jpg"
	}
	data, err := base64.StdEncoding.DecodeString(m[2])
	if err != nil {
		writeError(w, 400, "Invalid image payload")
		return
	}
	baseName := stripExtension(payload.Filename)
	if baseName == "" {
		baseName = "screenshot"
	}
	baseName = sanitizeName(baseName, 40)
	if baseName == "" {
		baseName = "img"
	}
	now := time.Now().UnixMilli()
	finalName := fmt.Sprintf("%d-%s.%s", now, baseName, ext)
	for i := 1; ; i++ {
		if _, err := os.Stat(filepath.Join(s.uploadDir, finalName)); errors.Is(err, os.ErrNotExist) {
			break
		}
		finalName = fmt.Sprintf("%d-%d-%s.%s", now, i, baseName, ext)
	}
	if err := os.WriteFile(filepath.Join(s.uploadDir, finalName), data, 0o644); err != nil {
		writeError(w, 500, err.Error())
		return
	}
	writeJSON(w, 200, map[string]any{
		"ok": true,
		"item": assetItem{
			Name:     finalName,
			Label:    baseName + "." + ext,
			URL:      "/assets/uploads/" + pathEscapeSegment(finalName),
			Uploaded: true,
		},
	})
}

var uploadDataRe = regexp.MustCompile(`(?s)^data:image/(png|jpeg|jpg|webp);base64,(.+)$`)

func stripExtension(name string) string {
	dot := strings.LastIndex(name, ".")
	if dot > 0 {
		return name[:dot]
	}
	if dot == 0 {
		return ""
	}
	return name
}

// sanitizeName replaces everything outside [a-zA-Z0-9\u4e00-\u9fa5_-] with '_'
// and truncates to max runes, matching the original server.mjs.
func sanitizeName(name string, max int) string {
	var b strings.Builder
	count := 0
	for _, r := range name {
		if count >= max {
			break
		}
		allowed := (r >= 'a' && r <= 'z') || (r >= 'A' && r <= 'Z') || (r >= '0' && r <= '9') ||
			(r >= 0x4e00 && r <= 0x9fa5) || r == '_' || r == '-'
		if allowed {
			b.WriteRune(r)
		} else {
			b.WriteByte('_')
		}
		count++
	}
	return b.String()
}

func (s *appServer) handleRenderPage(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet {
		http.Error(w, "Method Not Allowed", http.StatusMethodNotAllowed)
		return
	}
	id := strings.TrimPrefix(r.URL.Path, "/__render/")
	id = strings.TrimSuffix(id, ".html")
	if strings.Contains(id, "/") {
		http.Error(w, "Not Found", http.StatusNotFound)
		return
	}
	s.renderCacheMu.Lock()
	html, ok := s.renderCache[id]
	s.renderCacheMu.Unlock()
	if !ok {
		http.Error(w, "Render target expired", http.StatusNotFound)
		return
	}
	w.Header().Set("Content-Type", "text/html; charset=utf-8")
	w.Header().Set("Cache-Control", "no-store")
	io.WriteString(w, html)
}

func (s *appServer) handleRender(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		writeError(w, 405, "Method Not Allowed")
		return
	}
	r.Body = http.MaxBytesReader(w, r.Body, 64*1024*1024)
	var payload struct {
		HTML     string `json:"html"`
		Filename string `json:"filename"`
	}
	if err := json.NewDecoder(r.Body).Decode(&payload); err != nil {
		writeError(w, 400, "Invalid payload")
		return
	}
	if payload.HTML == "" {
		writeError(w, 400, "Missing html")
		return
	}

	base := payload.Filename
	if base == "" {
		base = "orbit-card"
	}
	base = strings.TrimSuffix(base, ".png")
	base = strings.TrimSuffix(base, ".PNG")
	base = sanitizeName(base, 50)
	if base == "" {
		base = "orbit-card"
	}
	stamp := time.Now().UTC().Format("20060102150405")
	outName := base + "-" + stamp + ".png"
	outPath := filepath.Join(s.exportDir, outName)

	start := time.Now()
	pngData, err := s.renderPNG(payload.HTML)
	if err != nil {
		debugf("render failed after %s: %v", time.Since(start), err)
		writeError(w, 500, "导出失败："+err.Error())
		return
	}
	if err := os.WriteFile(outPath, pngData, 0o644); err != nil {
		debugf("write failed: %v", err)
		writeError(w, 500, err.Error())
		return
	}
	st, _ := os.Stat(outPath)
	size := int64(0)
	if st != nil {
		size = int64(math.Round(float64(st.Size()) / 1024))
	}
	debugf("render %s ok: %d bytes in %s", outName, len(pngData), time.Since(start))
	writeJSON(w, 200, map[string]any{
		"ok":       true,
		"filename": outName,
		"url":      "/output/exports/" + pathEscapeSegment(outName),
		"sizeKB":   size,
	})
}

func randomHex(n int) string {
	b := make([]byte, n)
	if _, err := rand.Read(b); err != nil {
		return fmt.Sprintf("%x", time.Now().UnixNano())
	}
	return hex.EncodeToString(b)
}

const waitRenderScript = `(async () => {
  await document.fonts.ready;
  const imgs = Array.from(document.images || []);
  await Promise.all(imgs.map(img => img.complete ? Promise.resolve() : new Promise(r => { img.onload = r; img.onerror = r; })));
  await new Promise(r => setTimeout(r, 150));
  const broken = imgs.filter(i => !i.complete || i.naturalWidth === 0).length;
  return 'fonts=' + document.fonts.status + ' images=' + imgs.length + ' broken=' + broken + ' size=' + window.innerWidth + 'x' + window.innerHeight + ' dpr=' + window.devicePixelRatio;
})()`

type renderCapture struct {
	PNG  []byte
	Diag *diagReport
}

func (s *appServer) renderPNG(html string) ([]byte, error) {
	res, err := s.captureHTML(html, false)
	if err != nil {
		return nil, err
	}
	return res.PNG, nil
}

func (s *appServer) captureHTML(html string, withDiag bool) (*renderCapture, error) {
	s.renderMu.Lock()
	defer s.renderMu.Unlock()

	id := randomHex(8)
	s.renderCacheMu.Lock()
	s.renderCache[id] = html
	s.renderCacheMu.Unlock()
	defer func() {
		s.renderCacheMu.Lock()
		delete(s.renderCache, id)
		s.renderCacheMu.Unlock()
	}()

	win := mygo.NewWindow(mygo.WindowOptions{
		Title:           "Orbit Render",
		URL:             "/__render/" + id + ".html",
		Width:           renderWidth,
		Height:          renderHeight,
		UseContentSize:  true,
		Hidden:          true,
		BackgroundColor: "#ffffff",
		Page:            mygo.PageOptions{DevTools: mygo.DevToolsDisabled},
	})
	if win == nil {
		return nil, errors.New("无法创建渲染窗口")
	}
	s.trackWindow(win)
	defer func() {
		s.untrackWindow(win)
		win.Destroy()
	}()

	loaded := make(chan struct{}, 2)
	off := win.Page().OnDidFinishLoad(func() {
		select {
		case loaded <- struct{}{}:
		default:
		}
	})
	defer off()

	select {
	case <-loaded:
	case <-time.After(20 * time.Second):
		return nil, errors.New("页面加载超时")
	}

	// Wait until fonts and images are ready and paint has settled.
	var evalErr error
	for attempt := 0; attempt < 3; attempt++ {
		done := make(chan struct{})
		go func() {
			defer close(done)
			v, err := win.Page().Eval(waitRenderScript)
			if err != nil {
				evalErr = err
				debugf("wait eval attempt %d err: %v", attempt, err)
				return
			}
			evalErr = nil
			debugf("wait eval: %v", v)
		}()
		select {
		case <-done:
		case <-time.After(15 * time.Second):
			debugf("wait eval attempt %d timed out", attempt)
		}
		if evalErr == nil {
			break
		}
		time.Sleep(200 * time.Millisecond)
	}

	var diag *diagReport
	if withDiag {
		diag = s.measureRenderWindow(win)
	}

	type capRes struct {
		data []byte
		err  error
	}
	ch := make(chan capRes, 1)
	go func() {
		b, err := win.CapturePage()
		ch <- capRes{b, err}
	}()
	var res capRes
	select {
	case res = <-ch:
	case <-time.After(30 * time.Second):
		win.Destroy()
		return nil, errors.New("截图超时")
	}
	if res.err != nil {
		return nil, res.err
	}
	if len(res.data) == 0 {
		return nil, errors.New("截图为空")
	}
	debugf("captured %d bytes", len(res.data))
	pngData, err := normalizePNG(res.data)
	if err != nil {
		return nil, err
	}
	return &renderCapture{PNG: pngData, Diag: diag}, nil
}

func (s *appServer) measureRenderWindow(win *mygo.Window) *diagReport {
	diag := &diagReport{OK: false, Issues: []diagIssue{}}
	done := make(chan struct{})
	go func() {
		defer close(done)
		v, err := win.Page().Eval(diagScript)
		if err != nil {
			diag.Issues = append(diag.Issues, diagIssue{Severity: "warning", Type: "diagnostics_failed", Message: "渲染诊断脚本执行失败: " + err.Error()})
			debugf("diag eval err: %v", err)
			return
		}
		data, err := json.Marshal(v)
		if err != nil {
			return
		}
		var parsed diagReport
		if err := json.Unmarshal(data, &parsed); err != nil {
			debugf("diag decode err: %v", err)
			return
		}
		if parsed.Issues == nil {
			parsed.Issues = []diagIssue{}
		}
		*diag = parsed
	}()
	select {
	case <-done:
	case <-time.After(15 * time.Second):
		diag.Issues = append(diag.Issues, diagIssue{Severity: "warning", Type: "diagnostics_timeout", Message: "渲染诊断超时"})
	}
	return diag
}

func normalizePNG(data []byte) ([]byte, error) {
	cfg, err := png.DecodeConfig(bytes.NewReader(data))
	if err == nil && cfg.Width == renderWidth && cfg.Height == renderHeight {
		return data, nil
	}
	src, _, err := image.Decode(bytes.NewReader(data))
	if err != nil {
		return nil, fmt.Errorf("无法解码截图: %w", err)
	}
	dst := image.NewRGBA(image.Rect(0, 0, renderWidth, renderHeight))
	xdraw.CatmullRom.Scale(dst, dst.Bounds(), src, src.Bounds(), xdraw.Src, nil)
	var buf bytes.Buffer
	enc := png.Encoder{CompressionLevel: png.DefaultCompression}
	if err := enc.Encode(&buf, dst); err != nil {
		return nil, err
	}
	return buf.Bytes(), nil
}
