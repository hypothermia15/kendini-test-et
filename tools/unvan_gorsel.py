"""README için ünvan şeridi: gorseller/unvanlar.svg

Piksel haritası ve renkler test.js içindeki KITAP, RAKAM ve RENK ile aynıdır.
Çalıştırma: python3 tools/unvan_gorsel.py
"""
from pathlib import Path

KITAP = [
    "................",
    "..oooooooooooo..",
    "..osHHHHHHHHHo..",
    "..osccccccccco..",
    "..osgggggggggo..",
    "..osccccccccco..",
    "..osccc...ccco..",
    "..osccc...ccco..",
    "..osccc...ccco..",
    "..osccc...ccco..",
    "..osccc...ccco..",
    "..osgggggggggo..",
    "..osccccccccco..",
    "..oppppppppppo..",
    "..oooooooorroo..",
    "..........r.r...",
]
RAKAM = [
    [".x.", "xx.", ".x.", ".x.", "xxx"],
    ["xx.", "..x", ".x.", "x..", "xxx"],
    ["xx.", "..x", ".x.", "..x", "xx."],
]
RENK = [
    {"c": "#b3261e", "s": "#7a1712", "H": "#d9584c", "g": "#f2c230"},
    {"c": "#27466f", "s": "#172b46", "H": "#4a6d9a", "g": "#c9d1da"},
    {"c": "#2f6b45", "s": "#1c4229", "H": "#4f9168", "g": "#c98a4b"},
]
UNVAN = ["Rutter", "Lewis", "Maudsley"]
OLCEK, ARA, UST = 6, 168, 14


def kitap(sira, ox, oy):
    r = RENK[sira]
    renk = {"o": "#2b1a10", "p": "#f3ead2", "c": r["c"], "s": r["s"], "H": r["H"], "g": r["g"], "r": r["g"]}
    out = []
    for y, satir in enumerate(KITAP):
        for x, h in enumerate(satir):
            if h == ".":
                if 6 <= y <= 10 and 7 <= x <= 9:
                    f = r["g"] if RAKAM[sira][y - 6][x - 7] == "x" else r["c"]
                else:
                    continue
            else:
                f = renk[h]
            out.append(f'<rect x="{ox + x * OLCEK}" y="{oy + y * OLCEK}" width="{OLCEK}" height="{OLCEK}" fill="{f}"/>')
    return out


def main():
    gen, yuk = ARA * 3, UST + 16 * OLCEK + 40
    parca = [
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {gen} {yuk}" width="{gen}" height="{yuk}" shape-rendering="crispEdges" role="img" aria-label="Ünvanlar: 1. Rutter, 2. Lewis, 3. Maudsley">',
        f'<rect width="{gen}" height="{yuk}" rx="12" fill="#fbf7f0"/>',
    ]
    for i in range(3):
        ox = i * ARA + (ARA - 16 * OLCEK) // 2
        parca += kitap(i, ox, UST)
        parca.append(
            f'<text x="{i * ARA + ARA // 2}" y="{UST + 16 * OLCEK + 26}" text-anchor="middle" '
            f'font-family="ui-monospace, Menlo, Consolas, monospace" font-size="17" font-weight="700" fill="#14263a">{i + 1}. {UNVAN[i]}</text>'
        )
    parca.append("</svg>")
    hedef = Path(__file__).resolve().parent.parent / "gorseller" / "unvanlar.svg"
    hedef.parent.mkdir(exist_ok=True)
    hedef.write_text("\n".join(parca) + "\n", encoding="utf-8")
    print(hedef)


if __name__ == "__main__":
    main()
