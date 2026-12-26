"""Generate extension icons (PNGs are gitignored; run before load-unpacked from a clone)."""
import os
from PIL import Image, ImageDraw

OUT = os.path.join(os.path.dirname(__file__), "..", "extension", "icons")
os.makedirs(OUT, exist_ok=True)
for size in (16, 32, 48, 128):
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    r = max(2, size // 6)
    d.rounded_rectangle([0, 0, size - 1, size - 1], radius=r, fill=(18, 140, 90, 255))
    # white ledger/book shape
    m = size // 4
    d.rounded_rectangle([m, m - size // 16, size - m, size - m + size // 16],
                        radius=max(1, size // 16), fill=(255, 255, 255, 255))
    for i in range(3):
        y = size // 3 + i * max(2, size // 8)
        d.line([m + size // 10, y, size - m - size // 10, y],
               fill=(18, 140, 90, 255), width=max(1, size // 24))
    img.save(os.path.join(OUT, f"icon{size}.png"))
print("icons written to", OUT)
