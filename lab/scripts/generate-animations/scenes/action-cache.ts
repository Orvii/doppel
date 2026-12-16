import { C, E, Scene, T, doc, backdrop, eyebrow, chip, rect, line, at, I, stepRow, onKF, measure, box, type KF } from "../lib"
import { testForm } from "./form"

// 02 — Action cache: a first run with model planning, then a cached replay with a new value.
export default function actionCache() {
  const W = 1200
  const H = 620
  const D = 20
  const RESET = 18.6
  const s = new Scene(D, 16, "action-cache")
  const out: string[] = []
  out.push(backdrop(s, W, H, { glow: [600, 260] }))
  out.push(eyebrow(40, 34, "Doppel · Action cache"))
  out.push(chip(1160, 31, "Illustrative timing · not a benchmark", { anchor: "end" }))

  const PY = 60
  const PW = 536
  const PH = 444

  type Step = [label: string, detail: string, a: number, b: number]
  const panel = (
    x: number,
    o: {
      kicker: string
      title: string
      task: string
      value: string
      valueColor: string
      steps: Step[]
      calls: { values: string[]; times: number[]; colors?: string[] }
      form: { tType: number; tSelect: number; tClick: number; tStatus: number; cps: number }
      bar: [number, number, number]
      accent: string
    },
  ) => {
    const p: string[] = []
    p.push(box(x, PY, PW, PH, { rx: 14, fill: C.surface }))
    p.push(T(x + 24, PY + 30, o.kicker, { size: 11, mono: true, fill: o.accent, ls: 1.2 }))
    p.push(T(x + 24, PY + 56, o.title, { size: 19, weight: 600 }))
    p.push(T(x + PW - 24, PY + 30, "MODEL CALLS", { size: 10, mono: true, fill: C.text3, ls: 1, anchor: "end" }))
    const vals = o.calls.values
    vals.forEach((v, i) => {
      const a = o.calls.times[i]
      const b = i + 1 < vals.length ? o.calls.times[i + 1] : RESET
      const color = o.calls.colors?.[i] ?? C.text
      const frames: KF[] = i === 0 ? [[0, { o: 1 }], [b, { o: 1 }], [b + 0.15, { o: 0 }], [RESET, { o: 0 }], [RESET + 0.25, { o: 1 }]] : onKF(a, b, 0.15)
      const bump: KF[] = i === 0 ? [[0, { y: 0 }]] : [[0, { y: 0 }], [a, { y: 6 }, E.out], [a + 0.35, { y: 0 }]]
      p.push(s.A(frames, s.A(bump, T(x + PW - 24, PY + 60, v, { size: 26, weight: 600, fill: color, anchor: "end", mono: true }))))
    })
    // task line
    const tx = x + 24
    const ty = PY + 76
    const tw = PW - 48
    p.push(rect(tx + 0.5, ty + 0.5, tw - 1, 33, { rx: 8, fill: C.bg2, stroke: C.border }))
    p.push(at(tx + 12, ty + 9, `<g transform="scale(.9)">${I.terminal(C.text3)}</g>`))
    const pre = o.task.slice(0, o.task.indexOf(o.value))
    const vx = tx + 38 + measure(pre, 12.5, 400, true)
    p.push(rect(vx - 3, ty + 8, measure(o.value, 12.5, 400, true) + 6, 18, { rx: 4, fill: o.valueColor, op: 0.16 }))
    p.push(T(tx + 38, ty + 21.5, o.task, { size: 12.5, mono: true, fill: C.text, max: tw - 50 }))
    // form
    const f = testForm(s, x + 24, PY + 126, 220, { value: o.value, status: `Saved ${o.value} Green`, reset: RESET, seed: o.value.length, ...o.form })
    p.push(f.svg)
    // steps
    const sx = x + 274
    o.steps.forEach(([label, detail, a, b], i) => {
      const y = PY + 146 + i * 35
      if (i) p.push(line(sx + 0.5, y - 26, sx + 0.5, y - 9, C.borderSoft))
      p.push(stepRow(s, sx, y, label, detail, a, b, RESET, { max: 150, detailX: x + PW - 24, detailMax: 92 }))
    })
    // illustrative duration bar
    const by = PY + 412
    p.push(T(sx - 6, by + 4, "Run time", { size: 11, fill: C.text3 }))
    const bx = sx + 58
    const bw = x + PW - 24 - bx
    p.push(rect(bx, by - 2, bw, 4, { rx: 2, fill: C.border }))
    const [a, b, frac] = o.bar
    p.push(
      s.A(
        [
          [0, { sx: 0.0001, o: 1 }, E.lin],
          [a, { sx: 0.0001, o: 1 }, E.lin],
          [b, { sx: frac, o: 1 }],
          [RESET, { sx: frac, o: 1 }],
          [RESET + 0.4, { sx: frac, o: 0 }, E.step],
          [RESET + 0.41, { sx: 0.0001, o: 1 }],
        ],
        rect(bx, by - 2, bw, 4, { rx: 2, fill: o.accent }),
        { origin: "left center" },
      ),
    )
    return p.join("")
  }

  const L = 40
  const R = 1200 - 40 - PW
  out.push(
    panel(L, {
      kicker: "FIRST RUN",
      title: "Agent planning",
      task: "Enter Orvii, select Green and save.",
      value: "Orvii",
      valueColor: C.blue,
      steps: [
        ["Read accessibility tree", "AT-SPI", 0.8, 1.7],
        ["Model planning", "OpenCode SDK", 1.7, 4.3],
        ['Type "Orvii"', "target 2", 4.3, 5.3],
        ["Select Green", "target 6", 5.3, 6.1],
        ["Click Save", "target 8", 6.1, 6.9],
        ["Verify result", "evidence ✓", 6.9, 8.2],
        ["Record workflow", "3 steps", 8.2, 9.2],
      ],
      calls: { values: ["0", "1", "2"], times: [0, 2.0, 7.25] },
      form: { tType: 4.45, tSelect: 5.6, tClick: 6.4, tStatus: 6.6, cps: 12 },
      bar: [0.8, 9.2, 1],
      accent: C.blue,
    }),
  )
  out.push(
    panel(R, {
      kicker: "CACHED RUN",
      title: "Workflow replay",
      task: "Enter Berkay, select Green and save.",
      value: "Berkay",
      valueColor: C.accent,
      steps: [
        ["Cache lookup", "key match", 10.45, 10.75],
        ["Window state matches", "sha-256 ✓", 10.75, 11.05],
        ["Substitute {value}", "Berkay", 11.05, 11.35],
        ['Type "Berkay"', "state ✓", 11.35, 11.7],
        ["Select Green", "state ✓", 11.7, 12.0],
        ["Click Save", "state ✓", 12.0, 12.3],
        ["Verify result", "evidence ✓", 12.3, 12.7],
      ],
      calls: { values: ["0", "0"], times: [0, 12.7], colors: [C.text, C.accent] },
      form: { tType: 11.38, tSelect: 11.8, tClick: 12.1, tStatus: 12.22, cps: 30 },
      bar: [10.45, 12.7, (12.7 - 10.45) / (9.2 - 0.8)],
      accent: C.accent,
    }),
  )

  // cache node between the panels
  const cx = 600
  const cy = PY + 250
  out.push(line(L + PW, cy + 0.5, cx - 15, cy + 0.5, C.border), line(cx + 15, cy + 0.5, R, cy + 0.5, C.border))
  out.push(`<circle cx="${cx}" cy="${cy}" r="15.5" fill="${C.surface}" stroke="${C.border}"/>`)
  out.push(s.A(onKF(9.75, RESET, 0.25), `<circle cx="${cx}" cy="${cy}" r="15.5" fill="rgba(163,230,53,.08)" stroke="${C.accent}" stroke-opacity=".7"/>`))
  out.push(at(cx - 8, cy - 8, I.db(C.text2)))
  out.push(T(cx, cy + 34, "local", { size: 10, mono: true, fill: C.text3, anchor: "middle" }))
  out.push(T(cx, cy + 47, "cache", { size: 10, mono: true, fill: C.text3, anchor: "middle" }))
  const dot = (x1: number, x2: number, a: number, b: number) =>
    s.A(
      [
        [0, { x: x1, o: 0 }],
        [a, { x: x1, o: 0 }, E.lin],
        [a + 0.08, { x: x1, o: 1 }, E.io],
        [b, { x: x2, o: 1 }],
        [b + 0.1, { x: x2, o: 0 }, E.step],
        [b + 0.11, { x: x1, o: 0 }],
      ],
      `<circle cx="0" cy="${cy}" r="3.5" fill="${C.accent}"/>`,
    )
  out.push(dot(L + PW - 4, cx - 16, 9.2, 9.75), dot(cx + 16, R + 4, 10.15, 10.45))

  // closing message
  const msg = `${T(600, 551, "Learn once. Replay with new inputs.", { size: 26, weight: 600, anchor: "middle", max: 600 })}${T(600, 580, "A replay runs only when the window matches the recorded state. The typed value is substituted, never stored.", { size: 13, fill: C.text2, anchor: "middle", max: 900 })}`
  out.push(s.show(13.2, RESET - 0.2, msg, 0.5, { rise: 10 }))
  const hint = `${at(600 - 262, 548, I.key(C.text3))}${T(600 - 240, 560, "Cache key: window · task template · expected result · initial window state", { size: 12.5, fill: C.text3, max: 520 })}`
  out.push(s.A([[0, { o: 1 }], [12.7, { o: 1 }], [13.0, { o: 0 }], [RESET + 0.2, { o: 0 }], [RESET + 0.6, { o: 1 }]], hint))

  return doc(
    s,
    W,
    H,
    "Doppel action cache: first run versus cached replay",
    "Side-by-side comparison. First run: Doppel reads the accessibility tree, plans with a model, types Orvii, selects Green, clicks Save, verifies 'Saved Orvii Green' and records the workflow, using two model calls. Cached run: the same task with the value Berkay is matched against the recorded window state, the value is substituted and the three actions replay with each intermediate state verified and zero model calls. Timing is illustrative, not a benchmark. Closing message: Learn once. Replay with new inputs.",
    out.join("\n"),
  )
}
