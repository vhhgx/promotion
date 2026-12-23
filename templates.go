package main

import (
	"crypto/sha1"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"os"
	"sort"
	"strings"
)

type RangeConstraint struct {
	Default float64 `json:"default"`
	Min     float64 `json:"min"`
	Max     float64 `json:"max"`
}

type AlignConstraint struct {
	Default string   `json:"default"`
	Options []string `json:"options"`
}

type ColorConstraint struct {
	Default string `json:"default"`
}

type SlotConstraints struct {
	MaxChars       int             `json:"maxChars,omitempty"`
	MaxLines       int             `json:"maxLines,omitempty"`
	FontSize       *RangeConstraint `json:"fontSize,omitempty"`
	FontWeight     *RangeConstraint `json:"fontWeight,omitempty"`
	LineHeight     *RangeConstraint `json:"lineHeight,omitempty"`
	LetterSpacing  *RangeConstraint `json:"letterSpacing,omitempty"`
	TextAlign      *AlignConstraint `json:"textAlign,omitempty"`
	Color          *ColorConstraint `json:"color,omitempty"`
	HighlightColor *ColorConstraint `json:"highlightColor,omitempty"`
	StyleFields    []string         `json:"styleFields,omitempty"`
	// image only
	Fit    *AlignConstraint `json:"fit,omitempty"`
	FocusX *RangeConstraint `json:"focusX,omitempty"`
	FocusY *RangeConstraint `json:"focusY,omitempty"`
	Note   string           `json:"note,omitempty"`
}

type Slot struct {
	ID              string           `json:"id"`
	Page            int              `json:"page"`
	ItemID          string           `json:"itemId"`
	Field           string           `json:"field"`
	Type            string           `json:"type"`
	Label           string           `json:"label"`
	Group           string           `json:"group,omitempty"`
	Role            string           `json:"role,omitempty"`
	Default         string           `json:"default"`
	DefaultHighlight string          `json:"defaultHighlight,omitempty"`
	Multiline       bool             `json:"multiline,omitempty"`
	Constraints     SlotConstraints  `json:"constraints"`
}

type PageInfo struct {
	Page      int    `json:"page"`
	Name      string `json:"name"`
	Purpose   string `json:"purpose,omitempty"`
	SlotCount int    `json:"slotCount"`
}

type Palette struct {
	Title  string `json:"title"`
	Body   string `json:"body"`
	Accent string `json:"accent"`
}

type Template struct {
	ID          string           `json:"id"`
	Name        string           `json:"name"`
	Category    string           `json:"category"`
	Kind        string           `json:"kind"`
	Purpose     string           `json:"purpose,omitempty"`
	Source      string           `json:"source,omitempty"`
	Description string           `json:"description"`
	Tags        []string         `json:"tags"`
	Palette     *Palette         `json:"palette,omitempty"`
	Background  string           `json:"background,omitempty"`
	Pages       []PageInfo       `json:"pages"`
	Slides      []map[string]any `json:"slides"`
	Slots       []Slot           `json:"slots"`

	slotByID map[string]*Slot
}

type templatesFile struct {
	Version   int        `json:"version"`
	Generator string     `json:"generator"`
	Counts    any        `json:"counts"`
	Templates []Template `json:"templates"`
}

type templateStore struct {
	byID  map[string]*Template
	all   []*Template
	count any
}

func loadTemplates(path string) (*templateStore, error) {
	data, err := os.ReadFile(path)
	if err != nil {
		return nil, fmt.Errorf("读取模板包失败 (%s): %w", path, err)
	}
	var file templatesFile
	if err := json.Unmarshal(data, &file); err != nil {
		return nil, fmt.Errorf("解析模板包失败 (%s): %w", path, err)
	}
	if len(file.Templates) == 0 {
		return nil, errors.New("模板包为空")
	}
	store := &templateStore{byID: map[string]*Template{}, count: file.Counts}
	for i := range file.Templates {
		t := &file.Templates[i]
		t.slotByID = make(map[string]*Slot, len(t.Slots))
		for j := range t.Slots {
			t.slotByID[t.Slots[j].ID] = &t.Slots[j]
		}
		store.byID[t.ID] = t
		store.all = append(store.all, t)
	}
	return store, nil
}

func (s *templateStore) get(id string) *Template { return s.byID[id] }

func (t *Template) slotsForPages(pages []int) []Slot {
	if len(pages) == 0 {
		return t.Slots
	}
	set := map[int]bool{}
	for _, p := range pages {
		set[p] = true
	}
	out := make([]Slot, 0, len(t.Slots))
	for _, s := range t.Slots {
		if set[s.Page] {
			out = append(out, s)
		}
	}
	return out
}

func (t *Template) pageCount() int { return len(t.Slides) }

func (t *Template) summary() map[string]any {
	pageNames := make([]string, 0, len(t.Pages))
	for _, p := range t.Pages {
		pageNames = append(pageNames, p.Name)
	}
	return map[string]any{
		"id":          t.ID,
		"name":        t.Name,
		"category":    t.Category,
		"kind":        t.Kind,
		"purpose":     t.Purpose,
		"source":      t.Source,
		"description": t.Description,
		"tags":        t.Tags,
		"pageCount":   t.pageCount(),
		"pages":       pageNames,
		"slotCount":   len(t.Slots),
	}
}

func (t *Template) slideHash(page int) string {
	if page < 1 || page > len(t.Slides) {
		return ""
	}
	data, _ := json.Marshal(t.Slides[page-1])
	sum := sha1.Sum(data)
	return hex.EncodeToString(sum[:])
}

func (t *Template) previewPages() []int {
	out := make([]int, 0, len(t.Slides))
	for i := range t.Slides {
		out = append(out, i+1)
	}
	return out
}

func (t *Template) slotIDsForItem(page int, itemID string) []string {
	var ids []string
	for _, s := range t.Slots {
		if s.Page == page && s.ItemID == itemID {
			ids = append(ids, s.ID)
		}
	}
	return ids
}

func (t *Template) findSlotByKeyword(prefix string) []string {
	var ids []string
	for _, s := range t.Slots {
		if strings.Contains(s.ID, prefix) {
			ids = append(ids, s.ID)
		}
	}
	sort.Strings(ids)
	if len(ids) > 20 {
		ids = ids[:20]
	}
	return ids
}
