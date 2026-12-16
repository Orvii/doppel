"""Maskotun gerçek Qt katmanlarını karşılaştırmak için döngülü bir prova.

Her hücre aynı saati kullanır. Fazlar tam turla biter, böylece döngü
başında göz ve kulaklar sıçramaz. Uygulama ve ajan döngüsü başlamaz.
"""

from __future__ import annotations

import math
import sys
from dataclasses import replace
from pathlib import Path

from PIL import Image
from PySide6.QtCore import QPointF, QRectF, Qt
from PySide6.QtGui import QColor, QFont, QImage, QPainter
from PySide6.QtWidgets import QApplication

KOK = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(KOK))
from app import fluent  # noqa: E402
from app.svgyuz import SvgYuz  # noqa: E402

DURUMLAR = (
    ("Idle", "bosta", 1),
    ("Thinking", "dusunuyor", 3),
    ("Looking", "bakiyor", 1),
    ("Typing", "yaziyor", 5),
    ("Editing", "office_edit", 2),
    ("Remote", "remote_connect", 4),
    ("Error", "hata", 0),
    ("Done", "bitti", 0),
)


def main():
    uygulama = QApplication.instance() or QApplication(sys.argv)  # noqa: F841
    tema = replace(fluent.tokens(), dark=True, background="#1E2027",
                   accent="#FFCBCC", critical="#FF828E")
    yuzler = []
    for _, durum, _ in DURUMLAR:
        yuz = SvgYuz(tema)
        if "_" in durum:
            yuz.set_tool(durum)
        else:
            yuz.set_state(durum)
        yuzler.append(yuz)

    kareler = []
    for kare in range(100):
        resim = QImage(800, 408, QImage.Format.Format_RGBA8888)
        resim.fill(QColor("#111217"))
        ciz = QPainter(resim)
        ciz.setRenderHint(QPainter.RenderHint.Antialiasing)
        yazi = QFont("Inter")
        yazi.setPixelSize(15)
        yazi.setWeight(QFont.Weight.Medium)
        ciz.setFont(yazi)
        for i, (yuz, (ad, durum, tur)) in enumerate(zip(yuzler, DURUMLAR)):
            x, y = 14 + i % 4 * 196, 14 + i // 4 * 196
            ciz.setPen(Qt.PenStyle.NoPen)
            ciz.setBrush(QColor(tema.background))
            ciz.drawRoundedRect(QRectF(x, y, 184, 184), 18, 18)
            ciz.setPen(QColor("#D4D5DE"))
            ciz.drawText(QRectF(x, y + 139, 184, 30), Qt.AlignmentFlag.AlignCenter, ad)
            faz = kare / 100 * math.tau
            yuz._faz = 0.5 - 0.5 * math.cos(faz * tur)
            yuz._blink = float((kare + 7 * i) % 100 in (29, 30, 31) and i < 6)
            yuz._gaze_x.value = math.sin(faz) * (1 if durum == "bakiyor" else 0.3)
            yuz._gaze_y.value = {"dusunuyor": -0.6, "bakiyor": math.cos(faz) * 0.8,
                                 "office_edit": 0.5}.get(durum, 0)
            yuz.paint(ciz, 132, QPointF(x + 26, y + 11))
        ciz.end()
        kareler.append(Image.frombytes("RGBA", (800, 408), bytes(resim.constBits())).convert("RGB"))
    hedef = KOK / "varliklar" / "onizleme" / "ajan.gif"
    kareler[0].save(hedef, save_all=True, append_images=kareler[1:], duration=40, loop=0)
    print(hedef)


if __name__ == "__main__":
    main()
