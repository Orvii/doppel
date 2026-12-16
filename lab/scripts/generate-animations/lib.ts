// Shared design system and animation engine for the Doppel SVG assets.
// Every asset is a standalone SVG with embedded CSS keyframes: no scripts,
// no external fonts, no raster images. See README.md in this folder.
import metrics from "./metrics.json"

// ─── Palette ────────────────────────────────────────────────────────────────
export const C = {
  bg: "#08090B",
  bg2: "#0C0D10",
  surface: "#111318",
  elevated: "#181B22",
  hover: "#1F232B",
  border: "#282C35",
  borderSoft: "#1C1F26",
  text: "#F4F5F7",
  text2: "#89919F",
  text3: "#5B6270",
  accent: "#A3E635",
  accentInk: "#1A2E05",
  success: "#34D399",
  blue: "#60A5FA",
  purple: "#A78BFA",
  amber: "#FBBF24",
  red: "#F87171",
} as const

export const FONT =
  'Inter, "SF Pro Text", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
export const MONO =
  '"JetBrains Mono", "SF Mono", ui-monospace, Menlo, Consolas, "Liberation Mono", monospace'

// ─── Easing ─────────────────────────────────────────────────────────────────
export const E = {
  std: "cubic-bezier(.4,0,.2,1)",
  io: "cubic-bezier(.65,0,.35,1)",
  out: "cubic-bezier(.16,1,.3,1)",
  in: "cubic-bezier(.6,0,.9,.4)",
  arc: "cubic-bezier(.3,.05,.25,1)",
  lin: "linear",
  step: "steps(1,end)",
}

// ─── Text ───────────────────────────────────────────────────────────────────
type Widths = Record<string, number>
const table = metrics as unknown as { inter: Record<string, Widths>; max: Record<string, Widths> }
const nearest = (w: number) => String([400, 500, 600, 700].reduce((a, b) => (Math.abs(b - w) < Math.abs(a - w) ? b : a)))

/** Width in px. Sans text is measured with the widest of Inter, Liberation Sans and Noto Sans. */
export function measure(s: string, size: number, weight = 400, mono = false, exact = false) {
  if (mono) return [...s].length * size * 0.6
  const t = (exact ? table.inter : table.max)[nearest(weight)]
  return [...s].reduce((a, ch) => a + (t[ch] ?? 0.6) * size, 0)
}

/** Advance positions for each glyph so a typed caret lines up in any font. */
export function advances(s: string, size: number, weight = 400, mono = false) {
  const xs: number[] = []
  let x = 0
  for (const ch of s) {
    xs.push(x)
    x += mono ? size * 0.6 : (table.inter[nearest(weight)][ch] ?? 0.6) * size
  }
  return { xs, width: x }
}

export const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")

const r2 = (n: number) => +n.toFixed(2)

export type TextOpts = {
  size?: number
  weight?: number
  fill?: string
  anchor?: "start" | "middle" | "end"
  mono?: boolean
  ls?: number
  max?: number
  opacity?: number
  cls?: string
  upper?: boolean
}

/** Text with an optional width budget. Throws at build time when it would overflow. */
export function T(x: number, y: number, s: string, o: TextOpts = {}) {
  const size = o.size ?? 13
  const weight = o.weight ?? 400
  const str = o.upper ? s.toUpperCase() : s
  if (/\s{2,}|^\s|\s$/.test(str)) throw Error(`Whitespace collapses in SVG text: "${str}"`)
  if (/[\u2500-\u257F]/.test(str)) throw Error(`Box-drawing glyphs fall back to other fonts: "${str}"`)
  if (o.max !== undefined) {
    const w = measure(str, size, weight, o.mono) + (o.ls ?? 0) * [...str].length
    if (w > o.max) throw Error(`Text overflow (${w.toFixed(1)} > ${o.max}): "${str}"`)
  }
  const a = [
    `x="${r2(x)}"`,
    `y="${r2(y)}"`,
    size !== 13 ? `font-size="${size}"` : "",
    weight !== 400 ? `font-weight="${weight}"` : "",
    `fill="${o.fill ?? C.text}"`,
    o.anchor && o.anchor !== "start" ? `text-anchor="${o.anchor}"` : "",
    o.mono ? `class="m${o.cls ? " " + o.cls : ""}"` : o.cls ? `class="${o.cls}"` : "",
    o.ls ? `letter-spacing="${o.ls}"` : "",
    o.opacity !== undefined ? `opacity="${o.opacity}"` : "",
  ]
  return `<text ${a.filter(Boolean).join(" ")}>${esc(str)}</text>`
}

// ─── Animation engine ───────────────────────────────────────────────────────
export type Props = Record<string, number | string>
export type KF = [t: number, props: Props, ease?: string]
const TRANSFORM = ["x", "y", "s", "sx", "sy", "r"]

/**
 * A scene owns one timeline of length D seconds. Every animated element gets
 * keyframes in absolute seconds, converted to percentages of D. The poster
 * time defines the static frame shown when animations are disabled.
 */
export class Scene {
  css: string[] = []
  defs: string[] = []
  private n = 0
  private ids = 0
  constructor(
    public D: number,
    public poster: number,
    public name = "scene",
  ) {}

