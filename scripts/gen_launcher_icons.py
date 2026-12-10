"""Build launcher icons with a small centered H, not an edge-to-edge mark."""
from PIL import Image, ImageDraw
import os

src = r'd:\Raj\hinge\mobileapp\hingeapp\src\assets\branding\logo-square.png'
img = Image.open(src).convert('RGBA')
w, h = img.size
px = img.load()
xs, ys = [], []
for y in range(h):
    for x in range(w):
        r, g, b, a = px[x, y]
        if a > 40 and r > 220 and g > 220 and b > 220:
            xs.append(x)
            ys.append(y)
mark = img.crop((min(xs), min(ys), max(xs) + 1, max(ys) + 1))
# Keep only the white H so the teal tile shows around it.
mp = mark.load()
mw, mh = mark.size
for y in range(mh):
    for x in range(mw):
        r, g, b, a = mp[x, y]
        if not (a > 40 and r > 220 and g > 220 and b > 220):
            mp[x, y] = (0, 0, 0, 0)

out_root = r'd:\Raj\hinge\mobileapp\hingeapp\android\app\src\main\res'
TEAL = (0, 171, 187, 255)
# Adaptive foreground is larger than the visible face. 0.34 of that canvas
# is about half of the icon the user sees.
FG_FRACTION = 0.34
LEGACY_FRACTION = 0.50

def scaled(canvas_size, fraction):
    target = max(1, int(canvas_size * fraction))
    scale = target / float(max(mark.size))
    nw = max(1, int(mark.size[0] * scale))
    nh = max(1, int(mark.size[1] * scale))
    return mark.resize((nw, nh), Image.LANCZOS)

fg_sizes = {
    'mipmap-mdpi': 108,
    'mipmap-hdpi': 162,
    'mipmap-xhdpi': 216,
    'mipmap-xxhdpi': 324,
    'mipmap-xxxhdpi': 432,
}
legacy_sizes = {
    'mipmap-mdpi': 48,
    'mipmap-hdpi': 72,
    'mipmap-xhdpi': 96,
    'mipmap-xxhdpi': 144,
    'mipmap-xxxhdpi': 192,
}

for folder, size in fg_sizes.items():
    canvas = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    glyph = scaled(size, FG_FRACTION)
    canvas.paste(glyph, ((size - glyph.size[0]) // 2, (size - glyph.size[1]) // 2), glyph)
    canvas.save(os.path.join(out_root, folder, 'ic_launcher_foreground.png'))
    print('fg', folder, glyph.size)

for folder, size in legacy_sizes.items():
    canvas = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    ImageDraw.Draw(canvas).ellipse((0, 0, size - 1, size - 1), fill=TEAL)
    glyph = scaled(size, LEGACY_FRACTION)
    canvas.paste(glyph, ((size - glyph.size[0]) // 2, (size - glyph.size[1]) // 2), glyph)
    dest = os.path.join(out_root, folder)
    canvas.save(os.path.join(dest, 'ic_launcher.png'))
    canvas.save(os.path.join(dest, 'ic_launcher_round.png'))
    print('legacy', folder, glyph.size)
