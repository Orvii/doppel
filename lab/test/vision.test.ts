import { test, expect } from "bun:test"
import { apiBase, createReader, visionOptions } from "../src/vision"

test("no silent escalation from off or OCR to a remote vision API", async () => {
  expect(visionOptions([])).toEqual({ mode: "off" })
  expect(visionOptions(["--ocr"])).toEqual({ mode: "ocr" })
  expect(() => visionOptions(["--vision", "--ocr"])).toThrow()
  expect(() => apiBase("http://untrusted.example")).toThrow()
  expect(() => apiBase("https://user:secret@example.org")).toThrow()
  const reader = createReader({ mode: "off" })
  await expect(
    reader.read({ mime: "image/png", data: "aQ==" }, new AbortController().signal),
  ).rejects.toThrow("disabled")
})

test("a helper error fails closed and never tries another endpoint", async () => {
  const server = Bun.serve({
    hostname: "127.0.0.1",
    port: 0,
    fetch() {
      return new Response("error", { status: 503 })
    },
  })
  try {
    const reader = createReader({ mode: "helper", model: "eyes", endpoint: server.url.href })
    await expect(
      reader.read({ mime: "image/png", data: "aQ==" }, new AbortController().signal),
    ).rejects.toThrow("503")
  } finally {
    server.stop(true)
  }
})

for (const mode of ["--ocr", "--vision-helper"]) {
  test(
    "Chromium and SDK send only text to the planner with " + mode,
    async () => {
      const requests: { path: string; key: string | null; body: any }[] = []
      let value = ""
      let turn = 0
      const server = Bun.serve({
        hostname: "127.0.0.1",
        port: 0,
        async fetch(req) {
          const path = new URL(req.url).pathname
          const body = await req.json()
          requests.push({ path, key: req.headers.get("authorization"), body })
          if (path === "/vision/chat/completions")
            return Response.json({
              choices: [{ message: { content: "Button A has a green background." } }],
            })
          const prompt = body.messages.at(-1).content
          const view = JSON.parse(prompt.slice(prompt.lastIndexOf("\n") + 1))
          if (turn === 1)
            value =
              mode === "--ocr"
                ? view.ocr?.match(/\b\d{6}\b/)?.[0]
                : view.description?.includes("Button A")
                  ? "Orvii"
                  : ""
          const decision =
            turn === 0
              ? { kind: "look" }
              : turn === 1
                ? {
                    kind: "act",
                    actions: [
                      { op: "type", target: 1, text: value },
                      { op: "click", target: 2 },
                    ],
                  }
                : { kind: "done", evidence: "Saved " + value }
          turn++
          const stream =
            [{ role: "assistant", content: JSON.stringify(decision) }, {}]
              .map(
                (delta, i) =>
                  "data: " +
                  JSON.stringify({
                    id: "fixture-" + turn,
                    model: "planner",
                    created: 1234,
                    object: "chat.completion.chunk",
                    choices: [{ index: 0, delta, finish_reason: i ? "stop" : null }],
                  }) +
                  "\n\n",
              )
              .join("") + "data: [DONE]\n\n"
          return new Response(stream, { headers: { "content-type": "text/event-stream" } })
        },
      })
      try {
        const child = Bun.spawn([process.execPath, "src/demo.ts", "--model", mode], {
          env: {
            ...process.env,
            DOPPEL_API_KEY: "text-only",
            DOPPEL_BASE_URL: server.url.href + "main",
            DOPPEL_MODEL: "planner",
            DOPPEL_VISION_API_KEY: "eyes-only",
            DOPPEL_VISION_BASE_URL: server.url.href + "vision",
            DOPPEL_VISION_MODEL: "eyes",
          },
          stdout: "pipe",
          stderr: "pipe",
          timeout: 25000,
        })
        const [status, out, err] = await Promise.all([
          child.exited,
          new Response(child.stdout).text(),
          new Response(child.stderr).text(),
        ])
        expect(status, err).toBe(0)
        expect(out).toContain("Saved " + value)
        const main = requests.filter((r) => r.path === "/main/chat/completions")
        const helper = requests.filter((r) => r.path === "/vision/chat/completions")
        expect(main).toHaveLength(3)
        expect(helper).toHaveLength(mode === "--ocr" ? 0 : 1)
        for (const req of main) {
          expect(req.key).toBe("Bearer text-only")
          expect(
            req.body.messages.every((m: { content: unknown }) => typeof m.content === "string"),
          ).toBe(true)
          expect(JSON.stringify(req.body)).not.toContain("data:image/")
        }
        if (mode === "--ocr") expect(value).toMatch(/^\d{6}$/)
        else {
          expect(helper[0].key).toBe("Bearer eyes-only")
          expect(helper[0].body.model).toBe("eyes")
          expect(helper[0].body.messages[0].content[1].image_url.url).toStartWith(
            "data:image/png;base64,",
          )
          expect(JSON.stringify(helper[0].body)).not.toContain("Enter Orvii")
        }
      } finally {
        server.stop(true)
      }
    },
    30000,
  )
}