  id(prefix = "i") {
    return prefix + (this.ids++).toString(36)
  }

  /** Wrap `inner` in a group animated by keyframes. */
  A(frames: KF[], inner: string, o: { origin?: string; tag?: string; attrs?: string; loose?: boolean } = {}) {
    const { cls, style } = this.anim(frames, o)
    const tag = o.tag ?? "g"
    return `<${tag} class="${cls}" style="${style}"${o.attrs ? " " + o.attrs : ""}>${inner}</${tag}>`
  }

  /** Lower level: returns class and poster style for keyframes. */
  anim(frames: KF[], o: { origin?: string; loose?: boolean } = {}) {
    const D = this.D
    const fs = [...frames].sort((a, b) => a[0] - b[0])
    if (!fs.length) throw Error("No frames")
    for (const f of fs) if (f[0] < 0 || f[0] > D + 1e-9) throw Error(`${this.name}: frame time ${f[0]} outside 0..${D}`)
    const keys = [...new Set(fs.flatMap((f) => Object.keys(f[1])))]
    // forward fill, then back fill
    const filled: KF[] = fs.map((f) => [f[0], { ...f[1] }, f[2]])
    for (const k of keys) {
      let last: number | string | undefined
      for (const f of filled) {
        if (k in f[1]) last = f[1][k]
        else if (last !== undefined) f[1][k] = last
      }
      const first = filled.find((f) => k in f[1])![1][k]
      for (const f of filled) if (!(k in f[1])) f[1][k] = first
    }
    if (filled[0][0] > 0) filled.unshift([0, { ...filled[0][1] }, E.lin])
    if (filled.at(-1)![0] < D) filled.push([D, { ...filled.at(-1)![1] }])
    if (!o.loose) {
      const a = JSON.stringify(filled[0][1])
      const b = JSON.stringify(filled.at(-1)![1])
      if (a !== b) throw Error(`${this.name}: loop seam mismatch ${a} vs ${b}`)
    }
    const cls = "a" + (this.n++).toString(36)
    const render = (p: Props) => {
      const tf: string[] = []
      const rest: string[] = []
      if ("x" in p || "y" in p) tf.push(`translate(${r2(+(p.x ?? 0))}px,${r2(+(p.y ?? 0))}px)`)
      if ("r" in p) tf.push(`rotate(${r2(+p.r)}deg)`)
      if ("s" in p) tf.push(`scale(${r2(+p.s)})`)
      if ("sx" in p || "sy" in p) tf.push(`scale(${r2(+(p.sx ?? 1))},${r2(+(p.sy ?? 1))})`)
      for (const [k, v] of Object.entries(p)) {
        if (TRANSFORM.includes(k)) continue
        rest.push(`${k === "o" ? "opacity" : k}:${typeof v === "number" ? r2(v) : v}`)
      }
      if (tf.length) rest.unshift(`transform:${tf.join(" ")}`)
      return rest.join(";")
    }
    let lastPct = -1
    const blocks: string[] = []
    for (const [t, p, ease] of filled) {
      let pct = +((t / D) * 100).toFixed(3)
      if (pct <= lastPct) pct = +(lastPct + 0.001).toFixed(3)
      lastPct = pct
      const e = ease && ease !== E.std ? `;animation-timing-function:${ease}` : ""
      blocks.push(`${pct}%{${render(p)}${e}}`)
    }
    const origin = o.origin ? `;transform-box:fill-box;transform-origin:${o.origin}` : ""
    this.css.push(`.${cls}{animation:k${cls} ${D}s infinite${origin}}@keyframes k${cls}{${blocks.join("")}}`)
    // poster: linear interpolation at the poster time
    const P = this.poster
    let i = filled.findIndex((f) => f[0] > P)
    if (i <= 0) i = filled.length - 1
    const [ta, pa, ea] = filled[i - 1]
    const [tb, pb] = filled[i]
    const k = tb === ta || ea === E.step ? 0 : (P - ta) / (tb - ta)
    const pp: Props = {}
    for (const key of keys) {
      const va = pa[key]
      const vb = pb[key]
      pp[key] = typeof va === "number" && typeof vb === "number" ? va + (vb - va) * Math.min(1, Math.max(0, k)) : va
    }
    return { cls, style: render(pp) + origin }
  }

  /** Opacity frames that show an element during spans of [in, out]. */
  fade(spans: [number, number][], d = 0.35, extra: Props = {}): KF[] {
    const out: KF[] = [[0, { o: 0, ...extra }]]
    for (const [a, b] of spans) {
      out.push([Math.max(0, a), { o: 0 }])
      out.push([Math.min(this.D, a + d), { o: 1 }])
      out.push([Math.max(0, b), { o: 1 }])
      out.push([Math.min(this.D, b + d), { o: 0 }])
    }
    return out
  }

