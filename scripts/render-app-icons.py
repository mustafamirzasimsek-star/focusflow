"""Render Butino's native app icons and splash mark from the seven-dot logo.

Geometry and colours follow assets/web-icons/butino-mark.svg (dots 110 / 111 / 011).
Run: python3 scripts/render-app-icons.py   (needs Pillow)
"""
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
ASSETS = ROOT / 'assets'
SS = 4  # supersampling factor for smooth edges

DOTS = [(234, 234), (436, 234), (234, 436), (436, 436), (638, 436), (436, 638), (638, 638)]
DOT, RADIUS = 152, 62
SHELL = [(0x10, 0x18, 0x2B), (0x14, 0x24, 0x49), (0x1D, 0x38, 0x67)]
BLUE = [(0xB2, 0xDE, 0xFF), (0x77, 0xB6, 0xFF), (0x49, 0x89, 0xF4)]


def lerp(a, b, t):
    return tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(3))


def three_stop(stops, mid, t):
    return lerp(stops[0], stops[1], t / mid) if t <= mid else lerp(stops[1], stops[2], (t - mid) / (1 - mid))


def diagonal_gradient(size, stops, mid):
    base = 256
    img = Image.new('RGB', (base, base))
    px = img.load()
    for y in range(base):
        for x in range(base):
            t = min(1.0, (x * 0.9 + y) / (base * 1.9))
            px[x, y] = three_stop(stops, mid, t)
    return img.resize((size, size), Image.BICUBIC)


def draw_dots(canvas, scale, offset, colour_mode):
    """colour_mode: 'blue' for the gradient dots, 'white' for a flat monochrome mask."""
    size = canvas.size[0]
    dot = round(DOT * scale)
    radius = round(RADIUS * scale)
    blue = diagonal_gradient(dot, BLUE, 0.55) if colour_mode == 'blue' else None
    for (x, y) in DOTS:
        left = round(offset + x * scale)
        top = round(offset + y * scale)
        mask = Image.new('L', (dot, dot), 0)
        ImageDraw.Draw(mask).rounded_rectangle((0, 0, dot - 1, dot - 1), radius=radius, fill=255)
        if colour_mode == 'blue':
            shadow = Image.new('RGBA', (dot, dot), (6, 13, 34, 107))
            canvas.paste(shadow, (left, top + round(6 * scale)), mask)
            canvas.paste(blue, (left, top), mask)
        else:
            canvas.paste((255, 255, 255, 255), (left, top), mask)
    return size


def render(size, background, mark_span, colour_mode='blue'):
    """mark_span: fraction of the canvas the 556px-wide mark should cover."""
    big = size * SS
    if background == 'shell':
        canvas = diagonal_gradient(big, SHELL, 0.72).convert('RGBA')
    else:
        canvas = Image.new('RGBA', (big, big), (0, 0, 0, 0))
    if mark_span <= 0:
        return canvas.resize((size, size), Image.LANCZOS)
    scale = big * mark_span / 556
    offset = (big - 556 * scale) / 2 - 234 * scale
    draw_dots(canvas, scale, offset, colour_mode)
    return canvas.resize((size, size), Image.LANCZOS)


def main():
    # iOS / store icon: opaque, same composition as the web icon (mark covers ~54%).
    render(1024, 'shell', 556 / 1024).convert('RGB').save(ASSETS / 'icon.png', optimize=True)
    # Android adaptive icon: shell background + dots inside the 66% safe zone.
    render(512, 'shell', 0).convert('RGB').save(ASSETS / 'android-icon-background.png', optimize=True)
    render(512, 'none', 0.5).save(ASSETS / 'android-icon-foreground.png', optimize=True)
    render(432, 'none', 0.5, 'white').save(ASSETS / 'android-icon-monochrome.png', optimize=True)
    # Splash mark on a transparent canvas; app.json supplies the background colour.
    render(1024, 'none', 0.78).save(ASSETS / 'splash-icon.png', optimize=True)
    # Web favicon.
    render(48, 'shell', 0.62).save(ASSETS / 'favicon.png', optimize=True)


if __name__ == '__main__':
    main()
