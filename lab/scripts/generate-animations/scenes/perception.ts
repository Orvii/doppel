import { C, E, Scene, T, doc, backdrop, eyebrow, chip, rect, at, I, onKF, box, signal, route, spinner, button, type KF } from "../lib"

// 04 — Perception: accessibility first; on "look", exactly one user-selected mode.
export default function perception() {
  const W = 1200
  const H = 560
  const D = 18
  const s = new Scene(D, 11.1, "perception")
  const out: string[] = []
  out.push(backdrop(s, W, H, { glow: [600, 260] }))
  out.push(eyebrow(40, 34, "Doppel · Perception"))
  out.push(chip(1160, 31, "User-selected mode · no automatic fallback", { anchor: "end" }))
  out.push(T(40, 74, "Accessibility first. Pixels only when you opt in.", { size: 21, weight: 600, ls: -0.2, max: 700 }))

  // scenario windows: A 0–5.6, B 5.6–11.6, C 11.6–17.6
  const S = [0, 5.8, 11.8]
  const len = 5.8
  const vis = (i: number): KF[] =>
    i === 0
      ? [
          [0, { o: 1 }],
          [S[1] - 0.3, { o: 1 }],
          [S[1], { o: 0 }],
          [D - 0.3, { o: 0 }],
          [D, { o: 1 }],
        ]
      : onKF(S[i] - 0.05, S[i] + len - 0.3, 0.25)

  // column geometry
  const A = { x: 40, w: 240 }
  const B = { x: 304, w: 256 }
  const Cc = { x: 604, w: 256 }
  const Dd = { x: 884, w: 276 }
  const top = 96
  const y0 = 128
  const y1 = 420
  const heads: [number, string][] = [
    [A.x, "SCENARIO"],
    [B.x, "ACCESSIBILITY TREE"],
    [Cc.x, "ON LOOK · ONE MODE"],
    [Dd.x, "MAIN MODEL RECEIVES"],
  ]
  for (const [x, h] of heads) out.push(T(x, top + 12, h, { size: 11, mono: true, fill: C.text3, ls: 0.6 }))
  out.push(T(B.x + B.w, top + 12, "every session", { size: 11, fill: C.accent, anchor: "end" }))
  out.push(T(Cc.x + Cc.w, top + 12, "chosen at launch", { size: 11, fill: C.purple, anchor: "end" }))

  // ── Column A: scenario cards ─────────────────────────────────────────────
  out.push(box(A.x, y0, A.w, y1 - y0, { rx: 12, fill: C.surface }))
  const scen: [string, string, string][] = [
    ["A", "Labeled button", "Resolved from the tree"],
    ["B", "Text inside an image", "Read with local OCR"],
    ["C", "Unlabeled icon button", "Described by vision helper"],
  ]
  scen.forEach(([k, title, outcome], i) => {
    const t0 = S[i]
    const g: string[] = []
    g.push(T(A.x + 18, y0 + 28, `SCENARIO ${k}`, { size: 10.5, mono: true, fill: C.text2, ls: 1 }))
    g.push(T(A.x + 18, y0 + 50, title, { size: 15, weight: 600, max: A.w - 36 }))
    // snippet
    const sx = A.x + 18
    const sy = y0 + 72
    const sw = A.w - 36
    g.push(rect(sx + 0.5, sy + 0.5, sw - 1, 132, { rx: 8, fill: C.bg2, stroke: C.border }))
    if (i === 0) {
      g.push(T(sx + 14, sy + 26, "Export report", { size: 12.5, weight: 600 }))
      g.push(T(sx + 14, sy + 46, "Q4 summary · 12 pages", { size: 11.5, fill: C.text3 }))
      g.push(button(sx + 14, sy + 86, 76, 28, "Cancel", { size: 12 }))
      const exp = button(sx + 98, sy + 86, 76, 28, "Export", { primary: true, size: 12 })
      g.push(s.A([[0, { s: 1 }], [t0 + 2.85, { s: 1 }], [t0 + 2.9, { s: 0.93 }, E.out], [t0 + 3.1, { s: 1 }]], exp, { origin: "center" }))
      g.push(s.A(onKF(t0 + 0.4, t0 + 3.4, 0.2), rect(sx + 94.5, sy + 82.5, 83, 35, { rx: 8, stroke: C.accent })))
    } else if (i === 1) {
      const hatch = s.id("h")
      s.defs.push(`<pattern id="${hatch}" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0v6" stroke="#fff" stroke-opacity=".04" stroke-width="2"/></pattern>`)
      g.push(rect(sx + 14, sy + 14, sw - 28, 72, { rx: 6, fill: "#15171D" }), rect(sx + 14, sy + 14, sw - 28, 72, { rx: 6, fill: `url(#${hatch})` }))
      g.push(T(sx + sw / 2, sy + 61, "482913", { size: 30, weight: 700, fill: "#D9DCE2", anchor: "middle", ls: 2 }))
      g.push(T(sx + 14, sy + 108, "canvas · no accessible text", { size: 11, mono: true, fill: C.text3 }))
      g.push(s.A(onKF(t0 + 0.4, t0 + 4.9, 0.2), rect(sx + 10.5, sy + 10.5, sw - 21, 79, { rx: 8, stroke: C.accent })))
    } else {
      // toolbar with unlabeled icon buttons
      const bx = sx + 14
      const icons = [I.search(C.text2), I.layers(C.text2), "", I.spark(C.text2)]
      icons.forEach((ico, j) => {
        const x = bx + j * 44
        g.push(rect(x + 0.5, sy + 20.5, 35, 35, { rx: 7, fill: C.elevated, stroke: C.border }))
        if (j === 2) g.push(`<circle cx="${x + 18}" cy="${sy + 38}" r="8" fill="#22C55E"/>`)
        else g.push(at(x + 10, sy + 30, ico))
      })
      g.push(T(sx + 14, sy + 82, "Icons without names", { size: 12, fill: C.text2 }))
      g.push(T(sx + 14, sy + 108, "push button · name \"\"", { size: 11, mono: true, fill: C.text3 }))
      const press = s.A([[0, { s: 1 }], [t0 + 4.85, { s: 1 }], [t0 + 4.9, { s: 0.9 }, E.out], [t0 + 5.1, { s: 1 }]], `<rect x="${bx + 88.5}" y="${sy + 20.5}" width="35" height="35" rx="7" fill="none" stroke="${C.accent}"/>`, { origin: "center" })
      g.push(s.A(onKF(t0 + 0.4, t0 + 5.2, 0.2), press))
    }
    // outcome
    const ot = i === 0 ? t0 + 3.0 : t0 + 4.7
    g.push(
      s.A(
        onKF(ot, t0 + len - 0.35, 0.25),
        `${rect(A.x + 18.5, y1 - 58.5, A.w - 37, 36, { rx: 8, fill: "rgba(52,211,153,.07)", stroke: "rgba(52,211,153,.35)" })}${at(A.x + 28, y1 - 48.5, I.check(C.success))}${T(A.x + 50, y1 - 36.5, outcome, { size: 12, weight: 500, max: A.w - 80 })}`,
      ),
    )
    out.push(s.A(vis(i), g.join("")))
  })

  // ── Column B: accessibility tree ─────────────────────────────────────────
  out.push(box(B.x, y0, B.w, y1 - y0, { rx: 12, fill: C.surface }))
  out.push(at(B.x + 18, y0 + 15, I.tree(C.accent)), T(B.x + 42, y0 + 27, "Window text", { size: 12.5, weight: 600 }))
  const trees: [string, string, boolean][][] = [
    [
      ['frame "Report"', "", false],
      ['push button "Cancel"', "[4]", false],
      ['push button "Export"', "[5]", true],
    ],
    [
      ['frame "Verification"', "", false],
      ['text "Name"', "[2]", false],
      ["image · no text", "", true],
      ['push button "Save"', "[3]", false],
    ],
    [
      ['frame "Editor"', "", false],
      ['push button "Search"', "[6]", false],
      ['push button ""', "[7]", true],
      ['push button "Settings"', "[8]", false],
    ],
  ]
  trees.forEach((rows, i) => {
    const t0 = S[i]
    const g: string[] = []
    rows.forEach(([label, id, key], j) => {
      const y = y0 + 62 + j * 26
      const x = B.x + 18 + (j ? 14 : 0)
      if (key) {
        const col = i === 0 ? C.accent : C.amber
        g.push(s.A(onKF(t0 + 1.15, t0 + len - 0.4, 0.2), rect(B.x + 10, y - 16, B.w - 20, 24, { rx: 5, fill: i === 0 ? "rgba(163,230,53,.08)" : "rgba(251,191,36,.08)", stroke: col, op: 0.6 })))
      }
      if (j) g.push(`<path d="M${B.x + 22.5} ${y - 22}V${y - 4.5}H${x - 4}" stroke="#3A3F4A" fill="none"/>`)
      if (id) g.push(T(x, y, id, { size: 12, mono: true, fill: C.accent }))
      g.push(T(x + (id ? 30 : 0), y, label, { size: 12, mono: true, fill: key && i ? C.amber : C.text, max: B.w - 60 }))
    })
    const verdict =
      i === 0
        ? `${at(B.x + 18, y0 + 186, I.check(C.success))}${T(B.x + 40, y0 + 198, "Target found by name", { size: 12, fill: C.text, weight: 500 })}`
        : `${at(B.x + 18, y0 + 186, I.eye(C.amber))}${T(B.x + 40, y0 + 198, i === 1 ? "Text is not exposed" : "Control has no name", { size: 12, fill: C.text, weight: 500 })}`
    g.push(s.A(onKF(t0 + 1.4, t0 + len - 0.4, 0.2), verdict))
    out.push(s.A(vis(i), g.join("")))
  })
  out.push(T(B.x + 18, y1 - 50, "Roles, names, states and", { size: 11.5, fill: C.text3 }))
  out.push(T(B.x + 18, y1 - 33, "numbered targets. No pixels.", { size: 11.5, fill: C.text3 }))

  // ── Column C: modes ──────────────────────────────────────────────────────
  // lane pill (automatic)
  const laneY = y0 + 30
  out.push(rect(Cc.x + 0.5, laneY - 13.5, Cc.w - 1, 27, { rx: 13.5, fill: C.surface, stroke: C.border }))
  out.push(`<circle cx="${Cc.x + 16}" cy="${laneY}" r="3" fill="${C.accent}"/>`, T(Cc.x + 28, laneY + 4, "Tree text", { size: 12, weight: 500 }), T(Cc.x + Cc.w - 14, laneY + 4, "automatic", { size: 11, mono: true, fill: C.text3, anchor: "end" }))
  // segmented flag control
  const segY = y0 + 76
  out.push(T(Cc.x, segY - 8, "Launch flag", { size: 11, fill: C.text3 }))
  const flags = ["off", "--ocr", "--vision-helper", "--vision"]
  const fw = [40, 54, 104, 58]
  out.push(rect(Cc.x + 0.5, segY + 0.5, Cc.w - 1, 25, { rx: 7, fill: C.bg2, stroke: C.border }))
  const extra = (Cc.w - fw.reduce((a, b) => a + b, 0)) / 4
  let cx = Cc.x
  const segPos = fw.map((w) => {
    const p = { x: cx, w: w + extra }
    cx += w + extra
    return p
  })
  // selected segment: A → off, B → --ocr, C → --vision-helper
  const sel = [0, 1, 2]
  sel.forEach((k, i) => {
    const p = segPos[k]
    out.push(s.A(vis(i), rect(p.x + 2.5, segY + 2.5, p.w - 5, 21, { rx: 5, fill: C.elevated, stroke: C.purple, op: 0.95 })))
  })
  flags.forEach((f, j) => out.push(T(segPos[j].x + segPos[j].w / 2, segY + 17, f, { size: 10.5, mono: true, fill: C.text2, anchor: "middle" })))
  // mechanism nodes
  const mech: [string, string, string, string][] = [
    ["Local OCR", "Tesseract.js on device", "text + confidence", I.scan(C.text2)],
    ["Vision helper", "separate vision model", "description", I.eye(C.text2)],
    ["Native vision", "main model sees image", "screenshot", I.image(C.text2)],
  ]
  const mY = (j: number) => y0 + 122 + j * 58
  mech.forEach(([name, sub, , icon], j) => {
    const y = mY(j)
    out.push(rect(Cc.x + 0.5, y + 0.5, Cc.w - 1, 49, { rx: 9, fill: C.surface, stroke: C.border }))
    out.push(at(Cc.x + 14, y + 17, icon), T(Cc.x + 40, y + 21, name, { size: 12.5, weight: 600 }), T(Cc.x + 40, y + 38, sub, { size: 12, fill: C.text3, max: Cc.w - 56 }))
  })
  // activity for B (OCR) and C (helper)
  const act = (j: number, i: number) => {
    const t0 = S[i]
    const y = mY(j)
    return (
      s.A(onKF(t0 + 2.9, t0 + len - 0.4, 0.2), rect(Cc.x + 0.5, y + 0.5, Cc.w - 1, 49, { rx: 9, fill: "rgba(167,139,250,.06)", stroke: C.purple })) +
      at(Cc.x + Cc.w - 20, y + 25, spinner(s, t0 + 3.0, t0 + 4.0, C.purple)) +
      s.A(onKF(t0 + 4.0, t0 + len - 0.4, 0.15), at(Cc.x + Cc.w - 28, y + 17, I.check(C.purple)))
    )
  }
  out.push(act(0, 1), act(1, 2))
  out.push(s.A(vis(0), T(Cc.x + Cc.w / 2, mY(3) + 14, "No look requested: no capture", { size: 11.5, fill: C.text3, anchor: "middle" })))
  out.push(s.A(vis(1), T(Cc.x + Cc.w / 2, mY(3) + 14, "Image stays on this machine", { size: 11.5, fill: C.text3, anchor: "middle" })))
  out.push(s.A(vis(2), T(Cc.x + Cc.w / 2, mY(3) + 14, "Only the image goes to the helper", { size: 11.5, fill: C.text3, anchor: "middle" })))

  // ── Column D: model input ────────────────────────────────────────────────
  out.push(box(Dd.x, y0, Dd.w, y1 - y0, { rx: 12, fill: C.surface }))
  out.push(at(Dd.x + 18, y0 + 15, I.cpu(C.text2)), T(Dd.x + 42, y0 + 27, "Main model", { size: 12.5, weight: 600 }), T(Dd.x + Dd.w - 18, y0 + 27, "text in · JSON out", { size: 11, fill: C.text3, anchor: "end" }))
  type Ln = [string, number, string?, number?]
  const feeds: Ln[][] = [
    [
      ['view: [5] push button "Export"', 2.0],
      ['{"op":"click","target":5}', 2.45, C.accent],
    ],
    [
      ['view: [2] text "Name" …', 2.0],
      ['{"kind":"look"}', 2.45, C.accent],
      ['ocr: "482913"', 4.3, C.purple],
      ["confidence: 93", 4.45, C.purple],
      ['{"op":"type","target":2,', 4.85, C.accent],
      ['"text":"482913"}', 4.95, C.accent, 12],
    ],
    [
      ['view: [7] push button ""', 2.0],
      ['{"kind":"look"}', 2.45, C.accent],
      ['description: "green round', 4.3, C.purple],
      ['button, no label, left of', 4.4, C.purple, 13],
      ['the settings icon"', 4.5, C.purple, 13],
      ['{"op":"click","target":7}', 4.85, C.accent],
    ],
  ]
  feeds.forEach((lines, i) => {
    const t0 = S[i]
    const g = lines
      .map(([txt, t, col, indent], j) => s.A(onKF(t0 + t, t0 + len - 0.4, 0.2), T(Dd.x + 18 + (indent ?? 0) * 0.6 * 1.0, y0 + 64 + j * 24, txt, { size: 12, mono: true, fill: col ?? C.text, max: Dd.w - 30 })))
      .join("")
    out.push(s.A(vis(i), g))
  })
  out.push(T(Dd.x + 18, y1 - 33, "Task budget: 8 turns · 2 images", { size: 11.5, fill: C.text3 }))

  // ── Bottom layer: native desktop interfaces ──────────────────────────────
  const LY = 448
  out.push(box(40, LY, 1120, 72, { rx: 12, fill: "#0D0F13" }))
  out.push(T(58, LY + 30, "NATIVE DESKTOP", { size: 10.5, mono: true, fill: C.text3, ls: 1 }), T(58, LY + 47, "INTERFACES", { size: 10.5, mono: true, fill: C.text3, ls: 1 }))
  const drv = (x: number, w: number, name: string, sub: string) =>
    `${rect(x + 0.5, LY + 12.5, w - 1, 47, { rx: 8, fill: C.surface, stroke: C.border })}${T(x + 14, LY + 32, name, { size: 12.5, weight: 600 })}${T(x + 14, LY + 49, sub, { size: 12, fill: C.text3, max: w - 24 })}`
  out.push(drv(B.x, B.w, "Rust AT-SPI2 driver", "D-Bus · text only · no capture"))
  out.push(drv(Cc.x, Cc.w, "Cua Driver", "MCP · tree + window capture"))
  out.push(T(Dd.x + 4, LY + 32, "Modes never switch on their own.", { size: 12, fill: C.text2 }), T(Dd.x + 4, LY + 49, "A failed mode stops the run.", { size: 12, fill: C.text3 }))

  // ── Routes ───────────────────────────────────────────────────────────────
  const all = [0, 1, 2]
  const spanOf = (i: number, a: number, b: number): [number, number] => [S[i] + a, S[i] + b]
  // drivers → tree (automatic)
  const pDrvTree = `M${B.x + B.w / 2} ${LY + 12}V${y1}`
  out.push(route(s, pDrvTree, all.map((i) => spanOf(i, 0.6, len - 0.5))))
  out.push(signal(s, pDrvTree, all.map((i) => spanOf(i, 0.6, 1.15))))
  // tree → model lane (automatic)
  const pLane = `M${B.x + B.w} ${laneY}H${Cc.x}M${Cc.x + Cc.w} ${laneY}H${Dd.x}`
  const pLane1 = `M${B.x + B.w} ${laneY}H${Cc.x}`
  const pLane2 = `M${Cc.x + Cc.w} ${laneY}H${Dd.x}`
  out.push(route(s, pLane, all.map((i) => spanOf(i, 1.4, len - 0.5))))
  out.push(signal(s, pLane1, all.map((i) => spanOf(i, 1.4, 1.65))), signal(s, pLane2, all.map((i) => spanOf(i, 1.7, 1.95))))
  // capture: Cua → mechanism (B: OCR, C: helper), via the gap at x = 582
  const gx = 582
  const pCap = (j: number) => `M${Cc.x + 40} ${LY + 12}V${LY - 6}H${gx}V${mY(j) + 25}H${Cc.x}`
  const pOut = (j: number) => `M${Cc.x + Cc.w} ${mY(j) + 25}H${Dd.x}`
  for (const j of [0, 1, 2]) {
    const i = j + 1
    const spans = i <= 2 ? [spanOf(i, 2.55, len - 0.5)] : []
    out.push(route(s, pCap(j), spans, C.purple, { dash: "3 4" }))
    out.push(route(s, pOut(j), i <= 2 ? [spanOf(i, 3.9, len - 0.5)] : [], C.purple, { dash: "3 4" }))
    if (i <= 2) out.push(signal(s, pCap(j), [spanOf(i, 2.55, 3.0)], C.purple), signal(s, pOut(j), [spanOf(i, 4.0, 4.3)], C.purple))
  }

  return doc(
    s,
    W,
    H,
    "How Doppel perceives a window",
    "Animated diagram. Every session starts with the window's accessibility tree, read through the Rust AT-SPI2 driver or the Cua Driver and sent to the main model as text. Scenario A: a labeled Export button is found in the tree and clicked. Scenario B: a number drawn in an image is not in the tree; the model asks to look, and because the user launched Doppel with --ocr, local OCR reads the number. Scenario C: an unlabeled icon button; with --vision-helper a separate vision model describes it. Modes are chosen by the user at launch; there is no automatic fallback.",
    out.join("\n"),
  )
}
