import { test, expect } from "bun:test"
import { Client } from "@modelcontextprotocol/sdk/client/index.js"
import { Server } from "@modelcontextprotocol/sdk/server/index.js"
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js"
import { CallToolRequestSchema } from "@modelcontextprotocol/sdk/types.js"
import { cuaWindow } from "../src/cua"

test("MCP roundtrip pins the window and only uses the latest element token", async () => {
  const calls: unknown[] = []
  let i = 0
  const client = new Client({ name: "test", version: "1" })
  const server = new Server({ name: "fake-cua", version: "1" }, { capabilities: { tools: {} } })
  server.setRequestHandler(CallToolRequestSchema, async ({ params }) => {
    calls.push(params)
    if (params.name !== "get_window_state") return { content: [{ type: "text", text: "ok" }] }
    const id = "s" + ++i
    return {
      content: [],
      structuredContent: {
        snapshot_id: id,
        elements: [{ element_token: id + ":3", role: "button", label: "OK" }],
      },
    }
  })
  const [a, b] = InMemoryTransport.createLinkedPair()
  await server.connect(a)
  await client.connect(b)
  try {
    const driver = cuaWindow(client, 55, 100)
    const signal = AbortSignal.timeout(3000)
    await driver.observe(false, signal)
    await driver.observe(false, signal)
    await driver.apply({ op: "click", target: 3 }, signal)
    await expect(driver.apply({ op: "click", target: 3 }, signal)).rejects.toThrow("fresh token")
    expect(calls[0]).toMatchObject({
      name: "get_window_state",
      arguments: { pid: 55, window_id: 100, include_screenshot: false },
    })
    expect(calls[2]).toMatchObject({
      name: "click",
      arguments: { pid: 55, window_id: 100, delivery_mode: "background", element_token: "s2:3" },
    })
  } finally {
    await client.close()
    await server.close()
  }
})
