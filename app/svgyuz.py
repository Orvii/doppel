"""Kulaklar, vizör ve gözler aynı gövde dönüşümünü paylaşır.

Komut çubuğunda yüz yaklaşık 32 piksele kadar küçülür. Gözler ayrı
SVG grupları olduğu için kırpma, ifade ve bakış yönü bağımsız değişir.
Vizör bakışın bir bölümünü izler, böylece en uç konumda bile açık renkli
gözlerin arkasında koyu bir zemin kalır. Hareketi ortak saat sürer.
"""

from __future__ import annotations

import random
import re
from pathlib import Path

from PySide6.QtCore import QByteArray, QPointF, QRectF, Qt
from PySide6.QtGui import QColor, QPainter, QPainterPath
from PySide6.QtSvg import QSvgRenderer
from PySide6.QtWidgets import QWidget

from .fluent import Tokens
from .motion import Spring, clock, ease_in_out

SVG_DIZIN = Path(__file__).resolve().parent.parent / "varliklar" / "svg"

#: Dosyadaki yer tutucular. `scripts/svg_yap.py` ile aynı olmalı.
YER_GOVDE = "#E7BABD"
YER_OYUK = "#1C1C1C"

#: Animasyonlar: (poz, poz, tek geçişin süresi). Gövde ikisi arasında
#: gidip geliyor ve süre karakteri belirliyor — bekleme ağır, iş çabuk.
ANIMASYON = {
    "bosta": ("bosta", "bosta-b", 2.1),
    "is": ("is", "is-b", 0.42),
    "ofis": ("ofis", "ofis-b", 1.0),
    "dusun": ("dusun", "dusun-b", 0.62),
    "hata": ("hata", "hata", 1.0),
    "bitti": ("bitti", "bitti", 1.0),
}

#: Araçtan animasyona. Ofis işleri kendi animasyonunu hak ediyor: belge
#: üstünde çalışmak ekranda tıklamaya benzemiyor ve aynı hareketi
#: göstermek ikisini aynı şey sanmana yol açardı.
ARAC_ANIMASYON = {
    "office_open": "ofis", "office_read": "ofis", "office_edit": "ofis",
    "office_write": "ofis", "office_save": "ofis", "office_close": "ofis",
    "office_history": "ofis",
    "wait": "dusun", "read_ui_tree": "dusun",
}

#: Araçtan göz türüne.
ARAC_GOZ = {
    "wait": "merak",
    "screenshot": "genis", "zoom": "genis", "switch_display": "genis",
    "read_ui_tree": "genis", "cursor_position": "genis",
    "type": "kisik", "key": "kisik", "hold_key": "kisik",
    "write_file": "kisik", "write_files": "kisik", "edit_file": "kisik",
    "office_edit": "kisik", "office_write": "kisik", "skill_write": "kisik",
    # Uzak makine işleri: sarhoş bakış. Berkay istedi ve doğru da —
    # sunucuya bağlanmak bu evde hiç düzgün gitmiyor.
    "remote_connect": "sarhos", "remote_list": "sarhos",
    "remote_read": "sarhos", "remote_write": "sarhos", "remote_run": "sarhos",
}

DURUM_GOZ = {"dusunuyor": "merak", "hata": "kizgin", "bitti": "gulen", "bakiyor": "genis",
             "yaziyor": "kisik"}

#: Durumdan animasyona. `RunRing.begin()` "dusunuyor" diyor ve bu tablo
#: olmasaydı tanınmayıp beklemeye düşerdi.
DURUM_ANIMASYON = {
    "bosta": "bosta", "dusunuyor": "dusun", "bakiyor": "bosta",
    "tikliyor": "is", "yaziyor": "is", "hata": "hata", "bitti": "bitti",
}

#: Göz vizörün içinde, vizör de başın içinde hareket eder.
GAZE = 4.0
VIZOR_X, VIZOR_Y = 4.5, 3.5

#: "Bitti" pozu bu kadar duruyor, sonra beklemeye dönülüyor.
#:
#: Eskiden dönülmüyordu: tur biten maskot son pozunda donuyor, gözünü
#: kırpmayı bırakıyor ve elindeki nesneyle öylece kalıyordu. Berkay
#: "idle felan geçmiyor" derken bunu söyledi ve haklıydı — bitmiş bir
#: işin pozunda sonsuza kadar durmak, canlı bir şey değil bir ekran
#: görüntüsü.
BITTI_SURESI = 1.6

