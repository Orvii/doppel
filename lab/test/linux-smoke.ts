import { Client } from "@modelcontextprotocol/sdk/client/index.js"
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js"
import { CallToolResultSchema } from "@modelcontextprotocol/sdk/types.js"
import { createDoppelServer } from "../src/mcp"
import { windowScope } from "../src/cache"
import assert from "node:assert/strict"
import { atspiWindow, listWindows } from "../src/atspi"
import { run, type View } from "../src/harness"

const pid = Number(process.argv[2])
const signal = AbortSignal.timeout(30000)
let window
for (let i = 0; i < 40 && !window; i++) {
  window = (await listWindows(pid, signal)).find((w) => w.title === "Doppel test")
  if (!window) await Bun.sleep(100)
}
assert(window, "The isolated GTK window did not appear")
const driver = atspiWindow(pid, window.window)
const target = (view: View, op: string, name: string) => {
  const found = [...view.targets].find(([, label]) => {
    const value = JSON.parse(label)
    return value.name === name && value.actions.includes(op)
  })
  assert(found, "Missing " + op + " target " + name)
  return found[0]
}
const stale = atspiWindow(pid, window.window)
const start = await stale.observe(false, signal)
await assert.rejects(
  atspiWindow(pid + 1, window.window).observe(false, signal),
  /Window unavailable/,
)
const text = "Orvii Türkçe"
const options = { signal, vision: false, turns: 2, approve: async () => true }
const task = {
  template: "Write {value}, select Green and save",
  expected: "Saved {value} Green",
  directory: process.env.XDG_RUNTIME_DIR + "/test-cache",
  scope: windowScope("atspi", String(pid), window.window),
}
const result = await run(
  task.template.replace("{value}", text),
  driver,
  async (_, view) => {
    if (view.text.includes("Saved " + text + " Green"))
      return { kind: "done", evidence: "Saved " + text + " Green" }
    return {
      kind: "act",
      actions: [
        { op: "type", target: target(view, "type", "Name"), text },
        { op: "select", target: target(view, "select", "Green") },
        { op: "click", target: target(view, "click", "Save") },
      ],
    }
  },
  { ...options, cache: { ...task, value: text } },
)
assert.equal(result.actions, 3)
assert.equal(result.images, 0)
assert.equal(result.cache, "stored")
assert.equal(result.evidence, "Saved " + text + " Green")
console.log(JSON.stringify(result))
await assert.rejects(
  stale.apply({ op: "click", target: target(start, "click", "Reset") }, signal),
  /Stale AT-SPI view/,
)
const after = await driver.observe(false, signal)
assert(after.text.includes(result.evidence))
await driver.apply({ op: "click", target: target(after, "click", "Reset") }, signal)
const reset = await driver.observe(false, signal)
assert.equal(reset.text, start.text)
const value = "Berkay"
const replay = await run(
  task.template.replace("{value}", value),
  driver,
  async () => {
    throw Error("Unexpected model call")
  },
  { ...options, cache: { ...task, value } },
)
assert.equal(replay.cache, "hit")
assert.equal(replay.turns, 0)
assert.equal(replay.images, 0)
assert.equal(replay.actions, 3)
assert.equal(replay.evidence, "Saved Berkay Green")
console.log(JSON.stringify(replay))

// Exercise the MCP boundary against the same isolated GTK process and the
// cache written by the regular harness, with approvals confined to this test.
const approvals: string[] = []
const server = createDoppelServer({
  ...task,
  driver,
  share: async () => true,
  approve: async (step) => {
    approvals.push(step.op)
    return true
  },
})
const client = new Client({ name: "linux-test", version: "1" })
const [a, b] = InMemoryTransport.createLinkedPair()
await server.connect(a)
await client.connect(b)
async function tool(name: string, args: Record<string, unknown> = {}) {
  const result = CallToolResultSchema.parse(
    await client.callTool({ name, arguments: args }, undefined, { signal }),
  )
  assert(!result.isError, JSON.stringify(result.content))
  return result.structuredContent!
}
try {
  const snapshot = (await tool("doppel_observe")).snapshot
  await tool("doppel_act", {
    snapshot,
    actions: [{ op: "click", target: target(start, "click", "Reset") }],
  })
  const check = await tool("doppel_observe")
  assert.equal(check.text, start.text)
  const args = {
    snapshot: check.snapshot,
    template: task.template,
    expected: task.expected,
    value: "İzmir",
  }
  assert.equal((await tool("doppel_preview", args)).cache, "hit")
  const report = await tool("doppel_replay", args)
  assert.equal(report.cache, "hit")
  assert.equal(report.evidence, "Saved İzmir Green")
  assert.equal(report.turns, 0)
  assert.equal(report.images, 0)
  assert.deepEqual(approvals, ["click", "type", "select", "click"])
  assert.match(String((await tool("doppel_observe")).text), /Saved İzmir Green/)
  console.log("MCP + AT-SPI", JSON.stringify(report))
} finally {
  await client.close()
  await server.close()
}
