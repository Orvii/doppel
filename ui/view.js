// Görünüm yalnızca yerel IPC yanıtlarını sunar. Pencere içeriği HTML olamaz.
const el = (id) => document.getElementById(id)
const iste = (op, veri = {}) => window.__TAURI__.core.invoke("istek", { komut: { op, ...veri } })
let pencereler = [],
  hedef = null,
  anlik = null,
  mesgul = false
const baslik = () => (hedef ? hedef.title || hedef.window : "Demo form")
const yuz = (poz) => {
  el("agent").src = "poz-" + poz + ".svg"
}
const metin = (tur, deger, sinif = "") => {
  const oge = document.createElement(tur)
  oge.textContent = deger
  oge.className = sinif
  return oge
}
function bilgi(yazi, hata = false) {
  el("notice").textContent = yazi
  el("notice").className = hata ? "error" : ""
}
async function bekle(is) {
  if (mesgul) return
  mesgul = true
  for (const dugme of document.querySelectorAll("button,select,input")) dugme.disabled = true
  yuz("dusun")
  try {
    await is()
    yuz("bitti")
  } catch (e) {
    bilgi(String(e), true)
    yuz("hata")
  } finally {
    mesgul = false
    for (const dugme of document.querySelectorAll("button,select,input")) dugme.disabled = false
  }
}
function satirlar(veri) {
  anlik = veri.snapshot
  const tablo = el("rows")
  tablo.replaceChildren()
  veri.rows.forEach((r, i) => {
    const satir = metin("div", "", r.selected ? "row selected" : "row")
    const ad = [r.name, r.text].filter(Boolean).join(" · ") + (r.selected ? " ✓" : "")
    satir.append(
      metin("span", "[" + i + "]", "index"),
      metin("span", r.role, "role"),
      metin("span", ad, "detail"),
    )
    tablo.append(satir)
  })
}
function sonuc(rapor = {}) {
  el("hit").textContent = rapor.cache ?? "—"
  for (const anahtar of ["actions", "turns", "images"])
    el(anahtar).textContent = rapor[anahtar] ?? "—"
  if (rapor.evidence) bilgi(rapor.evidence + " · " + rapor.elapsedMs + " ms · " + rapor.cache)
}
async function sec(pencere) {
  hedef = pencere
  anlik = null
  el("fields").hidden = !hedef
  el("sequence").hidden = !!hedef
  el("preview").hidden = el("replay").hidden = !hedef
  el("name").textContent = hedef ? "Window workflow" : "Save a preference"
  el("mode").textContent = hedef ? "Accessibility · Approval required" : "Offline demo · No API key"
  el("run").textContent = hedef ? "Run workflow" : "Run demo →"
  el("field-name").textContent = hedef ? "Value for {value} (optional)" : "Name"
  el("value").value = hedef ? "" : "Orvii"
  el("value").required = !hedef
  el("window-name").textContent = baslik()
  el("tip").textContent = hedef
    ? "Run checks the cache first. On a miss, it asks before sharing text with the configured model. Replay only uses a saved record."
    : "Change the name after your first run to reuse the recorded steps."
  el("rows").replaceChildren()
  sonuc()
  bilgi("Reading window…")
  satirlar(await iste("open", { window: hedef }))
  bilgi(
    hedef
      ? "Window ready. Review the controls before running."
      : "Ready · This form runs locally in Rust.",
  )
  yuz("bosta")
}
el("reload").onclick = () =>
  bekle(async () => {
    pencereler = await iste("windows")
    if (hedef && !pencereler.some((p) => p.pid === hedef.pid && p.window === hedef.window))
      pencereler.unshift(hedef)
    el("target").replaceChildren(new Option("Demo form", ""))
    for (const p of pencereler)
      el("target").add(
        new Option(
          (p.title || "Untitled") + " · " + p.pid,
          p.window,
          false,
          p.window === hedef?.window,
        ),
      )
    bilgi(pencereler.length + " windows found. Select a window to inspect it.")
  })
el("target").onchange = () => bekle(() => sec(pencereler[el("target").selectedIndex - 1] ?? null))
el("observe").onclick = () =>
  bekle(async () => {
    anlik = null
    satirlar(await iste("observe"))
    bilgi("Window text refreshed.")
  })
async function calistir(op) {
  const value = el("value").value
  if (!hedef) {
    yuz("is")
    const veri = await iste("demo", { value })
    satirlar(veri.view)
    sonuc(veri.report)
    requestAnimationFrame(() => el("value").select())
    return
  }
  if (!anlik) throw Error("Read the window again first.")
  const task = {
    snapshot: anlik,
    template: el("template").value,
    expected: el("expected").value,
    value: value || null,
  }
  if (op !== "preview") anlik = null
  bilgi("Waiting for the local agent…")
  const r = await iste(op, { task })
  sonuc(r)
  if (op === "preview")
    bilgi(
      r.cache === "miss"
        ? "Cache miss · No actions performed."
        : r.steps.map((s) => s.op + " [" + s.target + "]").join(" → "),
    )
  else el("rows").replaceChildren(metin("p", "Read again to inspect the result."))
}
el("task").onsubmit = (e) => {
  e.preventDefault()
  bekle(() => calistir("run"))
}
for (const op of ["preview", "replay"]) el(op).onclick = () => bekle(() => calistir(op))
async function kayitlar() {
  const liste = await iste("cache")
  const alan = el("records")
  alan.replaceChildren()
  if (!liste.length) alan.append(metin("p", "Run a workflow to create the first record."))
  for (const id of liste) {
    const satir = metin("div", "", "record")
    const sil = metin("button", "Forget")
    sil.onclick = () => {
      if (sil.textContent === "Forget") {
        sil.textContent = "Confirm removal"
        return
      }
      bekle(async () => {
        await iste("forget", { id })
        await kayitlarYenile()
      })
    }
    satir.append(metin("span", id, "hash"), sil)
    alan.append(satir)
  }
}
async function kayitlarYenile() {
  await kayitlar()
  bilgi("Removed one record.")
}
for (const dugme of document.querySelectorAll("nav button"))
  dugme.onclick = () =>
    bekle(async () => {
      for (const d of document.querySelectorAll("nav button"))
        d.classList.toggle("active", d === dugme)
      for (const s of document.querySelectorAll("section")) s.hidden = s.id !== dugme.dataset.tab
      bilgi("")
      if (!el("cache").hidden) await kayitlar()
      if (!el("mcp").hidden) {
        el("config").value = JSON.stringify(await iste("config"), null, 2)
        el("scope").textContent = baslik()
      }
    })
el("copy").onclick = async () => {
  el("config").select()
  try {
    await navigator.clipboard.writeText(el("config").value)
    bilgi("Copied configuration.")
  } catch {
    bilgi(
      document.execCommand("copy")
        ? "Copied configuration."
        : "Press Ctrl+C to copy the selected configuration.",
    )
  }
}
bekle(() => sec(null)).then(() => {
  if (anlik) yuz("bosta")
})