#: Profil: yüz yandan görünüyor. 0 önden, 1 tam yandan.
#:
#: 2B karikatürün klasik hilesi: profil ayrı bir çizim değil, iki gözün
#: baktığı yöne kayması ve uzaktakinin küçülmesi. Ayrı bir profil
#: silueti çizmek iki poz kümesi demek olurdu ve aralarındaki geçiş
#: pozları eşleştirme problemi haline gelirdi — gövde 160 noktalı bir
#: çokgen ve iki farklı çokgen arasında yumuşak geçiş yok.
PROFIL_KAYMA = 6.0
PROFIL_UZAK = 0.52
PROFIL_DARALMA = 0.12

#: Boştayken bakışın gezinme aralığı, saniye.
GEZINME_MIN, GEZINME_MAX = 1.8, 4.2

#: Göz kırpma.
BLINK_MIN, BLINK_MAX, BLINK_SURE = 2.4, 6.0, 0.11

#: Ezilmenin sınırı. Sınırsızken hızlı akışta gövde yassılıyordu.
SQUASH_MAX = 0.16

_SAYI = re.compile(r"-?\d+\.?\d*")


def varlik_var() -> bool:
    return ((SVG_DIZIN / "gozler.svg").is_file()
            and (SVG_DIZIN / "poz-bosta.svg").is_file())


def _poz_noktalari(ad: str) -> list[QPointF]:
    """Poz dosyasındaki yolu nokta listesine çevirir.

    Yol `M x y L x y ... Z` biçiminde ve üreten betik onu hep böyle
    yazıyor; genel bir SVG ayrıştırıcıya gerek yok.
    """
    yol = SVG_DIZIN / f"poz-{ad}.svg"
    if not yol.is_file():
        return []
    eslesme = re.search(r'id="govde"\s+d="([^"]+)"', yol.read_text(encoding="utf-8"))
    if not eslesme:
        return []
    s = [float(x) for x in _SAYI.findall(eslesme.group(1))]
    return [QPointF(s[i], s[i + 1]) for i in range(0, len(s) - 1, 2)]


def _gozler_renkli(t: Tokens) -> QByteArray:
    metin = (SVG_DIZIN / "gozler.svg").read_text(encoding="utf-8")
    # Açık temada da gözlerin altındaki vizör koyu kalır.
    vizor = t.background if t.dark else "#22232C"
    return QByteArray(metin.replace(YER_OYUK, vizor).encode("utf-8"))


