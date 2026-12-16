#!/usr/bin/env python3
"""Post-process generated space sprites into crisp flat hard-edge game assets under game/assets/."""
from __future__ import annotations

from collections import deque
from pathlib import Path
from PIL import Image, ImageDraw

BRAIN_DIR = Path('/Users/a1/.gemini/antigravity-cli/brain/fff20de8-7a55-4662-801e-c8e6bc7c541f')
OUT_DIR = Path('/Users/a1/makefun-space/game/assets')
OUT_DIR.mkdir(parents=True, exist_ok=True)


def find_latest(prefix: str) -> Path | None:
    matches = sorted(BRAIN_DIR.glob(f'{prefix}*.jpg')) + sorted(BRAIN_DIR.glob(f'{prefix}*.png'))
    return matches[-1] if matches else None


def color_dist(a, b):
    return abs(a[0] - b[0]) + abs(a[1] - b[1]) + abs(a[2] - b[2])


def remove_border_background(img: Image.Image, tolerance: int = 56) -> Image.Image:
    rgba = img.convert('RGBA')
    w, h = rgba.size
    px = rgba.load()

    corners = [px[3, 3][:3], px[w - 4, 3][:3], px[3, h - 4][:3], px[w - 4, h - 4][:3]]
    bg = tuple(sum(c[i] for c in corners) // 4 for i in range(3))

    visited = bytearray(w * h)
    q = deque()
    for x in range(w):
        q.append((x, 0))
        q.append((x, h - 1))
    for y in range(h):
        q.append((0, y))
        q.append((w - 1, y))

    while q:
        x, y = q.popleft()
        idx = y * w + x
        if visited[idx]:
            continue
        visited[idx] = 1
        r, g, b, a = px[x, y]
        if color_dist((r, g, b), bg) <= tolerance:
            px[x, y] = (0, 0, 0, 0)
            if x > 0:
                q.append((x - 1, y))
            if x + 1 < w:
                q.append((x + 1, y))
            if y > 0:
                q.append((x, y - 1))
            if y + 1 < h:
                q.append((x, y + 1))

    # Strip 1-2px JPEG compression fringe around cutout silhouette
    for _ in range(2):
        to_clear = []
        for y in range(1, h - 1):
            for x in range(1, w - 1):
                r, g, b, a = px[x, y]
                if a == 0:
                    continue
                if color_dist((r, g, b), bg) <= tolerance + 48:
                    if (
                        px[x - 1, y][3] == 0
                        or px[x + 1, y][3] == 0
                        or px[x, y - 1][3] == 0
                        or px[x, y + 1][3] == 0
                    ):
                        to_clear.append((x, y))
        for x, y in to_clear:
            px[x, y] = (0, 0, 0, 0)

    return rgba


def trim_and_pad_square(img: Image.Image, pad_ratio: float = 0.04) -> Image.Image:
    bbox = img.getbbox()
    if not bbox:
        return img
    cropped = img.crop(bbox)
    cw, ch = cropped.size
    side = int(max(cw, ch) * (1 + pad_ratio * 2))
    canvas = Image.new('RGBA', (side, side), (0, 0, 0, 0))
    canvas.paste(cropped, ((side - cw) // 2, (side - ch) // 2))
    return canvas


def quantize_flat(img: Image.Image, colors: int = 24, preserve_alpha: bool = True) -> Image.Image:
    if not preserve_alpha:
        return img.convert('RGB').quantize(colors=colors, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE)

    rgba = img.convert('RGBA')
    alpha = rgba.getchannel('A')
    hard_alpha = alpha.point(lambda v: 255 if v >= 132 else 0)
    rgb_q = (
        rgba.convert('RGB')
        .quantize(colors=colors, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE)
        .convert('RGBA')
    )
    rgb_q.putalpha(hard_alpha)
    return rgb_q


def remap_to_amber_gas_giant(img: Image.Image) -> Image.Image:
    """Recolor generated planet bands into warm ochre/cream/sienna gas-giant palette."""
    out = img.copy().convert('RGBA')
    px = out.load()
    w, h = out.size
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if a == 0:
                continue
            lum = int(0.299 * r + 0.587 * g + 0.114 * b)
            if r > 170 and g > 120 and b < 110:
                # Warm ochre islands -> glowing teal atmospheric storm eyes
                px[x, y] = (44, 230, 200, a)
            elif lum < 48:
                px[x, y] = (18, 22, 46, a)
            elif lum < 95:
                px[x, y] = (158, 72, 48, a)
            elif lum < 155:
                px[x, y] = (229, 169, 60, a)
            else:
                px[x, y] = (249, 223, 152, a)
    return out


def remap_to_ivory_station(img: Image.Image) -> Image.Image:
    """Recolor generated octagonal beacon into ivory/slate/ochre Hearth Station palette."""
    out = img.copy().convert('RGBA')
    px = out.load()
    w, h = out.size
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if a == 0:
                continue
            if b > r + 25 and b > g + 15:
                # Violet panels -> deep slate hull
                px[x, y] = (42, 61, 102, a)
            elif r > 145 and g > 95 and b < 95:
                # Bronze frame -> crisp ivory hull with warm highlights
                px[x, y] = (242, 235, 222, a) if r > 175 else (229, 169, 60, a)
    return out


def save_png(img: Image.Image, name: str):
    dest = OUT_DIR / f'{name}.png'
    img.save(dest, format='PNG', optimize=True)
    kb = dest.stat().st_size / 1024
    print(f'OK: {dest.name:22s} {str(img.size):12s} {kb:5.1f} KB')


def main():
    direct_sprites = [
        ('ship_cutter', 'ship_cutter', (96, 96), 16, 54),
        ('planet_glacier', 'planet_glacier', (128, 128), 16, 60),
        ('planet_volcanic', 'planet_volcanic_blackbg', (128, 128), 16, 60),
        ('planet_verdant', 'planet_verdant_1796402458171', (128, 128), 16, 54),
        ('comet_cryo', 'comet_cryo', (96, 96), 14, 52),
        ('ancient_beacon', 'ancient_beacon', (112, 112), 16, 52),
        ('derelict_hulk', 'derelict_hulk', (112, 112), 16, 52),
        ('aphelion_vault', 'aphelion_vault_final', (128, 128), 18, 52),
    ]

    cache = {}
    for out_key, src_prefix, size, colors, tol in direct_sprites:
        src = find_latest(src_prefix)
        if not src:
            raise FileNotFoundError(f'Missing generated source for {out_key} ({src_prefix})')
        raw = Image.open(src)
        cut = remove_border_background(raw, tolerance=tol)
        sq = trim_and_pad_square(cut, pad_ratio=0.04)
        cache[out_key] = sq
        resized = sq.resize(size, Image.Resampling.BOX)
        final_img = quantize_flat(resized, colors=colors, preserve_alpha=True)
        save_png(final_img, out_key)

    # Derived amber gas giant from generated planet_verdant (rotated for distinct silhouette)
    ringed_base = remap_to_amber_gas_giant(cache['planet_verdant'].rotate(90))
    ringed_final = quantize_flat(ringed_base.resize((128, 128), Image.Resampling.BOX), colors=14, preserve_alpha=True)
    save_png(ringed_final, 'planet_ringed')

    # Derived Hearth Station from generated octagonal beacon (rotated 45 deg + ivory/slate palette)
    station_base = remap_to_ivory_station(cache['ancient_beacon'].rotate(45))
    station_final = quantize_flat(station_base.resize((112, 112), Image.Resampling.BOX), colors=16, preserve_alpha=True)
    save_png(station_final, 'hearth_station')

    # Nebula backdrop (clean full-bleed posterized dark space)
    neb_src = find_latest('nebula_backdrop')
    neb_img = Image.open(neb_src).convert('RGB').resize((480, 270), Image.Resampling.LANCZOS)
    save_png(quantize_flat(neb_img, colors=16, preserve_alpha=False), 'nebula_backdrop')

    # Surface horizon (crop outer cream border so it's 100% full-bleed)
    surf_src = find_latest('surface_horizon')
    surf_raw = Image.open(surf_src).convert('RGB')
    sw, sh = surf_raw.size
    crop_box = (int(sw * 0.03), int(sh * 0.05), int(sw * 0.97), int(sh * 0.88))
    surf_crop = surf_raw.crop(crop_box).resize((640, 180), Image.Resampling.LANCZOS)
    save_png(quantize_flat(surf_crop, colors=24, preserve_alpha=False), 'surface_horizon')


if __name__ == '__main__':
    main()
