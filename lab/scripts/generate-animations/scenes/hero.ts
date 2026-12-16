import { C, E, Scene, T, doc, backdrop, eyebrow, chip, rect, line, at, win, button, I, agentCursor, clicks, stepTrack, mark, measure, type KF } from "../lib"

// 01 — Hero: Doppel organises documents in a miniature desktop (illustrative workflow).
export default function hero() {
  const W = 1280
  const H = 680
  const D = 22
  const s = new Scene(D, 18.6, "hero")
  const out: string[] = []
  const push = (...x: string[]) => out.push(...x)

  // ── Frame ────────────────────────────────────────────────────────────────
  push(backdrop(s, W, H, { glow: [640, 300] }))
  push(eyebrow(40, 34, "Doppel · Desktop agent"))
  push(chip(1240, 31, "Illustrative workflow", { anchor: "end", dot: true, color: C.text2 }))

  const SX = 40
  const SY = 56
  const SW = 1200
  const SH = 548
  const wall = s.id("w")
  const clipScreen = s.id("cs")
  s.defs.push(
    `<linearGradient id="${wall}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#12141A"/><stop offset=".55" stop-color="#0C0D11"/><stop offset="1" stop-color="#0A0B0E"/></linearGradient>`,
    `<clipPath id="${clipScreen}"><rect x="${SX}" y="${SY}" width="${SW}" height="${SH}" rx="14"/></clipPath>`,
  )
  const screen: string[] = []
  screen.push(rect(SX, SY, SW, SH, { fill: `url(#${wall})` }))
  // faint wallpaper arcs: an abstract, quiet desktop
  screen.push(
    `<g stroke="#FFFFFF" stroke-opacity=".028" fill="none"><circle cx="1040" cy="560" r="180"/><circle cx="1040" cy="560" r="260"/><circle cx="1040" cy="560" r="340"/></g>`,
  )
  // top bar
  screen.push(rect(SX, SY, SW, 28, { fill: "#0A0B0D", op: 0.92 }), line(SX, SY + 28.5, SX + SW, SY + 28.5, C.borderSoft))
  screen.push(at(SX + 14, SY + 6, `<g transform="scale(.5)">${mark(C.text, C.text3, { backSw: 2.4 })}</g>`))
  screen.push(T(SX + 38, SY + 18.5, "Files", { size: 12, weight: 600, fill: C.text }), T(SX + 80, SY + 18.5, "Edit", { size: 12, fill: C.text2 }), T(SX + 114, SY + 18.5, "View", { size: 12, fill: C.text2 }), T(SX + 152, SY + 18.5, "Go", { size: 12, fill: C.text2 }))
  screen.push(T(SX + SW - 16, SY + 18.5, "Tue 09:41", { size: 12, weight: 500, fill: C.text2, anchor: "end" }))
  screen.push(
    at(SX + SW - 126, SY + 8, `<path d="M1 5.5a8 8 0 0 1 12 0M3.4 8a4.6 4.6 0 0 1 7.2 0M7 11h.01" stroke="${C.text2}" stroke-width="1.4" stroke-linecap="round" fill="none"/>`),
    at(SX + SW - 106, SY + 9, `<rect x=".5" y=".5" width="17" height="9" rx="2.5" stroke="${C.text2}"/><rect x="2.5" y="2.5" width="10" height="5" rx="1" fill="${C.text2}"/><path d="M19.5 3.5v3" stroke="${C.text2}" stroke-linecap="round"/>`),
  )

  // ── Projects app (background window) ─────────────────────────────────────
  const PX = 846
  const PY = 120
  const PW = 360
  const PH = 286
  let proj = win(PX, PY, PW, PH, "Projects")
  proj += rect(PX + 16.5, PY + 50.5, PW - 33, 29, { rx: 6, fill: C.bg2, stroke: C.border })
  proj += at(PX + 26, PY + 57, I.search())
  proj += T(PX + 48, PY + 69.5, "Filter projects", { size: 12.5, fill: C.text3 })
  const projRows: [string, string, string, string][] = [
    ["Atlas", "Website relaunch", "Nov – Dec", C.blue],
    ["Nova", "Market research", "Dec", C.purple],
  ]
  projRows.forEach(([name, sub, when, col], i) => {
    const y = PY + 96 + i * 52
    proj += rect(PX + 16.5, y + 0.5, PW - 33, 44, { rx: 7, fill: C.elevated, stroke: C.borderSoft })
    proj += `<circle cx="${PX + 34}" cy="${y + 22.5}" r="4" fill="${col}"/>`
    proj += T(PX + 48, y + 19, name, { size: 13, weight: 600 })
    proj += T(PX + 48, y + 35, sub, { size: 11.5, fill: C.text2 })
    proj += T(PX + PW - 30, y + 27, when, { size: 11.5, fill: C.text3, anchor: "end", mono: true })
  })
  proj += line(PX + 16, PY + 214.5, PX + PW - 16, PY + 214.5, C.borderSoft)
  proj += T(PX + 18, PY + 240, "Name", { size: 11.5, fill: C.text2, weight: 500 })
  proj += rect(PX + 16.5, PY + 248.5, 216, 25, { rx: 6, fill: C.bg2, stroke: C.border })
  proj += T(PX + 26, PY + 265.5, "New project name", { size: 12, fill: C.text3 })
  proj += button(PX + 242, PY + 248, 102, 26, "Add project", { size: 12 })
  screen.push(proj)

  // ── File manager ─────────────────────────────────────────────────────────
  const FX = 90
  const FY = 106
  const FW = 724
  const FH = 474
  screen.push(win(FX, FY, FW, FH, "Documents"))
  const SBW = 176
  screen.push(rect(FX + 1, FY + 35, SBW - 1, FH - 36, { fill: "#0E1014" }), line(FX + SBW + 0.5, FY + 35, FX + SBW + 0.5, FY + FH - 1, C.borderSoft))
  screen.push(T(FX + 18, FY + 62, "PLACES", { size: 10, mono: true, fill: C.text3, ls: 1 }))
  const places: [string, string][] = [
    ["Home", I.home()],
    ["Desktop", I.desk()],
    ["Documents", I.folder(C.blue)],
    ["Downloads", I.down()],
  ]
  places.forEach(([name, icon], i) => {
    const y = FY + 72 + i * 30
    if (i === 2) screen.push(rect(FX + 10, y, SBW - 20, 26, { rx: 6, fill: C.elevated }))
    screen.push(at(FX + 20, y + 5, icon), T(FX + 44, y + 17.5, name, { size: 12.5, fill: i === 2 ? C.text : C.text2, weight: i === 2 ? 500 : 400 }))
  })
  screen.push(T(FX + 18, FY + 222, "STORAGE", { size: 10, mono: true, fill: C.text3, ls: 1 }))
  screen.push(T(FX + 18, FY + 246, "Local disk", { size: 12.5, fill: C.text2 }))
  screen.push(rect(FX + 18, FY + 256, SBW - 36, 4, { rx: 2, fill: C.border }), rect(FX + 18, FY + 256, (SBW - 36) * 0.42, 4, { rx: 2, fill: C.text3 }))
  screen.push(T(FX + 18, FY + 276, "212 GB free of 512 GB", { size: 11, fill: C.text3 }))

  // toolbar
  const MX = FX + SBW // main x
  const MW = FW - SBW
  screen.push(at(MX + 14, FY + 48, I.back()), at(MX + 36, FY + 48, `<g transform="rotate(180 8 8)">${I.back()}</g>`))
  screen.push(T(MX + 64, FY + 60.5, "Home", { size: 12.5, fill: C.text2 }), at(MX + 100, FY + 49, `<g transform="scale(.8)">${I.chevR()}</g>`), T(MX + 116, FY + 60.5, "Documents", { size: 12.5, weight: 500 }))
  const searchX = MX + MW - 260
  screen.push(rect(searchX + 0.5, FY + 43.5, 138, 27, { rx: 6, fill: C.bg2, stroke: C.border }), at(searchX + 9, FY + 49, I.search()), T(searchX + 30, FY + 61.5, "Search", { size: 12, fill: C.text3 }))
  const nbX = MX + MW - 112
  const nbY = FY + 43
  const nbW = 98
  const nbH = 28
  screen.push(rect(nbX + 0.5, nbY + 0.5, nbW - 1, nbH - 1, { rx: 6, fill: C.elevated, stroke: C.border }))
  // hover / press overlay for the button
  const hoverF: KF[] = [[0, { o: 0 }]]
  for (const t of [7.95, 9.75]) hoverF.push([t - 0.15, { o: 0 }], [t, { o: 1 }], [t + 0.35, { o: 1 }], [t + 0.6, { o: 0 }])
  screen.push(s.A(hoverF, rect(nbX + 0.5, nbY + 0.5, nbW - 1, nbH - 1, { rx: 6, fill: C.hover, stroke: "#3A3F4A" })))
  screen.push(at(nbX + 10, nbY + 6, I.plus(C.text)), T(nbX + 31, nbY + 18.5, "New folder", { size: 12, weight: 500, max: 64 }))
  screen.push(line(MX, FY + 80.5, FX + FW - 1, FY + 80.5, C.borderSoft))

  // list header
  const HY = FY + 80
  const NX = MX + 52 // name column
  const MODX = MX + 330
  const SZX = FX + FW - 22
  screen.push(T(NX, HY + 18, "Name", { size: 11, fill: C.text3, weight: 500 }), T(MODX, HY + 18, "Modified", { size: 11, fill: C.text3, weight: 500 }), T(SZX, HY + 18, "Size", { size: 11, fill: C.text3, weight: 500, anchor: "end" }))
  screen.push(line(MX + 12, HY + 27.5, FX + FW - 12, HY + 27.5, C.borderSoft))
  const R0 = HY + 30
  const RH = 30
  const ry = (r: number) => R0 + r * RH
  const RX = MX + 8
  const RW = MW - 16

  const fileIcon = (ext: string) => (ext === "folder" ? I.folder(C.blue, "rgba(96,165,250,.14)") : I.doc(C.text2))
  const rowInner = (r: number, name: string, mod: string, size: string, ext: string, indent = 0, o: { disclosure?: string; countLater?: string } = {}) => {
    const y = ry(r)
    return `${o.disclosure ?? ""}${at(NX - 24 + indent, y + 7, fileIcon(ext))}${T(NX + indent, y + 19.5, name, { size: 12.5, fill: ext === "folder" ? C.text : C.text, weight: ext === "folder" ? 500 : 400 })}${T(MODX, y + 19.5, mod, { size: 12, fill: C.text2 })}${size ? T(SZX, y + 19.5, size, { size: 12, fill: C.text2, anchor: "end", mono: true }) : ""}`
  }

  // ── Files (initial state) ────────────────────────────────────────────────
  type F = { name: string; mod: string; size: string; base: number }
  const files: F[] = [
    { name: "atlas-brief.pdf", mod: "Nov 4, 2026", size: "248 KB", base: 0 },
    { name: "nova-budget.xlsx", mod: "Dec 2, 2026", size: "64 KB", base: 1 },
    { name: "atlas-meeting-notes.md", mod: "Dec 11, 2026", size: "12 KB", base: 2 },
    { name: "nova-roadmap.pdf", mod: "Dec 9, 2026", size: "1.2 MB", base: 3 },
    { name: "atlas-contract.pdf", mod: "Nov 18, 2026", size: "310 KB", base: 4 },
    { name: "nova-interviews.docx", mod: "Dec 15, 2026", size: "96 KB", base: 5 },
  ]
  const T_ATLAS = 8.25
  const T_NOVA = 10.0
  const T_DROP1 = 13.35
  const T_DROP2 = 15.35
  const T_RESET = 19.7
  const T_BACK = 20.25
  // y offsets (in rows) for each file through the story
  const offsets: Record<number, [number, number][]> = {
    0: [[T_ATLAS, 1], [T_NOVA, 2]],
    1: [[T_ATLAS, 1], [T_NOVA, 2], [T_DROP1 + 0.15, 1]],
    2: [[T_ATLAS, 1], [T_NOVA, 2]],
    3: [[T_ATLAS, 1], [T_NOVA, 2], [T_DROP1 + 0.15, 0]],
    4: [[T_ATLAS, 1], [T_NOVA, 2]],
    5: [[T_ATLAS, 1], [T_NOVA, 2], [T_DROP1 + 0.15, -1]],
  }
  const atlasFiles = [0, 2, 4]
  const selectT: Record<number, number> = { 0: 11.42, 2: 11.87, 4: 12.32, 1: 14.07, 3: 14.47, 5: 14.47 }
  files.forEach((f, i) => {
    const isAtlas = atlasFiles.includes(i)
    const drop = isAtlas ? T_DROP1 : T_DROP2
    // collapse after the last change
    const fixed: KF[] = []
    let cur = 0
    for (const [t, rows] of offsets[i]) {
      fixed.push([t, { y: cur * RH }, E.out], [t + 0.35, { y: rows * RH }])
      cur = rows
    }
    fixed.push([T_BACK - 0.05, { y: cur * RH }, E.step], [T_BACK, { y: 0 }, E.step])
    const opF: KF[] = [
      [0, { o: 1 }],
      [drop, { o: 1 }],
      [drop + 0.3, { o: 0 }],
      [T_BACK, { o: 0 }],
      [T_BACK + 0.5, { o: 1 }],
    ]
    const sel = s.A(
      [
        [0, { o: 0 }],
        [selectT[i], { o: 0 }, E.step],
        [selectT[i] + 0.01, { o: 1 }],
        [drop + 0.3, { o: 1 }, E.step],
        [drop + 0.31, { o: 0 }],
      ],
      rect(RX + 0.5, ry(f.base) + 1.5, RW - 1, RH - 3, { rx: 6, fill: "rgba(96,165,250,.13)", stroke: "rgba(96,165,250,.38)" }),
    )
    const ext = f.name.split(".").pop()!
    const shrink = s.A(
      [
        [0, { s: 1 }],
        [drop, { s: 1 }, E.in],
        [drop + 0.3, { s: 0.92 }, E.step],
        [drop + 0.31, { s: 1 }],
      ],
      sel + rowInner(f.base, f.name, f.mod, f.size, ext),
      { origin: "left center" },
    )
    push(s.A(opF, s.A(fixed, shrink)))
  })

  // ── Folders ──────────────────────────────────────────────────────────────
  const folderRow = (name: string, r: number, created: number, typeStart: number, confirm: number, items: number, move?: [number, number]) => {
    const parts: string[] = []
    // name input while renaming
    const inputW = 150
    const iy = ry(r)
    const typed = s.typed(NX + 1, iy + 19.5, name, { size: 12.5, weight: 500, start: typeStart, cps: 14, cover: C.bg2, h: 16, hideAt: confirm + 0.3, caret: C.blue, caretFrom: created + 0.1, caretUntil: confirm, seed: name.length * 3 })
    const input = s.A(
      [
        [0, { o: 0 }],
        [created, { o: 0 }],
        [created + 0.15, { o: 1 }],
        [confirm, { o: 1 }],
        [confirm + 0.15, { o: 0 }],
      ],
      `${rect(NX - 5.5, iy + 4.5, inputW, 21, { rx: 5, fill: C.bg2, stroke: C.blue })}${typed.svg}`,
    )
    const label = s.A(
      [
        [0, { o: 0 }],
        [confirm, { o: 0 }],
        [confirm + 0.15, { o: 1 }],
        [T_RESET, { o: 1 }],
        [T_RESET + 0.4, { o: 0 }],
      ],
      T(NX, iy + 19.5, name, { size: 12.5, weight: 500 }),
    )
    const count = s.A(
      [
        [0, { o: 0 }],
        [items, { o: 0 }],
        [items + 0.3, { o: 1 }],
        [T_RESET, { o: 1 }],
        [T_RESET + 0.4, { o: 0 }],
      ],
      T(SZX, iy + 19.5, "3 items", { size: 12, fill: C.text2, anchor: "end", mono: true }),
    )
    const empty = s.A(
      [
        [0, { o: 0 }],
        [created, { o: 0 }],
        [created + 0.2, { o: 1 }],
        [items, { o: 1 }],
        [items + 0.3, { o: 0 }],
      ],
      T(SZX, iy + 19.5, "Empty", { size: 12, fill: C.text3, anchor: "end" }),
    )
    const drop = move ? move[0] - 0.4 : 0
    const target = s.A(
      [
        [0, { o: 0 }],
        [items - 0.5, { o: 0 }],
        [items - 0.35, { o: 1 }],
        [items - 0.02, { o: 1 }],
        [items + 0.2, { o: 0 }],
      ],
      rect(RX + 0.5, iy + 1.5, RW - 1, RH - 3, { rx: 6, fill: "rgba(96,165,250,.10)", stroke: C.blue }),
    )
    void drop
    // disclosure triangle rotates when the folder expands
    const discT = move ? move[0] : 15.75
    const disc = at(
      NX - 42,
      iy + 7,
      s.A(
        [
          [0, { r: 0 }],
          [discT, { r: 0 }, E.out],
          [discT + 0.35, { r: 90 }],
          [T_RESET + 0.4, { r: 90 }, E.step],
          [T_RESET + 0.41, { r: 0 }],
        ],
        `<path d="M6 4.5l4 3.5-4 3.5z" fill="${C.text3}"/>`,
        { origin: "center" },
      ),
    )
    parts.push(target, disc, at(NX - 24, iy + 7, I.folder(C.blue, "rgba(96,165,250,.14)")), input, label, empty, count)
    parts.push(T(MODX, iy + 19.5, "Today", { size: 12, fill: C.text2 }))
    const rowOp: KF[] = [
      [0, { o: 0, x: 0 }],
      [created, { o: 0, x: -6 }, E.out],
      [created + 0.3, { o: 1, x: 0 }],
      [T_RESET, { o: 1, x: 0 }],
      [T_RESET + 0.4, { o: 0, x: 0 }],
    ]
    const yF: KF[] = move
      ? [
          [0, { y: 0 }],
          [move[0], { y: 0 }, E.io],
          [move[0] + 0.45, { y: move[1] * RH }],
          [T_RESET + 0.45, { y: move[1] * RH }, E.step],
          [T_RESET + 0.46, { y: 0 }],
        ]
      : [[0, { y: 0 }]]
    return s.A(yF, s.A(rowOp, parts.join("")))
  }
  push(folderRow("Atlas", 0, T_ATLAS, 8.5, 9.12, T_DROP1 + 0.15))
  push(folderRow("Nova", 1, T_NOVA, 10.25, 10.85, T_DROP2 + 0.15, [15.8, 5]))

  // ── Date folders and organised files (final tree) ────────────────────────
  const tree: [number, string, string, string, string, number, number][] = [
    // row, name, modified, size, ext, indent, appear
    [1, "2026-11", "Today", "2 items", "folder", 22, 16.0],
    [2, "atlas-brief.pdf", "Nov 4, 2026", "248 KB", "pdf", 44, 16.15],
    [3, "atlas-contract.pdf", "Nov 18, 2026", "310 KB", "pdf", 44, 16.3],
    [4, "2026-12", "Today", "1 item", "folder", 22, 16.45],
    [5, "atlas-meeting-notes.md", "Dec 11, 2026", "12 KB", "md", 44, 16.6],
    [7, "2026-12", "Today", "3 items", "folder", 22, 16.8],
    [8, "nova-budget.xlsx", "Dec 2, 2026", "64 KB", "xlsx", 44, 16.95],
    [9, "nova-roadmap.pdf", "Dec 9, 2026", "1.2 MB", "pdf", 44, 17.1],
    [10, "nova-interviews.docx", "Dec 15, 2026", "96 KB", "docx", 44, 17.25],
  ]
  for (const [r, name, mod, size, ext, indent, t] of tree) {
    const disc = ext === "folder" ? at(NX - 42 + indent, ry(r) + 7, `<path d="M4.5 6l3.5 4 3.5-4z" fill="${C.text3}"/>`) : ""
    const guide = indent ? line(NX - 33 + indent - 22 + 0.5, ry(r), NX - 33 + indent - 22 + 0.5, ry(r) + RH, C.borderSoft) : ""
    push(
      s.A(
        [
          [0, { o: 0, x: 0 }],
          [t, { o: 0, x: -8 }, E.out],
          [t + 0.35, { o: 1, x: 0 }],
          [T_RESET, { o: 1, x: 0 }],
          [T_RESET + 0.4, { o: 0, x: 0 }],
        ],
        guide + rowInner(r, name, mod, size === "" ? "" : size, ext, indent, { disclosure: disc }),
      ),
    )
  }
  // verification outline around the finished tree
  push(
    s.A(
      [
        [0, { o: 0 }],
        [17.25, { o: 0 }],
        [17.5, { o: 1 }],
        [18.1, { o: 1 }],
        [18.6, { o: 0 }],
      ],
      rect(RX - 2.5, ry(0) - 2.5, RW + 5, RH * 11 + 5, { rx: 8, stroke: C.success, op: 0.55, dash: "3 3" }),
    ),
  )

  // ── Inspection outlines ──────────────────────────────────────────────────
  const outlines: [number, number, number, number, string, number][] = [
    [FX + 6, FY + 44, SBW - 12, 150, "list", 4.6],
    [searchX - 2, FY + 41, 142, 31, "text", 4.82],
    [nbX - 2, nbY - 2, nbW + 4, nbH + 4, "push button", 5.04],
    [RX - 2, HY + 2, RW + 4, RH * 6 + 32, "table · 6 rows", 5.26],
    [PX + 12, PY + 92, PW - 24, 104, "list", 5.48],
    [PX + 238, PY + 244, 110, 34, "push button", 5.7],
  ]
  for (const [x, y, w, h, role, t] of outlines) {
    const tw = measure(role, 9.5, 500, true) + 10
    const inside = x === FX + 6
    const tagX = inside ? x + w - tw - 6 : x
    const tagY = inside ? y + 6 : y - 15
    push(
      s.A(
        [
          [0, { o: 0 }],
          [t, { o: 0 }, E.out],
          [t + 0.25, { o: 1 }],
          [6.75, { o: 1 }],
          [7.15, { o: 0 }],
        ],
        `${rect(x + 0.5, y + 0.5, w - 1, h - 1, { rx: 7, stroke: C.accent, op: 0.75 })}<g transform="translate(${tagX} ${tagY})"><rect width="${tw.toFixed(1)}" height="14" rx="3" fill="${C.accent}"/>${T(5, 10.2, role, { size: 9.5, mono: true, fill: C.accentInk, weight: 500 })}</g>`,
      ),
    )
  }

  // ── Agent cursor ─────────────────────────────────────────────────────────
  const nb = { x: nbX + 62, y: nbY + 17 }
  const rowPt = (r: number) => ({ x: NX + 70, y: ry(r) + 17 })
  const pts = [
    { t: 0, x: 640, y: 86 },
    { t: 6.9, x: 640, y: 86 },
    { t: 7.85, x: nb.x, y: nb.y },
    { t: 8.4, x: nb.x, y: nb.y },
    { t: 8.95, x: nb.x - 140, y: ry(0) + 40 },
    { t: 9.3, x: nb.x - 140, y: ry(0) + 40 },
    { t: 9.75, x: nb.x, y: nb.y },
    { t: 10.15, x: nb.x, y: nb.y },
    { t: 10.75, x: rowPt(2).x + 60, y: rowPt(2).y + 8 },
    { t: 11.35, x: rowPt(2).x, y: rowPt(2).y },
    { t: 11.5, x: rowPt(2).x, y: rowPt(2).y },
    { t: 11.82, x: rowPt(4).x, y: rowPt(4).y },
    { t: 11.95, x: rowPt(4).x, y: rowPt(4).y },
    { t: 12.27, x: rowPt(6).x, y: rowPt(6).y },
    { t: 12.55, x: rowPt(6).x, y: rowPt(6).y },
    { t: 13.25, x: rowPt(0).x - 20, y: rowPt(0).y },
    { t: 13.55, x: rowPt(0).x - 20, y: rowPt(0).y },
    { t: 14.02, x: rowPt(2).x, y: rowPt(2).y },
    { t: 14.12, x: rowPt(2).x, y: rowPt(2).y },
    { t: 14.42, x: rowPt(4).x, y: rowPt(4).y },
    { t: 14.6, x: rowPt(4).x, y: rowPt(4).y },
    { t: 15.25, x: rowPt(1).x - 20, y: rowPt(1).y },
    { t: 15.6, x: rowPt(1).x - 20, y: rowPt(1).y },
    { t: 16.6, x: FX + FW - 120, y: FY + FH - 40 },
    { t: 19.4, x: FX + FW - 120, y: FY + FH - 40 },
    { t: 22, x: 640, y: 86 },
  ]
  const clickTimes = [8.15, 9.92, 11.42, 11.87, 12.32, 14.07, 14.47]
  const press: KF[] = [[0, { s: 1 }]]
  for (const t of clickTimes) press.push([t - 0.06, { s: 1 }], [t, { s: 0.86 }], [t + 0.12, { s: 1 }])
  // drags: slight press scale held while moving
  press.push([12.5, { s: 1 }], [12.58, { s: 0.9 }], [T_DROP1 - 0.05, { s: 0.9 }], [T_DROP1 + 0.05, { s: 1 }])
  press.push([14.58, { s: 1 }], [14.66, { s: 0.9 }], [T_DROP2 - 0.05, { s: 0.9 }], [T_DROP2 + 0.05, { s: 1 }])
  const ghost = (label: string, a: number, b: number) =>
    s.A(
      [
        [0, { o: 0 }],
        [a, { o: 0 }, E.out],
        [a + 0.2, { o: 1 }],
        [b, { o: 1 }],
        [b + 0.15, { o: 0 }],
      ],
      `<g transform="translate(10 40)"><rect x=".5" y=".5" width="${(measure(label, 11.5, 500) + 34).toFixed(1)}" height="25" rx="6" fill="${C.elevated}" stroke="${C.blue}" stroke-opacity=".6"/>${at(8, 4.5, I.doc(C.blue))}${T(28, 17, label, { size: 11.5, weight: 500 })}</g>`,
    )
  const cursorBody =
    s.A(press, agentCursor({ tag: "Doppel" })) + ghost("3 documents", 12.6, T_DROP1 - 0.05) + ghost("3 documents", 14.7, T_DROP2 - 0.05)
  push(
    s.A(
      [
        [0, { o: 0 }],
        [6.85, { o: 0 }],
        [7.2, { o: 1 }],
        [19.2, { o: 1 }],
        [19.55, { o: 0 }],
      ],
      s.path(pts, cursorBody),
    ),
  )
  for (const [t, p] of [
    [8.15, nb],
    [9.92, nb],
    [11.42, rowPt(2)],
    [11.87, rowPt(4)],
    [12.32, rowPt(6)],
    [14.07, rowPt(2)],
    [14.47, rowPt(4)],
  ] as const)
    push(clicks(s, p.x, p.y, [t]))

  // ── Toast ────────────────────────────────────────────────────────────────
  const tx = PX
  const ty = 470
  const toast = `${rect(tx + 0.5, ty + 0.5, PW - 1, 70, { rx: 10, fill: C.elevated, stroke: C.border })}<circle cx="${tx + 28}" cy="${ty + 35}" r="11" fill="rgba(52,211,153,.12)" stroke="rgba(52,211,153,.5)"/>${at(tx + 20, ty + 27, I.check(C.success))}${T(tx + 50, ty + 30, "6 documents organized", { size: 13.5, weight: 600, max: 250 })}${T(tx + 50, ty + 49, "2 projects · 3 date folders · verified", { size: 12, fill: C.text2, max: 290 })}`
  push(s.show(17.6, T_RESET - 0.3, toast, 0.4, { rise: 8 }))

  // ── Command bar ──────────────────────────────────────────────────────────
  const dim = s.A(
    [
      [0, { o: 0 }],
      [0.8, { o: 0 }],
      [1.1, { o: 1 }],
      [4.3, { o: 1 }],
      [4.7, { o: 0 }],
    ],
    rect(SX, SY + 29, SW, SH - 29, { fill: "#050608", op: 0.55 }),
  )
  push(dim)
  const BW = 640
  const BX = 640 - BW / 2
  const BY = 214
  const BH = 96
  const prompt = "Organize these documents by project and date."
  const typed = s.typed(BX + 52, BY + 34, prompt, { size: 16, start: 1.35, cps: 19, cover: C.elevated, h: 20, hideAt: 4.9, caretFrom: 0.95, caretUntil: 4.25, seed: 11 })
  const placeholder = s.A(
    [
      [0, { o: 0 }],
      [0.9, { o: 0 }],
      [1.1, { o: 1 }],
      [1.3, { o: 1 }, E.step],
      [1.31, { o: 0 }],
    ],
    T(BX + 54, BY + 34, "Describe a task for this desktop", { size: 16, fill: C.text3 }),
  )
  const enterFlash = s.A(
    [
      [0, { o: 0 }],
      [4.1, { o: 0 }],
      [4.15, { o: 1 }],
      [4.45, { o: 0 }],
    ],
    rect(BX + BW - 78.5, BY + 63.5, 63, 21, { rx: 5, fill: C.accent, op: 0.25 }),
  )
  const bar = [
    rect(BX - 6, BY - 2, BW + 12, BH + 16, { rx: 18, fill: "#000", op: 0.35 }),
    rect(BX + 0.5, BY + 0.5, BW - 1, BH - 1, { rx: 14, fill: C.elevated, stroke: "#343944" }),
    at(BX + 14, BY + 13, `<g transform="scale(.75)">${mark()}</g>`),
    placeholder,
    typed.svg,
    line(BX + 1, BY + 54.5, BX + BW - 1, BY + 54.5, C.border),
    at(BX + 16, BY + 66, I.tree(C.text3)),
    T(BX + 38, BY + 78, "Accessibility tree · text-only model · asks before acting", { size: 11.5, fill: C.text3, max: 420 }),
    enterFlash,
    rect(BX + BW - 78.5, BY + 63.5, 63, 21, { rx: 5, stroke: C.border }),
    T(BX + BW - 47, BY + 78, "↵ Run", { size: 11.5, fill: C.text2, anchor: "middle", weight: 500 }),
  ].join("")
  push(
    s.A(
      [
        [0, { o: 0, s: 0.97, y: 6 }],
        [0.8, { o: 0, s: 0.97, y: 6 }, E.out],
        [1.15, { o: 1, s: 1, y: 0 }],
        [4.25, { o: 1, s: 1, y: 0 }, E.in],
        [4.6, { o: 0, s: 0.96, y: -40 }, E.step],
        [4.61, { o: 0, s: 0.97, y: 6 }],
      ],
      bar,
      { origin: "center" },
    ),
  )

  // ── Activity pill (top bar) ──────────────────────────────────────────────
  const pillW = 262
  const pillX = 640 - pillW / 2
  const pillY = SY + 3
  const phases: [string, number, number][] = [
    ["Reading accessibility tree", 4.55, 6.8],
    ["Planning actions", 6.8, 7.6],
    ["Creating project folders", 7.6, 10.7],
    ["Moving Atlas documents", 10.7, 13.5],
    ["Moving Nova documents", 13.5, 15.6],
    ["Creating date folders", 15.6, 17.1],
    ["Verifying result", 17.1, 17.6],
  ]
  let pill = rect(pillX + 0.5, pillY + 0.5, pillW - 1, 21, { rx: 10.5, fill: C.elevated, stroke: C.border })
  const spinner = s.A(
    [
      [0, { r: 0 }, E.lin],
      [4.4, { r: 0 }, E.lin],
      [17.6, { r: 360 * 14 }, E.step],
      [17.61, { r: 0 }],
    ],
    `<circle r="5" stroke="${C.border}" stroke-width="1.6" fill="none"/><path d="M0 -5a5 5 0 0 1 5 5" stroke="${C.accent}" stroke-width="1.6" stroke-linecap="round" fill="none"/>`,
    { origin: "center" },
  )
  pill += at(pillX + 15, pillY + 11, s.A(s.fade([[4.4, 17.55]], 0.2), spinner))
  for (const [label, a, b] of phases) pill += s.A(s.fade([[a, b - 0.15]], 0.15), T(pillX + 30, pillY + 15, label, { size: 11.5, weight: 500, max: pillW - 44 }))
  pill += s.A(s.fade([[17.6, 19.5]], 0.2), `${at(pillX + 8, pillY + 3, I.check(C.success))}${T(pillX + 30, pillY + 15, "Done · 6 documents organized", { size: 11.5, weight: 500, fill: C.text, max: pillW - 44 })}`)
  push(
    s.A(
      [
        [0, { o: 0, sx: 0.6 }],
        [4.35, { o: 0, sx: 0.6 }, E.out],
        [4.7, { o: 1, sx: 1 }],
        [19.4, { o: 1, sx: 1 }, E.in],
        [19.75, { o: 0, sx: 0.6 }],
      ],
      pill,
      { origin: "center" },
    ),
  )

  // ── Compose ──────────────────────────────────────────────────────────────
  const body = [
    out[0],
    out[1],
    out[2],
    `<g clip-path="url(#${clipScreen})">${screen.join("")}${out.slice(3).join("")}</g>`,
    rect(SX + 0.5, SY + 0.5, SW - 1, SH - 1, { rx: 14, stroke: C.border }),
    stepTrack(s, 360, 632, 560, ["Prompt", "Inspect", "Plan", "Act", "Verify"], [0.8, 4.4, 6.8, 7.6, 17.1], 17.6, 19.8),
  ].join("\n")
  return doc(
    s,
    W,
    H,
    "Doppel organizes documents on a desktop",
    "Illustrative workflow. A user types 'Organize these documents by project and date.' into the Doppel command bar. Doppel reads the accessibility tree, outlines the relevant controls, creates the folders Atlas and Nova, moves the matching documents into them, sorts them into date folders and confirms that six documents were organized.",
    body,
  )
}
