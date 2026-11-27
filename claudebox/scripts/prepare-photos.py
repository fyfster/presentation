"""Pregătește fotografiile reale pentru site: redimensionare, decupare, WebP în două mărimi.

Rulare (necesită Pillow):
    python3 scripts/prepare-photos.py <director-cu-originalele>

Numele fișierelor originale sunt cele primite (ChatGPT Image …, WhatsApp Image …).
Rezultatul ajunge în assets/foto/ ca <nume>-640.webp și <nume>-1280.webp.
Scriptul afișează și culoarea medie a cartonului din fiecare zonă imprimabilă
(folosită în js/data/photos.js ca fundal al previzualizării).
"""
import sys
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'assets' / 'foto'
SIZES = (640, 1280)

# nume de ieșire → (fișier original, decupaj (x0, y0, x1, y1) sau None)
SOURCES = {
    'taburet-imprimat': ('ChatGPT Image Nov 26, 2026, 09_11_27 PM.png', None),
    'taburet-imprimat-2': ('ChatGPT Image Nov 26, 2026, 09_11_35 PM.png', None),
    'scaun-imprimat': ('ChatGPT Image Nov 26, 2026, 09_11_43 PM.png', None),
    'masuta-grila': ('ChatGPT Image Nov 26, 2026, 09_11_50 PM.png', None),
    'masa-inalta': ('ChatGPT Image Nov 26, 2026, 09_12_07 PM.png', None),
    'pupitru-sigla': ('ChatGPT Image Nov 26, 2026, 09_12_19 PM.png', None),
    'targ-stand': ('WhatsApp Image 2026-11-26 at 10.58.52.jpeg', (300, 0, 1330, 924)),
    'targ-scaun-fata': ('WhatsApp Image 2026-11-26 at 10.58.51 (1).jpeg', (0, 380, 1080, 1920)),
    'targ-scaun-lateral': ('WhatsApp Image 2026-11-26 at 10.58.51.jpeg', (0, 380, 1080, 1920)),
}

# zonele imprimabile, în pixeli ai originalului (pentru culoarea cartonului)
PRINT_AREAS = {
    'pupitru-sigla': [(222, 222), (1118, 312), (1113, 780), (226, 662)],
    'taburet-imprimat': [(450, 446), (1214, 308), (1203, 532), (452, 690)],
    'scaun-imprimat': [(662, 42), (1030, 26), (886, 650), (537, 566)],
}


def save_sizes(img: Image.Image, name: str) -> None:
    for width in SIZES:
        w = min(width, img.width)
        h = round(img.height * w / img.width)
        out = img.resize((w, h), Image.LANCZOS)
        path = OUT / f'{name}-{width}.webp'
        if out.mode == 'RGBA':
            out.save(path, 'WEBP', quality=82, alpha_quality=90, method=6)
        else:
            out.save(path, 'WEBP', quality=80, method=6)
        print(f'  {path.name}: {w}×{h}, {path.stat().st_size // 1024} KB')


def median_color(img: Image.Image, polygon) -> str:
    mask = Image.new('L', img.size, 0)
    ImageDraw.Draw(mask).polygon(polygon, fill=255)
    rgb = img.convert('RGB')
    px = [rgb.getpixel((x, y)) for y in range(0, img.height, 3) for x in range(0, img.width, 3) if mask.getpixel((x, y))]
    channels = [sorted(c[i] for c in px)[len(px) // 2] for i in range(3)]
    return '#' + ''.join(f'{v:02X}' for v in channels)


def main() -> None:
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    src_dir = Path(sys.argv[1])
    OUT.mkdir(parents=True, exist_ok=True)
    for name, (file, crop) in SOURCES.items():
        img = Image.open(src_dir / file)
        print(f'{name} ← {file} {img.size} {img.mode}')
        if img.mode == 'RGBA':
            # obiectul are alfa 251–254; îl facem complet opac, păstrând marginile fine
            alpha = img.getchannel('A').point(lambda a: 255 if a >= 240 else a)
            img.putalpha(alpha)
        else:
            img = img.convert('RGB')
        if crop:
            img = img.crop(crop)
        if name in PRINT_AREAS:
            print('  culoare carton:', median_color(img, PRINT_AREAS[name]))
        save_sizes(img, name)
        print(f'  dimensiune finală (pentru date): {img.width}×{img.height}')


if __name__ == '__main__':
    main()