  /** Shorthand: element visible between a and b with fade duration d. */
  show(a: number, b: number, inner: string, d = 0.35, o: { rise?: number; scale?: boolean } = {}) {
    const rise = o.rise ?? 0
    const f: KF[] = [
      [0, { o: 0, ...(rise ? { y: rise } : {}) }],
      [a, { o: 0, ...(rise ? { y: rise } : {}) }, E.out],
      [a + d, { o: 1, ...(rise ? { y: 0 } : {}) }],
      [b, { o: 1, ...(rise ? { y: 0 } : {}) }, E.std],
      [b + d, { o: 0, ...(rise ? { y: 0 } : {}) }, E.step],
      [Math.min(this.D, b + d + 0.01), { o: 0, ...(rise ? { y: rise } : {}) }],
    ]
    if (o.scale) f.forEach((k, idx) => (k[1].s = idx === 2 || idx === 3 || idx === 4 ? 1 : 0.96))
    return this.A(f, inner, o.scale ? { origin: "center" } : {})
  }

  /** Cursor path: separate X and Y easing gives curved, natural trajectories. */
  path(points: { t: number; x: number; y: number; e?: string }[], inner: string, o: { loose?: boolean } = {}) {
    const fx: KF[] = points.map((p) => [p.t, { x: p.x }, p.e ?? E.io])
    const fy: KF[] = points.map((p) => [p.t, { y: p.y }, p.e ?? E.arc])
    return this.A(fx, this.A(fy, inner, o), o)
  }

  /** Typing: static glyphs revealed by a sliding cover in the field colour, plus caret. */
  typed(
    x: number,
    y: number,
    s: string,
    o: TextOpts & {
      start: number
      cps?: number
      cover: string
      h: number
      hideAt?: number
      caret?: string
      caretFrom?: number
      caretUntil?: number
      seed?: number
    },
  ) {
    const size = o.size ?? 13
    const weight = o.weight ?? 400
    const { xs, width } = advances(s, size, weight, o.mono)
    const cps = o.cps ?? 17
    // Natural rhythm: deterministic jitter, longer pauses after spaces and punctuation.
    let seed = o.seed ?? 7
    const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280)
    const times: number[] = []
    let t = o.start
    for (const ch of s) {
      times.push(t)
      t += (1 / cps) * (0.6 + rnd() * 0.8) + (ch === " " ? 0.035 : 0) + (/[,.]/.test(ch) ? 0.12 : 0)
    }
    const end = t
    const edge = (i: number) => (i < xs.length ? xs[i] : width)
    const hide = o.hideAt ?? this.D - 0.05
    const frames: KF[] = [[0, { x: 0 }, E.step]]
    times.forEach((tt, i) => frames.push([tt, { x: edge(i + 1) }, E.step]))
    frames.push([hide, { x: width }, E.step])
    frames.push([Math.min(this.D, hide + 0.01), { x: 0 }, E.step])
    const clip = this.id("c")
    this.defs.push(
      `<clipPath id="${clip}"><rect x="${r2(x - 1)}" y="${r2(y - o.h + 4)}" width="${r2(width + 12)}" height="${o.h + 4}"/></clipPath>`,
    )
    const caretCol = o.caret ?? C.accent
    const tx = `<text x="${r2(x)}" y="${r2(y)}" font-size="${size}"${weight !== 400 ? ` font-weight="${weight}"` : ""} fill="${o.fill ?? C.text}"${o.mono ? ' class="m"' : ""}>${[...s]
      .map((ch, i) => `<tspan x="${r2(x + xs[i])}">${esc(ch)}</tspan>`)
      .join("")}</text>`
    const cover = `<rect x="${r2(x)}" y="${r2(y - o.h + 4)}" width="${r2(width + 14)}" height="${o.h + 4}" fill="${o.cover}"/>`
    const cf = o.caretFrom ?? o.start - 0.5
    const cu = o.caretUntil ?? end + 0.6
    const blink: KF[] = [[0, { o: 0 }, E.step], [cf, { o: 0 }, E.step], [cf + 0.01, { o: 1 }, E.step]]
    // blink only while idle before/after typing
    for (let b = cf + 0.5; b < o.start - 0.05; b += 1) blink.push([b, { o: 0 }, E.step], [Math.min(b + 0.5, o.start - 0.01), { o: 1 }, E.step])
    blink.push([cu, { o: 1 }, E.step], [cu + 0.01, { o: 0 }, E.step])
    const caret = this.A(blink, `<rect x="${r2(x - 0.5)}" y="${r2(y - size * 0.95)}" width="1.6" height="${r2(size * 1.25)}" rx=".8" fill="${caretCol}"/>`)
    const coverOp = this.A(
      [
        [0, { o: 1 }, E.step],
        [Math.min(end + 0.05, hide - 0.02), { o: 1 }, E.step],
        [Math.min(end + 0.06, hide - 0.01), { o: 0 }, E.step],
        [hide, { o: 0 }, E.step],
        [Math.min(this.D, hide + 0.01), { o: 1 }, E.step],
      ],
      cover,
    )
    const moving = this.A(frames, `${coverOp}${caret}`)
    return { svg: `${tx}<g clip-path="url(#${clip})">${moving}</g>`, end, width, times }
  }
}

