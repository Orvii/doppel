import { z } from "zod"
import { join } from "node:path"
import { existsSync } from "node:fs"
import type { Driver } from "./harness"

const binary = join(import.meta.dir, "../native/target/debug/doppel-atspi")
const row = z.strictObject({
  path: z.string(),
  role: z.string(),
  name: z.string(),
  text: z.string(),
  selected: z.boolean(),
  actions: z.array(z.enum(["type", "click", "select"])),
  depth: z.int().nonnegative(),
})
const rows = z.array(row).min(1).max(250)
const windows = z.array(z.object({ pid: z.int().positive(), window: z.string(), title: z.string() }))

async function invoke(input: unknown, signal: AbortSignal): Promise<unknown> {
  signal.throwIfAborted()
  if (!existsSync(binary)) throw Error("Build the Linux driver with bun run build:linux")
  const child = Bun.spawn([binary], {
    stdin: new Blob([JSON.stringify(input)]),
    stdout: "pipe",
    stderr: "pipe",
    signal,
    timeout: 10000,
  })
  const [exit, stdout, stderr] = await Promise.all([
    child.exited,
    new Response(child.stdout).text(),
    new Response(child.stderr).text(),
  ])
  signal.throwIfAborted()
  if (exit !== 0) throw Error(stderr.trim() || "AT-SPI driver failed")
  return JSON.parse(stdout)
}

export async function listWindows(pid?: number, signal = new AbortController().signal) {
  if (pid !== undefined) z.int().positive().parse(pid)
  return windows.parse(await invoke({ command: "list", pid }, signal))
}

export function atspiWindow(pid: number, window: string): Driver {
  const scope = z.object({ pid: z.int().positive(), window: z.string().min(1) }).parse({ pid, window })
  let snapshot: z.infer<typeof rows> | undefined
  let lastClick: z.infer<typeof rows> | undefined
  return {
    async observe(visual, signal) {
      snapshot = undefined
      if (visual) throw Error("Native AT-SPI is text only")
      const read = async () => rows.parse(await invoke({ command: "read", ...scope }, signal))
      const previous = lastClick
      lastClick = undefined
      const deadline = performance.now() + 650
      let next = await read()
      // GTK may deliver the clicked signal after its activation animation.
      while (
        previous &&
        JSON.stringify(previous) === JSON.stringify(next) &&
        performance.now() < deadline
      ) {
        await Bun.sleep(45)
        next = await read()
      }
      const targets = new Map<number, string>()
      const text = next
        .map(({ role, name, text, selected, actions, depth }, id) => {
          // GTK list rows often have no name but expose a child label.
          const child = next[id + 1]
          if (
            !name &&
            actions.includes("select") &&
            child?.depth === depth + 1 &&
            child.role === "label"
          )
            name = child.name || child.text
          const label = JSON.stringify({ role, name, text, selected, actions })
          if (actions.length) targets.set(id, label)
          return "  ".repeat(depth) + (actions.length ? "[" + id + "] " : "") + label
        })
        .join("\n")
      if (text.length > 24000) throw Error("Window too large")
      snapshot = next
      return { text, targets }
    },
    async apply(action, signal) {
      const expected = snapshot
      snapshot = undefined
      if (!expected?.[action.target]?.actions.includes(action.op))
        throw Error("Unsupported or stale AT-SPI target")
      z.literal(true).parse(await invoke({ command: "apply", ...scope, action, expected }, signal))
      if (action.op === "click") lastClick = expected
    },
  }
}

if (import.meta.main) {
  const [pid, window] = process.argv.slice(2)
  if (window) {
    const view = await atspiWindow(Number(pid), window).observe(false, AbortSignal.timeout(10000))
    console.log(view.text)
  } else console.log(JSON.stringify(await listWindows(pid ? Number(pid) : undefined), null, 2))
}
