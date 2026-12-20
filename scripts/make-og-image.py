#!/usr/bin/env python3
"""Generate the 1200x630 Open Graph / social share image for javascript-calculator.

Deterministic and self-contained (Python 3 + Pillow).

Usage:
    python3 scripts/make-og-image.py --out og-image.png
"""

from __future__ import annotations

import argparse
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

WIDTH = 1200
HEIGHT = 630

# Palette aligned with style.css (#b56700 operator, #faebd7 antiquewhite, #00611a equals)
BG_COLOR = (22, 24, 29)
GRID_COLOR = (32, 36, 44)
ACCENT_ORANGE = (181, 103, 0)      # #b56700
ANTIQUE_WHITE = (250, 235, 215)    # #faebd7
EQUALS_GREEN = (0, 97, 26)         # #00611a
SCREEN_WHITE = (255, 255, 255)
INK_DARK = (17, 17, 17)
TEXT_PRIMARY = (248, 249, 250)
TEXT_SECONDARY = (201, 209, 217)
TEXT_MUTED = (148, 160, 175)
CHIP_BG = (34, 38, 46)
CHIP_BORDER = (58, 65, 78)
SHADOW_COLOR = (10, 11, 14)

SANS_BOLD_CANDIDATES = (
    "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
    "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf",
    "/usr/share/fonts/truetype/freefont/FreeSansBold.ttf",
)

SANS_REGULAR_CANDIDATES = (
    "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
    "/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf",
    "/usr/share/fonts/truetype/freefont/FreeSans.ttf",
)

MONO_BOLD_CANDIDATES = (
    "/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf",
    "/usr/share/fonts/truetype/liberation/LiberationMono-Bold.ttf",
    "/usr/share/fonts/truetype/freefont/FreeMonoBold.ttf",
)

MONO_REGULAR_CANDIDATES = (
    "/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf",
    "/usr/share/fonts/truetype/liberation/LiberationMono-Regular.ttf",
    "/usr/share/fonts/truetype/freefont/FreeMono.ttf",
)


def load_font(candidates: tuple[str, ...], size: int) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    for path in candidates:
        if Path(path).is_file():
            return ImageFont.truetype(path, size)
    return ImageFont.load_default(size=size)


def wrap_text(draw: ImageDraw.ImageDraw, text: str, font: ImageFont.ImageFont, max_width: int) -> list[str]:
    words = text.split()
    lines: list[str] = []
    current: list[str] = []
    for word in words:
        trial = " ".join([*current, word])
        bbox = draw.textbbox((0, 0), trial, font=font)
        if bbox[2] - bbox[0] <= max_width or not current:
            current.append(word)
        else:
            lines.append(" ".join(current))
            current = [word]
    if current:
        lines.append(" ".join(current))
    return lines


def draw_centered_text(
    draw: ImageDraw.ImageDraw,
    box: tuple[int, int, int, int],
    text: str,
    font: ImageFont.ImageFont,
    fill: tuple[int, int, int],
) -> None:
    x0, y0, x1, y1 = box
    cx = (x0 + x1) / 2
    cy = (y0 + y1) / 2
    draw.text((cx, cy), text, font=font, fill=fill, anchor="mm")