// ─── Document ───────────────────────────────────────────────────────────────
export function doc(
  s: Scene,
  w: number,
  h: number,
  title: string,
  desc: string,
  body: string,
  o: { bare?: boolean; extraCss?: string } = {},
) {
  const css = [
    `svg{font-family:${FONT};-webkit-font-smoothing:antialiased}`,
    `.m{font-family:${MONO}}`,
    `text{font-kerning:normal}`,
    ...s.css,
    o.extraCss ?? "",
    `@media (prefers-reduced-motion:reduce){*{animation:none!important}}`,
  ].join("")
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid meet" role="img" aria-labelledby="title desc" fill="none">
<title id="title">${esc(title)}</title>
<desc id="desc">${esc(desc)}</desc>
<style>${css}</style>
<defs>${s.defs.join("")}</defs>
${body}
</svg>
`
}

/** Background: graphite field, faint dot grid, soft vignette. */
export function backdrop(s: Scene, w: number, h: number, o: { grid?: boolean; glow?: [number, number] } = {}) {
  const g = s.id("g")
  const m = s.id("m")
  const v = s.id("v")
  s.defs.push(
    `<pattern id="${g}" width="24" height="24" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".8" fill="#FFFFFF" fill-opacity=".07"/></pattern>`,
    `<radialGradient id="${v}" cx="50%" cy="38%" r="75%"><stop offset="0" stop-color="#fff" stop-opacity="1"/><stop offset=".7" stop-color="#fff" stop-opacity=".25"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>`,
    `<mask id="${m}"><rect width="${w}" height="${h}" fill="url(#${v})"/></mask>`,
  )
  const glow = o.glow
    ? (() => {
        const id = s.id("gl")
        s.defs.push(
          `<radialGradient id="${id}" cx="${o.glow[0]}" cy="${o.glow[1]}" r="420" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${C.accent}" stop-opacity=".045"/><stop offset="1" stop-color="${C.accent}" stop-opacity="0"/></radialGradient>`,
        )
        return `<rect width="${w}" height="${h}" fill="url(#${id})"/>`
      })()
    : ""
  return `<rect width="${w}" height="${h}" fill="${C.bg}"/>${glow}${o.grid === false ? "" : `<rect width="${w}" height="${h}" fill="url(#${g})" mask="url(#${m})"/>`}`
}

/** Small uppercase technical label with a leading mark. */
export function eyebrow(x: number, y: number, label: string, o: { mark?: string; fill?: string } = {}) {
  return `<rect x="${x}" y="${y - 7}" width="6" height="6" rx="1" fill="${o.mark ?? C.accent}"/>${T(x + 14, y, label, {
    size: 11,
    mono: true,
    fill: o.fill ?? C.text2,
    ls: 1.2,
    upper: true,
  })}`
}

/** Bordered chip, e.g. ILLUSTRATIVE WORKFLOW. Right-aligned when anchor is end. */
export function chip(x: number, y: number, label: string, o: { color?: string; anchor?: "start" | "end"; dot?: boolean; fill?: string } = {}) {
  const color = o.color ?? C.text2
  const w = measure(label.toUpperCase(), 10, 400, true) + label.length * 1 + (o.dot ? 26 : 18)
  const x0 = o.anchor === "end" ? x - w : x
  return `<g><rect x="${r2(x0 + 0.5)}" y="${y - 11.5}" width="${r2(w - 1)}" height="21" rx="10.5" fill="${o.fill ?? C.surface}" stroke="${C.border}"/>${
    o.dot ? `<circle cx="${r2(x0 + 12)}" cy="${y - 1}" r="3" fill="${color}"/>` : ""
  }${T(x0 + (o.dot ? 20 : 9), y + 2.5, label, { size: 10, mono: true, fill: color, ls: 1, upper: true })}</g>`
}

export function chipWidth(label: string, dot = false) {
  return measure(label.toUpperCase(), 10, 400, true) + label.length * 1 + (dot ? 26 : 18)
}

// ─── Primitives ─────────────────────────────────────────────────────────────
export const rect = (x: number, y: number, w: number, h: number, o: { rx?: number; fill?: string; stroke?: string; sw?: number; dash?: string; op?: number; extra?: string } = {}) =>
  `<rect x="${r2(x)}" y="${r2(y)}" width="${r2(w)}" height="${r2(h)}"${o.rx ? ` rx="${o.rx}"` : ""} fill="${o.fill ?? "none"}"${o.stroke ? ` stroke="${o.stroke}"` : ""}${
    o.sw ? ` stroke-width="${o.sw}"` : ""
  }${o.dash ? ` stroke-dasharray="${o.dash}"` : ""}${o.op !== undefined ? ` opacity="${o.op}"` : ""}${o.extra ? " " + o.extra : ""}/>`

/** Rect with crisp 1px border (stroke aligned to half pixels). */
export const box = (x: number, y: number, w: number, h: number, o: { rx?: number; fill?: string; stroke?: string; dash?: string; op?: number } = {}) =>
  rect(x + 0.5, y + 0.5, w - 1, h - 1, { rx: o.rx ?? 8, fill: o.fill ?? C.surface, stroke: o.stroke ?? C.border, dash: o.dash, op: o.op })

