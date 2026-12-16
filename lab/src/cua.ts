import { CallToolResultSchema } from "@modelcontextprotocol/sdk/types.js"
import { Client } from "@modelcontextprotocol/sdk/client/index.js"
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js"
import { z } from "zod"
import type { Driver } from "./harness"

const windowState = z.object({
  snapshot_id: z.string().regex(/^[\w-]+$/),
  elements: z
    .array(
      z.object({
        element_token: z.string().nullish(),
        role: z.string(),
        label: z.string().nullish(),
        value: z.unknown().optional(),
        enabled: z.boolean().optional(),
        selected: z.boolean().optional(),
      }),
    )
    .max(250),
})

export function cuaWindow(client: Client, pid: number, window_id: number): Driver {
  const scope = z
    .strictObject({ pid: z.int().positive(), window_id: z.int().positive() })
    .parse({ pid, window_id })
  let tokens = new Map<number, string>()
  async function call(name: string, args: Record<string, unknown>, signal: AbortSignal) {
    signal.throwIfAborted()
    const result = CallToolResultSchema.parse(
      await client.callTool({ name, arguments: { ...args, ...scope } }, undefined, {
        signal,
        timeout: 8000,
      }),
    )
    if (result.isError || result.structuredContent?.ok === false || result.structuredContent?.error)
      throw Error("Cua rejected " + name)
    return result
  }
  return {
    async observe(visual, signal) {
      tokens.clear()
      const result = await call(
        "get_window_state",
        {
          tree_format: "elements",
          include_screenshot: visual,
          include_accessibility_tree: true,
          max_elements: 250,
        },
        signal,
      )
      const { snapshot_id, elements } = windowState.parse(result.structuredContent)
      const targets = new Map<number, string>()
      const lines = elements.map(({ element_token, enabled, ...info }) => {
        const label = JSON.stringify(info)
        if (!element_token || enabled === false) return label
        const index = Number(element_token.split(":")[1])
        if (
          !Number.isSafeInteger(index) ||
          index < 0 ||
          element_token !== snapshot_id + ":" + index ||
          targets.has(index)
        )
          throw Error("Invalid Cua token")
        targets.set(index, label)
        tokens.set(index, element_token)
        return "[" + index + "] " + label
      })
      const text = lines.join("\n")
      if (text.length > 24000) throw Error("Window too large")
      const frame = visual ? result.content.find((item) => item.type === "image") : undefined
      if (
        frame &&
        (!["image/png", "image/jpeg"].includes(frame.mimeType) || frame.data.length > 8_000_000)
      )
        throw Error("Unsupported frame")
      return { text, targets, image: frame && { mime: frame.mimeType, data: frame.data } }
    },
    async apply(action, signal) {
      if (action.op === "select") throw Error("Select requires the Linux AT-SPI driver")
      const element_token = tokens.get(action.target)
      tokens.clear()
      if (!element_token) throw Error("Missing fresh token")
      const params = { element_token, delivery_mode: "background" }
      if (action.op === "click") await call("click", params, signal)
      else await call("type_text", { ...params, text: action.text }, signal)
    },
  }
}

export async function connectCua(signal: AbortSignal) {
  const command = Bun.which("cua-driver")
  if (!command) throw Error("cua-driver not found on PATH")
  const client = new Client({ name: "doppel-lab", version: "0.1.0" })
  const transport = new StdioClientTransport({ command, args: ["mcp"] })
  try {
    await client.connect(transport, { signal, timeout: 8000 })
    return client
  } catch (error) {
    await transport.close()
    throw error
  }
}
