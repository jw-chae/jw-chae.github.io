"""Regenerate the box-averaged samples used by the study figures from their published RGB input."""
import json
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
image = Image.open(ROOT / "public/study/gukbap-table.webp").convert("RGB")
if image.size != (256, 256):
    raise ValueError("The chapter's shared input must be 256 by 256 pixels")


def grid(size, grayscale=False):
    result = []
    for r in range(size):
        row = []
        for c in range(size):
            bounds = (c * 256 / size, r * 256 / size, (c + 1) * 256 / size, (r + 1) * 256 / size)
            rgb = image.resize((1, 1), Image.Resampling.BOX, box=bounds).getpixel((0, 0))
            if grayscale:
                row.append(round(sum(a * b for a, b in zip(rgb, (.299, .587, .114))) / 255, 4))
            else:
                row.append([round(v / 255, 4) for v in rgb])
        result.append(row)
    return result


grids = {"rgb32": grid(32), **{f"gray{n}": grid(n, True) for n in (64, 40, 16, 9)}}
groups = [
    f'  "{name}": [\n' + ",\n".join("    " + json.dumps(row, separators=(",", ":")) for row in rows) + "\n  ]"
    for name, rows in grids.items()
]
(ROOT / "components/study/meal-grids.json").write_text("{\n" + ",\n".join(groups) + "\n}\n", encoding="utf-8")
