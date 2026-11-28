from PIL import Image
import os

src = r'd:\Raj\hinge\mobileapp\hingeapp\src\assets\branding\logo-square.png'
img = Image.open(src).convert('RGBA')
pixels = img.load()
w, h = img.size
for y in range(h):
    for x in range(w):
        r, g, b, a = pixels[x, y]
        if r > 240 and g > 240 and b > 240:
            pixels[x, y] = (r, g, b, 0)
        elif r > 220 and g > 220 and b > 220 and a > 0:
            fade = int(a * (1 - (min(r, g, b) - 220) / 35.0))
            pixels[x, y] = (r, g, b, max(0, fade))

out_root = r'd:\Raj\hinge\mobileapp\hingeapp\android\app\src\main\res'
sizes = {
    'mipmap-mdpi': 48,
    'mipmap-hdpi': 72,
    'mipmap-xhdpi': 96,
    'mipmap-xxhdpi': 144,
    'mipmap-xxxhdpi': 192,
}
for folder, size in sizes.items():
    canvas = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    mark = img.resize((int(size * 0.82), int(size * 0.82)), Image.LANCZOS)
    ox = (size - mark.size[0]) // 2
    oy = (size - mark.size[1]) // 2
    canvas.paste(mark, (ox, oy), mark)
    dest = os.path.join(out_root, folder)
    canvas.save(os.path.join(dest, 'ic_launcher.png'))
    canvas.save(os.path.join(dest, 'ic_launcher_round.png'))
    print('wrote', folder, size)

ios = r'd:\Raj\hinge\mobileapp\hingeapp\ios\hingeapp\Images.xcassets\AppIcon.appiconset\Icon-1024.png'
if os.path.exists(ios):
    big = Image.new('RGBA', (1024, 1024), (0, 0, 0, 0))
    mark = img.resize((840, 840), Image.LANCZOS)
    big.paste(mark, ((1024 - 840) // 2, (1024 - 840) // 2), mark)
    teal = Image.new('RGBA', (1024, 1024), (0, 171, 187, 255))
    teal.alpha_composite(big)
    teal.convert('RGB').save(ios)
    print('wrote ios 1024 on teal')

clean = r'd:\Raj\hinge\mobileapp\hingeapp\src\assets\branding\logo-icon-transparent.png'
img.save(clean)
print('saved', clean)
