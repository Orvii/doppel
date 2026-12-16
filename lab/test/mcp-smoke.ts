import assert from "node:assert/strict"
import { mkdtemp, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { Client } from "@modelcontextprotocol/sdk/client/index.js"
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js"
import { CallToolResultSchema } from "@modelcontextprotocol/sdk/types.js"

const directory = await mkdtemp(join(tmpdir(), "doppel-mcp-"))
const client = new Client({ name: "doppel-smoke", version: "1" })
const transport = new StdioClientTransport({
  command: process.execPath,
  args: [join(import.meta.dir, "../src/mcp.ts"), "--demo"],
  env: {
    XDG_CACHE_HOME: directory,
    ...(process.env.CHROME_PATH && { CHROME_PATH: process.env.CHROME_PATH }),
  },
})
async function call(name: string, args: Record<string, unknown> = {}, failure?: RegExp) {
  const result = CallToolResultSchema.parse(await client.callTool({ name, arguments: args }))
  if (failure) {
    assert(result.isError)
    assert.match(JSON.stringify(result.content), failure)
    return {}
  }
  assert(!result.isError, JSON.stringify(result.content))
  assert(result.structuredContent)
  return result.structuredContent
}
try {
  await client.connect(transport, { timeout: 15000 })
  console.log("MCP stdio ·", (await client.listTools()).tools.map((t) => t.name).join(", "))
  const start = await call("doppel_observe")
  const first = {
    snapshot: start.snapshot,
    template: "Save {value}",
    expected: "Saved {value}",
    value: "Orvii",
  }
  const actions = [
    { op: "type", target: 1, text: first.value },
    { op: "click", target: 2 },
  ]
  assert.equal((await call("doppel_preview", first)).cache, "miss")
  await call("doppel_replay", first, /Cache miss/)
  const ready = await call("doppel_observe")
  assert.equal(ready.text, start.text)
  const recorded = await call("doppel_record", { ...first, snapshot: ready.snapshot, actions })
  assert.equal(recorded.cache, "stored")
  assert.equal(recorded.evidence, "Saved Orvii")
  console.log("Record", recorded)
  await call("doppel_reset_demo")
  const second = { ...first, snapshot: (await call("doppel_observe")).snapshot, value: "Berkay" }
  const preview = await call("doppel_preview", second)
  assert.deepEqual(preview.steps, [
    { op: "type", target: 1 },
    { op: "click", target: 2 },
  ])
  const replayed = await call("doppel_replay", second)
  assert.equal(replayed.cacheId, recorded.cacheId)
  assert.equal(replayed.cache, "hit")
  assert.equal(replayed.evidence, "Saved Berkay")
  assert.equal(replayed.turns, 0)
  assert.equal(replayed.images, 0)
  console.log("Replay", replayed)
  await call("doppel_replay", second, /Invalid snapshot/)
  assert.match(String((await call("doppel_observe")).text), /\nSaved Berkay$/)
} finally {
  await client.close()
  await rm(directory, { recursive: true, force: true })
}
