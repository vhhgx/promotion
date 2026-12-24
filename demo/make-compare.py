#!/usr/bin/env python3
"""Compose demo/compare.png: 3 candidate columns x (cover + interior page)."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
DEMO = ROOT / "demo"
FONT_DIR = ROOT / "assets" / "fonts" / "AlibabaPuHuiTi-3"


def font(name: str, size: int):
    return ImageFont.truetype(str(FONT_DIR / name), size)


F_HEAVY = "AlibabaPuHuiTi-3-105-Heavy.ttf"
F_BOLD = "AlibabaPuHuiTi-3-85-Bold.ttf"
F_MED = "AlibabaPuHuiTi-3-65-Medium.ttf"
F_REG = "AlibabaPuHuiTi-3-55-Regular.ttf"

candidates = [
    # slug, title, tagline, cover, interior
    ("candidate-1", "候选 1 · 蓝调手册", "清爽蓝白 · 教程感", "cover.png", "workflow.png"),
    ("candidate-2", "候选 2 · 黑金典藏", "暗色高定 · 杂志感", "cover.png", "kit.png"),
    ("candidate-3", "候选 3 · 极光蓝紫", "渐变氛围 · 轻盈清单", "cover.png", "workflow.png"),
]

BG = "#F2EFE8"
INK = "#141D2F"
MUTED = "#6B7280"
GOLD = "#B88A44"

CARD_W, CARD_H = 566, 748
IMG_W, IMG_H = 540, 720
PAD = 13
GAP = 26
MARGIN = 48
W = MARGIN * 2 + CARD_W * 3 + GAP * 2
TITLE_Y = 40
HEAD_Y = 148
ROW1_LABEL_Y = 224
ROW1_Y = 258
ROW2_LABEL_Y = ROW1_Y + CARD_H + 24
ROW2_Y = ROW2_LABEL_Y + 34
FOOT_Y = ROW2_Y + CARD_H + 26
H = FOOT_Y + 46

canvas = Image.new("RGB", (W, H), BG)
draw = ImageDraw.Draw(canvas)

# soft top accent
draw.rectangle([0, 0, W, 9], fill=INK)

draw.text((MARGIN, TITLE_Y), "Orbit Studio 本地 MCP · 三候选对比", font=font(F_HEAVY, 44), fill=INK)
draw.text(
    (MARGIN, TITLE_Y + 62),
    "同一主题：把一句主题，生成整套海报（每套封面 + 1 页内页，1200 × 1600）",
    font=font(F_REG, 22),
    fill=MUTED,
)

shadow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
sdraw = ImageDraw.Draw(shadow)


def rounded_image(src: Path, size):
    im = Image.open(src).convert("RGB").resize(size, Image.Resampling.LANCZOS)
    mask = Image.new("L", size, 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, size[0] - 1, size[1] - 1], radius=14, fill=255)
    out = Image.new("RGBA", size, (0, 0, 0, 0))
    out.paste(im, (0, 0), mask)
    return out


def card(x, y):
    sdraw.rounded_rectangle([x + 3, y + 10, x + CARD_W + 3, y + CARD_H + 10], radius=22, fill=(22, 28, 48, 55))


cards = []
for i, (slug, title, tagline, cover, interior) in enumerate(candidates):
    x = MARGIN + i * (CARD_W + GAP)
    center = x + CARD_W // 2
    tw = draw.textlength(title, font=font(F_BOLD, 29))
    draw.text((center - tw / 2, HEAD_Y), title, font=font(F_BOLD, 29), fill=INK)
    sw = draw.textlength(tagline, font=font(F_REG, 19))
    draw.text((center - sw / 2, HEAD_Y + 40), tagline, font=font(F_REG, 19), fill=MUTED)
    cards.append((x, ROW1_Y, DEMO / slug / cover))
    cards.append((x, ROW2_Y, DEMO / slug / interior))

for x, y, _ in cards:
    card(x, y)
shadow = shadow.filter(ImageFilter.GaussianBlur(14))
canvas = Image.alpha_composite(canvas.convert("RGBA"), shadow).convert("RGB")
draw = ImageDraw.Draw(canvas)

# row labels
for label, y in (("封面", ROW1_LABEL_Y), ("内页", ROW2_LABEL_Y)):
    draw.rounded_rectangle([MARGIN, y, MARGIN + 62, y + 28], radius=14, fill=INK)
    lw = draw.textlength(label, font=font(F_BOLD, 17))
    draw.text((MARGIN + 31 - lw / 2, y + 3), label, font=font(F_BOLD, 17), fill="#FFFFFF")
draw.text((MARGIN + 78, ROW2_LABEL_Y + 3), "同系列精选内页，每套候选都把封面与内页放在一起比较", font=font(F_REG, 18), fill=MUTED)

for x, y, src in cards:
    draw.rounded_rectangle([x, y, x + CARD_W, y + CARD_H], radius=22, fill="#FFFFFF", outline="#E4DED2", width=1)
    im = rounded_image(src, (IMG_W, IMG_H))
    canvas.paste(im, (x + PAD, y + PAD), im)

# footer
draw.line([MARGIN, FOOT_Y, W - MARGIN, FOOT_Y], fill="#DCD5C8", width=1)
draw.text(
    (MARGIN, FOOT_Y + 14),
    "文案、配色、字号与渲染均由本地 MCP 工具在 Orbit Studio 内完成；完整 PNG 已保存到作品库与 demo/candidate-*。",
    font=font(F_REG, 18),
    fill=MUTED,
)
right = "封面 / 内页 · 1200×1600"
rw = draw.textlength(right, font=font(F_MED, 18))
draw.text((W - MARGIN - rw, FOOT_Y + 14), right, font=font(F_MED, 18), fill=GOLD)

out = DEMO / "compare.png"
canvas.save(out, optimize=True)
print(f"wrote {out} ({W}x{H}, {out.stat().st_size // 1024} KB)")
