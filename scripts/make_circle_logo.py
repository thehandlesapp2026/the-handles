from PIL import Image, ImageDraw
from pathlib import Path

SRC = Path(
    r"C:\Users\Jayaraj\.cursor\projects\d-Raj-hinge\assets"
    r"\WhatsApp_Image_2026-11-06_at_9.15.29_PM__1_-1e375761-8fb8-401f-ab8b-c660befcf90b.jpg"
)
TEAL = (0, 171, 187)


def main():
    img = Image.open(SRC).convert("RGBA")
    # Source is already a solid teal square with the white mark.
    size = 1024
    square = img.resize((size, size), Image.Resampling.LANCZOS)

    # Normalize near-teal pixels to brand teal; keep white mark crisp.
    px = square.load()
    for y in range(size):
        for x in range(size):
            r, g, b, a = px[x, y]
            brightness = (r + g + b) / 3
            if brightness > 210:
                px[x, y] = (255, 255, 255, 255)
            else:
                px[x, y] = (*TEAL, 255)

    mask = Image.new("L", (size, size), 0)
    ImageDraw.Draw(mask).ellipse((1, 1, size - 2, size - 2), fill=255)
    out = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    out.paste(square, (0, 0), mask)

    root = Path(__file__).resolve().parents[1]
    branding = root / "src" / "assets" / "branding"
    branding.mkdir(parents=True, exist_ok=True)
    out.save(branding / "logo.png")
    out.save(branding / "logo-mark.png")

    # Full-bleed teal square for systems that crop to circle themselves.
    square.save(branding / "logo-square.png")

    res_root = root / "android" / "app" / "src" / "main" / "res"
    sizes = {
        "mipmap-mdpi": 48,
        "mipmap-hdpi": 72,
        "mipmap-xhdpi": 96,
        "mipmap-xxhdpi": 144,
        "mipmap-xxxhdpi": 192,
    }
    for folder, dim in sizes.items():
        icon = out.resize((dim, dim), Image.Resampling.LANCZOS)
        dest = res_root / folder
        dest.mkdir(parents=True, exist_ok=True)
        icon.save(dest / "ic_launcher.png")
        icon.save(dest / "ic_launcher_round.png")

    drawable = res_root / "drawable-mdpi"
    drawable.mkdir(parents=True, exist_ok=True)
    # Keep RN bundled asset name in sync for offline bundle.
    out.save(drawable / "src_assets_branding_logo.png")
    jpg_dup = drawable / "src_assets_branding_logo.jpg"
    if jpg_dup.exists():
        jpg_dup.unlink()

    # Native windowBackground splash (shown while JS downloads).
    splash_dir = res_root / "drawable"
    splash_dir.mkdir(parents=True, exist_ok=True)
    out.resize((256, 256), Image.Resampling.LANCZOS).save(splash_dir / "splash_logo.png")

    print("logo + launchers + native splash updated")


if __name__ == "__main__":
    main()