export const line = (x1: number, y1: number, x2: number, y2: number, stroke: string = C.border, o: { sw?: number; dash?: string; op?: number } = {}) =>
  `<path d="M${r2(x1)} ${r2(y1)}H${r2(x2)}${y2 !== y1 ? `V${r2(y2)}` : ""}" stroke="${stroke}"${o.sw ? ` stroke-width="${o.sw}"` : ""}${o.dash ? ` stroke-dasharray="${o.dash}"` : ""}${
    o.op !== undefined ? ` opacity="${o.op}"` : ""
  }/>`

export const at = (x: number, y: number, inner: string, extra = "") => `<g transform="translate(${r2(x)} ${r2(y)})${extra}">${inner}</g>`

/** Linux-style window with title bar and right-aligned controls. */
export function win(x: number, y: number, w: number, h: number, title: string, o: { body?: string; fill?: string; titleFill?: string; dim?: boolean } = {}) {
  const tb = 34
  const cx = x + w - 18
  const ctl = `<g stroke="${C.text3}" stroke-width="1.3" stroke-linecap="round"><path d="M${cx - 44} ${y + 17.5}h7"/><rect x="${cx - 26.5}" y="${y + 14}" width="7" height="7" rx="1.2"/><path d="M${cx - 3.5} ${y + 14}l7 7M${cx + 3.5} ${y + 14}l-7 7"/></g>`
  return `<g>${rect(x + 0.5, y + 0.5, w - 1, h - 1, { rx: 10, fill: o.fill ?? C.surface, stroke: C.border })}${rect(x + 1, y + 1, w - 2, tb - 1, {
    fill: o.titleFill ?? "none",
  })}${line(x + 1, y + tb + 0.5, x + w - 1, y + tb + 0.5, C.borderSoft)}${T(x + w / 2, y + 21.5, title, { size: 12, weight: 500, fill: o.dim ? C.text3 : C.text2, anchor: "middle", max: w - 120 })}${ctl}${o.body ?? ""}</g>`
}

export function button(x: number, y: number, w: number, h: number, label: string, o: { primary?: boolean; danger?: boolean; icon?: string; size?: number } = {}) {
  const fill = o.primary ? C.text : o.danger ? "#2A1517" : C.elevated
  const stroke = o.primary ? C.text : o.danger ? "#5B2A2E" : C.border
  const color = o.primary ? C.bg : o.danger ? C.red : C.text
  const size = o.size ?? 12.5
  return `${rect(x + 0.5, y + 0.5, w - 1, h - 1, { rx: 6, fill, stroke })}${T(x + w / 2 + (o.icon ? 8 : 0), y + h / 2 + size * 0.36, label, {
    size,
    weight: 500,
    fill: color,
    anchor: "middle",
    max: w - (o.icon ? 30 : 12),
  })}${o.icon ? at(x + w / 2 - measure(label, size, 500) / 2 - 10, y + h / 2 - 7, o.icon) : ""}`
}

export function field(x: number, y: number, w: number, h: number, o: { label?: string; value?: string; placeholder?: string; focus?: boolean; mono?: boolean } = {}) {
  return `${o.label ? T(x, y - 8, o.label, { size: 11.5, fill: C.text2, weight: 500 }) : ""}${rect(x + 0.5, y + 0.5, w - 1, h - 1, {
    rx: 6,
    fill: C.bg2,
    stroke: o.focus ? C.accent : C.border,
  })}${o.value ? T(x + 10, y + h / 2 + 4.5, o.value, { size: 12.5, mono: o.mono, max: w - 20 }) : o.placeholder ? T(x + 10, y + h / 2 + 4.5, o.placeholder, { size: 12.5, fill: C.text3, max: w - 20 }) : ""}`
}

// ─── Icons (16 × 16 grid, stroke based) ─────────────────────────────────────
const ic = (d: string, color: string = C.text2, sw = 1.4) =>
  `<path d="${d}" stroke="${color}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`
