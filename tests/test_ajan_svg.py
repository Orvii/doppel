"""Küçük yüzlerde gözler vizörle birlikte hareket etmeli ve seçilebilmeli."""

from dataclasses import replace

import pytest


def _kare(yuz, boyut):
    from PySide6.QtCore import QPointF, Qt
    from PySide6.QtGui import QImage, QPainter

    resim = QImage(boyut, boyut, QImage.Format.Format_ARGB32)
    resim.fill(Qt.GlobalColor.transparent)
    with QPainter(resim) as ciz:
        ciz.setRenderHint(QPainter.RenderHint.Antialiasing)
        yuz.paint(ciz, boyut, QPointF())
    return resim


@pytest.mark.parametrize("koyu", [True, False])
def test_vizor_iki_temada_da_koyu(qt_app, koyu):
    from app import fluent
    from app.svgyuz import SvgYuz

    tema = replace(fluent.tokens(), dark=koyu, background="#202020" if koyu else "#F3F3F3")
    yuz = SvgYuz(tema)
    kare = _kare(yuz, 32)
    assert kare.pixelColor(16, 17).lightness() < 60
    for x in (12, 19):
        assert kare.pixelColor(x, 17).lightness() > 200


def test_merak_ve_kirpma_ayri_katmanlarda(qt_app):
    from app import fluent
    from app.svgyuz import SvgYuz

    yuz = SvgYuz(fluent.tokens())
    yuz.set_state("dusunuyor")
    assert yuz._goz == "merak"
    for ad in ("vizor", "goz-merak-sol", "goz-merak-sag"):
        assert not yuz._gozler.boundsOnElement(ad).isEmpty()
    acik = _kare(yuz, 52)
    yuz._blink = 0.1
    assert _kare(yuz, 52) != acik
    yuz._blink = 0.0
    assert _kare(yuz, 52) == acik


def test_bakis_uclarda_siluetin_disina_tasmiyor(qt_app):
    from app import fluent
    from app.svgyuz import ANIMASYON, SvgYuz

    yuz = SvgYuz(fluent.tokens())
    for anim in ANIMASYON:
        yuz._anim = anim
        for faz in (0.0, 0.5, 1.0):
            yuz._faz = faz
            for profil in (0, 1):
                yuz._profil.value = profil
                for x, y in ((-1, -1), (-1, 1), (1, -1), (1, 1)):
                    yuz._gaze_x.value, yuz._gaze_y.value = x, y
                    resim = _kare(yuz, 96)
                    assert all(resim.pixelColor(i, j).alpha() == 0
                               for k in range(96)
                               for i, j in ((k, 0), (k, 95), (0, k), (95, k)))
