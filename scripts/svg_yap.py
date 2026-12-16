"""SVG dosyaları tek başına da uygulamadaki gibi görünsün.

Pozlar yüzün tamamını taşır. Qt, gövdenin 160 noktasını karıştırır ve
bakış yönünü canlı değiştirmek için vizörle gözleri ayrı katmandan alır.
İki çizimin ölçüleri aynı tanımlardan gelir.

    python scripts/svg_yap.py
"""

from __future__ import annotations

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from bloub_kaynak import POZLAR, taban_noktalari, poz  # noqa: E402

HEDEF = Path(__file__).resolve().parent.parent / "varliklar" / "svg"
RENK_GOVDE = "#E7BABD"
RENK_OYUK = "#1C1C1C"
RENK_ISIK = "#FFF3EB"
GOZ_KONUM = ((36.8, 52.0, -3.0), (59.2, 52.0, 4.0))
GOZ_W, GOZ_H = 11.0, 10.5

# Vizörün alt kenarı üstünden daha düz. İki göz tek bir panele oturuyor.
VIZOR = (
    f'<path fill="{RENK_OYUK}" d="M48 35 C67 35 76 38 76 52 '
    'C76 66 66 69 48 69 C30 69 20 66 20 52 C20 38 29 35 48 35Z"/>'
)

# Her göz için en, boy, eğim ve dikey kayma. İnce çizgiler de komut
# çubuğunun en küçük boyutunda en az bir piksel kalınlığında olmalı.
GOZLER = {
    "normal": tuple((GOZ_W, GOZ_H, aci, 0) for _, _, aci in GOZ_KONUM),
    "genis": ((12, 16, -2, 0), (12, 16, 2, 0)),
    "kisik": ((13, 5, 7, 1), (13, 5, -7, 1)),
    "kapali": ((11, 3.2, 0, 2), (11, 3.2, 0, 2)),
    "kizgin": ((14, 6, 28, 0), (14, 6, -28, 0)),
    "sarhos": ((11, 4, 12, 1), (11, 14, -8, -1)),
    "merak": ((11, 8, -7, 1), (11, 13, 6, -2)),
    "gulen": ((12, 6, -5, 2), (12, 6, 5, 2)),
}

POZ_GOZ = {"dusun": "merak", "is": "genis", "ofis": "kisik", "bitti": "gulen", "hata": "kizgin"}


def goz(tur: str, i: int) -> str:
    x, y, _ = GOZ_KONUM[i]
    en, boy, aci, kayma = GOZLER[tur][i]
    konum = f'transform="translate({x} {y + kayma}) rotate({aci})"'
    if tur == "gulen":
        return (f'<path d="M-6 1 Q0 -9 6 1" stroke="{RENK_ISIK}" fill="none" '
                f'stroke-width="5" stroke-linecap="round" {konum}/>')
    return (f'<rect x="{-en/2}" y="{-boy/2}" width="{en}" height="{boy}" '
            f'rx="{min(en, boy)/2}" fill="{RENK_ISIK}" {konum}/>')


def _svg(ic: str) -> str:
    return (
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96" width="96" height="96">\n'
        '  <!-- Üreten: scripts/svg_yap.py -->\n'
        f'  {ic}\n</svg>\n'
    )


def poz_svg(ad: str) -> str:
    noktalar = poz(taban_noktalari(), **POZLAR[ad])
    d = "M" + " L".join(f"{x:.2f} {y:.2f}" for x, y in noktalar) + " Z"
    tur = POZ_GOZ.get(ad.removesuffix("-b"), "normal")
    renk = "#FF99A4" if ad == "hata" else RENK_GOVDE
    return _svg(f'<path id="govde" d="{d}" fill="{renk}"/>\n  {VIZOR}\n  {goz(tur, 0)}\n  {goz(tur, 1)}')


def gozler_svg() -> str:
    katmanlar = [f'<g id="vizor">{VIZOR}</g>']
    for ad in GOZLER:
        for i, yon in enumerate(("sol", "sag")):
            katmanlar.append(f'<g id="goz-{ad}-{yon}">{goz(ad, i)}</g>')
    return _svg("\n  ".join(katmanlar))


def main() -> int:
    HEDEF.mkdir(parents=True, exist_ok=True)
    for ad in POZLAR:
        (HEDEF / f"poz-{ad}.svg").write_text(poz_svg(ad), encoding="utf-8")
    (HEDEF / "gozler.svg").write_text(gozler_svg(), encoding="utf-8")
    print(f"{len(POZLAR)} poses + eyes -> {HEDEF}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