export const I = {
  folder: (c: string = C.text2, fill = "none") =>
    `<path d="M1.5 4.5a1.5 1.5 0 0 1 1.5-1.5h3l1.5 1.8h5.5a1.5 1.5 0 0 1 1.5 1.5v6.2a1.5 1.5 0 0 1-1.5 1.5H3a1.5 1.5 0 0 1-1.5-1.5z" stroke="${c}" stroke-width="1.3" fill="${fill}" stroke-linejoin="round"/>`,
  file: (c: string = C.text2) => ic("M4 1.5h5.2L12.5 4.8V14a.5.5 0 0 1-.5.5H4a.5.5 0 0 1-.5-.5V2a.5.5 0 0 1 .5-.5zM9 1.7V5h3.3", c, 1.3),
  doc: (c: string = C.text2) => ic("M4 1.5h5.2L12.5 4.8V14a.5.5 0 0 1-.5.5H4a.5.5 0 0 1-.5-.5V2a.5.5 0 0 1 .5-.5zM6 8h4.5M6 10.5h4.5", c, 1.3),
  check: (c: string = C.success, sw = 1.6) => ic("M3.5 8.5l3 3 6-7", c, sw),
  x: (c: string = C.red) => ic("M4 4l8 8M12 4l-8 8", c, 1.6),
  search: (c: string = C.text3) => ic("M7 12A5 5 0 1 0 7 2a5 5 0 0 0 0 10zM10.6 10.6l3.4 3.4", c, 1.4),
  plus: (c: string = C.text) => ic("M8 3v10M3 8h10", c, 1.5),
  chevR: (c: string = C.text3) => ic("M6 3.5l4.5 4.5L6 12.5", c, 1.4),
  chevD: (c: string = C.text3) => ic("M3.5 6l4.5 4.5L12.5 6", c, 1.4),
  back: (c: string = C.text3) => ic("M10 3.5L5.5 8l4.5 4.5", c, 1.4),
  home: (c: string = C.text2) => ic("M2.5 7.5L8 2.5l5.5 5M4 6.5V13.5h8V6.5", c, 1.3),
  down: (c: string = C.text2) => ic("M8 2.5v8M4.5 7.5L8 11l3.5-3.5M3 13.5h10", c, 1.3),
  desk: (c: string = C.text2) => ic("M2 3h12v8H2zM6 14h4M8 11v3", c, 1.3),
  clock: (c: string = C.text2) => ic("M8 14.5A6.5 6.5 0 1 0 8 1.5a6.5 6.5 0 0 0 0 13zM8 4.5V8l2.5 1.5", c, 1.3),
  db: (c: string = C.text2) => ic("M2.5 4c0-1.4 2.5-2.5 5.5-2.5s5.5 1.1 5.5 2.5-2.5 2.5-5.5 2.5S2.5 5.4 2.5 4zM2.5 4v8c0 1.4 2.5 2.5 5.5 2.5s5.5-1.1 5.5-2.5V4M2.5 8c0 1.4 2.5 2.5 5.5 2.5s5.5-1.1 5.5-2.5", c, 1.3),
  lock: (c: string = C.text2) => ic("M3.5 7.5h9v6.5h-9zM5.5 7.5V5a2.5 2.5 0 0 1 5 0v2.5", c, 1.3),
  eye: (c: string = C.text2) => ic("M1.5 8S4 3.5 8 3.5 14.5 8 14.5 8 12 12.5 8 12.5 1.5 8 1.5 8zM8 10a2 2 0 1 0 0-4 2 2 0 0 0 0 4z", c, 1.3),
  tree: (c: string = C.text2) => ic("M3 2.5v11M3 5.5h4M3 10.5h4M9 4h4.5v3H9zM9 9h4.5v3H9z", c, 1.3),
  text: (c: string = C.text2) => ic("M3 3.5h10M8 3.5V13M5.5 13h5", c, 1.4),
  image: (c: string = C.text2) => ic("M2 3h12v10H2zM2 11l3.5-3.5 3 3 2-2L14 12M10.5 6.5h.01", c, 1.3),
  scan: (c: string = C.text2) => ic("M2 5V2.5h2.5M11.5 2.5H14V5M14 11v2.5h-2.5M4.5 13.5H2V11M4.5 8h7", c, 1.3),
  cpu: (c: string = C.text2) => ic("M4 4h8v8H4zM6.5 6.5h3v3h-3zM6 1.5V4M10 1.5V4M6 12v2.5M10 12v2.5M1.5 6H4M1.5 10H4M12 6h2.5M12 10h2.5", c, 1.2),
  bolt: (c: string = C.text2) => ic("M9 1.5L3.5 9H8l-1 5.5L12.5 7H8z", c, 1.3),
  shield: (c: string = C.text2) => ic("M8 1.5l5.5 2v4.2c0 3.2-2.3 5.6-5.5 6.8C4.8 13.3 2.5 10.9 2.5 7.7V3.5z", c, 1.3),
  warn: (c: string = C.amber) => ic("M8 2L14.5 13.5h-13zM8 6.5v3.2M8 11.6h.01", c, 1.5),
  stop: (c: string = C.red) => ic("M5.5 1.8h5l3.7 3.7v5l-3.7 3.7h-5l-3.7-3.7v-5zM5.8 5.8l4.4 4.4M10.2 5.8l-4.4 4.4", c, 1.4),
  terminal: (c: string = C.text2) => ic("M2 3h12v10H2zM4.5 6.5L6.5 8l-2 1.5M8 10h3.5", c, 1.3),
  user: (c: string = C.text2) => ic("M8 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM2.5 14.5c.6-2.7 2.8-4.2 5.5-4.2s4.9 1.5 5.5 4.2", c, 1.3),
  table: (c: string = C.text2) => ic("M2 3h12v10H2zM2 6.5h12M2 10h12M6.5 3v10", c, 1.3),
  route: (c: string = C.text2) => ic("M3.5 4.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zM12.5 14.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zM3.5 4.5v3a2 2 0 0 0 2 2h5a2 2 0 0 1 2 2", c, 1.3),
  key: (c: string = C.text2) => ic("M5.5 10.5a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM8.5 7.5h6M12.5 7.5v2.5M14.5 7.5V9.5", c, 1.3),
  replay: (c: string = C.text2) => ic("M2.5 8a5.5 5.5 0 1 0 1.6-3.9M2.5 2.5v3h3", c, 1.4),
  hash: (c: string = C.text2) => ic("M6 2L4.5 14M11.5 2L10 14M2.5 5.5h11M2 10.5h11", c, 1.3),
  layers: (c: string = C.text2) => ic("M8 2L14 5 8 8 2 5zM2 8l6 3 6-3M2 11l6 3 6-3", c, 1.3),
  spark: (c: string = C.text2) => ic("M8 2v3M8 11v3M2 8h3M11 8h3M4 4l1.8 1.8M10.2 10.2L12 12M12 4l-1.8 1.8M5.8 10.2L4 12", c, 1.3),
}

