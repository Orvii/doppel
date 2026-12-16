import { createInterface } from "node:readline/promises"
import { connectCua, cuaWindow } from "./cua"
import { run, type Planner } from "./harness"
import { openPlanner } from "./opencode"
import { visionOptions } from "./vision"
import { render, cacheDirectory, windowScope } from "./cache"
import { atspiWindow } from "./atspi"

const [pid, windowId, template, ...flags] = process.argv.slice(2)
const { DOPPEL_API_KEY, DOPPEL_BASE_URL, DOPPEL_MODEL, DOPPEL_VALUE, DOPPEL_EXPECT } = process.env
if (!template?.trim() || !process.stdin.isTTY)
  throw Error(
    'Usage: bun src/desktop.ts PID WINDOW_ID "goal" [--atspi] [--cache|--replay|--ocr|--vision-helper|--vision] in a terminal',
  )
const replayOnly = flags.includes("--replay")
const useCache = replayOnly || flags.includes("--cache")
const native = flags.includes("--atspi")
const vision = visionOptions(
  flags.filter((flag) => flag !== "--cache" && flag !== "--replay" && flag !== "--atspi"),
)
if (native && vision.mode !== "off")
  throw Error("--atspi works without screenshots. Remove vision options.")
if (useCache && (vision.mode !== "off" || !DOPPEL_EXPECT))
  throw Error("--cache or --replay requires DOPPEL_EXPECT and text-only mode")
const cache = useCache
  ? {
      directory: cacheDirectory(),
      scope: windowScope(native ? "atspi" : "cua", pid, windowId),
      template,
      expected: DOPPEL_EXPECT!,
      value: template.includes("{value}") ? DOPPEL_VALUE : undefined,
    }
  : undefined
const goal = cache ? render(template, cache.value) : template
const controller = new AbortController()
const { signal } = controller
const client = native ? undefined : await connectCua(signal)
const rl = createInterface({ input: process.stdin, output: process.stdout })
rl.on("SIGINT", () => controller.abort())
process.once("SIGINT", () => controller.abort())

// Plan lazily. A cache hit works without a provider or an SDK session.
let agent: Awaited<ReturnType<typeof openPlanner>> | undefined
const plan: Planner = async (task, view, stop) => {
  if (!agent) {
    if (!DOPPEL_API_KEY || !DOPPEL_BASE_URL || !DOPPEL_MODEL)
      throw Error("No cached match. Set DOPPEL_API_KEY, DOPPEL_BASE_URL and DOPPEL_MODEL to plan.")
    const origin = new URL(DOPPEL_BASE_URL).origin
    const extra =
      vision.mode === "helper"
        ? " Images go to " +
          new URL(vision.endpoint).origin +
          " and descriptions go to the main model."
        : vision.mode === "ocr"
          ? " Screenshots stay local. OCR text goes to the main model."
          : vision.mode === "direct"
            ? " Images also go to the main model."
            : ""
    const question = "Share text from this window with " + origin + "?" + extra + " [y/N] "
    if ((await rl.question(question, { signal })) !== "y") throw Error("Cancelled")
    agent = await openPlanner({ signal, vision, endpoint: DOPPEL_BASE_URL, model: DOPPEL_MODEL })
  }
  return agent.plan(task, view, stop)
}
try {
  const driver = client
    ? cuaWindow(client, Number(pid), Number(windowId))
    : atspiWindow(Number(pid), windowId)
  const question =
    "Inspect window " +
    windowId +
    " of PID " +
    pid +
    " locally" +
    (cache ? " and use the action cache" : "") +
    "? [y/N] "
  if ((await rl.question(question, { signal })) === "y") {
    const result = await run(goal, driver, replayOnly ? { kind: "replay" } : plan, {
      signal,
      cache,
      vision: vision.mode !== "off",
      async approve(action, label, stop) {
        console.log(JSON.stringify({ action, label }))
        return (await rl.question("Apply this action? [y/N] ", { signal: stop })) === "y"
      },
    })
    console.log(JSON.stringify(result))
  }
} finally {
  rl.close()
  await Promise.all([agent?.close(), client?.close()])
}