class SvgYuz(QWidget):
    """Pozlar arası geçen gövde, kendi başına bakan gözler."""

    #: Halkanın içinde kaplayacağı oran. 0.78'de yüz halkayı yiyor ve
    #: koşu kaydı okunmaz oluyordu.
    fill = 0.66

    def __init__(self, t: Tokens, size: int = 52) -> None:
        super().__init__()
        self.t = t
        self.setFixedSize(size, size)
        self._pozlar = {
            ad: _poz_noktalari(ad)
            for ad in {p for a in ANIMASYON.values() for p in a[:2]}
        }
        self._gozler = QSvgRenderer(_gozler_renkli(t))

        self._anim = "bosta"
        self._faz = 0.0
        self._yon = 1.0
        self._goz = "normal"
        self._state = "bosta"
        self._hata = False

        self._squash = Spring(0.0, stiffness=190.0, damping=13.0)
        # Profil yumuşak geçsin diye yay: ani dönen bir kafa, dönmüyor,
        # takılıyor gibi görünüyor.
        self._profil = Spring(0.0, stiffness=95.0, damping=17.0)
        self._gaze_x = Spring(0.0, stiffness=110.0)
        self._gaze_y = Spring(0.0, stiffness=110.0)
        self._gezinme_at = random.uniform(GEZINME_MIN, GEZINME_MAX)
        self._blink = 0.0
        self._blink_at = random.uniform(BLINK_MIN, BLINK_MAX)
        self._gecen = 0.0
        self._durum_at = 0.0
        self._takip = False        # bakış gerçek koordinatta mı
        self._live = False
        self._abone = False
        self.on_change = self.update

    # --- durum ------------------------------------------------------------

    def set_live(self, live: bool) -> None:
        self._live = live
        if not live:
            self._blink = 0.0
        self.on_change()

    @property
    def bosta(self) -> bool:
        """Beklemeye döndü mü. Sahne buna bakıp nesneyi bırakıyor."""
        return self._state == "bosta"

    def set_state(self, state: str) -> None:
        if state == self._state:
            return
        self._durum_at = self._gecen
        self._state = state
        self._hata = state == "hata"
        self._goz = DURUM_GOZ.get(state, "normal")
        self._anim = DURUM_ANIMASYON.get(state, "bosta")
        self.on_change()

    def set_tool(self, tool: str) -> None:
        """Araç yüzü belirliyor: animasyon ve göz ayrı ayrı seçiliyor."""
        self._hata = False
        self._state = "calisiyor"
        self._anim = ARAC_ANIMASYON.get(tool, "is")
        self._goz = ARAC_GOZ.get(tool, "normal")
        self.on_change()

    def look_at(self, x: float, y: float) -> None:
        self._takip = True
        self._gaze_x.to(max(-1.0, min(1.0, x)))
        self._gaze_y.to(max(-1.0, min(1.0, y)))

    def set_profil(self, yandan: bool) -> None:
        """Yüzü yana çevirir ya da öne döndürür. Geçiş yay ile."""
        self._profil.to(1.0 if yandan else 0.0)

    def look_forward(self) -> None:
        self._takip = False
        self._gaze_x.to(0.0)
        self._gaze_y.to(0.0)

    def bump(self) -> None:
        self._squash.kick(1.6)

    # --- kare -------------------------------------------------------------

    def _dinle(self, ac: bool) -> None:
        if ac and not self._abone:
            clock().subscribe(self._tick)
            self._abone = True
        elif not ac and self._abone:
            clock().unsubscribe(self._tick)
            self._abone = False

    def hideEvent(self, event) -> None:
        # Görünmeyeni canlandırmak boşa iş.
        self._dinle(False)
        super().hideEvent(event)

    def showEvent(self, event) -> None:
        super().showEvent(event)
        self._dinle(True)

    def _tick(self, dt: float) -> None:
        self.step(dt)
        self.on_change()

    def step(self, dt: float) -> None:
        """Bir kare ilerlet.

        Dışarıya açık, çünkü kafa `RunRing`in içinde **gizli bir çocuk
        widget** olarak duruyor: kendi `showEvent`i hiç gelmiyor ve
        kendi başına saate abone olamıyor. Halka onu kendi karesinden
        sürüyor. Bunu fark etmeden bıraksaydım yüz hiç kıpırdamazdı.
        """
        self._gecen += dt
        # Bitiş pozu geçici. Süre dolunca beklemeye dönüyor ve göz
        # kırpması geri geliyor.
        if self._state == "bitti" and self._gecen - self._durum_at > BITTI_SURESI:
            self.set_state("bosta")
            self._live = True
        self._squash.step(dt)
        self._squash.value = max(-SQUASH_MAX, min(SQUASH_MAX, self._squash.value))
        self._profil.step(dt)
        self._gaze_x.step(dt)
        self._gaze_y.step(dt)

        # Gövde iki poz arasında gidip geliyor.
        self._faz += self._yon * dt / ANIMASYON[self._anim][2]
        if self._faz >= 1.0:
            self._faz, self._yon = 1.0, -1.0
        elif self._faz <= 0.0:
            self._faz, self._yon = 0.0, 1.0

        if self._live:
            self._kirp(dt)
        elif not self._takip:
            self._gezin()

    def _kirp(self, dt: float) -> None:
        if self._blink > 0.0:
            self._blink -= dt
        elif self._gecen >= self._blink_at:
            self._blink = BLINK_SURE
            self._blink_at = self._gecen + random.uniform(BLINK_MIN, BLINK_MAX)

    def _gezin(self) -> None:
        """Boştayken bakış yavaşça sağa sola geziniyor.

        Buradaki tek uydurma hareket bu ve anlamı var: hiçbir şey
        olmuyor, bekliyorum. Çalışırken devreye girmiyor — orada bakış
        gerçek koordinata ait.
        """
        if self._gecen < self._gezinme_at:
            return
        self._gezinme_at = self._gecen + random.uniform(GEZINME_MIN, GEZINME_MAX)
        self._gaze_x.to(random.uniform(-0.85, 0.85))
        self._gaze_y.to(random.uniform(-0.35, 0.35))

    # --- çizim ------------------------------------------------------------

    def paintEvent(self, _event) -> None:
        painter = QPainter(self)
        painter.setRenderHint(QPainter.RenderHint.Antialiasing, True)
        self.paint(painter, self.width(), QPointF(0, 0))
        painter.end()

    def paint(self, painter: QPainter, size: float, origin: QPointF) -> None:
        s = self._squash.value
        painter.save()
        painter.translate(origin)
        painter.scale(size / 96.0, size / 96.0)

        painter.save()
        painter.translate(48.0, 48.0)
        # Profilde gövde biraz daralıyor: yandan bakılan bir şey öne
        # bakılandan dardır. Fazlası maskotu inceltip başka bir yaratığa
        # çevirirdi, bu yüzden %12.
        painter.scale((1.0 + s) * (1.0 - self._profil.value * PROFIL_DARALMA),
                      1.0 - s)
        painter.translate(-48.0, -48.0)
        painter.setPen(Qt.PenStyle.NoPen)
        painter.setBrush(QColor(self._govde_rengi()))
        painter.drawPath(self._govde_yolu())
        self._gozleri_ciz(painter)
        painter.restore()
        painter.restore()

    def _govde_rengi(self) -> str:
        """Gövde vurgu renginin kısılmış hâli.

        Tam vurgu olsaydı halkanın dilimleriyle aynı renk olurdu ve yüz
        koşu kaydının önünü kapatırdı — çizip baktım, iki pembe üst üste
        biniyordu.
        """
        from .fluent import _blend

        if self._hata:
            return self.t.critical
        return _blend(self.t.accent, 0.88, self.t.background)

    def taban_yolu(self) -> QPainterPath:
        """Nötr siluet — eller bunun küçültülmüş hâli.

        El için ayrı bir daire çizmek maskotu birbirine yapıştırılmış
        parçalar gibi gösterirdi; el de aynı yaratıktan.
        """
        return self._yoldan(self._pozlar.get("bosta") or [])

    def _yoldan(self, noktalar) -> QPainterPath:
        yol = QPainterPath()
        for i, p in enumerate(noktalar):
            yol.moveTo(p) if i == 0 else yol.lineTo(p)
        if noktalar:
            yol.closeSubpath()
        return yol

    def _govde_yolu(self) -> QPainterPath:
        a, b, _ = ANIMASYON[self._anim]
        ilk, ikinci = self._pozlar.get(a), self._pozlar.get(b)
        yol = QPainterPath()
        if not ilk:
            return yol
        k = ease_in_out(self._faz)
        for i, p in enumerate(ilk):
            q = ikinci[i] if ikinci and i < len(ikinci) else p
            nokta = QPointF(p.x() + (q.x() - p.x()) * k,
                            p.y() + (q.y() - p.y()) * k)
            yol.moveTo(nokta) if i == 0 else yol.lineTo(nokta)
        yol.closeSubpath()
        return yol

    def _gozleri_ciz(self, painter: QPainter) -> None:
        tur = "kapali" if self._blink > 0.0 else self._goz
        pr = max(0.0, min(1.0, self._profil.value))
        x = max(-1.0, min(1.0, self._gaze_x.value))
        y = max(-1.0, min(1.0, self._gaze_y.value))
        # Düşünürken panel hafifçe yükselir, belge işinde satıra iner.
        yukseklik = {"dusun": -2.0, "ofis": 2.0, "bitti": -2.0}.get(self._anim, 0.0)
        painter.translate(pr * PROFIL_KAYMA + x * VIZOR_X * (1 - pr),
                          y * VIZOR_Y + yukseklik)
        self._gozler.render(painter, "vizor", self._gozler.boundsOnElement("vizor"))
        dx, dy = x * GAZE, y * GAZE
        for yon in ("sol", "sag"):
            ad = f"goz-{tur}-{yon}"
            if not self._gozler.elementExists(ad):
                ad = f"goz-normal-{yon}"
            kutu: QRectF = self._gozler.boundsOnElement(ad)
            kutu = kutu.translated(dx, dy)
            if yon == "sol":
                # Uzaktaki göz: profil arttıkça küçülüp yaklaşıyor.
                # Tamamen kaybolmuyor — kaybolan göz, kapanmış göz gibi
                # okunuyor ve maskot uyuyor sanılıyor.
                k = 1.0 - pr * (1.0 - PROFIL_UZAK)
                merkez = kutu.center()
                kutu.setWidth(kutu.width() * k)
                kutu.setHeight(kutu.height() * (0.55 + 0.45 * k))
                kutu.moveCenter(QPointF(merkez.x() + pr * 5.0, merkez.y()))
            self._gozler.render(painter, ad, kutu)
