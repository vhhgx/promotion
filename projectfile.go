package main

import (
	"archive/zip"
	"bytes"
	"encoding/json"
	"errors"
	"fmt"
	"net/url"
	"os"
	"path/filepath"
	"regexp"
	"sort"
	"strings"
	"time"
	"unicode"
)

const (
	orbitFormat          = "orbit-project"
	orbitFormatVersion   = 1
	orbitProjectEntry    = "project.json"
	orbitManifestEntry   = "manifest.json"
	orbitFileExtension   = ".orbit"
	orbitAssetPathPrefix = "assets/"
)

type orbitAssetRecord struct {
	Path    string `json:"path"`
	Source  string `json:"source"`
	Kind    string `json:"kind"`
	Name    string `json:"name"`
	Bytes   int    `json:"bytes,omitempty"`
	Bundled bool   `json:"bundled"`
}

type orbitManifest struct {
	Format        string             `json:"format"`
	FormatVersion int                `json:"formatVersion"`
	App           string             `json:"app"`
	AppVersion    string             `json:"appVersion"`
	ExportedAt    string             `json:"exportedAt"`
	Title         string             `json:"title"`
	SlideCount    int                `json:"slideCount"`
	Assets        []orbitAssetRecord `json:"assets"`
	BuiltinAssets []orbitAssetRecord `json:"builtinAssets"`
}

var assetURLRe = regexp.MustCompile(`/assets/(?:uploads/)?[\p{L}\p{N}%._~\-]+`)

// collectAssetRefs walks every string in a project (elements, nested children,
// stash, CSS background values) and collects referenced /assets/ URLs.
func collectAssetRefs(value any) (uploads, builtin []string) {
	up := map[string]bool{}
	bi := map[string]bool{}
	var walk func(v any)
	walk = func(v any) {
		switch x := v.(type) {
		case string:
			for _, m := range assetURLRe.FindAllString(x, -1) {
				if strings.HasPrefix(m, "/assets/uploads/") {
					up[m] = true
				} else {
					bi[m] = true
				}
			}
		case map[string]any:
			for _, item := range x {
				walk(item)
			}
		case []any:
			for _, item := range x {
				walk(item)
			}
		case []map[string]any:
			for _, item := range x {
				walk(item)
			}
		case []string:
			for _, item := range x {
				walk(item)
			}
		}
	}
	walk(value)
	for k := range up {
		uploads = append(uploads, k)
	}
	for k := range bi {
		builtin = append(builtin, k)
	}
	sort.Strings(uploads)
	sort.Strings(builtin)
	return uploads, builtin
}

func orbitSafeName(raw string) string {
	var b strings.Builder
	for _, r := range raw {
		if unicode.IsLetter(r) || unicode.IsDigit(r) || r == '.' || r == '_' || r == '-' || r == '~' {
			b.WriteRune(r)
		} else {
			b.WriteByte('_')
		}
	}
	name := strings.TrimLeft(b.String(), ".")
	name = strings.TrimLeft(name, ".")
	if name == "" {
		name = "asset"
	}
	return name
}

