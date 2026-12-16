import { C, E, Scene, T, doc, backdrop, eyebrow, rect, at, win, I, onKF, offKF, box } from "../lib"

// 03 — Text-only computer use: a UI, its accessibility tree and a text-only model's actions.
export default function textOnly() {
  const W = 1200
  const H = 600
  const D = 18
  const RESET = 16.6
  const s = new Scene(D, 13.2, "text-only")
  const out: string[] = []
  out.push(backdrop(s, W, H, { glow: [600, 240] }))
  out.push(eyebrow(40, 34, "Doppel · Text-only computer use"))
  out.push(T(40, 84, "Computer use without screenshots.", { size: 30, weight: 600, ls: -0.4, max: 640 }))
  out.push(T(40, 110, "For accessibility-supported interfaces.", { size: 14, fill: C.text2 }))

  // stats
  const stat = (x: number, label: string) => {
    const w = 150
    return `${box(x - w, 52, w, 60, { rx: 10, fill: C.surface })}${T(x - w + 16, 74, label, { size: 10, mono: true, fill: C.text3, ls: 1 })}${s.A(offKF(11.3, RESET, 0.3), T(x - w + 16, 100, "0", { size: 24, weight: 600, mono: true }))}${s.A(onKF(11.3, RESET, 0.3), T(x - w + 16, 100, "0", { size: 24, weight: 600, mono: true, fill: C.accent }))}${at(x - 34, 84, s.A(onKF(11.3, RESET, 0.3), I.check(C.accent)))}`
  }
  out.push(stat(1000, "SCREENSHOTS"), stat(1160, "VISION CALLS"))

  // ── Preferences window ───────────────────────────────────────────────────
  const WX = 40
  const WY = 150
  const WW = 400
  out.push(win(WX, WY, WW, 300, "Preferences"))
  const px = WX + 24
  const iw = WW - 48
  out.push(T(px, 208, "Name", { size: 12, fill: C.text2, weight: 500 }))
  out.push(rect(px + 0.5, 216.5, iw - 1, 31, { rx: 6, fill: C.bg2, stroke: C.border }))
  const typed = s.typed(px + 12, 237, "Orvii", { size: 13.5, start: 8.15, cps: 12, cover: C.bg2, h: 17, hideAt: RESET + 0.4, caret: C.blue, caretFrom: 8.0, caretUntil: 8.9, seed: 3 })
  out.push(s.A(offKF(RESET, RESET + 0.35, 0.2), typed.svg))
  out.push(T(px, 276, "Colors", { size: 12, fill: C.text2, weight: 500 }))
  out.push(rect(px + 0.5, 284.5, iw - 1, 63, { rx: 6, fill: C.bg2, stroke: C.border }))
  out.push(s.A(onKF(9.25, RESET, 0.12), `${rect(px + 3, 317, iw - 6, 28, { rx: 4, fill: "rgba(96,165,250,.16)" })}${at(px + iw - 28, 323, I.check(C.blue, 1.5))}`))
  out.push(`<circle cx="${px + 18}" cy="301" r="5" fill="${C.blue}"/>`, T(px + 32, 305.5, "Blue", { size: 13.5 }))
  out.push(`<circle cx="${px + 18}" cy="331" r="5" fill="#22C55E"/>`, T(px + 32, 335.5, "Green", { size: 13.5 }))
  const saveBtn = `${rect(px + 0.5, 368.5, 95, 31, { rx: 6, fill: C.text, stroke: C.text })}${T(px + 48, 389, "Save", { size: 13.5, weight: 600, fill: C.bg, anchor: "middle" })}`
  out.push(s.A([[0, { s: 1 }], [10.2, { s: 1 }], [10.25, { s: 0.93 }, E.out], [10.45, { s: 1 }]], saveBtn, { origin: "center" }))
  out.push(T(px, 431, "Status:", { size: 13, fill: C.text3 }))
  out.push(s.A(offKF(10.5, RESET, 0.15), T(px + 56, 431, "Ready", { size: 13, fill: C.text2 })))
  out.push(s.A(onKF(10.5, RESET, 0.15), T(px + 56, 431, "Saved Orvii Green", { size: 13, fill: C.success, weight: 500 })))

  // driver calls panel
  out.push(box(WX, 466, WW, 94, { rx: 10, fill: C.surface }))
  out.push(T(WX + 18, 489, "AT-SPI2 CALLS · RUST DRIVER", { size: 10, mono: true, fill: C.text3, ls: 1 }))
  const calls: [string, string, number][] = [
    ["type  ", "EditableText.set_text_contents", 7.9],
    ["select", "Selection.select_child", 9.0],
    ["click ", "Action.do_action", 10.0],
  ]
  calls.forEach(([op, call, t], i) => {
    const y = 511 + i * 18
    out.push(T(WX + 18, y, op.trim(), { size: 11.5, mono: true, fill: C.text2 }))
    out.push(T(WX + 72, y, "→", { size: 11.5, mono: true, fill: C.text3 }))
    out.push(T(WX + 92, y, call, { size: 11.5, mono: true, fill: C.text3 }))
    out.push(s.A(onKF(t, t + 1.0, 0.15), T(WX + 92, y, call, { size: 11.5, mono: true, fill: C.accent })))
  })

  // ── Accessibility tree ───────────────────────────────────────────────────
  const TX = 560
  const TY = 140
  const TW = 600
  out.push(box(TX, TY, TW, 252, { rx: 12, fill: C.surface }))
  out.push(at(TX + 20, TY + 15, I.tree(C.text3)))
  out.push(T(TX + 44, TY + 27, "ACCESSIBILITY TREE", { size: 10.5, mono: true, fill: C.text2, ls: 1 }))
  out.push(T(TX + TW - 20, TY + 27, "AT-SPI2 · D-Bus · simplified", { size: 11, fill: C.text3, anchor: "end" }))
  const rowY = (i: number) => TY + 64 + i * 26
  type Node = { level: number; id?: string; text: string; after?: string; t?: number }
  const nodes: Node[] = [
    { level: 0, text: "Window: Preferences" },
    { level: 1, id: "[2]", text: "TextField: Name", after: 'TextField: Name = "Orvii"', t: 8.7 },
    { level: 1, text: "List: Colors" },
    { level: 2, id: "[4]", text: "Blue" },
    { level: 2, id: "[6]", text: "Green", after: "Green · selected", t: 9.35 },
    { level: 1, id: "[8]", text: "Button: Save" },
    { level: 1, text: "Status: Ready", after: "Status: Saved Orvii Green", t: 10.6 },
  ]
  const cw = 13 * 0.6
  const gx = TX + 28
  const lvX = (l: number) => gx + l * 24
  const guide = "#3A3F4A"
  // tree guides drawn as vectors (font independent)
  out.push(`<path d="M${gx + 4.5} ${rowY(0) + 6}V${rowY(6) - 4.5}M${gx + 28.5} ${rowY(2) + 6}V${rowY(4) - 4.5}" stroke="${guide}"/>`)
  nodes.forEach((n, i) => {
    if (n.level) out.push(`<path d="M${lvX(n.level - 1) + 4.5} ${rowY(i) - 4.5}H${lvX(n.level) - 5}" stroke="${guide}"/>`)
  })
  // UI anchor points for each node
  const ui: { x: number; y: number; box: [number, number, number, number] }[] = [
    { x: WX + WW, y: WY + 17, box: [WX + 2, WY + 2, WW - 4, 32] },
    { x: px + iw, y: 232, box: [px - 3, 213.5, iw + 6, 37] },
    { x: px + iw, y: 316, box: [px - 3, 281.5, iw + 6, 69] },
    { x: px + iw, y: 301, box: [px, 287, iw, 28] },
    { x: px + iw, y: 331, box: [px, 317, iw, 28] },
    { x: px + 96, y: 384, box: [px - 3, 365.5, 102, 37] },
    { x: px + 196, y: 427, box: [px - 4, 414, 204, 24] },
  ]
  // highlight windows for each node: scan, then actions
  const scanStart = 0.9
  const scanStep = 0.55
  const spans: [number, number][][] = nodes.map((_, i) => [[scanStart + i * scanStep, scanStart + (i + 1) * scanStep]])
  spans[1].push([7.85, 8.95])
  spans[4].push([8.95, 9.95])
  spans[5].push([9.95, 10.9])
  spans[6].push([10.45, 11.2])
  nodes.forEach((n, i) => {
    const y = rowY(i)
    const fr = s.fade(spans[i], 0.15)
    // row highlight
    out.push(s.A(fr, rect(TX + 12, y - 17, TW - 24, 25, { rx: 5, fill: "rgba(163,230,53,.07)", stroke: "rgba(163,230,53,.35)" })))
    let x = lvX(n.level) - (n.level ? 0 : 4)
    if (n.id) {
      out.push(T(x, y, n.id, { size: 13, mono: true, fill: C.accent }))
      x += (n.id.length + 1) * cw
    }
    if (n.after && n.t) {
      out.push(s.A(offKF(n.t, RESET, 0.2), T(x, y, n.text, { size: 13, mono: true, fill: C.text })))
      out.push(s.A(onKF(n.t, RESET, 0.2), T(x, y, n.after, { size: 13, mono: true, fill: C.success })))
    } else out.push(T(x, y, n.text, { size: 13, mono: true, fill: C.text }))
    // UI outline + connector
    const u = ui[i]
    const [bx, by, bw, bh] = u.box
    out.push(s.A(fr, rect(bx + 0.5, by + 0.5, bw - 1, bh - 1, { rx: 6, stroke: C.accent, op: 0.85 })))
    const x2 = TX - 2
    const y2 = y - 4.5
    const d = `M${u.x + 4} ${u.y}C${u.x + 70} ${u.y} ${x2 - 70} ${y2} ${x2} ${y2}`
    out.push(`<path d="${d}" stroke="${C.border}" stroke-dasharray="2 4" opacity=".55"/>`)
    out.push(s.A(fr, `<path d="${d}" stroke="${C.accent}" stroke-width="1.3"/><circle cx="${u.x + 4}" cy="${u.y}" r="2.5" fill="${C.accent}"/><circle cx="${x2}" cy="${y2}" r="2.5" fill="${C.accent}"/>`))
  })

  // ── Model panel ──────────────────────────────────────────────────────────
  const MY = 408
  out.push(box(TX, MY, TW, 152, { rx: 12, fill: C.surface }))
  out.push(at(TX + 20, MY + 15, I.text(C.text3)))
  out.push(T(TX + 44, MY + 27, "TEXT-ONLY MODEL", { size: 10.5, mono: true, fill: C.text2, ls: 1 }))
  out.push(T(TX + TW - 20, MY + 27, "input: tree text · output: JSON actions", { size: 11, fill: C.text3, anchor: "end" }))
  const lines: [string, number, number, number][] = [
    ['{"op":"type","target":2,"text":"Orvii"}', 5.3, 7.85, 8.95],
    ['{"op":"select","target":6}', 6.2, 8.95, 9.95],
    ['{"op":"click","target":8}', 6.8, 9.95, 10.9],
    ['{"kind":"done","evidence":"Saved Orvii Green"}', 11.0, 0, 0],
  ]
  const thinking = s.A(onKF(4.85, 5.3, 0.15), `${[0, 1, 2]
    .map((i) =>
      s.A(
        [
          [0, { o: 0.3 }],
          [4.85 + i * 0.12, { o: 0.3 }],
          [5.0 + i * 0.12, { o: 1 }],
          [5.2 + i * 0.12, { o: 0.3 }],
        ],
        `<circle cx="${TX + 30 + i * 9}" cy="${MY + 52}" r="2.5" fill="${C.text2}"/>`,
      ),
    )
    .join("")}`)
  out.push(thinking)
  lines.forEach(([code, t, a, b], i) => {
    const y = MY + 57 + i * 24
    if (a) out.push(s.A(s.fade([[a, b]], 0.15), rect(TX + 12, y - 16, TW - 24, 23, { rx: 5, fill: "rgba(163,230,53,.07)" })))
    if (a) out.push(s.A(s.fade([[a, b]], 0.15), rect(TX + 12, y - 16, 2.5, 23, { rx: 1, fill: C.accent })))
    const color = i === 3 ? C.success : C.text
    const tw = s.typed(TX + 24, y, code, { size: 13, mono: true, start: t, cps: 55, cover: C.surface, h: 16, hideAt: RESET + 0.4, fill: color, caret: C.text2, caretFrom: t - 0.05, caretUntil: t + code.length / 55 + 0.2, seed: i + 2 })
    out.push(s.A(offKF(RESET, RESET + 0.35, 0.2), tw.svg))
  })

  return doc(
    s,
    W,
    H,
    "Computer use without screenshots",
    "Split screen. Left: a Preferences window with a Name field, a Colors list with Blue and Green, a Save button and a status label. Right: its accessibility tree with target IDs 2 for the Name field, 6 for Green and 8 for Save. Each tree node and its UI element are highlighted together. A text-only model returns three JSON actions: type Orvii into target 2, select target 6, click target 8. The window updates to 'Saved Orvii Green'. Screenshots: 0. Vision calls: 0. For accessibility-supported interfaces.",
    out.join("\n"),
  )
}
