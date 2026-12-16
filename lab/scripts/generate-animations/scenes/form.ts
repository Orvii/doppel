import { C, E, Scene, T, rect, at, win, I, onKF, offKF } from "../lib"

export type Target = "name" | "blue" | "green" | "save" | "status"

/**
 * The test window used by Doppel's own Linux smoke test (test/form.py):
 * a Name entry, a Blue/Green list, a Save button and a status label.
 */
export function testForm(
  s: Scene,
  x: number,
  y: number,
  w: number,
  o: {
    title?: string
    value?: string
    tType?: number
    tSelect?: number
    tClick?: number
    tStatus?: number
    reset: number
    cps?: number
    status?: string
    saveLabel?: string
    outlines?: { target: Target; a: number; b: number; color?: string }[]
    seed?: number
  },
) {
  const parts: string[] = []
  const h = 262
  parts.push(win(x, y, w, h, o.title ?? "Doppel test"))
  const px = x + 16
  const iw = w - 32
  // Name
  const fy = y + 66
  parts.push(T(px, fy - 9, "Name", { size: 11.5, fill: C.text2, weight: 500 }))
  parts.push(rect(px + 0.5, fy + 0.5, iw - 1, 27, { rx: 6, fill: C.bg2, stroke: C.border }))
  if (o.value && o.tType !== undefined) {
    const focus = s.A(onKF(o.tType - 0.15, o.reset, 0.1), rect(px + 0.5, fy + 0.5, iw - 1, 27, { rx: 6, stroke: C.blue, op: 0.8 }))
    parts.push(focus)
    const typed = s.typed(px + 10, fy + 18.5, o.value, { size: 12.5, start: o.tType, cps: o.cps ?? 16, cover: C.bg2, h: 16, hideAt: o.reset + 0.25, caret: C.blue, caretFrom: o.tType - 0.1, caretUntil: o.tType + o.value.length / (o.cps ?? 16) + 0.3, seed: o.seed })
    parts.push(s.A(offKF(o.reset, o.reset + 0.3, 0.2), typed.svg))
  }
  // List
  const ly = y + 122
  parts.push(T(px, ly - 9, "Color", { size: 11.5, fill: C.text2, weight: 500 }))
  parts.push(rect(px + 0.5, ly + 0.5, iw - 1, 57, { rx: 6, fill: C.bg2, stroke: C.border }))
  const row = (i: number) => ly + 2 + i * 27
  if (o.tSelect !== undefined) {
    parts.push(
      s.A(
        onKF(o.tSelect, o.reset, 0.12),
        `${rect(px + 3, row(1) + 1, iw - 6, 24, { rx: 4, fill: "rgba(96,165,250,.16)" })}${at(px + iw - 26, row(1) + 5, I.check(C.blue, 1.5))}`,
      ),
    )
  }
  parts.push(`<circle cx="${px + 16}" cy="${row(0) + 13}" r="4.5" fill="${C.blue}"/>`, T(px + 28, row(0) + 17.5, "Blue", { size: 12.5 }))
  parts.push(`<circle cx="${px + 16}" cy="${row(1) + 13}" r="4.5" fill="#22C55E"/>`, T(px + 28, row(1) + 17.5, "Green", { size: 12.5 }))
  // Save
  const by = y + 196
  const bw = 84
  const save = o.saveLabel ?? "Save"
  let btn = `${rect(px + 0.5, by + 0.5, bw - 1, 27, { rx: 6, fill: C.text, stroke: C.text })}${T(px + bw / 2, by + 18, save, { size: 12.5, weight: 600, fill: C.bg, anchor: "middle" })}`
  if (o.tClick !== undefined) {
    const t = o.tClick
    btn = s.A(
      [
        [0, { s: 1 }],
        [t - 0.05, { s: 1 }],
        [t, { s: 0.94 }, E.out],
        [t + 0.18, { s: 1 }],
      ],
      btn,
      { origin: "center" },
    )
  }
  parts.push(btn)
  // Status
  const sy = y + 244
  const ready = `<circle cx="${px + 4}" cy="${sy - 4}" r="3" fill="${C.text3}"/>${T(px + 14, sy, "Ready", { size: 12, fill: C.text2 })}`
  if (o.tStatus !== undefined && o.status) {
    parts.push(s.A(offKF(o.tStatus, o.reset, 0.15), ready))
    parts.push(s.A(onKF(o.tStatus, o.reset, 0.15), `<circle cx="${px + 4}" cy="${sy - 4}" r="3" fill="${C.success}"/>${T(px + 14, sy, o.status, { size: 12, fill: C.text, weight: 500, max: iw - 16 })}`))
  } else parts.push(ready)

  const boxes: Record<Target, [number, number, number, number]> = {
    name: [px - 3, fy - 3, iw + 6, 34],
    blue: [px - 1, row(0) - 1, iw + 2, 27],
    green: [px - 1, row(1) - 1, iw + 2, 27],
    save: [px - 3, by - 3, bw + 6, 34],
    status: [px - 3, sy - 16, iw + 6, 24],
  }
  for (const ol of o.outlines ?? []) {
    const [bx, byy, bw2, bh] = boxes[ol.target]
    parts.push(s.A(onKF(ol.a, ol.b, 0.15), rect(bx + 0.5, byy + 0.5, bw2 - 1, bh - 1, { rx: 7, stroke: ol.color ?? C.accent })))
  }
  const centre = (t: Target) => {
    const [bx, byy, bw2, bh] = boxes[t]
    return { x: bx + bw2 / 2, y: byy + bh / 2, left: bx, right: bx + bw2, top: byy, bottom: byy + bh }
  }
  return { svg: parts.join(""), h, centre }
}
