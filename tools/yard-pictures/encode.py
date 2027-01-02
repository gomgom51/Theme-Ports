"""Assemble les images d'une scène (build.mjs) : cadre de laiton, boucle WebP sans perte et image fixe.
Une seule image (pages de port) : l'image fixe seulement, sous le nom demandé.

Usage : python3 encode.py <dossier des PNG> <fichier de sortie, sans extension> [--sans-cadre]
"""
import sys
from pathlib import Path

from PIL import Image, ImageDraw

LIGHT, BRASS, DARK, INK = "#f0d48a", "#c9a04a", "#8f6a22", "#1c1712"  # le laiton d'equipment.mjs
FRAME = 3  # points : biseau, laiton, filet d'encre
LOOP_MS = 2000  # la même durée que LOOP dans scenes.js


def framed(path):
    art = Image.open(path).convert("RGBA")
    w, h = art.width + 2 * FRAME, art.height + 2 * FRAME
    out = Image.new("RGBA", (w, h), BRASS)
    d = ImageDraw.Draw(out)
    d.line([(0, h - 1), (0, 0), (w - 1, 0)], fill=LIGHT)
    d.line([(1, h - 1), (w - 1, h - 1), (w - 1, 1)], fill=DARK)
    d.rectangle([2, 2, w - 3, h - 3], outline=INK)
    out.paste(art, (FRAME, FRAME))
    for x, y in [(0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1)]:
        out.putpixel((x, y), (0, 0, 0, 0))
    return out


src, dst = Path(sys.argv[1]), sys.argv[2]
frames = [Image.open(p).convert("RGBA") if "--sans-cadre" in sys.argv else framed(p) for p in sorted(src.glob("*.png"))]
if len(frames) == 1:
    frames[0].save(f"{dst}.webp", lossless=True, quality=100, method=6)
    print(f"{Path(dst).name} : {Path(dst + '.webp').stat().st_size / 1024:.1f} Ko")
    sys.exit()
ms = [round((i + 1) * LOOP_MS / len(frames)) - round(i * LOOP_MS / len(frames)) for i in range(len(frames))]
frames[0].save(f"{dst}.webp", save_all=True, append_images=frames[1:], duration=ms, loop=0, lossless=True, quality=100, method=6)
frames[0].save(f"{dst}-fixe.webp", lossless=True, quality=100, method=6)
print(f"{Path(dst).name} : {Path(dst + '.webp').stat().st_size // 1024} Ko, fixe {Path(dst + '-fixe.webp').stat().st_size // 1024} Ko")
