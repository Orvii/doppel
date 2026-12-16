import { z } from "zod"
import { beginCache, fingerprint, type CacheTask } from "./cache"

const target = z.int().nonnegative()
const action = z.discriminatedUnion("op", [
  z.strictObject({ op: z.literal("click"), target }),
  z.strictObject({ op: z.literal("select"), target }),
  z.strictObject({ op: z.literal("type"), target, text: z.string().min(1).max(1000) }),
])
export const batchSchema = z.array(action).min(1).max(4)
const decision = z.discriminatedUnion("kind", [
  z.strictObject({ kind: z.literal("look") }),
  z.strictObject({ kind: z.literal("act"), actions: batchSchema }),
  z.strictObject({ kind: z.literal("done"), evidence: z.string().trim().min(2).max(300) }),
  z.strictObject({ kind: z.literal("blocked"), reason: z.string().min(1).max(500) }),
])

export type Action = z.infer<typeof action>
export type View = {
  text: string
  targets: Map<number, string>
  image?: { mime: string; data: string }
}
export interface Driver {
  observe(visual: boolean, signal: AbortSignal): Promise<View>
  apply(action: Action, signal: AbortSignal): Promise<void>
}
export type Planner = (goal: string, view: View, signal: AbortSignal) => Promise<unknown>
export type Approval = (action: Action, label: string, signal: AbortSignal) => Promise<boolean>

export async function run(
  goal: string,
  driver: Driver,
  plan: Planner | { kind: "batch"; actions: Action[] } | { kind: "replay" },
  options: {
    signal: AbortSignal
    approve: Approval
    vision: boolean
    turns?: number
    initialDigest?: string
    cache?: CacheTask
  },
) {
  const { signal } = options
  const started = performance.now()
  const stats = { turns: 0, observations: 0, images: 0, actions: 0, modelMs: 0, driverMs: 0 }
  async function observe(visual = false) {
    signal.throwIfAborted()
    const start = performance.now()
    const view = await driver.observe(visual, signal)
    stats.driverMs += performance.now() - start
    stats.observations++
    if (visual && !view.image) throw Error("Window capture unavailable")
    if (!visual && view.image) throw Error("Unexpected image")
    if (view.image) stats.images++
    signal.throwIfAborted()
    return view
  }

  if (options.cache && options.vision) throw Error("Cache requires text-only mode")
  let view = await observe()
  if (options.initialDigest && fingerprint(view) !== options.initialDigest)
    throw Error("Stale snapshot. Observe again before acting.")
  const cache = options.cache ? await beginCache(options.cache, goal, view) : undefined
  async function finish(evidence: string | null) {
    signal.throwIfAborted()
    const status = cache ? await cache.finish(view) : "off"
    return {
      evidence,
      ...stats,
      cache: status,
      cacheId: cache?.key,
      elapsedMs: performance.now() - started,
    }
  }
  async function execute(actions: Action[]) {
    const batch = view.targets
    const seen = new Set<number>()
    for (const step of actions) {
      if (!batch.has(step.target) || seen.has(step.target))
        throw Error("Invalid or repeated target")
      seen.add(step.target)
    }
    for (const step of actions) {
      const expected = batch.get(step.target)!
      signal.throwIfAborted()
      if (view.targets.get(step.target) !== expected) throw Error("Target changed, stopping batch")
      if (!(await options.approve(step, expected, signal))) throw Error("Cancelled")
      const fresh = await observe()
      if (fingerprint(view) !== fingerprint(fresh)) throw Error("Window changed, stopping batch")
      const before = performance.now()
      await driver.apply(step, signal)
      stats.driverMs += performance.now() - before
      stats.actions++
      view = await observe()
      cache?.observe(step, view)
    }
  }
  // A caller-supplied batch must never be silently replaced by a cached plan.
  if (typeof plan !== "function" && plan.kind === "batch") {
    if (cache?.replay) throw Error("Workflow already recorded. Preview or replay it instead.")
    await execute(batchSchema.parse(plan.actions))
    return finish(cache?.evidence ?? null)
  }
  if (cache?.replay) {
    for (const saved of cache.replay) await execute([cache.action(saved)])
    return finish(cache.evidence)
  }
  if (typeof plan !== "function") throw Error("Cache miss. No actions performed.")
  while (stats.turns < (options.turns ?? 8)) {
    const start = performance.now()
    const result = decision.parse(await plan(goal, view, signal))
    stats.modelMs += performance.now() - start
    stats.turns++
    signal.throwIfAborted()
    if (result.kind === "blocked") throw Error(result.reason)
    if (result.kind === "done") {
      if (!view.text.includes(result.evidence)) throw Error("Missing completion evidence")
      return finish(result.evidence)
    }
    if (result.kind === "look") {
      if (!options.vision || view.image || stats.images >= 2) throw Error("Image request refused")
      view = await observe(true)
      continue
    }
    await execute(result.actions)
  }
  throw Error("Turn limit reached")
}
