from pathlib import Path
from hashlib import md5

# PNG files are comparable by hashing a crop of the segment row via raw bytes
# Use a simple approach: hash whole file + print sizes

files = ["t20.png", "t21.png", "t22.png", "t23.png", "t24.png"]
root = Path(r"d:\Raj\hinge\mobileapp\hingeapp")
for name in files:
    p = root / name
    data = p.read_bytes()
    print(f"{name} size={p.stat().st_size} md5={md5(data).hexdigest()}")

try:
    from PIL import Image
except ImportError:
    import struct, zlib

    def png_pixels(path):
        raw = Path(path).read_bytes()
        # skip 8-byte sig
        i = 8
        w = h = None
        idat = b""
        while i < len(raw):
            ln = int.from_bytes(raw[i : i + 4], "big")
            typ = raw[i + 4 : i + 8]
            chunk = raw[i + 8 : i + 8 + ln]
            if typ == b"IHDR":
                w = int.from_bytes(chunk[0:4], "big")
                h = int.from_bytes(chunk[4:8], "big")
            elif typ == b"IDAT":
                idat += chunk
            elif typ == b"IEND":
                break
            i += 12 + ln
        data = zlib.decompress(idat)
        # assume RGBA 8bit
        stride = w * 4 + 1
        rows = []
        for y in range(h):
            row = data[y * stride + 1 : (y + 1) * stride]
            rows.append(row)
        return w, h, rows

    def crop_hash(path, y0, y1, x0, x1):
        w, h, rows = png_pixels(path)
        buf = bytearray()
        for y in range(y0, y1):
            row = rows[y]
            buf.extend(row[x0 * 4 : x1 * 4])
        return md5(buf).hexdigest(), w, h

    for name in files:
        hsh, w, h = crop_hash(root / name, 250, 310, 80, 1000)
        print(f"{name} dim={w}x{h} seg_md5={hsh}")
    raise SystemExit

img0 = Image.open(root / "t20.png")
print("mode", img0.mode, img0.size)
for name in files:
    im = Image.open(root / name)
    crop = im.crop((80, 250, 1000, 310))
    print(name, "seg", md5(crop.tobytes()).hexdigest())
