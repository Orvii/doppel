import { C, E, Scene, T, doc, backdrop, rect, at, mark, agentCursor, type KF } from "../lib"

// 12 — Footer banner with the mark, the line and a minimal execution path.
export default function footer() {
  const W = 1200
  const H = 240
  const D = 10
  const s = new Scene(D, 7.2, "footer")
  const out: string[] = []
  out.push(backdrop(s, W, H, { glow: [600, 120] }))
  out.push(`<path d="M40 0.5H1160" stroke="${C.borderSoft}"/>`)
  out.push(at(40, 58, `<g transform="scale(1.9)">${mark()}</g>`))
  out.push(T(112, 92, "Give your AI its own workspace.", { size: 30, weight: 600, ls: -0.5, max: 560 }))
  out.push(T(112, 120, "Doppel by Orvii · accessibility-first computer use for Linux", { size: 14, fill: C.text2, max: 560 }))

  // execution path on the right
  const nodes = ["observe", "plan", "act", "verify"]
  const x0 = 760
  const x1 = 1140
  const y = 92
  const step = (x1 - x0) / (nodes.length - 1)
  const d = `M${x0} ${y}H${x1}`
  out.push(`<path d="${d}" stroke="${C.border}" stroke-dasharray="2 5"/>`)
  // travelling fill
  const fill: KF[] = [
    [0, { sx: 0.0001 }, E.lin],
    [0.8, { sx: 0.0001 }, E.io],
    [6.4, { sx: 1 }],
    [8.6, { sx: 1 }, E.io],
    [9.4, { sx: 0.0001 }],
  ]
  out.push(s.A(fill, `<rect x="${x0}" y="${y - 0.75}" width="${x1 - x0}" height="1.5" fill="${C.accent}" opacity=".7"/>`, { origin: "left center" }))
  nodes.forEach((n, i) => {
    const x = x0 + i * step
    const t = 0.8 + (i / (nodes.length - 1)) * 5.6
    out.push(`<circle cx="${x}" cy="${y}" r="5" fill="${C.bg}" stroke="${C.border}" stroke-width="1.4"/>`)
    out.push(s.A([[0, { o: 0 }], [t - 0.1, { o: 0 }], [t + 0.15, { o: 1 }], [8.6, { o: 1 }], [9.2, { o: 0 }]], `<circle cx="${x}" cy="${y}" r="5" fill="${C.accent}"/><circle cx="${x}" cy="${y}" r="10" fill="${C.accent}" opacity=".14"/>`))
    out.push(T(x, y + 30, n, { size: 11.5, mono: true, fill: C.text3, anchor: "middle" }))
    out.push(s.A([[0, { o: 0 }], [t - 0.1, { o: 0 }], [t + 0.15, { o: 1 }], [8.6, { o: 1 }], [9.2, { o: 0 }]], T(x, y + 30, n, { size: 11.5, mono: true, fill: C.text, anchor: "middle" })))
  })
  // cursor rides the path with short pauses at each node
  const pts: { t: number; x: number; y: number; e?: string }[] = [{ t: 0, x: x0 - 30, y: y + 2 }, { t: 0.5, x: x0 - 30, y: y + 2 }]
  nodes.forEach((_, i) => {
    const t = 0.8 + (i / (nodes.length - 1)) * 5.6
    pts.push({ t: t - 0.05, x: x0 + i * step + 3, y: y + 3, e: E.io }, { t: t + 0.45, x: x0 + i * step + 3, y: y + 3, e: E.io })
  })
  pts.push({ t: 8.6, x: x1 + 3, y: y + 3 }, { t: D, x: x0 - 30, y: y + 2 })
  out.push(
    s.A(
      [
        [0, { o: 0 }],
        [0.3, { o: 0 }],
        [0.7, { o: 1 }],
        [8.4, { o: 1 }],
        [8.9, { o: 0 }],
      ],
      s.path(pts, agentCursor()),
    ),
  )
  out.push(rect(40, 176, 1120, 1, { fill: C.borderSoft }))
  out.push(T(40, 206, "Every action is shown, re-read and approved before it runs.", { size: 12.5, fill: C.text3 }))
  out.push(T(1160, 206, "github.com/Orvii", { size: 12.5, mono: true, fill: C.text3, anchor: "end" }))
  return doc(s, W, H, "Give your AI its own workspace.", "Doppel by Orvii footer banner. A small cursor travels along an execution path: observe, plan, act, verify.", out.join("\n"))
}