// ─── Brand ──────────────────────────────────────────────────────────────────
/** The pointer used by the Doppel mark: a tailless arrow drawn on a 24 grid. */
export const POINTER = "M0 0L0 17.2L4.7 12.9L11.9 12.6Z"
/** Mark geometry (viewBox 0 0 32 32): a solid front pointer and its offset outline twin. */
export function mark(front: string = C.accent, back: string = C.text2, o: { backSw?: number } = {}) {
  return `<path d="M7.2 5.2v17.6l4.9-4.4 7.4-.3z" stroke="${back}" stroke-width="${o.backSw ?? 1.8}" stroke-linejoin="round" fill="none"/><path d="M12.4 9.2v17.6l4.9-4.4 7.4-.3z" fill="${front}" stroke="${front}" stroke-width="1.2" stroke-linejoin="round"/>`
}

/** Agent cursor: pointer tip at (0,0), with an optional name tag. */
export function agentCursor(o: { tag?: string; color?: string } = {}) {
  const color = o.color ?? C.accent
  const tag = o.tag
    ? (() => {
        const w = measure(o.tag, 10.5, 600) + 14
        return `<g transform="translate(13 17)"><rect width="${r2(w)}" height="18" rx="5" fill="${color}"/>${T(7, 12.5, o.tag, { size: 10.5, weight: 600, fill: C.accentInk })}</g>`
      })()
    : ""
  return `<path d="${POINTER}" transform="translate(1.6 2)" fill="#000" opacity=".35"/><path d="${POINTER}" fill="${color}" stroke="${C.bg}" stroke-width="1.2" stroke-linejoin="round"/>${tag}`
}

/** Expanding click ring around (x, y) at the given times. */
export function clicks(s: Scene, x: number, y: number, times: number[], color: string = C.accent) {
  const f: KF[] = [[0, { o: 0, s: 0.3 }]]
  for (const t of times) f.push([t, { o: 0, s: 0.3 }, E.out], [t + 0.05, { o: 0.9, s: 0.5 }, E.out], [t + 0.55, { o: 0, s: 1.6 }, E.step], [t + 0.56, { o: 0, s: 0.3 }])
  return at(x, y, s.A(f, `<circle r="12" stroke="${color}" stroke-width="1.5" fill="none"/>`, { origin: "center" }))
}

/** Thin progress steps with a travelling fill. times[i] = when step i becomes active. */
export function stepTrack(s: Scene, x: number, y: number, w: number, labels: string[], times: number[], endT: number, resetT: number) {
  const n = labels.length
  const gap = w / (n - 1)
  let out = line(x, y, x + w, y, C.border)
  // progress line
  const pf: KF[] = [[0, { sx: 0.0001 }]]
  times.forEach((t, i) => pf.push([t, { sx: Math.max(0.0001, (i * gap) / w) }, E.io], [t + 0.5, { sx: Math.max(0.0001, (i * gap) / w) }]))
  pf.push([endT, { sx: 1 }], [resetT, { sx: 1 }, E.io], [Math.min(s.D, resetT + 0.6), { sx: 0.0001 }])
  out += s.A(pf, `<rect x="${x}" y="${y - 0.75}" width="${w}" height="1.5" fill="${C.accent}" opacity=".8"/>`, { origin: "left center" })
  labels.forEach((label, i) => {
    const cx = x + i * gap
    const t0 = times[i]
    const t1 = i + 1 < n ? times[i + 1] : endT
    const dot = s.A(
      [
        [0, { fill: C.border }],
        [t0, { fill: C.border }, E.step],
        [t0 + 0.01, { fill: C.accent }, E.step],
        [resetT, { fill: C.accent }, E.step],
        [resetT + 0.01, { fill: C.border }, E.step],
      ],
      `<circle cx="${cx}" cy="${y}" r="4"/>`,
    )
    const halo = s.A(s.fade([[t0, t1]], 0.25), `<circle cx="${cx}" cy="${y}" r="8" fill="${C.accent}" opacity=".16"/>`)
    const labelOn = s.A(s.fade([[t0, t1]], 0.25), T(cx, y + 24, label, { size: 11.5, weight: 500, fill: C.text, anchor: "middle" }))
    const labelOff = T(cx, y + 24, label, { size: 11.5, fill: C.text3, anchor: "middle" })
    out += halo + dot + labelOff + labelOn
  })
  return out
}

