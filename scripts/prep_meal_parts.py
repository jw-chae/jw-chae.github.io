"""Label every pixel of public/study/gukbap-table.webp with the part it shows, for figures that need to know what a cell is.

Parts come from fixed outlines of the four dishes (measured on the 256 x 256 image) plus colour inside them:
green inside the soup is scallion, orange on the plate is kkakdugi, white inside the steel bowl is rice.
Writes components/study/meal-parts.json: part names, majority-vote label grids at 16, 32 and 64 cells a side,
and object boxes [x0, y0, x1, y1] in 256-pixel coordinates. Run: python scripts/prep_meal_parts.py [overlay.png]
"""
import colorsys
import json
import sys
from collections import Counter
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
image = Image.open(ROOT / "public/study/gukbap-table.webp").convert("RGB")
assert image.size == (256, 256)
px = image.load()

PARTS = ["식탁", "뚝배기", "국물", "파", "깍두기", "접시", "밥", "밥공기", "숟가락"]
TABLE, BOWL, SOUP, SCALLION, KKAKDUGI, PLATE, RICE, RICEBOWL, SPOON = range(len(PARTS))


def inside(x, y, cx, cy, rx, ry):
    return ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1


def label(x, y):
    r, g, b = px[x, y]
    h, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
    if inside(x, y, 77, 126, 53, 56):                      # soup surface inside the rim
        return SCALLION if 0.17 <= h <= 0.45 and s > 0.3 else SOUP
    if inside(x, y, 78, 127, 66, 66) or (96 <= y <= 152 and (10 <= x <= 22 or 134 <= x <= 148) and v < 0.45):
        return BOWL                                         # body and the two handles
    if inside(x, y, 176, 70, 40, 41):
        return KKAKDUGI if s > 0.45 and (h < 0.1 or h > 0.95) else PLATE
    if inside(x, y, 182, 175, 37, 37):
        return RICE if inside(x, y, 182, 175, 31, 31) and v > 0.72 and s < 0.2 else RICEBOWL
    if inside(x, y, 235, 86, 13, 18) or (233 <= x <= 239 and 100 <= y <= 222):
        return SPOON
    return TABLE


full = [[label(x, y) for x in range(256)] for y in range(256)]


def grid(n):
    k = 256 // n
    return [[Counter(full[r * k + i][c * k + j] for i in range(k) for j in range(k)).most_common(1)[0][0]
             for c in range(n)] for r in range(n)]


def box(part):
    pts = [(x, y) for y in range(256) for x in range(256) if full[y][x] == part]
    xs, ys = [p[0] for p in pts], [p[1] for p in pts]
    return [min(xs), min(ys), max(xs) + 1, max(ys) + 1]


out = {
    "parts": PARTS,
    "boxes": {"뚝배기": box(BOWL), "깍두기 접시": box(PLATE), "밥공기": box(RICEBOWL), "숟가락": box(SPOON)},
    **{f"parts{n}": grid(n) for n in (16, 32, 64)},
}
text = "{\n" + ",\n".join(
    f'  "{k}": ' + (json.dumps(v, ensure_ascii=False) if not k.startswith("parts") or k == "parts" else
                     "[\n" + ",\n".join("    " + json.dumps(row) for row in v) + "\n  ]")
    for k, v in out.items()) + "\n}\n"
(ROOT / "components/study/meal-parts.json").write_text(text, encoding="utf-8")

if len(sys.argv) > 1:                                       # optional overlay for checking the outlines by eye
    colours = [(240, 235, 230), (40, 40, 40), (230, 215, 190), (60, 190, 60), (230, 90, 20),
               (255, 255, 255), (250, 250, 210), (150, 150, 160), (90, 90, 200)]
    over = Image.new("RGB", (256, 256))
    for y in range(256):
        for x in range(256):
            over.putpixel((x, y), colours[full[y][x]])
    Image.blend(image, over, 0.6).resize((512, 512), Image.NEAREST).save(sys.argv[1])
print({p: sum(row.count(i) for row in out["parts16"]) for i, p in enumerate(PARTS)})
print(out["boxes"])
