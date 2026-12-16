import { test, expect, afterEach } from "bun:test"
import { Client } from "@modelcontextprotocol/sdk/client/index.js"
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js"
import { CallToolResultSchema } from "@modelcontextprotocol/sdk/types.js"
import { mkdtemp, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { createDoppelServer } from "../src/mcp"
import type { Action } from "../src/harness"

const cleanups: (() => Promise<void>)[] = []
afterEach(async () => {
  for (const clean of cleanups.splice(0)) await clean()
})

async function setup() {
  const directory = await mkdtemp(join(tmpdir(), "doppel-tools-"))
  const applied: Action[] = []
  const state = { status: "Ready", share: true, approve: async () => true, reads: 0 }
  const client = new Client({ name: "test", version: "1" })
  const server = createDoppelServer({
    directory,
    scope: "test",
    share: async () => state.share,
    approve: () => state.approve(),
    driver: {
      async observe(visual) {
        expect(visual).toBe(false)
        state.reads++
        return { text: state.status, targets: new Map([[1, "Save"]]) }
      },
      async apply(step) {
        applied.push(step)
        state.status = "Saved"
      },
    },
  })
  const [a, b] = InMemoryTransport.createLinkedPair()
  await server.connect(a)
  await client.connect(b)
  cleanups.push(async () => {
    await client.close()
    await server.close()
    await rm(directory, { recursive: true, force: true })
  })
  async function call(name: string, args: Record<string, unknown> = {}) {
    const result = CallToolResultSchema.parse(await client.callTool({ name, arguments: args }))
    if (result.isError) throw Error(JSON.stringify(result.content))
    return result.structuredContent!
  }
  const observe = async () => (await call("doppel_observe")).snapshot
  return { call, observe, state, applied, client }
}
const actions = [{ op: "click", target: 1 }]
const workflow = { template: "Save", expected: "Saved" }
test("desktop tools reject denied sharing, scope overrides and unapproved effects", async () => {
  const { call, observe, state, applied, client } = await setup()
  expect((await client.listTools()).tools.map((t) => t.name)).not.toContain("doppel_reset_demo")
  state.share = false
  await expect(observe()).rejects.toThrow("declined")
  expect(state.reads).toBe(0)
  state.share = true
  const snapshot = await observe()
  await expect(call("doppel_act", { snapshot, actions, pid: 5 })).rejects.toThrow()
  state.approve = async () => false
  await expect(call("doppel_act", { snapshot, actions })).rejects.toThrow("Cancelled")
  await expect(call("doppel_act", { snapshot, actions })).rejects.toThrow("Invalid snapshot")
  expect(applied).toHaveLength(0)
})
test("stale observations, unrelated type values and concurrent operations fail closed", async () => {
  const { call, observe, state, applied } = await setup()
  const snapshot = await observe()
  state.status = "Modified"
  await expect(call("doppel_act", { snapshot, actions })).rejects.toThrow("Stale snapshot")
  const fresh = await observe()
  await expect(
    call("doppel_record", {
      ...workflow,
      snapshot: fresh,
      actions: [{ op: "type", target: 1, text: "other" }],
    }),
  ).rejects.toThrow("type actions")
  const started = Promise.withResolvers<void>()
  const resume = Promise.withResolvers<boolean>()
  state.approve = () => {
    started.resolve()
    return resume.promise
  }
  const pending = call("doppel_act", { snapshot: fresh, actions })
  await started.promise
  await expect(observe()).rejects.toThrow("busy")
  state.status = "Changed during approval"
  resume.resolve(true)
  await expect(pending).rejects.toThrow("Window changed")
  expect(applied).toHaveLength(0)
})
test("a preview has no side effects and a recording never silently replays", async () => {
  const { call, observe, state, applied } = await setup()
  const first = { ...workflow, snapshot: await observe(), actions }
  expect(await call("doppel_record", first)).toMatchObject({ cache: "stored", turns: 0 })
  state.status = "Ready"
  const second = { ...workflow, snapshot: await observe() }
  expect(await call("doppel_preview", second)).toMatchObject({ cache: "hit", steps: actions })
  await expect(call("doppel_record", { ...second, actions })).rejects.toThrow("already recorded")
  expect(applied).toHaveLength(1)
  expect(await call("doppel_replay", { ...workflow, snapshot: await observe() })).toMatchObject({
    cache: "hit",
    evidence: "Saved",
  })
  expect(applied).toHaveLength(2)
})
