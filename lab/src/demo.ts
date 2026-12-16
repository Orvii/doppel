import { join } from "node:path"
import { openForm } from "./form"
import { run } from "./harness"
import { openPlanner } from "./opencode"
import { visionOptions } from "./vision"
import { randomInt } from "node:crypto"
import { mkdtemp, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { render } from "./cache"

const live = process.argv.includes("--model")
const useCache = process.argv.includes("--cache")
const vision = visionOptions(
  process.argv.slice(2).filter((arg) => arg !== "--model" && arg !== "--cache"),
)
if (useCache && vision.mode !== "off") throw Error("--cache requires text-only mode")
if (vision.mode === "helper" && !live) throw Error("Use --model with --vision-helper")
const visual = vision.mode !== "off"
const colors = vision.mode === "direct" || vision.mode === "helper"
const sample = vision.mode === "ocr" ? String(randomInt(100000, 1000000)) : "Orvii"
if (!live) process.env.DOPPEL_API_KEY = "offline-demo"
if (
  live &&
  (!process.env.DOPPEL_API_KEY || !process.env.DOPPEL_BASE_URL || !process.env.DOPPEL_MODEL)
)
  throw Error("Set DOPPEL_API_KEY, DOPPEL_BASE_URL and DOPPEL_MODEL")
const controller = new AbortController()
process.once("SIGINT", () => controller.abort())
const { signal } = controller
const template = "Enter {value} and click Save. Verify the saved result."
const goal =
  vision.mode === "ocr"
    ? "Read the six digit number shown on the canvas, enter it in the Name field and click Save. Verify the saved result."
    : colors
      ? "Enter Orvii and click the green button. Verify the saved result."
      : render(template, sample)
let turn = 0
let saved = ""
async function fixture(request: Request) {
  // Replays a known response through the SDK. No inference or network traffic.
  const body = await request.json()
  const last = JSON.stringify(body.messages)
  const needImage = vision.mode === "direct" && turn === 1
  let name = "Orvii"
  if (vision.mode === "ocr" && turn === 1) {
    const text = body.messages.at(-1).content
    const observation = JSON.parse(text.slice(text.lastIndexOf("\n") + 1))
    const digits = observation.ocr?.match(/\b\d{6}\b/)?.[0]
    if (!digits) throw Error("Six-digit sample missing from OCR output")
    name = digits
  }
  if (last.includes("data:image/") !== needImage) throw Error("Incorrect image routing")
  if (body.tools?.length) throw Error("Unexpected tools")
  if (turn === Number(visual)) saved = name
  const response =
    visual && turn === 0
      ? { kind: "look" }
      : turn === Number(visual)
        ? {
            kind: "act",
            actions: [
              { op: "type", target: 1, text: name },
              { op: "click", target: 2 },
            ],
          }
        : { kind: "done", evidence: "Saved " + saved }
  turn++
  const stream =
    [{ role: "assistant", content: JSON.stringify(response) }, {}]
      .map(
        (delta, i) =>
          "data: " +
          JSON.stringify({
            id: "mock-" + turn,
            model: "fixture",
            created: 1234,
            object: "chat.completion.chunk",
            choices: [{ index: 0, delta, finish_reason: i ? "stop" : null }],
          }) +
          "\n\n",
      )
      .join("") + "data: [DONE]\n\n"
  return new Response(stream, { headers: { "content-type": "text/event-stream" } })
}
const form = await openForm(colors, vision.mode === "ocr" ? sample : undefined)
try {
  const { driver, status } = form
  console.log(
    live ? "OpenCode · model" : "OpenCode · offline scripted model responses · real Chromium",
  )
  const agent = await openPlanner({
    signal,
    vision,
    model: live ? process.env.DOPPEL_MODEL! : "fixture",
    endpoint: live ? process.env.DOPPEL_BASE_URL! : "http://127.0.0.1:1/v1",
    transport: live ? undefined : fixture,
  })
  const directory = useCache ? await mkdtemp(join(tmpdir(), "doppel-demo-")) : undefined
  try {
    const task = directory
      ? { directory, scope: "demo", template, expected: "Saved {value}", value: sample }
      : undefined
    const options = {
      signal,
      vision: visual,
      cache: task,
      approve: async () => true,
    }
    const stats = await run(goal, driver, agent.plan, options)
    if ((await status.innerText()) !== "Saved " + sample) throw Error("Demo failed")
    console.log({ mode: vision.mode, ...stats })
    if (task) {
      await form.reset()
      const value = "Berkay"
      const replay = await run(
        render(template, value),
        driver,
        async () => {
          throw Error("Unexpected planner call during replay")
        },
        {
          ...options,
          cache: { ...task, value },
        },
      )
      if (
        replay.cache !== "hit" ||
        replay.turns !== 0 ||
        (await status.innerText()) !== "Saved " + value
      )
        throw Error("Replay failed")
      console.log({ mode: "replay", ...replay })
    }
  } finally {
    if (directory) await rm(directory, { recursive: true, force: true })
    await agent.close()
  }
} finally {
  await form.close()
}
