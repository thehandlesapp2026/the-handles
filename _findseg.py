from PIL import Image
from collections import Counter

im = Image.open(r"d:\Raj\hinge\mobileapp\hingeapp\t20.png")
px = im.load()
w, h = im.size
# Find rows with many teal pixels (accent ~ 0,171,187)
for y in range(120, 400):
    teal = 0
    samples = []
    for x in range(60, 1020, 4):
        r, g, b, a = px[x, y]
        if 0 <= r < 80 and 130 < g < 210 and 150 < b < 230:
            teal += 1
            if len(samples) < 3:
                samples.append((x, (r, g, b)))
    if teal > 20:
        print(f"y={y} teal={teal} samples={samples}")
