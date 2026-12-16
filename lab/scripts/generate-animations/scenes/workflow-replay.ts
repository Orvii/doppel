import { C, E, Scene, T, doc, backdrop, eyebrow, chip, rect, at, I, onKF, offKF, box, measure, stepRow } from "../lib"

// 07 — Workflow replay: model actions become a parameterised, fingerprinted cache entry.
export default function workflowReplay() {
  const W = 1200
  const H = 520
  const D = 18
  const RESET = 17.3
  const s = new Scene(D, 14.6, "workflow-replay")
  const out: string[] = []
  out.push(backdrop(s, W, H, { glow: [600, 240] }))
  out.push(eyebrow(40, 34, "Doppel · Workflow replay"))
  out.push(chip(1160, 31, "Format of src/cache.ts · values shortened", { anchor: "end" }))

  // stage chips
  const stages: [string, number, number][] = [
    ["Collect", 0.4, 2.6],
    ["Extract parameter", 2.6, 5.0],
    ["Fingerprint states", 5.0, 7.6],
    ["Verify", 7.6, 9.0],
    ["Store locally", 9.0, 11.0],
    ["Reuse", 11.0, 16.0],
  ]
  let sx = 40
  const gap = 10
  const total = stages.reduce((a, [l]) => a + measure(l, 12, 500) + 44, 0) + gap * (stages.length - 1)
  sx = 600 - total / 2
  stages.forEach(([label, a, b], i) => {
    const w = measure(label, 12, 500) + 44
    out.push(rect(sx + 0.5, 60.5, w - 1, 27, { rx: 13.5, fill: C.surface, stroke: C.border }))
    out.push(T(sx + 14, 78, String(i + 1), { size: 11, mono: true, fill: C.text3 }))
    out.push(T(sx + 28, 78.5, label, { size: 12, fill: C.text3, weight: 500 }))
    out.push(s.A(onKF(a, b, 0.2), `${rect(sx + 0.5, 60.5, w - 1, 27, { rx: 13.5, fill: "rgba(163,230,53,.08)", stroke: C.accent })}${T(sx + 14, 78, String(i + 1), { size: 11, mono: true, fill: C.accent })}${T(sx + 28, 78.5, label, { size: 12, fill: C.text, weight: 500 })}`))
    out.push(s.A(onKF(b, RESET, 0.2), at(sx + w - 6, 63, `<circle r="5" fill="${C.bg}" stroke="${C.success}"/><path d="M-2.2 0l1.5 1.5 3-3" stroke="${C.success}" stroke-width="1.3" fill="none" stroke-linecap="round"/>`)))
    if (i < stages.length - 1) out.push(`<path d="M${sx + w + 2} 74H${sx + w + gap - 2}" stroke="${C.border}"/>`)
    sx += w + gap
  })

  const PY = 108
  const PH = 372
  const mono = (x: number, y: number, t: string, fill: string = C.text, size = 12) => T(x, y, t, { size, mono: true, fill })
  const cw = 12 * 0.6

  // ── Column 1: model actions + template ───────────────────────────────────
  const X1 = 40
  const W1 = 360
  out.push(box(X1, PY, W1, PH, { rx: 12, fill: C.surface }))
  out.push(at(X1 + 18, PY + 15, I.cpu(C.text3)), T(X1 + 42, PY + 27, "PLANNED ACTIONS", { size: 10.5, mono: true, fill: C.text2, ls: 1 }), T(X1 + W1 - 18, PY + 27, "model output", { size: 11, fill: C.text3, anchor: "end" }))
  const l1: [string, number, number][] = [
    ['{"kind":"act","actions":[', 0, 0.5],
    ['{"op":"type","target":2,"text":"Orvii"},', 2, 0.9],
    ['{"op":"select","target":6},', 2, 1.3],
    ['{"op":"click","target":8}', 2, 1.7],
    [']}', 0, 2.0],
  ]
  const ly = (i: number) => PY + 62 + i * 22
  l1.forEach(([code, ind, t], i) => {
    const x = X1 + 18 + ind * cw
    if (i === 1) {
      // split so the text field can fade out after extraction
      const keep = '{"op":"type","target":2'
      const drop = ',"text":"Orvii"'
      out.push(s.A(onKF(t, RESET, 0.2), mono(x, ly(i), keep)))
      out.push(s.A([[0, { o: 0 }], [t, { o: 0 }], [t + 0.2, { o: 1 }], [4.3, { o: 1 }], [4.7, { o: 0.25 }], [RESET, { o: 0.25 }], [RESET + 0.2, { o: 0 }]], mono(x + keep.length * cw, ly(i), drop)))
      out.push(s.A(onKF(t, RESET, 0.2), mono(x + (keep.length + drop.length) * cw, ly(i), "},")))
      // strike line across the dropped field
      out.push(s.A(onKF(4.5, RESET, 0.2), rect(x + keep.length * cw, ly(i) - 4.5, drop.length * cw, 1.2, { fill: C.text2 })))
      // value highlight
      const vx = x + (keep.length + 9) * cw
      out.push(s.A(onKF(2.8, 4.4, 0.2), rect(vx - 3, ly(i) - 13, 5 * cw + 6, 18, { rx: 4, fill: C.accent, op: 0.18 })))
    } else out.push(s.A(onKF(t, RESET, 0.2), mono(x, ly(i), code)))
  })
  // template + expected
  const tY = PY + 206
  out.push(T(X1 + 18, tY, "TASK TEMPLATE", { size: 10, mono: true, fill: C.text3, ls: 1 }))
  out.push(rect(X1 + 16.5, tY + 10.5, W1 - 33, 33, { rx: 7, fill: C.bg2, stroke: C.border }))
  out.push(s.A(offKF(3.9, RESET, 0.25), mono(X1 + 28, tY + 32, "Enter Orvii, select Green and save")))
  out.push(s.A(onKF(3.9, RESET, 0.25), `${mono(X1 + 28, tY + 32, "Enter")}${mono(X1 + 28 + 6 * cw, tY + 32, "{value}", C.accent)}${mono(X1 + 28 + 13 * cw, tY + 32, ", select Green and save")}`))
  const eY = tY + 74
  out.push(T(X1 + 18, eY, "EXPECTED RESULT", { size: 10, mono: true, fill: C.text3, ls: 1 }))
  out.push(rect(X1 + 16.5, eY + 10.5, W1 - 33, 33, { rx: 7, fill: C.bg2, stroke: C.border }))
  out.push(`${mono(X1 + 28, eY + 32, "Saved")}${mono(X1 + 28 + 6 * cw, eY + 32, "{value}", C.accent)}${mono(X1 + 28 + 14 * cw, eY + 32, "Green")}`)
  // flying value
  const from = { x: X1 + 18 + 2 * cw + 32 * cw, y: ly(1) }
  const to = { x: X1 + 28 + 6 * cw, y: tY + 32 }
  out.push(
    s.A(
      [
        [0, { x: 0, y: 0, o: 0 }],
        [3.1, { x: 0, y: 0, o: 0 }, E.lin],
        [3.15, { x: 0, y: 0, o: 1 }, E.io],
        [3.85, { x: to.x - from.x, y: to.y - from.y, o: 1 }],
        [4.0, { x: to.x - from.x, y: to.y - from.y, o: 0 }, E.step],
        [4.01, { x: 0, y: 0, o: 0 }],
      ],
      `${rect(from.x - 4, from.y - 14, 5 * cw + 8, 20, { rx: 5, fill: C.accent })}${mono(from.x, from.y, "Orvii", C.accentInk)}`,
    ),
  )
  out.push(s.A(onKF(4.4, RESET, 0.25), T(X1 + 18, PY + PH - 20, "The typed value is never written to disk.", { size: 11.5, fill: C.text2 })))

  // ── Column 2: recorded entry ─────────────────────────────────────────────
  const X2 = 420
  const W2 = 380
  out.push(box(X2, PY, W2, PH, { rx: 12, fill: C.surface }))
  out.push(at(X2 + 18, PY + 15, I.replay(C.text3)), T(X2 + 42, PY + 27, "RECORDED WORKFLOW", { size: 10.5, mono: true, fill: C.text2, ls: 1 }), T(X2 + W2 - 18, PY + 27, "cache entry", { size: 11, fill: C.text3, anchor: "end" }))
  type L = [code: string, ind: number, t: number, color?: string]
  const l2: L[] = [
    ["{", 0, 5.0],
    ['"version": 1,', 1, 5.05],
    ['"key": "3f9a…c21e",', 1, 8.1, C.text],
    ['"steps": [', 1, 5.1],
    ['{"op":"type","target":2,', 2, 5.35],
    ['{"op":"select","target":6,', 2, 6.05],
    ['{"op":"click","target":8,', 2, 6.75],
    ["],", 1, 7.2],
    ['"checksum": "71d0…9b4a"', 1, 8.4],
    ["}", 0, 7.2],
  ]
  const ly2 = (i: number) => PY + 62 + i * 22
  const after: [number, string, number][] = [
    [4, '"after":"a41f…"}', 5.75],
    [5, '"after":"9c07…"}', 6.45],
    [6, '"after":"e5b2…"}', 7.15],
  ]
  l2.forEach(([code, ind, t, col], i) => {
    out.push(s.A(onKF(t, RESET, 0.2), mono(X2 + 18 + ind * 2 * cw, ly2(i), code, col ?? C.text)))
  })
  after.forEach(([row, code, t]) => {
    const base = l2[row][0].length
    const x = X2 + 18 + 4 * cw + base * cw
    out.push(s.A(onKF(t, RESET, 0.2), mono(x, ly2(row), code, C.accent)))
    out.push(s.A([[0, { o: 0 }], [t, { o: 0 }], [t + 0.1, { o: 0.35 }], [t + 0.6, { o: 0 }]], rect(x - 3, ly2(row) - 14, code.length * cw + 6, 19, { rx: 4, fill: C.accent })))
  })
  // fingerprint explainer
  out.push(s.A(onKF(5.2, 7.8, 0.25), `${at(X2 + 18, PY + 296, I.hash(C.accent))}${T(X2 + 42, PY + 308, "after = SHA-256 of the window state after the step", { size: 11.5, fill: C.text2, max: W2 - 60 })}`))
  out.push(s.A(onKF(7.8, RESET, 0.25), `${at(X2 + 18, PY + 296, I.check(C.success))}${T(X2 + 42, PY + 308, 'Verified: "Saved Orvii Green" was visible', { size: 11.5, fill: C.text, max: W2 - 60 })}`))
  out.push(s.A(onKF(8.1, RESET, 0.25), T(X2 + 42, PY + 328, "key covers window, template, expected result, start state", { size: 11, fill: C.text3, max: W2 - 60 })))

  // ── Column 3: local cache + reuse ────────────────────────────────────────
  const X3 = 820
  const W3 = 340
  out.push(box(X3, PY, W3, PH, { rx: 12, fill: C.surface }))
  out.push(at(X3 + 18, PY + 15, I.lock(C.text3)), T(X3 + 42, PY + 27, "LOCAL CACHE", { size: 10.5, mono: true, fill: C.text2, ls: 1 }), T(X3 + W3 - 18, PY + 27, "this machine", { size: 11, fill: C.text3, anchor: "end" }))
  out.push(rect(X3 + 16.5, PY + 44.5, W3 - 33, 52, { rx: 8, fill: C.bg2, stroke: C.border }))
  out.push(at(X3 + 28, PY + 54, I.folder(C.text2)), mono(X3 + 50, PY + 66, "~/.cache/orvii-doppel/v1/", C.text2, 11.5))
  out.push(s.A(onKF(9.9, RESET, 0.3), `${at(X3 + 40, PY + 74, I.file(C.accent))}${mono(X3 + 62, PY + 86, "3f9a…c21e.json", C.text, 11.5)}${T(X3 + W3 - 30, PY + 86, "0600", { size: 11, mono: true, fill: C.text3, anchor: "end" })}`))
  out.push(s.A(offKF(9.9, RESET, 0.3), mono(X3 + 62, PY + 86, "empty", C.text3, 11.5)))
  // privacy
  const priv: [string, boolean, number][] = [
    ["actions, target IDs", true, 10.1],
    ["SHA-256 digests", true, 10.25],
    ["screenshots", false, 10.4],
    ["raw window text", false, 10.55],
    ["typed values", false, 10.7],
  ]
  out.push(T(X3 + 18, PY + 124, "STORED", { size: 10, mono: true, fill: C.text3, ls: 1 }), T(X3 + 178, PY + 124, "NEVER STORED", { size: 10, mono: true, fill: C.text3, ls: 1 }))
  let yi = 0
  let yn = 0
  priv.forEach(([label, stored, t]) => {
    const x = stored ? X3 + 18 : X3 + 178
    const y = PY + 146 + (stored ? yi++ : yn++) * 22
    out.push(T(x + 18, y, label, { size: 11.5, fill: C.text2, max: 140 }))
    out.push(at(x - 2, y - 11.5, `<g transform="scale(.85)">${stored ? I.check(C.success) : I.x(C.red)}</g>`))
    out.push(s.A(onKF(t, t + 0.6, 0.15), rect(x - 6, y - 15, 152, 21, { rx: 5, fill: stored ? C.success : C.red, op: 0.12 })))
  })
  // reuse
  const RY = PY + 210
  out.push(`<path d="M${X3 + 16} ${RY - 10.5}H${X3 + W3 - 16}" stroke="${C.borderSoft}"/>`)
  out.push(T(X3 + 18, RY + 10, "REUSE", { size: 10, mono: true, fill: C.text3, ls: 1 }))
  out.push(s.A(onKF(11.1, RESET, 0.25), `${mono(X3 + 18, RY + 34, "DOPPEL_VALUE=", C.text2, 12)}${mono(X3 + 18 + 13 * cw, RY + 34, "Berkay", C.accent, 12)}`))
  const rs: [string, number, number][] = [
    ["Same start state", 11.5, 11.9],
    ['type "Berkay" · state ✓', 11.9, 12.4],
    ["select Green · state ✓", 12.4, 12.9],
    ["click Save · state ✓", 12.9, 13.4],
  ]
  rs.forEach(([label, a, b], i) => out.push(stepRow(s, X3 + 24, RY + 52 + i * 19, label, "", a, b, RESET, { size: 11.5, max: 260 })))
  out.push(s.A(onKF(13.6, RESET, 0.3), `${rect(X3 + 16.5, PY + PH - 36.5, W3 - 33, 26, { rx: 6, fill: "rgba(52,211,153,.08)", stroke: "rgba(52,211,153,.4)" })}${T(X3 + 28, PY + PH - 19, "Saved Berkay Green", { size: 12, weight: 600 })}${T(X3 + W3 - 28, PY + PH - 19, "0 model calls", { size: 11.5, mono: true, fill: C.accent, anchor: "end" })}`))

  // transfer packet col2 → col3
  out.push(
    s.A(
      [
        [0, { x: 0, o: 0 }],
        [9.1, { x: 0, o: 0 }, E.lin],
        [9.15, { x: 0, o: 1 }, E.io],
        [9.85, { x: 64, o: 1 }],
        [9.95, { x: 64, o: 0 }, E.step],
        [9.96, { x: 0, o: 0 }],
      ],
      `<rect x="${X2 + W2 - 26}" y="${PY + 66}" width="40" height="26" rx="5" fill="${C.elevated}" stroke="${C.accent}"/><path d="M${X2 + W2 - 16} ${PY + 79}h20m-5-4l5 4-5 4" stroke="${C.accent}" stroke-width="1.3" fill="none" stroke-linecap="round"/>`,
    ),
  )

  return doc(
    s,
    W,
    H,
    "Doppel workflow replay",
    "Planned actions from the model (type Orvii into target 2, select target 6, click target 8) become a reusable workflow. The value Orvii is extracted into the task template as {value} and removed from the record. Each step is stored with its action type, target ID and a SHA-256 digest of the window state after the step. The result 'Saved Orvii Green' is verified, then the entry is written to ~/.cache/orvii-doppel/v1 with mode 0600. Screenshots, raw window text and typed values are never stored. The workflow is then reused with DOPPEL_VALUE=Berkay, each state is checked and 'Saved Berkay Green' is reached with zero model calls.",
    out.join("\n"),
  )
}
