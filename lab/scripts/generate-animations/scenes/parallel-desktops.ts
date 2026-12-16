import { C, E, Scene, T, doc, backdrop, eyebrow, chip, rect, at, I, onKF, offKF, spinner, agentCursor, clicks, measure, type KF } from "../lib"

// 09 — Concept: four independent agent workspaces running asynchronously.
export default function parallelDesktops() {
  const W = 1280
  const H = 720
  const D = 25
  const s = new Scene(D, 19.5, "parallel-desktops")
  const out: string[] = []
  out.push(backdrop(s, W, H, { glow: [640, 380] }))
  out.push(eyebrow(40, 34, "Doppel · Parallel workspaces"))
  out.push(chip(1240, 31, "Concept · roadmap · not implemented", { anchor: "end", dot: true, color: C.purple }))
  out.push(T(40, 74, "Independent agent workspaces", { size: 21, weight: 600, ls: -0.2 }))
  out.push(T(1240, 74, "Today Doppel works in one window at a time.", { size: 13, fill: C.text2, anchor: "end" }))

  const WW = 592
  const WH = 286
  const pos = [
    [40, 100],
    [648, 100],
    [40, 404],
    [648, 404],
  ]
  type WS = { n: string; name: string; task: string; result: string; a: number; b: number; reset: number; body: (x: number, y: number) => string }

  const lines = (x: number, y: number, widths: number[], gap = 13, fill: string = C.border) => widths.map((w, i) => rect(x, y + i * gap, w, 5, { rx: 2.5, fill })).join("")
  const miniWin = (x: number, y: number, w: number, h: number, title: string) =>
    `${rect(x + 0.5, y + 0.5, w - 1, h - 1, { rx: 8, fill: C.surface, stroke: C.border })}${T(x + w / 2, y + 17, title, { size: 10.5, fill: C.text2, anchor: "middle", weight: 500 })}<path d="M${x + 1} ${y + 26.5}H${x + w - 1}" stroke="${C.borderSoft}"/>`

  const wss: WS[] = [
    {
      n: "01",
      name: "Documents",
      task: "Format report headings",
      result: "3 headings formatted",
      a: 1.0,
      b: 9.2,
      reset: 22.6,
      body: (x, y) => {
        const g: string[] = [miniWin(x + 24, y + 14, 380, 196, "report.odt")]
        const heads = [
          [y + 52, 3.0],
          [y + 104, 5.0],
          [y + 156, 7.0],
        ] as const
        heads.forEach(([hy, t], i) => {
          g.push(s.A(offKF(t + 0.5, 22.6, 0.25), rect(x + 44, hy, 150, 6, { rx: 3, fill: C.text3 })))
          g.push(s.A(onKF(t + 0.5, 22.6, 0.25), `${T(x + 44, hy + 8, `${i + 1}. ${["Summary", "Findings", "Next steps"][i]}`, { size: 13, weight: 700 })}`))
          g.push(lines(x + 44, hy + 18, [320, 300, 220].slice(0, i === 2 ? 2 : 3), 10))
          g.push(s.A(onKF(t, t + 0.6, 0.15), rect(x + 40, hy - 6, 170, 18, { rx: 4, fill: "rgba(96,165,250,.2)" })))
        })
        // style panel
        g.push(miniWin(x + 420, y + 14, 148, 196, "Styles"))
        ;["Body", "Heading 1", "Heading 2", "Quote"].forEach((st, i) => {
          g.push(T(x + 436, y + 62 + i * 30, st, { size: 11.5, fill: i === 1 ? C.text : C.text2, weight: i === 1 ? 600 : 400 }))
        })
        g.push(s.A(s.fade([[3.25, 3.7], [5.25, 5.7], [7.25, 7.7]], 0.12), rect(x + 428, y + 76, 132, 24, { rx: 5, stroke: C.accent })))
        const cur = s.path(
          [
            { t: 0, x: x + 300, y: y + 230 },
            { t: 2.2, x: x + 300, y: y + 230 },
            { t: 2.9, x: x + 120, y: y + 57 },
            { t: 3.2, x: x + 470, y: y + 88 },
            { t: 4.6, x: x + 470, y: y + 88 },
            { t: 4.95, x: x + 120, y: y + 109 },
            { t: 5.2, x: x + 470, y: y + 88 },
            { t: 6.6, x: x + 470, y: y + 88 },
            { t: 6.95, x: x + 120, y: y + 161 },
            { t: 7.2, x: x + 470, y: y + 88 },
            { t: 9.6, x: x + 330, y: y + 170 },
            { t: 22.6, x: x + 330, y: y + 170 },
            { t: D, x: x + 300, y: y + 230 },
          ],
          agentCursor({ tag: "Agent 01" }),
        )
        g.push(s.A(onKF(1.8, 22.6, 0.3), cur))
        g.push(clicks(s, x + 470, y + 88, [3.3, 5.3, 7.3]))
        return g.join("")
      },
    },
    {
      n: "02",
      name: "Research",
      task: "Summarize three sources",
      result: "3 sources summarized",
      a: 2.6,
      b: 14.4,
      reset: 23.0,
      body: (x, y) => {
        const g: string[] = [miniWin(x + 24, y + 14, 330, 196, "Search · accessibility agents")]
        const res = [y + 52, y + 96, y + 140]
        res.forEach((ry, i) => {
          g.push(rect(x + 40.5, ry + 0.5, 298, 38, { rx: 6, fill: C.bg2, stroke: C.borderSoft }))
          g.push(T(x + 52, ry + 16, ["AT-SPI2 design overview", "Accessible GTK widgets", "D-Bus session basics"][i], { size: 11.5, fill: C.blue, weight: 500 }))
          g.push(lines(x + 52, ry + 24, [220], 10))
          const t = 4.6 + i * 3.0
          g.push(s.A(onKF(t, t + 0.8, 0.15), rect(x + 40.5, ry + 0.5, 298, 38, { rx: 6, stroke: C.accent })))
        })
        g.push(miniWin(x + 370, y + 14, 198, 196, "notes.md"))
        g.push(T(x + 386, y + 54, "Sources", { size: 12, weight: 700 }))
        ;[0, 1, 2].forEach((i) => {
          const t = 5.6 + i * 3.0
          g.push(s.A([[0, { o: 0, x: -6 }], [t, { o: 0, x: -6 }, E.out], [t + 0.35, { o: 1, x: 0 }], [23.0, { o: 1, x: 0 }], [23.4, { o: 0, x: 0 }, E.step], [23.41, { o: 0, x: -6 }]], `<circle cx="${x + 390}" cy="${y + 74 + i * 40}" r="2" fill="${C.text2}"/>${lines(x + 398, y + 72 + i * 40, [140, 110], 10, C.text3)}`))
        })
        const cur = s.path(
          [
            { t: 0, x: x + 200, y: y + 230 },
            { t: 3.6, x: x + 200, y: y + 230 },
            { t: 4.5, x: x + 150, y: y + 66 },
            { t: 5.3, x: x + 450, y: y + 76 },
            { t: 6.6, x: x + 450, y: y + 76 },
            { t: 7.5, x: x + 150, y: y + 110 },
            { t: 8.3, x: x + 450, y: y + 116 },
            { t: 9.6, x: x + 450, y: y + 116 },
            { t: 10.5, x: x + 150, y: y + 154 },
            { t: 11.3, x: x + 450, y: y + 156 },
            { t: 14.6, x: x + 470, y: y + 168 },
            { t: 23.0, x: x + 470, y: y + 168 },
            { t: D, x: x + 200, y: y + 230 },
          ],
          agentCursor({ tag: "Agent 02" }),
        )
        g.push(s.A(onKF(3.2, 23.0, 0.3), cur))
        g.push(clicks(s, x + 150, y + 66, [4.6]), clicks(s, x + 150, y + 110, [7.6]), clicks(s, x + 150, y + 154, [10.6]))
        return g.join("")
      },
    },
    {
      n: "03",
      name: "Development",
      task: "Run the test suite",
      result: "All tests passed",
      a: 4.2,
      b: 12.6,
      reset: 23.4,
      body: (x, y) => {
        const g: string[] = [miniWin(x + 24, y + 14, 270, 196, "cache.ts")]
        const code = [
          [0, 120, C.purple],
          [1, 180, C.border],
          [1, 150, C.border],
          [2, 130, C.blue],
          [2, 170, C.border],
          [1, 90, C.border],
          [0, 40, C.purple],
          [0, 140, C.border],
          [1, 160, C.border],
        ] as const
        code.forEach(([ind, w, col], i) => g.push(T(x + 36, y + 54 + i * 16, String(i + 1), { size: 9.5, mono: true, fill: C.text3 }), rect(x + 56 + ind * 14, y + 49 + i * 16, w, 5, { rx: 2.5, fill: col, op: col === C.border ? 1 : 0.7 })))
        g.push(miniWin(x + 310, y + 14, 258, 196, "Terminal"))
        g.push(T(x + 324, y + 52, "$ bun test", { size: 11, mono: true, fill: C.text }))
        const files = ["cache.test.ts", "cua.test.ts", "harness.test.ts", "vision.test.ts"]
        files.forEach((f, i) => {
          const t = 6.0 + i * 1.4
          g.push(s.A(onKF(t, 23.4, 0.2), `${at(x + 322, y + 62 + i * 20, `<g transform="scale(.8)">${I.check(C.success)}</g>`)}${T(x + 340, y + 74 + i * 20, f, { size: 11, mono: true, fill: C.text2 })}`))
        })
        g.push(at(x + 330, y + 160, spinner(s, 5.2, 11.8, C.accent, 4.5)))
        g.push(s.A(onKF(5.2, 11.8, 0.2), T(x + 342, y + 164, "running", { size: 11, mono: true, fill: C.text3 })))
        g.push(s.A(onKF(11.9, 23.4, 0.2), T(x + 324, y + 164, "18 pass · 0 fail", { size: 11, mono: true, fill: C.success })))
        const cur = s.path(
          [
            { t: 0, x: x + 160, y: y + 230 },
            { t: 4.4, x: x + 160, y: y + 230 },
            { t: 5.0, x: x + 400, y: y + 50 },
            { t: 12.8, x: x + 400, y: y + 50 },
            { t: 13.6, x: x + 230, y: y + 170 },
            { t: 23.4, x: x + 230, y: y + 170 },
            { t: D, x: x + 160, y: y + 230 },
          ],
          agentCursor({ tag: "Agent 03" }),
        )
        g.push(s.A(onKF(4.2, 23.4, 0.3), cur))
        g.push(clicks(s, x + 400, y + 50, [5.05]))
        return g.join("")
      },
    },
    {
      n: "04",
      name: "Data processing",
      task: "Clean the sales sheet",
      result: "Sheet cleaned · chart updated",
      a: 1.6,
      b: 17.2,
      reset: 22.2,
      body: (x, y) => {
        const g: string[] = [miniWin(x + 24, y + 14, 330, 196, "sales.ods")]
        const rows = 6
        for (let r = 0; r < rows; r++) {
          const ry = y + 44 + r * 26
          g.push(`<path d="M${x + 36} ${ry + 26.5}H${x + 342}" stroke="${C.borderSoft}"/>`)
          for (let c = 0; c < 3; c++) {
            const cx = x + 44 + c * 100
            const bad = (r + c) % 4 === 1 && r > 0
            const clean = c === 0 ? ["", "North", "South", "East", "West", "Central"][r] : String(((r * 37 + c * 53) % 400) + 100)
            if (r === 0) g.push(T(cx, ry + 17, ["Region", "Units", "Revenue"][c], { size: 11, weight: 600 }))
            else if (bad) {
              const t = 3.0 + r * 1.6
              g.push(s.A(offKF(t, 22.2, 0.2), `${rect(cx - 6, ry + 4, 84, 18, { rx: 3, fill: "rgba(248,113,113,.12)" })}${T(cx, ry + 17, ["n/a", "—", "#ERR"][c], { size: 11, mono: true, fill: C.red })}`))
              g.push(s.A(onKF(t, 22.2, 0.2), T(cx, ry + 17, clean, { size: 11, mono: c > 0, fill: C.text2 })))
            } else g.push(T(cx, ry + 17, clean, { size: 11, mono: c > 0, fill: C.text2 }))
          }
        }
        g.push(miniWin(x + 370, y + 14, 198, 196, "Chart"))
        const hs = [62, 96, 48, 120, 84]
        hs.forEach((h, i) => {
          const t = 13.2 + i * 0.4
          g.push(
            s.A(
              [
                [0, { sy: 0.3 }],
                [t, { sy: 0.3 }, E.out],
                [t + 0.7, { sy: 1 }],
                [22.2, { sy: 1 }, E.io],
                [22.8, { sy: 0.3 }],
              ],
              rect(x + 390 + i * 34, y + 196 - h, 22, h, { rx: 3, fill: i === 3 ? C.accent : C.text3, op: i === 3 ? 0.85 : 0.6 }),
              { origin: "bottom" },
            ),
          )
        })
        const pts: { t: number; x: number; y: number }[] = [{ t: 0, x: x + 190, y: y + 232 }, { t: 2.0, x: x + 190, y: y + 232 }]
        for (let r = 1; r < rows; r++) {
          const c = [0, 1, 2].find((cc) => (r + cc) % 4 === 1)
          if (c === undefined) continue
          const t = 3.0 + r * 1.6
          pts.push({ t: t - 0.6, x: x + 74 + c * 100, y: y + 57 + r * 26 }, { t: t + 0.4, x: x + 74 + c * 100, y: y + 57 + r * 26 })
        }
        pts.push({ t: 13.0, x: x + 470, y: y + 120 }, { t: 17.4, x: x + 470, y: y + 120 }, { t: 18.2, x: x + 300, y: y + 172 }, { t: 22.2, x: x + 300, y: y + 172 }, { t: D, x: x + 190, y: y + 232 })
        g.push(s.A(onKF(1.6, 22.2, 0.3), s.path(pts, agentCursor({ tag: "Agent 04" }))))
        return g.join("")
      },
    },
  ]

  wss.forEach((w, i) => {
    const [x, y] = pos[i]
    const g: string[] = []
    g.push(rect(x + 0.5, y + 0.5, WW - 1, WH - 1, { rx: 14, fill: "#0D0F13", stroke: C.border }))
    // header
    g.push(T(x + 18, y + 27, `WORKSPACE ${w.n}`, { size: 10.5, mono: true, fill: C.text3, ls: 1 }))
    g.push(T(x + 124, y + 27.5, w.name, { size: 13, weight: 600 }))
    g.push(T(x + 124 + 8 + measure(w.name, 13, 600), y + 27.5, `· ${w.task}`, { size: 12, fill: C.text2 }))
    // status
    const sx = x + WW - 18
    g.push(s.A(offKF(w.a, w.reset + 0.3, 0.2), `${T(sx, y + 27.5, "Queued", { size: 11.5, fill: C.text3, anchor: "end" })}`))
    g.push(s.A(onKF(w.a, w.b, 0.2), T(sx - 16, y + 27.5, "Running", { size: 11.5, fill: C.text2, anchor: "end" })))
    g.push(at(sx - 5, y + 23.5, spinner(s, w.a, w.b, C.accent, 4.5)))
    g.push(s.A(onKF(w.b, w.reset + 0.3, 0.2), `${T(sx - 18, y + 27.5, "Done", { size: 11.5, fill: C.success, anchor: "end", weight: 500 })}${at(sx - 14, y + 16, `<g transform="scale(.85)">${I.check(C.success)}</g>`)}`))
    g.push(`<path d="M${x + 1} ${y + 42.5}H${x + WW - 1}" stroke="${C.borderSoft}"/>`)
    // body (clipped)
    const clip = s.id("ws")
    s.defs.push(`<clipPath id="${clip}"><rect x="${x + 1}" y="${y + 43}" width="${WW - 2}" height="${WH - 44}" rx="13"/></clipPath>`)
    g.push(`<g clip-path="url(#${clip})">${w.body(x, y + 42)}</g>`)
    // progress
    const pf: KF[] = [
      [0, { sx: 0.0001 }, E.lin],
      [w.a, { sx: 0.0001 }, E.lin],
      [w.b, { sx: 1 }],
      [w.reset, { sx: 1 }, E.io],
      [w.reset + 0.6, { sx: 0.0001 }],
    ]
    g.push(s.A(pf, rect(x + 14, y + WH - 3, WW - 28, 2, { rx: 1, fill: C.accent, op: 0.7 }), { origin: "left center" }))
    // result toast
    const tw = w.result.length * 6.9 + 44
    g.push(s.show(w.b + 0.2, w.reset - 0.3, `${rect(x + WW - tw - 17.5, y + WH - 50.5, tw, 30, { rx: 15, fill: C.elevated, stroke: "rgba(52,211,153,.45)" })}${at(x + WW - tw - 6, y + WH - 43.5, I.check(C.success))}${T(x + WW - tw + 16, y + WH - 31, w.result, { size: 12, weight: 500 })}`, 0.35, { rise: 6 }))
    out.push(g.join(""))
  })

  return doc(
    s,
    W,
    H,
    "Concept: independent agent workspaces",
    "Concept illustration, not implemented: four agent workspaces in a two by two grid. Workspace 01 Documents formats report headings, 02 Research summarizes three sources, 03 Development runs a test suite and 04 Data processing cleans a sales sheet and updates a chart. Each has its own cursor, window, status and result, and runs on its own timing. Today Doppel works in one window at a time.",
    out.join("\n"),
  )
}
