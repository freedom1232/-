from __future__ import annotations

import random
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "src" / "assets" / "stars.svg"

random.seed(20261216)
colors = ["#ffffff", "#dbe7ff", "#fff2d6"]
circles: list[str] = []
for _ in range(140):
    x = 5 + random.random() * 790
    y = 5 + random.random() * 790
    radius = 0.35 + random.random() ** 3 * 1.7
    opacity = 0.25 + random.random() * 0.65
    color = colors[0] if random.random() < 0.75 else colors[1 if random.random() < 0.5 else 2]
    circles.append(
        f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{radius:.2f}" opacity="{opacity:.2f}" fill="{color}"/>'
    )

OUT.write_text(
    '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="800"><g>'
    + "".join(circles)
    + "</g></svg>",
    encoding="utf-8",
)
print(f"{len(circles)} stars -> {OUT.relative_to(ROOT)}")
