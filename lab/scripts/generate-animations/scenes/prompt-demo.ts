import { C, E, Scene, T, doc, backdrop, eyebrow, chip, rect, at, win, I, onKF, spinner, mark, agentCursor, clicks, measure, type KF } from "../lib"

// 06 — Rotating example prompts, each with a miniature app and a visible result.
export default function promptDemo() {
  const W = 1200
  const H = 600
  const SLOT = 6
  const D = SLOT * 6
  const s = new Scene(D, 12 + 5.0, "prompt-demo")
  const out: string[] = []
  out.push(backdrop(s, W, H, { glow: [600, 300] }))
  out.push(eyebrow(40, 34, "Doppel · Example prompts"))

  type Scn = { prompt: string; label: "Concept" | "Prototype"; done: string; build: (t0: number) => string }
  const AX = 220
  const AY = 150
  const AW = 760
  const AH = 340

  const tileIcon = (ext: string, col: string) => `${I.file(col)}`

  const scenes: Scn[] = [
    {
      prompt: "Organize my downloads by file type.",
      label: "Concept",
      done: "8 files sorted into 3 folders",
      build: (t0) => {
        const g: string[] = [win(AX, AY, AW, AH, "Downloads")]
        const folders: [string, number][] = [
          ["Images", 0],
          ["Documents", 1],
          ["Archives", 2],
        ]
        const fx = (j: number) => AX + 60 + j * 230
        const fy = AY + 64
        folders.forEach(([name], j) => {
          const appear = t0 + 2.7 + j * 0.12
          g.push(
            s.A(
              [
                [0, { o: 0, y: 6 }],
                [appear, { o: 0, y: 6 }, E.out],
                [appear + 0.3, { o: 1, y: 0 }],
              ],
              `${rect(fx(j) + 0.5, fy + 0.5, 190, 54, { rx: 9, fill: C.elevated, stroke: C.border })}${at(fx(j) + 14, fy + 19, I.folder(C.blue, "rgba(96,165,250,.14)"))}${T(fx(j) + 40, fy + 26, name, { size: 13, weight: 600 })}`,
              { loose: true },
            ),
          )
        })
        const files: [string, number][] = [
          ["IMG_4410.jpg", 0],
          ["invoice-118.pdf", 1],
          ["backup.zip", 2],
          ["screenshot.png", 0],
          ["lease.docx", 1],
          ["poster.jpg", 0],
          ["fonts.zip", 2],
          ["manual.pdf", 1],
        ]
        const counts = [0, 0, 0]
        files.forEach(([name, k], j) => {
          const col = j % 4
          const row = Math.floor(j / 4)
          const x = AX + 60 + col * 170
          const y = AY + 150 + row * 96
          const t = t0 + 3.1 + j * 0.16
          const tx = fx(k) + 150 - x
          const ty = fy + 12 - y
          counts[k]++
          g.push(
            s.A(
              [
                [0, { x: 0, y: 0, s: 1, o: 1 }],
                [t, { x: 0, y: 0, s: 1, o: 1 }, E.io],
                [t + 0.45, { x: tx, y: ty, s: 0.4, o: 0 }],
              ],
              `${rect(x + 0.5, y + 0.5, 150, 80, { rx: 9, fill: C.bg2, stroke: C.borderSoft })}${at(x + 14, y + 16, `<g transform="scale(1.4)">${tileIcon(name, C.text2)}</g>`)}${T(x + 14, y + 66, name, { size: 12, max: 124 })}${T(x + 136, y + 30, name.split(".").pop()!.toUpperCase(), { size: 10, mono: true, fill: C.text3, anchor: "end" })}`,
              { loose: true, origin: "center" },
            ),
          )
        })
        folders.forEach(([, j]) => {
          g.push(s.A([[0, { o: 0 }], [t0 + 4.4, { o: 0 }], [t0 + 4.7, { o: 1 }]], T(fx(j) + 176, fy + 32, `${counts[j]} files`, { size: 11.5, fill: C.text2, anchor: "end", mono: true }), { loose: true }))
        })
        return g.join("")
      },
    },
    {
      prompt: "Extract the tables from these documents.",
      label: "Concept",
      done: "1 table · 4 rows copied to Sheet 1",
      build: (t0) => {
        const g: string[] = []
        // document
        const dx = AX
        const dw = 360
        g.push(win(dx, AY, dw, AH, "quarterly-review.pdf"))
        for (let k = 0; k < 4; k++) g.push(rect(dx + 28, AY + 60 + k * 14, k === 3 ? 190 : 300, 5, { rx: 2.5, fill: C.border }))
        const rows = [
          ["Region", "Q3", "Q4"],
          ["North", "412", "468"],
          ["South", "380", "401"],
          ["West", "295", "344"],
        ]
        const ty = AY + 132
        rows.forEach((r, k) => {
          const y = ty + k * 30
          if (k === 0) g.push(rect(dx + 28, y, 304, 30, { fill: C.elevated }))
          r.forEach((c, m) => g.push(T(dx + 40 + m * 104, y + 19.5, c, { size: 12, weight: k === 0 ? 600 : 400, fill: k === 0 ? C.text : C.text2, mono: m > 0 && k > 0 })))
          g.push(`<path d="M${dx + 28} ${y + 30.5}H${dx + 332}" stroke="${C.borderSoft}"/>`)
        })
        g.push(rect(dx + 28.5, ty + 0.5, 303, 119, { stroke: C.border }))
        for (let k = 0; k < 3; k++) g.push(rect(dx + 28, AY + 270 + k * 14, k === 2 ? 160 : 300, 5, { rx: 2.5, fill: C.border }))
        g.push(s.A(onKF(t0 + 2.0, t0 + 4.4, 0.2), rect(dx + 23.5, ty - 5.5, 315, 131, { rx: 7, stroke: C.accent })))
        g.push(s.A(onKF(t0 + 2.0, t0 + 4.4, 0.2), `<g transform="translate(${dx + 24} ${ty - 22})"><rect width="38" height="14" rx="3" fill="${C.accent}"/>${T(5, 10.2, "table", { size: 9.5, mono: true, fill: C.accentInk, weight: 500 })}</g>`))
        // sheet
        const sx = AX + 390
        const sw = AW - 390
        g.push(win(sx, AY, sw, AH, "Sheet 1"))
        const cols = ["A", "B", "C"]
        const cw = 104
        const gx = sx + 44
        const gy = AY + 60
        cols.forEach((c, m) => g.push(rect(gx + m * cw, gy, cw, 24, { fill: C.elevated }), T(gx + m * cw + cw / 2, gy + 16, c, { size: 11, mono: true, fill: C.text3, anchor: "middle" })))
        for (let k = 0; k < 8; k++) {
          const y = gy + 24 + k * 28
          g.push(T(sx + 28, y + 18, String(k + 1), { size: 11, mono: true, fill: C.text3, anchor: "middle" }))
          g.push(`<path d="M${gx} ${y + 28.5}H${gx + cw * 3}" stroke="${C.borderSoft}"/>`)
        }
        for (let m = 0; m <= 3; m++) g.push(`<path d="M${gx + m * cw + 0.5} ${gy}V${gy + 24 + 8 * 28}" stroke="${C.borderSoft}"/>`)
        rows.forEach((r, k) => {
          const t = t0 + 2.6 + k * 0.42
          const y = gy + 24 + k * 28
          // flying ghost row
          g.push(
            s.A(
              [
                [0, { x: 0, y: 0, o: 0 }],
                [t, { x: 0, y: 0, o: 0 }, E.lin],
                [t + 0.05, { x: 0, y: 0, o: 0.9 }, E.io],
                [t + 0.45, { x: gx - (dx + 28), y: y - (ty + k * 30), o: 0.9 }, E.step],
                [t + 0.46, { x: 0, y: 0, o: 0 }],
              ],
              rect(dx + 28, ty + k * 30, 304, 28, { rx: 4, fill: "rgba(163,230,53,.12)", stroke: "rgba(163,230,53,.5)" }),
              { loose: true },
            ),
          )
          g.push(s.A([[0, { o: 0 }], [t + 0.42, { o: 0 }], [t + 0.55, { o: 1 }]], r.map((c, m) => T(gx + m * cw + 10, y + 18.5, c, { size: 12, weight: k === 0 ? 600 : 400, mono: m > 0 && k > 0, fill: k === 0 ? C.text : C.text2 })).join(""), { loose: true }))
        })
        return g.join("")
      },
    },
    {
      prompt: "Fill this form using the provided information.",
      label: "Prototype",
      done: "Form submitted · status: Saved",
      build: (t0) => {
        const g: string[] = []
        // info card
        const cx = AX
        const cw = 280
        g.push(win(cx, AY, cw, AH, "contact-card.txt"))
        const info: [string, string][] = [
          ["Name", "Jordan Lee"],
          ["Email", "jordan@example.com"],
          ["City", "Lisbon"],
          ["Plan", "Team"],
        ]
        info.forEach(([k, v], j) => {
          const y = AY + 72 + j * 52
          g.push(T(cx + 24, y, k.toUpperCase(), { size: 10, mono: true, fill: C.text3, ls: 1 }), T(cx + 24, y + 22, v, { size: 13.5, mono: true }))
          g.push(s.A(onKF(t0 + 2.0 + j * 0.05, t0 + 2.6, 0.15), rect(cx + 16.5, y - 15.5, cw - 33, 46, { rx: 7, stroke: C.accent, op: 0.7 })))
        })
        g.push(T(cx + 24, AY + AH - 24, "Example data, not a real person", { size: 11, fill: C.text3 }))
        // form
        const fx = AX + 310
        const fw = AW - 310
        g.push(win(fx, AY, fw, AH, "New account"))
        const px = fx + 24
        const iw = fw - 48
        const fields: [string, string, number][] = [
          ["Name", "Jordan Lee", 2.75],
          ["Email", "jordan@example.com", 3.15],
          ["City", "Lisbon", 3.7],
        ]
        fields.forEach(([k, v, t], j) => {
          const y = AY + 70 + j * 62
          g.push(T(px, y - 8, k, { size: 11.5, fill: C.text2, weight: 500 }))
          g.push(rect(px + 0.5, y + 0.5, iw - 1, 31, { rx: 6, fill: C.bg2, stroke: C.border }))
          g.push(s.A(onKF(t0 + t - 0.1, t0 + t + 0.5, 0.1), rect(px + 0.5, y + 0.5, iw - 1, 31, { rx: 6, stroke: C.blue })))
          const ty = s.typed(px + 12, y + 20.5, v, { size: 13, start: t0 + t, cps: 40, cover: C.bg2, h: 16, hideAt: t0 + SLOT - 0.05, caret: C.blue, caretFrom: t0 + t - 0.05, caretUntil: t0 + t + v.length / 40 + 0.1, seed: j + 5 })
          g.push(ty.svg)
        })
        const y4 = AY + 70 + 3 * 62
        g.push(T(px, y4 - 8, "Plan", { size: 11.5, fill: C.text2, weight: 500 }))
        const seg = ["Personal", "Team", "Business"]
        const sw = (iw - 8) / 3
        g.push(rect(px + 0.5, y4 + 0.5, iw - 1, 31, { rx: 6, fill: C.bg2, stroke: C.border }))
        g.push(s.A([[0, { o: 0 }], [t0 + 4.05, { o: 0 }, E.step], [t0 + 4.06, { o: 1 }]], rect(px + 4 + sw, y4 + 4, sw, 24, { rx: 4, fill: C.elevated, stroke: C.blue }), { loose: true }))
        seg.forEach((v, j) => g.push(T(px + 4 + sw * j + sw / 2, y4 + 20.5, v, { size: 12, fill: C.text2, anchor: "middle" })))
        const by = AY + AH - 50
        const btn = `${rect(px + 0.5, by + 0.5, 99, 31, { rx: 6, fill: C.text, stroke: C.text })}${T(px + 50, by + 20.5, "Submit", { size: 13, weight: 600, fill: C.bg, anchor: "middle" })}`
        g.push(s.A([[0, { s: 1 }], [t0 + 4.3, { s: 1 }], [t0 + 4.35, { s: 0.94 }, E.out], [t0 + 4.55, { s: 1 }]], btn, { origin: "center" }))
        g.push(s.A([[0, { o: 0 }], [t0 + 4.5, { o: 0 }], [t0 + 4.7, { o: 1 }]], `<circle cx="${px + 124}" cy="${by + 16}" r="3" fill="${C.success}"/>${T(px + 134, by + 20.5, "Saved", { size: 12.5, fill: C.success, weight: 500 })}`, { loose: true }))
        return g.join("")
      },
    },
    {
      prompt: "Rename these files using a consistent format.",
      label: "Concept",
      done: "4 files renamed · date_title.pdf",
      build: (t0) => {
        const g: string[] = [win(AX, AY, AW, AH, "Scans")]
        g.push(T(AX + 64, AY + 62, "Name", { size: 11, fill: C.text3, weight: 500 }), T(AX + AW - 24, AY + 62, "Created", { size: 11, fill: C.text3, weight: 500, anchor: "end" }))
        g.push(`<path d="M${AX + 16} ${AY + 72.5}H${AX + AW - 16}" stroke="${C.borderSoft}"/>`)
        const rows: [string, string, string][] = [
          ["IMG_2041 final(2).pdf", "2026-12-01_invoice.pdf", "Dec 1"],
          ["scan0003.pdf", "2026-12-04_lease-renewal.pdf", "Dec 4"],
          ["Report-v3-FINAL.pdf", "2026-12-09_quarterly-report.pdf", "Dec 9"],
          ["notes new.pdf", "2026-12-12_meeting-notes.pdf", "Dec 12"],
        ]
        rows.forEach(([a, b, d], j) => {
          const y = AY + 80 + j * 48
          const t = t0 + 2.8 + j * 0.42
          g.push(s.A(onKF(t - 0.15, t + 0.45, 0.12), rect(AX + 16.5, y + 2.5, AW - 33, 41, { rx: 7, fill: "rgba(163,230,53,.06)", stroke: "rgba(163,230,53,.4)" })))
          g.push(at(AX + 32, y + 15, I.doc()))
          g.push(s.A([[0, { o: 1, x: 0 }], [t, { o: 1, x: 0 }], [t + 0.2, { o: 0, x: -10 }]], T(AX + 64, y + 27.5, a, { size: 13, fill: C.text2, mono: true }), { loose: true }))
          g.push(s.A([[0, { o: 0, x: 10 }], [t + 0.1, { o: 0, x: 10 }, E.out], [t + 0.35, { o: 1, x: 0 }]], T(AX + 64, y + 27.5, b, { size: 13, mono: true }), { loose: true }))
          g.push(T(AX + AW - 24, y + 27.5, d, { size: 12, fill: C.text2, anchor: "end" }))
        })
        g.push(rect(AX + 16.5, AY + AH - 64.5, AW - 33, 44, { rx: 8, fill: C.bg2, stroke: C.border }))
        g.push(T(AX + 32, AY + AH - 37, "Pattern", { size: 11.5, fill: C.text3 }), T(AX + 96, AY + AH - 37, "YYYY-MM-DD_title.pdf", { size: 12.5, mono: true, fill: C.accent }))
        g.push(T(AX + AW - 32, AY + AH - 37, "date from file metadata", { size: 11.5, fill: C.text3, anchor: "end" }))
        return g.join("")
      },
    },
    {
      prompt: "Find the latest report and open it.",
      label: "Concept",
      done: "Opened quarterly-report.pdf",
      build: (t0) => {
        const g: string[] = [win(AX, AY, AW, AH, "Reports")]
        const hx = AX + AW - 150
        g.push(T(AX + 64, AY + 62, "Name", { size: 11, fill: C.text3, weight: 500 }))
        g.push(T(hx, AY + 62, "Modified", { size: 11, fill: C.text3, weight: 500 }))
        g.push(s.A([[0, { o: 0 }], [t0 + 2.75, { o: 0 }], [t0 + 2.9, { o: 1 }]], at(hx + 54, AY + 51, `<g transform="scale(.8)">${I.chevD(C.text2)}</g>`), { loose: true }))
        g.push(`<path d="M${AX + 16} ${AY + 72.5}H${AX + AW - 16}" stroke="${C.borderSoft}"/>`)
        const rows: [string, string, number][] = [
          ["annual-report-2025.pdf", "Jan 12, 2026", 3],
          ["budget-report.pdf", "Oct 3, 2026", 2],
          ["quarterly-report.pdf", "Dec 16, 2026", 0],
          ["research-report.pdf", "Nov 21, 2026", 1],
        ]
        rows.forEach(([name, mod, to], j) => {
          const dy = (to - j) * 44
          const sel = to === 0
          const inner = `${sel ? s.A(onKF(t0 + 3.4, t0 + SLOT - 0.3, 0.15), rect(AX + 16.5, AY + 80.5, AW - 33, 39, { rx: 7, fill: "rgba(96,165,250,.13)", stroke: "rgba(96,165,250,.4)" })) : ""}${at(AX + 32, AY + 92, I.doc())}${T(AX + 64, AY + 104.5, name, { size: 13 })}${T(hx, AY + 104.5, mod, { size: 12.5, fill: C.text2 })}`
          g.push(
            s.A(
              [
                [0, { y: j * 44 }],
                [t0 + 2.8, { y: j * 44 }, E.io],
                [t0 + 3.2, { y: j * 44 + dy }],
              ],
              inner,
              { loose: true },
            ),
          )
        })
        // viewer opens
        const vx = AX + 160
        const vy = AY + 74
        const viewer = `${win(vx, vy, 440, 250, "quarterly-report.pdf")}${T(vx + 28, vy + 70, "Quarterly report", { size: 17, weight: 600 })}${T(vx + 28, vy + 92, "Q4 2026 · updated Dec 16", { size: 12, fill: C.text2 })}${[0, 1, 2, 3, 4].map((k) => rect(vx + 28, vy + 116 + k * 16, k === 4 ? 200 : 384, 6, { rx: 3, fill: C.border })).join("")}${[0, 1, 2, 3].map((k) => rect(vx + 28 + k * 60, vy + 226 - [40, 62, 50, 80][k], 40, [40, 62, 50, 80][k], { rx: 3, fill: k === 3 ? C.accent : C.border, op: k === 3 ? 0.8 : 1 })).join("")}`
        g.push(s.A([[0, { o: 0, s: 0.85 }], [t0 + 4.1, { o: 0, s: 0.85 }, E.out], [t0 + 4.45, { o: 1, s: 1 }]], viewer, { loose: true, origin: "center" }))
        // cursor
        const p1 = { x: hx + 30, y: AY + 61 }
        const p2 = { x: AX + 200, y: AY + 101 }
        g.push(
          s.A(
            [
              [0, { o: 0 }],
              [t0 + 2.2, { o: 0 }],
              [t0 + 2.4, { o: 1 }],
              [t0 + 4.2, { o: 1 }],
              [t0 + 4.4, { o: 0 }],
            ],
            s.path(
              [
                { t: 0, x: AX + 420, y: AY + 250 },
                { t: t0 + 2.2, x: AX + 420, y: AY + 250 },
                { t: t0 + 2.7, x: p1.x, y: p1.y },
                { t: t0 + 3.3, x: p1.x, y: p1.y },
                { t: t0 + 3.75, x: p2.x, y: p2.y },
                { t: D, x: p2.x, y: p2.y },
              ],
              agentCursor({ tag: "Doppel" }),
              { loose: true },
            ),
            { loose: true },
          ),
        )
        g.push(clicks(s, p1.x, p1.y, [t0 + 2.75]), clicks(s, p2.x, p2.y, [t0 + 3.85, t0 + 4.02]))
        return g.join("")
      },
    },
    {
      prompt: "Repeat yesterday's workflow with today's data.",
      label: "Concept",
      done: "3 recorded steps replayed with today's value",
      build: (t0) => {
        const g: string[] = []
        const cx = AX
        const cw = 320
        g.push(win(cx, AY, cw, AH, "Recorded workflow"))
        g.push(T(cx + 24, AY + 66, "Daily report · recorded yesterday", { size: 12.5, weight: 600 }))
        g.push(T(cx + 24, AY + 86, "Enter {value}, select North, save", { size: 12, mono: true, fill: C.text2, max: cw - 40 }))
        const steps: [string, string][] = [
          ["type", "target 2 · {value}"],
          ["select", "target 6"],
          ["click", "target 8"],
        ]
        steps.forEach(([op, tg], j) => {
          const y = AY + 112 + j * 46
          const t = t0 + 3.0 + j * 0.4
          g.push(rect(cx + 20.5, y + 0.5, cw - 41, 37, { rx: 7, fill: C.bg2, stroke: C.border }))
          g.push(T(cx + 34, y + 23.5, op, { size: 12.5, mono: true, fill: C.accent }), T(cx + 92, y + 23.5, tg, { size: 12.5, mono: true, fill: C.text2 }))
          g.push(s.A([[0, { o: 0 }], [t, { o: 0 }], [t + 0.2, { o: 1 }]], at(cx + cw - 46, y + 11, I.check(C.success)), { loose: true }))
          g.push(s.A(onKF(t - 0.2, t + 0.25, 0.1), rect(cx + 20.5, y + 0.5, cw - 41, 37, { rx: 7, stroke: C.accent })))
        })
        g.push(rect(cx + 20.5, AY + 262.5, cw - 41, 70, { rx: 8, fill: "rgba(163,230,53,.05)", stroke: "rgba(163,230,53,.3)" }))
        g.push(T(cx + 34, AY + 286, "TODAY'S VALUE", { size: 10, mono: true, fill: C.text3, ls: 1 }))
        g.push(T(cx + 34, AY + 312, "2026-12-17", { size: 16, mono: true, fill: C.accent, weight: 600 }))
        g.push(s.A([[0, { o: 0 }], [t0 + 2.2, { o: 0 }], [t0 + 2.4, { o: 1 }]], T(cx + cw - 34, AY + 312, "state matches ✓", { size: 11.5, fill: C.success, anchor: "end" }), { loose: true }))
        // form
        const fx = AX + 350
        const fw = AW - 350
        g.push(win(fx, AY, fw, AH, "Daily report"))
        const px = fx + 24
        const iw = fw - 48
        g.push(T(px, AY + 62, "Date", { size: 11.5, fill: C.text2, weight: 500 }))
        g.push(rect(px + 0.5, AY + 70.5, iw - 1, 31, { rx: 6, fill: C.bg2, stroke: C.border }))
        const ty = s.typed(px + 12, AY + 91, "2026-12-17", { size: 13, mono: true, start: t0 + 3.05, cps: 45, cover: C.bg2, h: 16, hideAt: t0 + SLOT - 0.05, caret: C.blue, caretFrom: t0 + 3.0, caretUntil: t0 + 3.4, seed: 9 })
        g.push(ty.svg)
        g.push(T(px, AY + 134, "Region", { size: 11.5, fill: C.text2, weight: 500 }))
        g.push(rect(px + 0.5, AY + 142.5, iw - 1, 87, { rx: 6, fill: C.bg2, stroke: C.border }))
        ;["South", "North", "West"].forEach((r, j) => g.push(T(px + 14, AY + 164 + j * 28, r, { size: 13 })))
        g.push(s.A([[0, { o: 0 }], [t0 + 3.4, { o: 0 }, E.step], [t0 + 3.41, { o: 1 }]], `${rect(px + 3, AY + 173, iw - 6, 26, { rx: 4, fill: "rgba(96,165,250,.16)" })}${at(px + iw - 28, AY + 178, I.check(C.blue, 1.5))}`, { loose: true }))
        const by = AY + 254
        const btn = `${rect(px + 0.5, by + 0.5, 89, 31, { rx: 6, fill: C.text, stroke: C.text })}${T(px + 45, by + 20.5, "Save", { size: 13, weight: 600, fill: C.bg, anchor: "middle" })}`
        g.push(s.A([[0, { s: 1 }], [t0 + 3.8, { s: 1 }], [t0 + 3.85, { s: 0.94 }, E.out], [t0 + 4.05, { s: 1 }]], btn, { origin: "center" }))
        g.push(s.A([[0, { o: 0 }], [t0 + 4.0, { o: 0 }], [t0 + 4.2, { o: 1 }]], `<circle cx="${px + 4}" cy="${AY + 316}" r="3" fill="${C.success}"/>${T(px + 14, AY + 320.5, "Saved 2026-12-17 North", { size: 12.5, fill: C.success, weight: 500 })}`, { loose: true }))
        return g.join("")
      },
    },
  ]

  // ── Command bar ──────────────────────────────────────────────────────────
  const BW = 680
  const BX = 600 - BW / 2
  const BY = 70
  const BH = 52
  out.push(rect(BX - 4, BY + 2, BW + 8, BH + 8, { rx: 16, fill: "#000", op: 0.3 }))
  out.push(rect(BX + 0.5, BY + 0.5, BW - 1, BH - 1, { rx: 13, fill: C.elevated, stroke: "#343944" }))
  out.push(at(BX + 14, BY + 11, `<g transform="scale(.9)">${mark()}</g>`))

  const labelColor = { Concept: C.purple, Prototype: C.success }
  scenes.forEach((sc, i) => {
    const t0 = i * SLOT
    const vis: KF[] = i === 0 ? onKF(0.0, SLOT - 0.4, 0.3) : onKF(t0, t0 + SLOT - 0.4, 0.3)
    // prompt typing
    const typed = s.typed(BX + 52, BY + 32, sc.prompt, { size: 15.5, start: t0 + 0.45, cps: 28, cover: C.elevated, h: 19, hideAt: t0 + SLOT - 0.02, caretFrom: t0 + 0.2, caretUntil: t0 + 2.0, seed: i * 7 + 3 })
    out.push(s.A(onKF(t0 + 0.02, t0 + SLOT - 0.35, 0.2), typed.svg))
    // status on the right of the bar
    const rx = BX + BW - 18
    out.push(s.A(onKF(t0 + 0.1, t0 + 1.95, 0.15), `${rect(rx - 30.5, BY + 15.5, 30, 21, { rx: 5, stroke: C.border })}${T(rx - 15.5, BY + 30, "↵", { size: 12, fill: C.text2, anchor: "middle" })}`))
    out.push(s.A(onKF(t0 + 2.0, t0 + 2.7, 0.15), `${T(rx - 22, BY + 30.5, "Reading window", { size: 12, fill: C.text2, anchor: "end" })}`))
    out.push(at(rx - 8, BY + 26, spinner(s, t0 + 2.0, t0 + 4.6)))
    out.push(s.A(onKF(t0 + 2.7, t0 + 4.6, 0.15), `${T(rx - 22, BY + 30.5, "Working", { size: 12, fill: C.text2, anchor: "end" })}`))
    out.push(s.A(onKF(t0 + 4.6, t0 + SLOT - 0.35, 0.15), `${at(rx - 16, BY + 18, I.check(C.success))}${T(rx - 22, BY + 30.5, "Done", { size: 12, fill: C.success, anchor: "end", weight: 500 })}`))
    // app
    out.push(s.A(vis, sc.build(t0)))
    // result chip
    const dw = measure(sc.done, 12.5, 500) + 52
    out.push(
      s.A(
        [
          [0, { o: 0, y: 8 }],
          [t0 + 4.65, { o: 0, y: 8 }, E.out],
          [t0 + 5.0, { o: 1, y: 0 }],
          [t0 + SLOT - 0.4, { o: 1, y: 0 }],
          [t0 + SLOT - 0.1, { o: 0, y: 0 }, E.step],
          [t0 + SLOT - 0.09, { o: 0, y: 8 }],
        ],
        `${rect(600 - dw / 2 + 0.5, AY + AH + 12.5, dw - 1, 32, { rx: 17, fill: C.elevated, stroke: "rgba(52,211,153,.45)" })}${at(600 - dw / 2 + 14, AY + AH + 20.5, I.check(C.success))}${T(600 - dw / 2 + 38, AY + AH + 33, sc.done, { size: 12.5, weight: 500 })}`,
      ),
    )
    // scenario label + index (top right)
    out.push(s.A(vis, `${chip(1160, 31, sc.label, { anchor: "end", dot: true, color: labelColor[sc.label] })}${T(1160 - 22 - measure(sc.label.toUpperCase(), 10, 400, true) - sc.label.length - 26, 34.5, `0${i + 1} / 06`, { size: 11, mono: true, fill: C.text3, anchor: "end" })}`))
  })

  // progress dots + legend
  const dy = 560
  scenes.forEach((sc, i) => {
    const x = 600 - 75 + i * 30
    out.push(rect(x - 9, dy - 1.5, 18, 3, { rx: 1.5, fill: C.border }))
    out.push(s.A([[0, { sx: 0.0001 }], [i * SLOT, { sx: 0.0001 }, E.lin], [i * SLOT + SLOT - 0.3, { sx: 1 }, E.step], [i * SLOT + SLOT - 0.29, { sx: 0.0001 }]], rect(x - 9, dy - 1.5, 18, 3, { rx: 1.5, fill: labelColor[sc.label] }), { origin: "left center" }))
  })
  out.push(`<circle cx="372" cy="582" r="3" fill="${C.success}"/>`, T(382, 586, "Prototype: shown by the current code on accessible test forms", { size: 11.5, fill: C.text3 }))
  out.push(`<circle cx="778" cy="582" r="3" fill="${C.purple}"/>`, T(788, 586, "Concept: illustrative, not implemented", { size: 11.5, fill: C.text3 }))

  return doc(
    s,
    W,
    H,
    "Example prompts for Doppel",
    "A rotating set of six prompts typed into the Doppel command bar, each followed by a short visual result: organizing downloads by file type (concept), extracting tables from documents (concept), filling a form from provided information (prototype), renaming files to a consistent format (concept), finding and opening the latest report (concept), and repeating yesterday's workflow with today's data through the action cache.",
    out.join("\n"),
  )
}
