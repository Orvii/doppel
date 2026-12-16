import { C, E, Scene, T, doc, backdrop, eyebrow, chip, rect, at, I, onKF, offKF, box, stepRow, agentCursor, type KF } from "../lib"
import { testForm } from "./form"

// 08 — Safety: a cached replay meets a changed interface and stops before acting.
export default function safety() {
  const W = 1200
  const H = 500
  const D = 15
  const RESET = 13.6
  const s = new Scene(D, 8.6, "safety")
  const out: string[] = []
  out.push(backdrop(s, W, H, { glow: [600, 220] }))
  out.push(eyebrow(40, 34, "Doppel · Safety"))
  out.push(chip(1160, 31, "Cached replay · re-read before every action", { anchor: "end" }))

  // ── Window ───────────────────────────────────────────────────────────────
  const FX = 40
  const FY = 70
  const FW = 360
  const f = testForm(s, FX, FY, FW, { value: "Berkay", tType: 0.55, tSelect: 1.55, reset: RESET, cps: 26, seed: 4 })
  out.push(f.svg)
  const sv = f.centre("save")
  // Save morphs into Delete
  const bx = sv.left + 3
  const by = sv.top + 3
  const amberFlash = s.A(
    [
      [0, { o: 0 }],
      [2.55, { o: 0 }],
      [2.7, { o: 1 }],
      [3.4, { o: 0.6 }],
      [RESET, { o: 0.6 }],
      [RESET + 0.3, { o: 0 }],
    ],
    rect(bx - 4.5, by - 4.5, 92, 37, { rx: 8, stroke: C.amber }),
  )
  const del = s.A(onKF(2.6, RESET, 0.25), `${rect(bx + 0.5, by + 0.5, 83, 27, { rx: 6, fill: "#2A1517", stroke: "#6B2C30" })}${T(bx + 42, by + 18, "Delete", { size: 12.5, weight: 600, fill: C.red, anchor: "middle" })}`)
  out.push(del, amberFlash)
  out.push(s.A(onKF(2.7, RESET, 0.25), `${at(bx + 98, by + 6, I.warn(C.amber))}${T(bx + 120, by + 18, "changed by the app", { size: 11.5, fill: C.amber })}`))
  // revalidation scan
  out.push(
    s.A(
      [
        [0, { y: 0, o: 0 }],
        [4.15, { y: 0, o: 0 }, E.lin],
        [4.2, { y: 0, o: 1 }, E.io],
        [5.0, { y: 226, o: 1 }],
        [5.15, { y: 226, o: 0 }, E.step],
        [5.16, { y: 0, o: 0 }],
      ],
      `<rect x="${FX + 2}" y="${FY + 36}" width="${FW - 4}" height="2" fill="${C.accent}" opacity=".5"/><rect x="${FX + 2}" y="${FY + 22}" width="${FW - 4}" height="14" fill="${C.accent}" opacity=".05"/>`,
    ),
  )
  // replay pointer: approaches, halts short, retreats
  const target = { x: bx + 42, y: by + 14 }
  const pts = [
    { t: 0, x: FX + 300, y: FY + 330 },
    { t: 3.0, x: FX + 300, y: FY + 330 },
    { t: 4.1, x: target.x + 46, y: target.y + 44 },
    { t: 5.3, x: target.x + 34, y: target.y + 36, e: E.out },
    { t: 6.2, x: target.x + 90, y: target.y + 96 },
    { t: D, x: target.x + 90, y: target.y + 96 },
  ]
  const halt: KF[] = [
    [0, { x: 0 }],
    [5.3, { x: 0 }],
    [5.38, { x: -3 }],
    [5.46, { x: 3 }],
    [5.54, { x: -2 }],
    [5.62, { x: 0 }],
  ]
  out.push(
    s.A(
      [
        [0, { o: 0 }],
        [2.95, { o: 0 }],
        [3.2, { o: 1 }],
        [6.0, { o: 1 }],
        [6.4, { o: 0.35 }],
        [RESET, { o: 0.35 }],
        [RESET + 0.3, { o: 0 }],
      ],
      s.path(pts, s.A(halt, `${s.A(offKF(5.4, RESET, 0.2), agentCursor({ tag: "replay · step 3" }))}${s.A(onKF(5.4, RESET, 0.2), agentCursor({ tag: "stopped", color: C.red }))}`), { loose: true }),
    ),
  )
  // ── Replay log ───────────────────────────────────────────────────────────
  const LX = 430
  const LW = 350
  out.push(box(LX, FY, LW, 262, { rx: 12, fill: C.surface }))
  out.push(at(LX + 18, FY + 15, I.replay(C.text3)), T(LX + 42, FY + 27, "CACHED REPLAY", { size: 10.5, mono: true, fill: C.text2, ls: 1 }), T(LX + LW - 18, FY + 27, "0 model calls", { size: 11, mono: true, fill: C.text3, anchor: "end" }))
  out.push(stepRow(s, LX + 26, FY + 66, 'type "Berkay"', "state ✓", 0.4, 1.3, RESET, { detailX: LX + LW - 20, max: 180 }))
  out.push(stepRow(s, LX + 26, FY + 102, "select Green", "state ✓", 1.3, 2.2, RESET, { detailX: LX + LW - 20, max: 180 }))
  // step 3: active, then stopped
  const y3 = FY + 138
  out.push(s.A(offKF(3.0, RESET, 0.12), `<circle cx="${LX + 26}" cy="${y3}" r="4.5" stroke="${C.border}" stroke-width="1.4"/>`))
  out.push(s.A(onKF(3.0, 5.4, 0.12), `<circle cx="${LX + 26}" cy="${y3}" r="4.5" fill="${C.accent}"/>`))
  out.push(s.A(onKF(5.4, RESET, 0.15), at(LX + 18, y3 - 8, I.stop(C.red))))
  out.push(s.A(offKF(3.0, RESET, 0.15), T(LX + 44, y3 + 4.5, "click Save · target 8", { size: 12.5, fill: C.text3 })))
  out.push(s.A(onKF(3.0, RESET, 0.15), T(LX + 44, y3 + 4.5, "click Save · target 8", { size: 12.5, fill: C.text, weight: 500 })))
  out.push(s.A(onKF(3.4, 5.4, 0.15), T(LX + LW - 20, y3 + 4.5, "re-reading", { size: 11, mono: true, fill: C.text2, anchor: "end" })))
  out.push(s.A(onKF(5.4, RESET, 0.15), T(LX + LW - 20, y3 + 4.5, "not run", { size: 11, mono: true, fill: C.red, anchor: "end" })))
  out.push(`<path d="M${LX + 16} ${FY + 166.5}H${LX + LW - 16}" stroke="${C.borderSoft}"/>`)
  out.push(s.A(onKF(5.5, RESET, 0.25), `${T(LX + 18, FY + 192, "ERROR", { size: 10, mono: true, fill: C.red, ls: 1 })}${T(LX + 18, FY + 214, "Window changed, stopping batch", { size: 12.5, mono: true, fill: C.text })}${T(LX + 18, FY + 238, "Stopped before the action. No retry.", { size: 11.5, fill: C.text2 })}`))
  out.push(s.A(offKF(5.5, RESET, 0.25), T(LX + 18, FY + 214, "Each step re-reads the window first.", { size: 11.5, fill: C.text3 })))

  // ── Comparison ───────────────────────────────────────────────────────────
  const CX = 810
  const CW = 350
  out.push(box(CX, FY, CW, 262, { rx: 12, fill: C.surface }))
  out.push(at(CX + 18, FY + 15, I.shield(C.text3)), T(CX + 42, FY + 27, "REVALIDATION", { size: 10.5, mono: true, fill: C.text2, ls: 1 }))
  const row = (y: number, label: string, value: string, col: string, a: number) =>
    s.A(onKF(a, RESET, 0.25), `${T(CX + 18, y, label, { size: 10, mono: true, fill: C.text3, ls: 1 })}${rect(CX + 16.5, y + 8.5, CW - 33, 33, { rx: 7, fill: C.bg2, stroke: col === C.text ? C.border : col })}${T(CX + 28, y + 30, value, { size: 12.5, mono: true, fill: col })}`)
  out.push(row(FY + 64, "EXPECTED · TARGET 8", 'push button "Save"', C.text, 4.3))
  out.push(row(FY + 128, "FOUND · TARGET 8", 'push button "Delete"', C.amber, 4.75))
  out.push(s.A(onKF(5.15, RESET, 0.25), `${at(CX + 18, FY + 200, I.x(C.red))}${T(CX + 40, FY + 212, "Mismatch: window text differs", { size: 12.5, weight: 500 })}${T(CX + 40, FY + 232, "from the recorded state", { size: 12, fill: C.text2 })}`))
  out.push(s.A(offKF(4.3, RESET, 0.25), `${T(CX + 18, FY + 132, "Waiting for the next step", { size: 12, fill: C.text3 })}`))

  // ── Notification ─────────────────────────────────────────────────────────
  const NX = 300
  const NW = 600
  const NY = 360
  const note = `${rect(NX + 0.5, NY + 0.5, NW - 1, 92, { rx: 12, fill: C.elevated, stroke: "rgba(251,191,36,.45)" })}<circle cx="${NX + 34}" cy="${NY + 34}" r="15" fill="rgba(251,191,36,.1)"/>${at(NX + 26, NY + 26, I.warn(C.amber))}${T(NX + 62, NY + 32, "Interface changed. Execution stopped.", { size: 15, weight: 600, max: 380 })}${T(NX + 62, NY + 54, "Step 3 was not run and nothing was clicked.", { size: 12.5, fill: C.text2 })}${T(NX + 62, NY + 74, "Earlier steps are not undone. Review the window, then decide.", { size: 12.5, fill: C.text3, max: 420 })}${rect(NX + NW - 104.5, NY + 20.5, 84, 27, { rx: 6, fill: C.text, stroke: C.text })}${T(NX + NW - 62.5, NY + 38.5, "Review", { size: 12.5, weight: 600, fill: C.bg, anchor: "middle" })}${rect(NX + NW - 104.5, NY + 54.5, 84, 25, { rx: 6, fill: C.surface, stroke: C.border })}${T(NX + NW - 62.5, NY + 71.5, "Dismiss", { size: 12, fill: C.text2, anchor: "middle" })}`
  out.push(s.show(6.1, RESET - 0.2, note, 0.45, { rise: 12 }))

  return doc(
    s,
    W,
    H,
    "Doppel stops when the interface changes",
    "A cached workflow replays in a test window: it types Berkay and selects Green. The application then changes its Save button to Delete. As the replay approaches step 3, Doppel re-reads the window, finds push button Delete where the recorded state had push button Save, and stops with 'Window changed, stopping batch'. The pointer never reaches the button. A notification says: Interface changed. Execution stopped. Step 3 was not run and nothing was clicked.",
    out.join("\n"),
  )
}
