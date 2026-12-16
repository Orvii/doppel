import { C, E, Scene, doc, mark, type KF } from "../lib"

// 11 — Brand assets. The mark: a solid pointer and its offset outline twin,
// a second presence working beside you. Built on a 32 unit grid.

const svg = (w: number, h: number, title: string, body: string, extra = "") =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-labelledby="title" fill="none">
<title id="title">${title}</title>${extra}
${body}
</svg>
`

/** App-icon style mark on a graphite tile: works on light and dark pages. */
export function logo() {
  return svg(32, 32, "Doppel", `<rect x=".5" y=".5" width="31" height="31" rx="7.5" fill="${C.surface}" stroke="${C.border}"/><g transform="translate(-.4 -.3)">${mark(C.accent, "#AEB4BF", { backSw: 1.6 })}</g>`)
}
/** Transparent mark for dark backgrounds. */
export function logoDark() {
  return svg(32, 32, "Doppel", mark(C.accent, "#AEB4BF"))
}
/** Transparent mark for light backgrounds. */
export function logoLight() {
  return svg(32, 32, "Doppel", mark(C.surface, "#5B6270"))
}
/** Favicon: tile with a slightly heavier outline for small sizes. */
export function favicon() {
  return svg(32, 32, "Doppel", `<rect width="32" height="32" rx="7" fill="${C.surface}"/><g transform="translate(-.4 -.3)">${mark(C.accent, "#C3C8D1", { backSw: 2.1 })}</g>`)
}

/** Geometric lowercase wordmark drawn as strokes, so it never depends on fonts. */
function letters(color: string, x0: number) {
  const sw = 3.4
  const r = 7.2
  const base = 34
  const mid = base - r
  const asc = 11
  const desc = 43
  const adv = 2 * r + sw + 4.6
  let x = x0
  const parts: string[] = []
  const bowl = (cx: number) => `<circle cx="${cx}" cy="${mid}" r="${r}"/>`
  // d
  let cx = x + r + sw / 2
  parts.push(bowl(cx), `<path d="M${cx + r} ${asc}V${base + sw / 2 - 1.7}"/>`)
  x += adv
  // o
  cx = x + r + sw / 2
  parts.push(bowl(cx))
  x += adv
  // p p
  for (let k = 0; k < 2; k++) {
    cx = x + r + sw / 2
    parts.push(bowl(cx), `<path d="M${cx - r} ${mid}V${desc}"/>`)
    x += adv
  }
  // e
  cx = x + r + sw / 2
  const a = (deg: number) => [cx + r * Math.cos((deg * Math.PI) / 180), mid + r * Math.sin((deg * Math.PI) / 180)]
  const [ex, ey] = a(42)
  parts.push(`<path d="M${cx - r} ${mid}H${cx + r}A${r} ${r} 0 1 0 ${ex.toFixed(2)} ${ey.toFixed(2)}"/>`)
  x += adv
  // l
  parts.push(`<path d="M${x + sw / 2} ${asc}V${base + sw / 2 - 1.7}"/>`)
  x += sw
  return { body: `<g stroke="${color}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" fill="none">${parts.join("")}</g>`, end: x }
}

export function wordmark() {
  const { body, end } = letters(C.text, 60)
  const w = Math.ceil(end + 4)
  return svg(w, 52, "Doppel", `<g transform="translate(0 4) scale(1.4)">${mark()}</g>${body}`)
}

/** Animated mark: the outline twin separates, the front pointer clicks, they realign. 5 s loop. */
export function logoAnimated() {
  const s = new Scene(5, 2.4, "logo-animated")
  const back: KF[] = [
    [0, { x: 3.2, y: 2.5 }, E.io],
    [1.1, { x: 3.2, y: 2.5 }, E.io],
    [2.0, { x: 0, y: 0 }],
    [3.6, { x: 0, y: 0 }, E.io],
    [4.6, { x: 3.2, y: 2.5 }],
  ]
  const front: KF[] = [
    [0, { s: 1 }],
    [2.35, { s: 1 }, E.out],
    [2.45, { s: 0.88 }, E.out],
    [2.75, { s: 1 }],
  ]
  const ring: KF[] = [
    [0, { o: 0, s: 0.4 }],
    [2.4, { o: 0, s: 0.4 }, E.out],
    [2.45, { o: 0.8, s: 0.5 }, E.out],
    [3.2, { o: 0, s: 1.8 }, E.step],
    [3.21, { o: 0, s: 0.4 }],
  ]
  const m = mark(C.accent, "#AEB4BF")
  const [backPath, frontPath] = m.split("/>").filter(Boolean).map((p) => p + "/>")
  const body = `<rect x=".5" y=".5" width="31" height="31" rx="7.5" fill="${C.surface}" stroke="${C.border}"/><g transform="translate(-.4 -.3)">${s.A(back, backPath)}${s.A(front, frontPath, { origin: "12.4px 9.2px" })}<g transform="translate(12.4 9.2)">${s.A(ring, `<circle r="4" stroke="${C.accent}" stroke-width="1"/>`, { origin: "center" })}</g></g>`
  return doc(s, 32, 32, "Doppel", "The Doppel mark: an outline pointer separates from the solid pointer, the solid pointer clicks, and the two realign.", body)
}
