package main

type diagIssue struct {
	Severity string         `json:"severity"`
	Type     string         `json:"type"`
	ItemID   string         `json:"itemId,omitempty"`
	ItemType string         `json:"itemType,omitempty"`
	Name     string         `json:"name,omitempty"`
	Message  string         `json:"message"`
	Detail   map[string]any `json:"detail,omitempty"`
	SlotIDs  []string       `json:"slotIds,omitempty"`
}

type diagReport struct {
	OK     bool           `json:"ok"`
	Issues []diagIssue    `json:"issues"`
	Stats  map[string]any `json:"stats,omitempty"`
}

// Diagnostics run inside the hidden render window after fonts/images settle.
// They catch the typical failures of AI-edited template drafts: text wrapping
// past its intended line count, clipped text, broken/missing images and text
// or image layers leaving the 1200x1600 canvas.
const diagScript = `(() => {
  const out = { ok: true, issues: [], stats: {} };
  const scene = document.querySelector('.scene');
  if (!scene) {
    out.ok = false;
    out.issues.push({ severity: 'error', type: 'missing_scene', message: '渲染页缺少 .scene 容器' });
    return out;
  }
  const sr = scene.getBoundingClientRect();
  const round = (n) => Math.round(n * 10) / 10;
  const layoutBox = (el, root) => {
    let x = 0, y = 0, n = el;
    while (n && n !== root) {
      x += n.offsetLeft;
      y += n.offsetTop;
      if (n.offsetParent && n.offsetParent !== root) {
        x += n.offsetParent.clientLeft || 0;
        y += n.offsetParent.clientTop || 0;
      }
      n = n.offsetParent;
    }
    return { x, y, w: el.offsetWidth, h: el.offsetHeight };
  };
  const layers = Array.from(scene.querySelectorAll('.layer'));
  const seen = new Set();
  let textChecked = 0;
  for (const el of layers) {
    if (el.closest('.backdrop-node')) continue;
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) === 0) continue;
    const id = el.dataset.id || '';
    const type = el.dataset.type || '';
    const name = el.dataset.name || '';
    if (seen.has(id)) continue;
    const lb = layoutBox(el, scene);
    if (lb.w === 0 && lb.h === 0) continue;
    if ((type === 'text' || type === 'code' || type === 'image') && id) {
      const over = Math.max(-lb.x, -lb.y, lb.x + lb.w - sr.width, lb.y + lb.h - sr.height);
      if (over > 4) {
        out.issues.push({
          severity: 'error', type: 'out_of_bounds', itemId: id, itemType: type, name,
          message: '图层超出画布 ' + round(over) + 'px',
          detail: { left: round(lb.x), top: round(lb.y), right: round(lb.x + lb.w), bottom: round(lb.y + lb.h) },
        });
      }
    }
    const isFlow = el.dataset.flow === '1';
    if (type === 'text' || type === 'code') {
      seen.add(id);
      textChecked++;
      const fs = parseFloat(cs.fontSize) || 16;
      let lh = parseFloat(cs.lineHeight);
      if (!isFinite(lh)) lh = fs * 1.2;
      const padT = parseFloat(cs.paddingTop) || 0;
      const padB = parseFloat(cs.paddingBottom) || 0;
      const bdr = (parseFloat(cs.borderTopWidth) || 0) + (parseFloat(cs.borderBottomWidth) || 0);
      const raw = (el.innerText || '').replace(/\n+$/, '');
      const lines = Math.max(1, raw.split('\n').length);
      const expected = lines * lh + padT + padB + bdr;
      const actual = el.offsetHeight;
      if (!isFlow && actual > expected + Math.max(2, lh * 0.55)) {
        const extra = Math.max(1, Math.round((actual - expected) / lh));
        out.issues.push({
          severity: 'warning', type: 'text_wrapped', itemId: id, itemType: type, name,
          message: name + ' 换行后多出约 ' + extra + ' 行，可能挤压或遮挡相邻元素',
          detail: { defaultLines: lines, expectedHeight: round(expected), actualHeight: round(actual) },
        });
      }
      if (el.scrollWidth > el.clientWidth + 2 && el.clientWidth > 0) {
        out.issues.push({
          severity: 'warning', type: 'text_overflow_horizontal', itemId: id, itemType: type, name,
          message: name + ' 横向溢出容器',
          detail: { scrollWidth: el.scrollWidth, clientWidth: el.clientWidth },
        });
      }
      if (!isFlow && el.scrollHeight > el.clientHeight + Math.max(6, lh * 0.55) && el.clientHeight > 0 && cs.height !== 'auto') {
        out.issues.push({
          severity: 'warning', type: 'text_clipped', itemId: id, itemType: type, name,
          message: name + ' 内容超出固定高度，可能被裁切',
          detail: { scrollHeight: el.scrollHeight, clientHeight: el.clientHeight },
        });
      }
    }
  }
  const imgs = Array.from(scene.querySelectorAll('img'));
  let broken = 0;
  for (const img of imgs) {
    const layer = img.closest('.layer');
    const id = layer?.dataset.id || '';
    const name = layer?.dataset.name || '';
    const src = img.getAttribute('src') || '';
    if (!src) {
      broken++;
      out.issues.push({ severity: 'error', type: 'missing_image', itemId: id, itemType: 'image', name, message: '图片缺少地址' });
    } else if (!img.complete || img.naturalWidth === 0) {
      broken++;
      out.issues.push({ severity: 'error', type: 'broken_image', itemId: id, itemType: 'image', name, message: '图片加载失败: ' + src, detail: { src } });
    }
  }
  for (const el of layers) {
    if (el.dataset.type !== 'image') continue;
    if (el.closest('.backdrop-node')) continue;
    if (!el.querySelector('img')) {
      out.issues.push({ severity: 'error', type: 'missing_image', itemId: el.dataset.id || '', itemType: 'image', name: el.dataset.name || '', message: '图片图层没有渲染出 img' });
    }
  }
  out.stats = { layers: layers.length, texts: textChecked, images: imgs.length, brokenImages: broken };
  out.ok = out.issues.filter((i) => i.severity === 'error').length === 0;
  return out;
})()`
