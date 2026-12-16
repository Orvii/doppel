import { C, E, Scene, T, doc, backdrop, rect, at, I, onKF, spinner, type KF } from "../lib"

// 10 — Installation: the real commands from the README with abbreviated real output.
export default function installation() {
  const W = 1100
  const H = 420
  const D = 15
  const END = 13.8
  const s = new Scene(D, 12.0, "installation")
  const out: string[] = []
  out.push(backdrop(s, W, H, { glow: [550, 200] }))

  const X = 40
  const Y = 28
  const WW = W - 80
  const WH = H - 56
  out.push(rect(X - 6, Y + 2, WW + 12, WH + 12, { rx: 16, fill: "#000", op: 0.3 }))
  out.push(rect(X + 0.5, Y + 0.5, WW - 1, WH - 1, { rx: 12, fill: "#0C0D10", stroke: C.border }))
  out.push(rect(X + 1, Y + 1, WW - 2, 35, { fill: C.surface, rx: 11 }), rect(X + 1, Y + 20, WW - 2, 16, { fill: C.surface }))
  out.push(`<path d="M${X + 1} ${Y + 36.5}H${X + WW - 1}" stroke="${C.borderSoft}"/>`)
  out.push(at(X + 14, Y + 10, I.terminal(C.text3)), T(X + 38, Y + 22.5, "~/doppel", { size: 12, mono: true, fill: C.text2 }))
  out.push(T(X + WW - 16, Y + 22.5, "output abbreviated", { size: 11, fill: C.text3, anchor: "end" }))

  const LX = X + 22
  const LH = 20
  const row = (i: number) => Y + 64 + i * LH
  const cw = 12.5 * 0.6
  type Cmd = { cmd: string; t: number; lines: [string, number, string?, number?][] }
  const cmds: Cmd[] = [
    {
      cmd: "bun install --frozen-lockfile",
      t: 0.5,
      lines: [
        ["bun install v1.4.5", 1.75, C.text3],
        ["Checked 425 installs across 491 packages (no changes)", 1.95, C.text2],
      ],
    },
    {
      cmd: "bun run build:linux",
      t: 2.5,
      lines: [
        ["$ cargo build --locked --manifest-path native/Cargo.toml", 3.25, C.text3],
        ["Finished `dev` profile [unoptimized + debuginfo] target(s)", 4.3, C.success, 4],
      ],
    },
    {
      cmd: "bun test",
      t: 4.75,
      lines: [
        ["18 pass · 0 fail · 85 expect() calls", 6.6, C.success],
        ["Ran 18 tests across 4 files.", 6.75, C.text2],
      ],
    },
    {
      cmd: "bun run demo --cache",
      t: 7.1,
      lines: [
        ["OpenCode · offline scripted model responses · real Chromium", 8.1, C.text3],
        ['{ mode: "off", evidence: "Saved Orvii", turns: 2, images: 0, cache: "stored" }', 8.7, C.text],
        ['{ mode: "replay", evidence: "Saved Berkay", turns: 0, images: 0, cache: "hit" }', 9.3, C.text],
      ],
    },
  ]
  let r = 0
  cmds.forEach((c) => {
    const y = row(r)
    out.push(s.A(onKF(c.t - 0.25, END, 0.12), `${T(LX, y, "$", { size: 12.5, mono: true, fill: C.accent })}`))
    const typed = s.typed(LX + 2 * cw, y, c.cmd, { size: 12.5, mono: true, start: c.t, cps: 26, cover: "#0C0D10", h: 16, hideAt: END + 0.35, caret: C.text2, caretFrom: c.t - 0.2, caretUntil: c.t + c.cmd.length / 26 + 0.2, seed: r + 1 })
    out.push(s.A(onKF(c.t - 0.25, END, 0.12), typed.svg))
    r++
    c.lines.forEach(([txt, t, col, indent]) => {
      out.push(s.A(onKF(t, END, 0.12), T(LX + (indent ?? 0) * cw, row(r), txt, { size: 12.5, mono: true, fill: col ?? C.text2, max: WW - 50 })))
      r++
    })
  })
  // progress indicators
  out.push(at(LX + 5, row(5) - 4, spinner(s, 3.35, 4.3, C.accent, 4.5)), s.A(onKF(3.35, 4.3, 0.1), T(LX + 18, row(5), "compiling doppel-atspi", { size: 12.5, mono: true, fill: C.text3 })))
  // bun test progress bar
  const pb: KF[] = [
    [0, { sx: 0.0001 }, E.lin],
    [5.3, { sx: 0.0001 }, E.lin],
    [6.5, { sx: 1 }, E.step],
    [6.51, { sx: 0.0001 }],
  ]
  out.push(s.A(onKF(5.25, 6.5, 0.1), `${T(LX, row(7), "running 4 test files", { size: 12.5, mono: true, fill: C.text3 })}${rect(LX + 170, row(7) - 8, 220, 4, { rx: 2, fill: C.border })}`))
  out.push(s.A(onKF(5.25, 6.5, 0.1), s.A(pb, rect(LX + 170, row(7) - 8, 220, 4, { rx: 2, fill: C.accent }), { origin: "left center" })))
  // highlight cache hit
  out.push(s.A(onKF(9.6, END, 0.3), rect(LX - 8, row(12) - 15, WW - 28, 21, { rx: 5, fill: "rgba(163,230,53,.07)", stroke: "rgba(163,230,53,.3)" })))
  // footer status
  const fy = Y + WH - 22
  out.push(`<path d="M${X + 1} ${fy - 20.5}H${X + WW - 1}" stroke="${C.borderSoft}"/>`)
  out.push(s.A(onKF(9.9, END, 0.3), `${at(LX - 4, fy - 12, I.check(C.success))}${T(LX + 18, fy, "Ready. The second run replayed from the cache with 0 model turns.", { size: 12.5, fill: C.text })}`))
  out.push(s.A([[0, { o: 1 }], [9.7, { o: 1 }], [9.9, { o: 0 }], [END + 0.4, { o: 0 }], [END + 0.7, { o: 1 }]], T(LX - 4, fy, "Needs Bun, a Rust 2024 toolchain and Chromium. The demo runs offline with scripted model responses.", { size: 12, fill: C.text3, max: WW - 40 })))

  return doc(
    s,
    W,
    H,
    "Installing and running Doppel",
    "Terminal animation with the repository's documented commands and abbreviated real output: bun install --frozen-lockfile, bun run build:linux (cargo build of the AT-SPI driver), bun test (18 pass, 0 fail), and bun run demo --cache, whose first run stores the workflow after 2 model turns and whose second run replays it from the cache with 0 turns.",
    out.join("\n"),
  )
}
