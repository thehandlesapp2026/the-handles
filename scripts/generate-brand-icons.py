from PIL import Image
import os

src_path = r"C:\Users\Jayaraj\.cursor\projects\d-Raj-hinge\assets\WhatsApp_Image_2026-11-06_at_9.15.29_PM-73b64461-2f78-4432-8da4-1c982a96e2ea.jpg"
brand = r"D:\Raj\hinge\mobileapp\hingeapp\src\assets\branding"
android = r"D:\Raj\hinge\mobileapp\hingeapp\android\app\src\main\res"
ios = r"D:\Raj\hinge\mobileapp\hingeapp\ios\hingeapp\Images.xcassets\AppIcon.appiconset"

os.makedirs(brand, exist_ok=True)
os.makedirs(ios, exist_ok=True)

img = Image.open(src_path).convert("RGBA")
w, h = img.size
side = min(w, h)
left = (w - side) // 2
top = (h - side) // 2
sq = img.crop((left, top, left + side, top + side))


def save_resize(im, path, size, fmt="PNG"):
    out = im.resize((size, size), Image.Resampling.LANCZOS)
    if fmt.upper() == "JPEG" or path.lower().endswith((".jpg", ".jpeg")):
        out = out.convert("RGB")
        out.save(path, "JPEG", quality=95)
    else:
        out.save(path, "PNG")
    print("wrote", path, size)


save_resize(sq, os.path.join(brand, "logo.png"), 1024)
save_resize(sq, os.path.join(brand, "logo.jpg"), 1024, "JPEG")
save_resize(sq, os.path.join(brand, "logo-mark.png"), 512)

densities = {
    "mipmap-mdpi": 48,
    "mipmap-hdpi": 72,
    "mipmap-xhdpi": 96,
    "mipmap-xxhdpi": 144,
    "mipmap-xxxhdpi": 192,
}
for folder, size in densities.items():
    d = os.path.join(android, folder)
    os.makedirs(d, exist_ok=True)
    save_resize(sq, os.path.join(d, "ic_launcher.png"), size)
    save_resize(sq, os.path.join(d, "ic_launcher_round.png"), size)

drawable = os.path.join(android, "drawable")
os.makedirs(drawable, exist_ok=True)
save_resize(sq, os.path.join(drawable, "splash_logo.png"), 192)

ios_sizes = [
    ("fiona.g@example.net", 40),
    ("laura.c@example.net", 60),
    ("grace.l@example.com", 58),
    ("aaron.s@example.org", 87),
    ("xena.w@example.org", 80),
    ("sarah.b@example.net", 120),
    ("laura.c@example.net", 120),
    ("james.b@example.com", 180),
    ("Icon-1024.png", 1024),
]
for name, size in ios_sizes:
    save_resize(sq, os.path.join(ios, name), size)

print("DONE")