def render_og_image() -> Image.Image:
    img = Image.new("RGB", (WIDTH, HEIGHT), BG_COLOR)
    draw = ImageDraw.Draw(img)

    # Subtle dot grid background
    for gx in range(30, WIDTH, 40):
        for gy in range(30, HEIGHT, 40):
            draw.ellipse((gx - 1, gy - 1, gx + 1, gy + 1), fill=GRID_COLOR)

    # Top accent bar echoing calculator colors
    draw.rectangle((0, 0, WIDTH, 8), fill=ACCENT_ORANGE)
    draw.rectangle((WIDTH - 360, 0, WIDTH, 8), fill=EQUALS_GREEN)

    # Fonts
    font_tag = load_font(MONO_BOLD_CANDIDATES, 18)
    font_title = load_font(SANS_BOLD_CANDIDATES, 64)
    font_desc = load_font(SANS_REGULAR_CANDIDATES, 26)
    font_chip = load_font(SANS_BOLD_CANDIDATES, 18)
    font_url = load_font(MONO_REGULAR_CANDIDATES, 20)
    font_screen = load_font(MONO_BOLD_CANDIDATES, 42)
    font_key = load_font(SANS_BOLD_CANDIDATES, 22)

    # Left column: copy & metadata
    left_x = 76
    max_copy_w = 620

    # Eyebrow badge
    badge_text = "VANILLA JAVASCRIPT"
    tb = draw.textbbox((0, 0), badge_text, font=font_tag)
    badge_w = (tb[2] - tb[0]) + 28
    badge_h = 36
    badge_box = (left_x, 92, left_x + badge_w, 92 + badge_h)
    draw.rounded_rectangle(badge_box, radius=6, fill=ACCENT_ORANGE)
    draw_centered_text(draw, badge_box, badge_text, font_tag, TEXT_PRIMARY)

    # Title
    draw.text((left_x, 154), "Basic Calculator", font=font_title, fill=TEXT_PRIMARY)

    # Description (matches index.html meta description)
    description = (
        "A basic web-based calculator in vanilla JavaScript "
        "with keyboard support — no build step."
    )
    desc_lines = wrap_text(draw, description, font_desc, max_copy_w)
    y_cursor = 252
    for line in desc_lines:
        draw.text((left_x, y_cursor), line, font=font_desc, fill=TEXT_SECONDARY)
        y_cursor += 38

    # Feature chips
    chips = ("No build step", "Keyboard support", "Zero dependencies")
    chip_x = left_x
    chip_y = 408
    chip_h = 40
    for label in chips:
        cb = draw.textbbox((0, 0), label, font=font_chip)
        chip_w = (cb[2] - cb[0]) + 30
        cbox = (chip_x, chip_y, chip_x + chip_w, chip_y + chip_h)
        draw.rounded_rectangle(cbox, radius=8, fill=CHIP_BG, outline=CHIP_BORDER, width=1)
        draw_centered_text(draw, cbox, label, font_chip, ANTIQUE_WHITE)
        chip_x += chip_w + 14

    # Footer URL
    draw.text(
        (left_x, 526),
        "billyx86.github.io/javascript-calculator",
        font=font_url,
        fill=TEXT_MUTED,
    )

    # Right column: stylized illustration matching index.html + style.css
    calc_x = 786
    cell = 78
    cols = 4
    grid_w = cell * cols
    screen_h = 104
    pad = 14
    frame_w = grid_w + pad * 2
    frame_h = screen_h + cell * 5 + pad * 3
    calc_y = (HEIGHT + 8 - frame_h) // 2

    # Soft shadow + frame
    draw.rounded_rectangle(
        (calc_x + 10, calc_y + 12, calc_x + frame_w + 10, calc_y + frame_h + 12),
        radius=16,
        fill=SHADOW_COLOR,
    )
    draw.rounded_rectangle(
        (calc_x, calc_y, calc_x + frame_w, calc_y + frame_h),
        radius=16,
        fill=(28, 31, 38),
        outline=(68, 75, 90),
        width=2,
    )

    # Calculator display screen
    scr_x0 = calc_x + pad
    scr_y0 = calc_y + pad
    scr_x1 = scr_x0 + grid_w
    scr_y1 = scr_y0 + screen_h
    draw.rectangle(
        (scr_x0, scr_y0, scr_x1, scr_y1),
        fill=SCREEN_WHITE,
        outline=INK_DARK,
        width=4,
    )
    draw.text(
        (scr_x1 - 22, (scr_y0 + scr_y1) / 2),
        "42",
        font=font_screen,
        fill=INK_DARK,
        anchor="rm",
    )

    # 4 columns mirroring index.html exactly
    columns = (
        (("AC", "op"), ("7", "num"), ("4", "num"), ("1", "num"), ("0", "num")),
        (("C", "op"), ("8", "num"), ("5", "num"), ("2", "num"), (".", "num")),
        (("9", "num"), ("6", "num"), ("3", "num"), ("=", "eq")),
        (("+/-", "op"), ("/", "op"), ("x", "op"), ("-", "op"), ("+", "op")),
    )

    grid_y0 = scr_y1 + pad
    for col_idx, col_buttons in enumerate(columns):
        for row_idx, (label, kind) in enumerate(col_buttons):
            bx0 = scr_x0 + col_idx * cell
            by0 = grid_y0 + row_idx * cell
            bx1 = bx0 + cell
            by1 = by0 + cell
            if kind == "op":
                bg = ACCENT_ORANGE
                fg = TEXT_PRIMARY
            elif kind == "eq":
                bg = EQUALS_GREEN
                fg = TEXT_PRIMARY
            else:
                bg = ANTIQUE_WHITE
                fg = INK_DARK
            draw.rectangle((bx0, by0, bx1, by1), fill=bg, outline=INK_DARK, width=2)
            draw_centered_text(draw, (bx0, by0, bx1, by1), label, font_key, fg)

    return img


def parse_args() -> argparse.Namespace:
    default_out = Path(__file__).resolve().parent.parent / "og-image.png"
    parser = argparse.ArgumentParser(
        description="Generate the 1200x630 Open Graph PNG for javascript-calculator."
    )
    parser.add_argument(
        "--out",
        type=Path,
        default=default_out,
        help=f"Output PNG path (default: {default_out})",
    )
    return parser.parse_args()


def main() -> None:
    args = parse_args()
    out_path: Path = args.out
    out_path.parent.mkdir(parents=True, exist_ok=True)
    img = render_og_image()
    img.save(out_path, format="PNG", optimize=True)


if __name__ == "__main__":
    main()
