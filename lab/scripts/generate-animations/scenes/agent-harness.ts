import { C, Scene, T, doc, backdrop, eyebrow, rect, at, I, onKF, signal, route, spinner } from "../lib"

// 05 — Agent harness architecture: one full model cycle, then a cache-hit cycle.
export default function agentHarness() {
  const W = 1280
  const H = 680
  const D = 20
  const s = new Scene(D, 14.3, "agent-harness")
  const out: string[] = []
  out.push(backdrop(s, W, H, { glow: [640, 300] }))
  out.push(eyebrow(40, 34, "Doppel · Agent harness"))
  out.push(T(40, 74, "One loop: observe, plan, validate, act, verify.", { size: 21, weight: 600, ls: -0.2, max: 700 }))

  const BLUE = C.blue
  const LIME = C.accent
  // run label
  const runChip = (label: string, color: string, a: number, b: number) =>
    s.A(onKF(a, b, 0.3), `${rect(1240 - 220.5, 52.5, 220, 29, { rx: 14.5, fill: C.surface, stroke: C.border })}<circle cx="${1240 - 204}" cy="67" r="4" fill="${color}"/>${T(1240 - 192, 71, label, { size: 11.5, mono: true, fill: C.text, ls: 0.6 })}`)
  out.push(runChip("RUN 1 · MODEL PATH", BLUE, 0.2, 10.6), runChip("RUN 2 · CACHE HIT", LIME, 10.8, 17.8))

  // grid
  const cx = [256, 464, 680, 896, 1112]
  const NW = 192
  const nx = (i: number) => cx[i] - NW / 2
  const yA = 100
  const yB = 202
  const hA = 52
  const hB = 56
  // band labels
  const band = (y: number, label: string) => T(40, y, label, { size: 11, mono: true, fill: C.text3, ls: 0.6 })
  out.push(band(yA + 30, "INTERFACE"), band(yB + 32, "HARNESS"), band(378, "PERCEPTION"), band(466, "DRIVERS"))
  // harness container
  out.push(rect(152.5, 180.5, 1083, 132, { rx: 14, fill: "#0D0F13", stroke: C.border }))
  out.push(T(1222, 302, "agent harness", { size: 11.5, mono: true, fill: C.text3, anchor: "end" }))

  type N = { x: number; y: number; w: number; h: number }
  const nodes: Record<string, N> = {}
  const node = (id: string, x: number, y: number, w: number, h: number, title: string, sub: string, icon: string, o: { dashed?: boolean } = {}) => {
    nodes[id] = { x, y, w, h }
    return `${rect(x + 0.5, y + 0.5, w - 1, h - 1, { rx: 9, fill: C.surface, stroke: C.border, dash: o.dashed ? "4 3" : undefined })}${at(x + 12, y + h / 2 - 8, icon)}${T(x + 36, y + h / 2 - 2, title, { size: 14.5, weight: 600, max: w - 44 })}${T(x + 36, y + h / 2 + 15, sub, { size: 12, fill: C.text3, max: w - 42 })}`
  }
  const lit = (id: string, spans: [number, number, string][]) =>
    spans
      .map(([a, b, col]) => {
        const n = nodes[id]
        return s.A(onKF(a, b, 0.2), rect(n.x + 0.5, n.y + 0.5, n.w - 1, n.h - 1, { rx: 9, fill: col === BLUE ? "rgba(96,165,250,.07)" : "rgba(163,230,53,.07)", stroke: col }))
      })
      .join("")

  // Band A
  out.push(node("inst", nx(0), yA, NW, hA, "User instruction", "task · optional {value}", I.user()))
  out.push(node("sdk", nx(1), yA, NW, hA, "OpenCode SDK", "one session, tools off", I.layers()))
  out.push(node("model", nx(2), yA, NW, hA, "Model provider", "OpenAI-compatible API", I.cpu(), { dashed: true }))
  out.push(node("done", nx(4), yA, NW, hA, "Completion", "evidence · cache status", I.check(C.text2, 1.4)))
  // Band B
  out.push(node("cache", nx(0), yB, NW, hB, "Action cache", "local · keyed by state", I.db()))
  out.push(node("plan", nx(1), yB, NW, hB, "Planner", "look · act · done", I.route()))
  out.push(node("valid", nx(2), yB, NW, hB, "Action validator", "targets · approval", I.shield()))
  out.push(node("exec", nx(3), yB, NW, hB, "Execution engine", "re-read, then apply", I.bolt()))
  out.push(node("verify", nx(4), yB, NW, hB, "Result verification", "evidence in window", I.eye()))
  // Band C: perception container
  out.push(rect(160.5, 338.5, 615, 71, { rx: 12, fill: "#0D0F13", stroke: C.border }))
  const pw = 192
  out.push(node("tree", 170, 346, pw, 56, "Accessibility tree", "every observation", I.tree()))
  out.push(node("ocr", 372, 346, pw, 56, "OCR", "--ocr · on device", I.scan()))
  out.push(node("helper", 574, 346, pw, 56, "Vision helper", "--vision-helper", I.eye()))
  // Band D: drivers container
  out.push(rect(160.5, 426.5, 615, 71, { rx: 12, fill: "#0D0F13", stroke: C.border }))
  out.push(node("native", 170, 434, 294, 56, "Native Linux driver", "Rust · AT-SPI2 · D-Bus", I.terminal()))
  out.push(node("cua", 474, 434, 292, 56, "Cua Driver", "MCP · experimental", I.layers()))

  // ── Paths ────────────────────────────────────────────────────────────────
  const P = {
    instCache: `M${cx[0]} ${yA + hA}V${yB}`,
    obs: `M210 338V${yB + hB}`,
    miss: `M${nx(0) + NW} ${yB + 18}H${nx(1)}`,
    planSdk: `M${cx[1] - 14} ${yB}V${yA + hA}`,
    sdkPlan: `M${cx[1] + 14} ${yA + hA}V${yB}`,
    sdkModel: `M${nx(1) + NW} ${yA + 18}H${nx(2)}`,
    modelSdk: `M${nx(2)} ${yA + 32}H${nx(1) + NW}`,
    planValid: `M${nx(1) + NW} ${yB + 26}H${nx(2)}`,
    validExec: `M${nx(2) + NW} ${yB + 26}H${nx(3)}`,
    execVerify: `M${nx(3) + NW} ${yB + 26}H${nx(4)}`,
    verifyDone: `M${cx[4]} ${yB}V${yA + hA}`,
    hit: `M${nx(0) + NW - 30} ${yB + hB}V286H${cx[2]}V${yB + hB}`,
    execDrv: `M${cx[3]} ${yB + hB}V462H776`,
    drvTree: `M266 434V402`,
    drvVision: `M620 434V402`,
    record: `M${cx[4]} ${yB + hB}V522H132V${yB + 36}H${nx(0)}`,
  }
  const run1 = 0
  const run2 = 11
  // static routes with highlight spans
  out.push(route(s, P.instCache, [[run1 + 0.9, 10.4], [run2 + 0.1, 17.4]]))
  out.push(route(s, P.obs, [[run1 + 1.5, 10.4], [run2 + 0.7, 17.4]]))
  out.push(route(s, P.drvTree, [[run1 + 1.3, 10.4], [run2 + 0.5, 17.4]]))
  out.push(route(s, P.drvVision, [], LIME, { dash: "3 4" }))
  out.push(route(s, P.miss, [[run1 + 2.6, 10.4]], BLUE))
  out.push(route(s, P.planSdk, [[run1 + 3.0, 10.4]], BLUE))
  out.push(route(s, P.sdkPlan, [[run1 + 4.5, 10.4]], BLUE))
  out.push(route(s, P.sdkModel, [[run1 + 3.35, 10.4]], BLUE))
  out.push(route(s, P.modelSdk, [[run1 + 4.15, 10.4]], BLUE))
  out.push(route(s, P.planValid, [[run1 + 5.0, 10.4]], BLUE))
  out.push(route(s, P.validExec, [[run1 + 6.0, 10.4], [run2 + 3.0, 17.4]]))
  out.push(route(s, P.execVerify, [[run1 + 7.6, 10.4], [run2 + 4.1, 17.4]]))
  out.push(route(s, P.verifyDone, [[run1 + 8.8, 10.4], [run2 + 5.0, 17.4]]))
  out.push(route(s, P.execDrv, [[run1 + 6.4, 10.4], [run2 + 3.4, 17.4]]))
  out.push(route(s, P.hit, [[run2 + 1.8, 17.4]], LIME, { dash: "5 4" }))
  out.push(route(s, P.record, [[run1 + 9.1, 10.4]], BLUE, { dash: "2 4" }))

  // signals
  const sig = (d: string, runs: [number, number][], col: string) => out.push(signal(s, d, runs, col))
  sig(P.instCache, [[run1 + 0.9, run1 + 1.25]], BLUE)
  sig(P.instCache, [[run2 + 0.1, run2 + 0.45]], LIME)
  sig(P.drvTree, [[run1 + 1.3, run1 + 1.5]], BLUE)
  sig(P.drvTree, [[run2 + 0.5, run2 + 0.7]], LIME)
  sig(P.obs, [[run1 + 1.5, run1 + 2.1]], BLUE)
  sig(P.obs, [[run2 + 0.7, run2 + 1.3]], LIME)
  sig(P.miss, [[run1 + 2.6, run1 + 2.9]], BLUE)
  sig(P.planSdk, [[run1 + 3.0, run1 + 3.3]], BLUE)
  sig(P.sdkModel, [[run1 + 3.35, run1 + 3.65]], BLUE)
  sig(P.modelSdk, [[run1 + 4.15, run1 + 4.45]], BLUE)
  sig(P.sdkPlan, [[run1 + 4.5, run1 + 4.8]], BLUE)
  sig(P.planValid, [[run1 + 5.0, run1 + 5.3]], BLUE)
  sig(P.validExec, [[run1 + 6.0, run1 + 6.3]], BLUE)
  sig(P.validExec, [[run2 + 3.0, run2 + 3.25]], LIME)
  sig(P.execDrv, [[run1 + 6.4, run1 + 7.0]], BLUE)
  sig(P.execDrv, [[run2 + 3.4, run2 + 3.9]], LIME)
  sig(P.execVerify, [[run1 + 7.6, run1 + 7.9]], BLUE)
  sig(P.execVerify, [[run2 + 4.1, run2 + 4.35]], LIME)
  sig(P.verifyDone, [[run1 + 8.8, run1 + 9.1]], BLUE)
  sig(P.verifyDone, [[run2 + 5.0, run2 + 5.3]], LIME)
  sig(P.hit, [[run2 + 1.8, run2 + 2.6]], LIME)
  sig(P.record, [[run1 + 9.1, run1 + 10.0]], BLUE)

  // node highlights
  out.push(lit("inst", [[run1 + 0.4, run1 + 1.4, BLUE], [run2, run2 + 0.6, LIME]]))
  out.push(lit("native", [[run1 + 1.2, run1 + 1.8, BLUE], [run1 + 6.95, run1 + 7.6, BLUE], [run2 + 0.4, run2 + 1.0, LIME], [run2 + 3.85, run2 + 4.2, LIME]]))
  out.push(lit("tree", [[run1 + 1.4, run1 + 2.2, BLUE], [run2 + 0.6, run2 + 1.4, LIME]]))
  out.push(lit("cache", [[run1 + 2.05, run1 + 2.8, BLUE], [run1 + 9.95, run1 + 10.5, BLUE], [run2 + 1.25, run2 + 2.2, LIME]]))
  out.push(lit("plan", [[run1 + 2.85, run1 + 5.2, BLUE]]))
  out.push(lit("sdk", [[run1 + 3.2, run1 + 4.7, BLUE]]))
  out.push(lit("model", [[run1 + 3.6, run1 + 4.3, BLUE]]))
  out.push(lit("valid", [[run1 + 5.25, run1 + 6.2, BLUE], [run2 + 2.55, run2 + 3.2, LIME]]))
  out.push(lit("exec", [[run1 + 6.25, run1 + 7.8, BLUE], [run2 + 3.2, run2 + 4.3, LIME]]))
  out.push(lit("verify", [[run1 + 7.85, run1 + 9.0, BLUE], [run2 + 4.3, run2 + 5.2, LIME]]))
  out.push(lit("done", [[run1 + 9.05, run1 + 10.4, BLUE], [run2 + 5.25, run2 + 6.6, LIME]]))
  // model spinner
  out.push(at(nodes.model.x + NW - 14, yA + 14, spinner(s, run1 + 3.65, run1 + 4.2, BLUE, 4)))
  // badges on the cache
  const badge = (label: string, col: string, a: number, b: number) =>
    s.A(onKF(a, b, 0.2), `${rect(nodes.cache.x + NW - 60.5, yB - 8.5, 52, 17, { rx: 8.5, fill: C.bg, stroke: col })}${T(nodes.cache.x + NW - 34.5, yB + 3.5, label, { size: 10, mono: true, fill: col, anchor: "middle" })}`)
  out.push(badge("miss", C.text2, run1 + 2.2, run1 + 3.4), badge("stored", BLUE, run1 + 10.0, run1 + 10.6), badge("hit", LIME, run2 + 1.35, run2 + 6.6))
  // validator approval tick and bypass veil
  out.push(s.A(onKF(run1 + 5.7, run1 + 6.3, 0.15), at(nodes.valid.x + NW - 26, yB + 18, I.check(BLUE))))
  out.push(s.A(onKF(run2 + 2.9, run2 + 3.4, 0.15), at(nodes.valid.x + NW - 26, yB + 18, I.check(LIME))))
  const veil = (id: string) => {
    const n = nodes[id]
    return rect(n.x, n.y, n.w, n.h, { rx: 9, fill: C.bg, op: 0.62 })
  }
  out.push(s.A(onKF(run2 + 1.5, run2 + 6.6, 0.3), `${veil("plan")}${veil("sdk")}${veil("model")}`))
  out.push(
    s.A(
      onKF(run2 + 1.6, run2 + 6.6, 0.3),
      `${rect(nx(1) + 30.5, yA + hA + 8.5, NW * 2 + 50, 22, { rx: 11, fill: C.bg, stroke: LIME, op: 0.9 })}${T(nx(1) + 30 + (NW * 2 + 50) / 2, yA + hA + 24, "bypassed on a cache hit · 0 model calls", { size: 12, mono: true, fill: LIME, anchor: "middle" })}`,
    ),
  )
  // path labels
  out.push(T(cx[0] + 8, yA + hA + 30, "lookup", { size: 11.5, mono: true, fill: C.text3 }))
  out.push(T(216, 330, "observe", { size: 11.5, mono: true, fill: C.text3 }))
  out.push(T(cx[2] - 8, 280, "replay", { size: 11.5, mono: true, fill: LIME, anchor: "end", opacity: 0.8 }))
  out.push(T(cx[3] + 8, 420, "apply", { size: 11.5, mono: true, fill: C.text3 }))
  out.push(T(cx[4] - 8, 512, "record verified steps", { size: 11.5, mono: true, fill: C.text3, anchor: "end" }))

  // ── Phase strip ──────────────────────────────────────────────────────────
  const phases = ["Instruction", "Observation", "Planning", "Validation", "Execution", "Verification", "Completion"]
  const r1: [number, number][] = [[0.4, 1.4], [1.2, 2.6], [2.6, 5.0], [5.0, 6.0], [6.0, 7.6], [7.6, 8.8], [8.8, 10.4]]
  const r2: ([number, number] | null)[] = [[run2, run2 + 0.6], [run2 + 0.4, run2 + 1.8], null, [run2 + 1.8, run2 + 3.1], [run2 + 3.1, run2 + 4.2], [run2 + 4.2, run2 + 5.1], [run2 + 5.1, run2 + 6.6]]
  const sx = 172
  const sw = 1024
  const sy = 570
  out.push(`<path d="M${sx} ${sy}H${sx + sw}" stroke="${C.border}"/>`)
  phases.forEach((p, i) => {
    const x = sx + (sw / (phases.length - 1)) * i
    const sp1 = r1[i]
    const sp2 = r2[i]
    out.push(`<circle cx="${x}" cy="${sy}" r="4" fill="${C.border}"/>`)
    out.push(s.A(onKF(sp1[0], sp1[1], 0.2), `<circle cx="${x}" cy="${sy}" r="4.5" fill="${BLUE}"/><circle cx="${x}" cy="${sy}" r="9" fill="${BLUE}" opacity=".18"/>`))
    if (sp2) out.push(s.A(onKF(sp2[0], sp2[1], 0.2), `<circle cx="${x}" cy="${sy}" r="4.5" fill="${LIME}"/><circle cx="${x}" cy="${sy}" r="9" fill="${LIME}" opacity=".18"/>`))
    out.push(T(x, sy + 26, p, { size: 13, fill: C.text3, anchor: "middle" }))
    const spans: [number, number][] = [sp1]
    if (sp2) spans.push(sp2)
    out.push(s.A(s.fade(spans, 0.2), T(x, sy + 26, p, { size: 13, fill: C.text, anchor: "middle", weight: 500 })))
    if (!sp2) out.push(s.A(onKF(run2 + 1.6, run2 + 6.6, 0.3), T(x, sy + 44, "skipped", { size: 11.5, mono: true, fill: LIME, anchor: "middle" })))
  })
  // legend
  const leg = (x: number, col: string, label: string, dash?: string) => `<path d="M${x} 648H${x + 22}" stroke="${col}" stroke-width="1.6"${dash ? ` stroke-dasharray="${dash}"` : ""}/>${T(x + 30, 653, label, { size: 12.5, fill: C.text2 })}`
  out.push(leg(160, BLUE, "Model path"), leg(296, LIME, "Cache-hit path", "5 4"), leg(452, BLUE, "Record after verification", "2 4"))
  out.push(T(1208, 653, "Every action is re-read and approved before it runs.", { size: 12.5, fill: C.text3, anchor: "end" }))

  return doc(
    s,
    W,
    H,
    "Doppel agent harness architecture",
    "Layered architecture diagram. Interface layer: user instruction, OpenCode SDK, model provider, completion. Harness: action cache, planner, action validator, execution engine, result verification. Perception: accessibility tree, OCR, vision helper. Drivers: native Linux driver (Rust, AT-SPI2, D-Bus) and Cua Driver. Run 1 follows the model path: instruction, observation, planning through the OpenCode SDK and model provider, validation, execution through a driver, verification, completion, then the verified steps are recorded in the cache. Run 2 is a cache hit: the planner and model are bypassed and the recorded steps go straight to validation and execution, with zero model calls.",
    out.join("\n"),
  )
}