// ─── Shared state helpers ───────────────────────────────────────────────────
/** Visible between a and b. */
export const onKF = (a: number, b: number, d = 0.2): KF[] => [
  [0, { o: 0 }],
  [a, { o: 0 }],
  [a + d, { o: 1 }],
  [b, { o: 1 }],
  [b + d, { o: 0 }],
]
/** Visible except between a and b. */
export const offKF = (a: number, b: number, d = 0.2): KF[] => [
  [0, { o: 1 }],
  [a, { o: 1 }],
  [a + d, { o: 0 }],
  [b, { o: 0 }],
  [b + d, { o: 1 }],
]

/** Small rotating spinner, visible between a and b, centred at the origin. */
export function spinner(s: Scene, a: number, b: number, color: string = C.accent, r = 5) {
  const turns = Math.max(1, Math.round((b - a) / 0.75))
  const rot = s.A(
    [
      [0, { r: 0 }, E.lin],
      [a, { r: 0 }, E.lin],
      [b, { r: 360 * turns }, E.step],
      [Math.min(s.D, b + 0.01), { r: 0 }],
    ],
    `<circle r="${r}" stroke="${C.border}" stroke-width="1.6"/><path d="M0 -${r}a${r} ${r} 0 0 1 ${r} ${r}" stroke="${color}" stroke-width="1.6" stroke-linecap="round"/>`,
    { origin: "center" },
  )
  return s.A(onKF(a, b, 0.12), rot)
}

/**
 * A step in a run log: pending → active (a..b) → done (b..reset).
 * Icon centre at (x, y); label starts at x + 18.
 */
export function stepRow(
  s: Scene,
  x: number,
  y: number,
  label: string,
  detail: string,
  a: number,
  b: number,
  reset: number,
  o: { max?: number; detailX?: number; doneColor?: string; detailColor?: string; detailMax?: number; size?: number } = {},
) {
  const size = o.size ?? 12.5
  const pending = s.A(offKF(a, reset, 0.12), `<circle cx="${x}" cy="${y}" r="4.5" stroke="${C.border}" stroke-width="1.4"/>`)
  const spin = at(x, y, spinner(s, a, b))
  const done = s.A(onKF(b, reset, 0.15), at(x - 8, y - 8, I.check(o.doneColor ?? C.success)))
  const dim = s.A(offKF(a, reset, 0.15), T(x + 18, y + 4.5, label, { size, fill: C.text3, max: o.max }))
  const lit = s.A(onKF(a, reset, 0.15), T(x + 18, y + 4.5, label, { size, fill: C.text, weight: 500, max: o.max }))
  const det = detail
    ? s.A(onKF(a + Math.min(0.25, (b - a) / 2), reset, 0.2), T(o.detailX ?? x + 260, y + 4.5, detail, { size: 11, mono: true, fill: o.detailColor ?? C.text2, anchor: "end", max: o.detailMax }))
    : ""
  return pending + spin + done + dim + lit + det
}

/** Number that changes over time: values[i] shown from times[i]. */
export function counter(s: Scene, x: number, y: number, values: string[], times: number[], reset: number, o: TextOpts = {}) {
  return values
    .map((v, i) => {
      const a = times[i]
      const b = i + 1 < values.length ? times[i + 1] : reset
      const frames: KF[] =
        i === 0
          ? [
              [0, { o: 1 }],
              [b, { o: 1 }],
              [b + 0.15, { o: 0 }],
              [reset, { o: 0 }],
              [reset + 0.2, { o: 1 }],
            ]
          : onKF(a, b, 0.15)
      return s.A(frames, T(x, y, v, o))
    })
    .join("")
}

/**
 * A signal travelling along a path between a and b: a short dash moved with
 * stroke-dashoffset over a normalised pathLength. Works on any curve.
 */
export function signal(s: Scene, d: string, runs: [number, number][], color: string = C.accent, o: { width?: number; len?: number } = {}) {
  const len = o.len ?? 9
  const f: KF[] = [[0, { "stroke-dashoffset": len, o: 0 }, E.lin]]
  for (const [a, b] of runs) {
    f.push([a, { "stroke-dashoffset": len, o: 0 }, E.lin], [a + 0.01, { "stroke-dashoffset": len, o: 1 }, E.io], [b, { "stroke-dashoffset": -100, o: 1 }, E.step], [Math.min(s.D, b + 0.01), { "stroke-dashoffset": len, o: 0 }, E.lin])
  }
  return s.A(f, `<path d="${d}" pathLength="100" stroke="${color}" stroke-width="${o.width ?? 2.4}" stroke-linecap="round" stroke-dasharray="${len} 300" fill="none"/>`)
}

/** Static route plus a highlight that is lit during spans. */
export function route(s: Scene, d: string, spans: [number, number][], color: string = C.accent, o: { dash?: string; base?: string } = {}) {
  return `<path d="${d}" stroke="${o.base ?? C.border}" stroke-width="1.2" fill="none"${o.dash ? ` stroke-dasharray="${o.dash}"` : ""}/>${spans.length ? s.A(s.fade(spans, 0.25), `<path d="${d}" stroke="${color}" stroke-width="1.4" stroke-opacity=".55" fill="none"${o.dash ? ` stroke-dasharray="${o.dash}"` : ""}/>`) : ""}`
}