func orbitAssetBaseName(rawURL string) string {
	raw := rawURL
	if i := strings.Index(raw, "?"); i >= 0 {
		raw = raw[:i]
	}
	if i := strings.Index(raw, "#"); i >= 0 {
		raw = raw[:i]
	}
	if strings.HasPrefix(raw, "/assets/uploads/") {
		raw = strings.TrimPrefix(raw, "/assets/uploads/")
	} else if strings.HasPrefix(raw, "/assets/") {
		raw = strings.TrimPrefix(raw, "/assets/")
	}
	decoded := raw
	if u, err := url.PathUnescape(raw); err == nil {
		decoded = u
	}
	if i := strings.LastIndexAny(decoded, `/\`); i >= 0 {
		decoded = decoded[i+1:]
	}
	name := orbitSafeName(decoded)
	if len(name) > 100 {
		ext := ""
		if dot := strings.LastIndex(name, "."); dot > 0 && len(name)-dot <= 12 {
			ext = name[dot:]
		}
		name = name[:100-len(ext)] + ext
	}
	return name
}

func orbitShortHash(s string) string {
	var hash uint32 = 0x811c9dc5
	for i := 0; i < len(s); i++ {
		hash ^= uint32(s[i])
		hash *= 0x01000193
	}
	return fmt.Sprintf("%08x", hash)
}

func orbitUploadSourceName(rawURL string) (string, error) {
	raw := rawURL
	if i := strings.Index(raw, "?"); i >= 0 {
		raw = raw[:i]
	}
	if i := strings.Index(raw, "#"); i >= 0 {
		raw = raw[:i]
	}
	raw = strings.TrimPrefix(raw, "/assets/uploads/")
	decoded, err := url.PathUnescape(raw)
	if err != nil {
		return "", fmt.Errorf("素材路径无法解码: %s", rawURL)
	}
	decoded = strings.ReplaceAll(decoded, `\`, "/")
	if decoded == "" || strings.Contains(decoded, "/") || decoded == "." || decoded == ".." {
		return "", fmt.Errorf("不安全的素材路径: %s", rawURL)
	}
	return decoded, nil
}

// draftToProject turns a draft session's slides into a full editable Project.
func (m *mcpServer) draftToProject(d *draftSession, activeIndex int) (map[string]any, []any, string, error) {
	if len(d.Slides) == 0 {
		return nil, nil, "", fmt.Errorf("草稿 %s 没有幻灯片", d.ID)
	}
	slides, err := deepCloneSlides(d.Slides)
	if err != nil {
		return nil, nil, "", err
	}
	slidesAny := make([]any, 0, len(slides))
	for i, slide := range slides {
		if slide == nil {
			return nil, nil, "", fmt.Errorf("草稿第 %d 页为空", i+1)
		}
		els, ok := slide["elements"]
		if !ok {
			return nil, nil, "", fmt.Errorf("草稿第 %d 页缺少 elements", i+1)
		}
		if _, ok := els.([]any); !ok {
			return nil, nil, "", fmt.Errorf("草稿第 %d 页 elements 格式无效", i+1)
		}
		if name, _ := slide["name"].(string); strings.TrimSpace(name) == "" {
			slide["name"] = fmt.Sprintf("第 %d 页", i+1)
		}
		if _, ok := slide["templateId"].(string); !ok {
			slide["templateId"] = d.TemplateID
		}
		if _, ok := slide["background"].(string); !ok {
			slide["background"] = "#ffffff"
		}
		if _, ok := slide["showGrid"].(bool); !ok {
			slide["showGrid"] = false
		}
		slidesAny = append(slidesAny, slide)
	}
	title := ""
	if t := m.app.tpl.get(d.TemplateID); t != nil {
		title = t.Name
	}
	if title == "" {
		if name, ok := slides[0]["name"].(string); ok && strings.TrimSpace(name) != "" {
			title = name
		}
	}
	if title == "" {
		title = d.ID
	}
	activeIndex = max(0, min(activeIndex, len(slides)-1))
	project := map[string]any{
		"formatVersion": orbitFormatVersion,
		"title":         title,
		"activeIndex":   activeIndex,
		"slides":        slidesAny,
	}
	return project, slidesAny, title, nil
}

// buildDraftOrbit packages a draft into a self-contained .orbit archive. User
// uploads referenced from /assets/uploads/ are embedded under assets/; builtin
// app assets stay as paths and are listed separately in manifest.json.
func (m *mcpServer) buildDraftOrbit(d *draftSession, activeIndex int) ([]byte, *orbitManifest, map[string]any, error) {
	project, slides, title, err := m.draftToProject(d, activeIndex)
	if err != nil {
		return nil, nil, nil, err
	}
	uploads, builtin := collectAssetRefs(project)
	used := map[string]bool{orbitProjectEntry: true, orbitManifestEntry: true}
	entries := make([]orbitAssetRecord, 0, len(uploads))
	builtinEntries := make([]orbitAssetRecord, 0, len(builtin))
	files := map[string][]byte{}
	missing := []string{}
	for _, source := range uploads {
		fileName, err := orbitUploadSourceName(source)
		if err != nil {
			return nil, nil, nil, err
		}
		full := filepath.Join(m.app.uploadDir, fileName)
		data, err := os.ReadFile(full)
		if err != nil {
			if errors.Is(err, os.ErrNotExist) {
				missing = append(missing, source)
				continue
			}
			return nil, nil, nil, fmt.Errorf("读取素材失败 %s: %w", source, err)
		}
		base := orbitAssetBaseName(source)
		archivePath := orbitAssetPathPrefix + base
		if used[archivePath] {
			archivePath = orbitAssetPathPrefix + orbitShortHash(source) + "-" + base
		}
		for i := 2; used[archivePath]; i++ {
			archivePath = orbitAssetPathPrefix + orbitShortHash(source) + fmt.Sprintf("-%d-%s", i, base)
		}
		used[archivePath] = true
		files[archivePath] = data
		entries = append(entries, orbitAssetRecord{
			Path:    archivePath,
			Source:  source,
			Kind:    "upload",
			Name:    base,
			Bytes:   len(data),
			Bundled: true,
		})
	}
	if len(missing) > 0 {
		return nil, nil, nil, fmt.Errorf("草稿引用的素材文件不存在: %s（未修改原草稿；请补齐 uploads 文件或重新 fill_template）", strings.Join(missing, ", "))
	}
	for _, source := range builtin {
		builtinEntries = append(builtinEntries, orbitAssetRecord{
			Source:  source,
			Kind:    "builtin",
			Name:    orbitAssetBaseName(source),
			Bundled: false,
		})
	}
	manifest := &orbitManifest{
		Format:        orbitFormat,
		FormatVersion: orbitFormatVersion,
		App:           "Orbit Studio",
		AppVersion:    appVersion,
		ExportedAt:    time.Now().Format(time.RFC3339),
		Title:         title,
		SlideCount:    len(slides),
		Assets:        entries,
		BuiltinAssets: builtinEntries,
	}
	projectBytes, err := json.MarshalIndent(project, "", "  ")
	if err != nil {
		return nil, nil, nil, err
	}
	manifestBytes, err := json.MarshalIndent(manifest, "", "  ")
	if err != nil {
		return nil, nil, nil, err
	}
	files[orbitProjectEntry] = projectBytes
	files[orbitManifestEntry] = manifestBytes
	names := make([]string, 0, len(files))
	for name := range files {
		names = append(names, name)
	}
	sort.Strings(names)
	var buf bytes.Buffer
	zw := zip.NewWriter(&buf)
	for _, name := range names {
		hdr := &zip.FileHeader{Name: name, Method: zip.Deflate}
		hdr.SetModTime(time.Now())
		w, err := zw.CreateHeader(hdr)
		if err != nil {
			return nil, nil, nil, err
		}
		if _, err := w.Write(files[name]); err != nil {
			return nil, nil, nil, err
		}
	}
	if err := zw.Close(); err != nil {
		return nil, nil, nil, err
	}
	return buf.Bytes(), manifest, project, nil
}

func writeOrbitFileAtomic(target string, data []byte) error {
	if err := os.MkdirAll(filepath.Dir(target), 0o755); err != nil {
		return err
	}
	tmp := target + ".tmp-" + randomHex(4)
	if err := os.WriteFile(tmp, data, 0o644); err != nil {
		return err
	}
	if err := os.Rename(tmp, target); err != nil {
		_ = os.Remove(tmp)
		return err
	}
	return nil
}

// resolveAllowedOrbitPath validates outputPath for export_project. Only the
// Orbit Studio user data directory and ~/Downloads (including subfolders) are
// writable; traversal and other directories are rejected.
func resolveAllowedOrbitPath(raw, userDir string) (string, error) {
	p := strings.TrimSpace(raw)
	if p == "" {
		return "", errors.New("outputPath 为空")
	}
	if strings.HasPrefix(p, "~/") {
		home, err := os.UserHomeDir()
		if err != nil {
			return "", err
		}
		p = filepath.Join(home, p[2:])
	}
	if !filepath.IsAbs(p) {
		return "", errors.New("outputPath 需为绝对路径或以 ~/ 开头")
	}
	p = filepath.Clean(p)
	home, _ := os.UserHomeDir()
	roots := []string{filepath.Clean(userDir)}
	if home != "" {
		roots = append(roots, filepath.Join(home, "Downloads"))
	}
	allowed := false
	for _, root := range roots {
		rel, err := filepath.Rel(root, p)
		if err != nil || filepath.IsAbs(rel) {
			continue
		}
		if rel == ".." || strings.HasPrefix(rel, ".."+string(filepath.Separator)) {
			continue
		}
		allowed = true
		break
	}
	if !allowed {
		return "", fmt.Errorf("outputPath 只能写入 Orbit Studio 用户数据目录或 ~/Downloads 下: %s", raw)
	}
	ext := filepath.Ext(p)
	if ext == "" {
		p += orbitFileExtension
	} else if !strings.EqualFold(ext, orbitFileExtension) {
		return "", fmt.Errorf("outputPath 扩展名需为 %s: %s", orbitFileExtension, raw)
	}
	return p, nil
}

func orbitSessionFileName(sessionID string) string {
	base := sanitizeName(sessionID, 80)
	if base == "" {
		base = "draft-" + randomHex(4)
	}
	return base + orbitFileExtension
}
