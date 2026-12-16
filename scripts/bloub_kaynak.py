"""Kulak uçlarının poz geçişlerinde kaymaması için tek kontur kullanılır.

96 birimlik sahnede bütün pozlar aynı sıradaki 160 noktadan oluşur.
Başı esnetirken kulakları ayrı ayrı çevirmek, 32 pikselde bile
bekleyen, düşünen ve çalışan yüzleri ayırt etmeyi kolaylaştırır.
"""

from __future__ import annotations

import math
import re
from xml.etree import ElementTree
from pathlib import Path

KAYNAK = Path(__file__).resolve().parent.parent / "varliklar" / "kaynak" / "bloub.svg"

#: Hedef çizim alanı. Kaynak -118..118; buraya ölçekleniyor.
VB = 96.0
MERKEZ = VB / 2

#: Gövdenin nokta sayısı. Bütün pozlarda aynı olmak zorunda.
NOKTA = 160

#: Siluetin hedef yarıçapı — kaynakta ~96, burada bu.
OLCEK_R = 39.0


def _govde_yolu() -> str:
    govde = ElementTree.parse(KAYNAK).find(".//*[@id='govde']")
    if govde is None:
        raise SystemExit("the source SVG has no body path")
    return govde.attrib["d"]


def taban_noktalari(adet: int = NOKTA) -> list[tuple[float, float]]:
    """Kaynak siluetini `adet` eşit aralıklı noktaya indirger."""
    from PySide6.QtGui import QPainterPath

    yol = QPainterPath()
    _yolu_kur(yol, _govde_yolu())

    noktalar = []
    uzunluk = yol.length()
    for i in range(adet):
        p = yol.pointAtPercent(yol.percentAtLength(uzunluk * i / adet))
        # Kaynak -118..118 aralığında ve merkezi sıfırda; hedefe ölçekle.
        k = OLCEK_R / 96.0
        noktalar.append((MERKEZ + p.x() * k, MERKEZ + p.y() * k))
    return noktalar


def _yolu_kur(yol, d: str) -> None:
    """`M x y C ... Z` biçimindeki yolu `QPainterPath`e aktarır.

    Kaynağın kullandığı iki komut var: `M` ve `C`. Genel bir SVG yol
    ayrıştırıcı yazmak, ihtiyaç olmayan bir şeyi doğru yapmaya çalışmak
    olurdu — dosya değişirse burası da değişir.
    """
    from PySide6.QtCore import QPointF

    sayilar = re.findall(r"-?\d+\.?\d*", d)
    i = 0
    yol.moveTo(QPointF(float(sayilar[0]), float(sayilar[1])))
    i = 2
    while i + 5 < len(sayilar):
        yol.cubicTo(
            QPointF(float(sayilar[i]), float(sayilar[i + 1])),
            QPointF(float(sayilar[i + 2]), float(sayilar[i + 3])),
            QPointF(float(sayilar[i + 4]), float(sayilar[i + 5])),
        )
        i += 6
    yol.closeSubpath()


def poz(taban, en: float = 1.0, boy: float = 1.0, don: float = 0.0,
        sol: float = 0.0, sag: float = 0.0, yukari: float = 0.0):
    """Kulak uçları hareket ederken köklerinin gövdeyle bağı korunur."""
    r = math.radians(don)
    c, sn = math.cos(r), math.sin(r)
    cikti = []
    for x, y in taban:
        agirlik = max(0.0, (27 - y) / 13) * min(1.0, abs(x - MERKEZ) / 19)
        egim = (sol if x < MERKEZ else sag) * agirlik
        dx = (x - MERKEZ) * en + egim
        dy = (y - MERKEZ) * boy + abs(egim) * 0.38
        cikti.append((MERKEZ + dx * c - dy * sn, MERKEZ + dx * sn + dy * c - yukari))
    return cikti


POZLAR = {
    "bosta":   dict(),
    "bosta-b": dict(boy=1.035, sol=2, sag=-1, yukari=1),
    "is":      dict(en=1.055, boy=0.94, don=-3, sol=-4, sag=-2),
    "is-b":    dict(en=0.975, boy=1.04, don=3, sol=2, sag=4),
    "ofis":    dict(en=0.95, boy=1.04, don=-4, sol=3, sag=-1),
    "ofis-b":  dict(en=0.98, boy=0.99, don=1, sol=1, sag=-3, yukari=-2),
    "dusun":   dict(don=-8, sol=-3, sag=1),
    "dusun-b": dict(don=5, sol=1, sag=5, yukari=1),
    "hata":    dict(en=1.06, boy=0.89, sol=-6, sag=6, yukari=-3),
    "bitti":   dict(en=1.02, boy=1.02, sol=1, sag=-1, yukari=3),
}
