import { chromium } from "playwright-core"
import { existsSync } from "node:fs"
import { homedir } from "node:os"
import { join } from "node:path"
import type { Driver } from "./harness"

const cache = join(homedir(), ".cache/ms-playwright")
const executablePath =
  process.env.CHROME_PATH ||
  (existsSync(cache)
    ? Array.from(
        new Bun.Glob("chromium-*/chrome-linux*/chrome").scanSync({ cwd: cache, absolute: true }),
      )
        .sort()
        .at(-1)
    : undefined)

export async function openForm(colors = false, digits?: string) {
  const browser = await chromium.launch({ executablePath, headless: true })
  try {
    const page = await browser.newPage({ viewport: { width: 520, height: 240 } })
    await page.context().setOffline(true)
    await page.setContent(`<style>body{font:18px system-ui;padding:32px}button,input{font:inherit;padding:10px}button{color:white;background:#167343}button+button{background:#a13131}</style>
    <label>Name <input data-id="1" size="10"></label>
    <button data-id="2">${colors ? "A" : "Save"}</button>
    <button data-id="3">${colors ? "B" : "Cancel"}</button>
    <p role="status">Ready</p>
    <script>document.querySelectorAll("button").forEach(b=>b.onclick=()=>{
      document.querySelector("p").textContent=b.dataset.id==="2"?"Saved "+document.querySelector("input").value:"Cancelled"
    })</script>`)
    if (digits) {
      await page.evaluate((value) => {
        const canvas = document.createElement("canvas")
        canvas.width = 400
        canvas.height = 80
        const ctx = canvas.getContext("2d")!
        ctx.font = "bold 46px sans-serif"
        ctx.fillText(value, 90, 55)
        document.body.prepend(canvas)
      }, digits)
    }
    const driver: Driver = {
      async observe(visual) {
        const controls = await page.locator("[data-id]").evaluateAll((elements) =>
          elements.map((el) => ({
            id: Number(el.getAttribute("data-id")),
            label: el instanceof HTMLInputElement ? "Name input" : "button " + el.textContent,
            value: el instanceof HTMLInputElement ? el.value : "",
          })),
        )
        return {
          text:
            controls.map((c) => "[" + c.id + "] " + c.label + " " + c.value).join("\n") +
            "\n" +
            (await page.getByRole("status").innerText()),
          targets: new Map(controls.map((c) => [c.id, c.label])),
          image: visual
            ? { mime: "image/png", data: (await page.screenshot()).toString("base64") }
            : undefined,
        }
      },
      async apply(step, stop) {
        stop.throwIfAborted()
        if (step.op === "select") throw Error("Select unavailable in demo")
        const el = page.locator('[data-id="' + step.target + '"]')
        if (step.op === "type") await el.fill(step.text, { timeout: 1500 })
        else await el.click({ timeout: 1500 })
      },
    }

    return {
      driver,
      status: page.getByRole("status"),
      async reset() {
        await page.locator("input").fill("")
        await page.getByRole("status").evaluate((el) => {
          el.textContent = "Ready"
        })
      },
      close: () => browser.close(),
    }
  } catch (error) {
    await browser.close()
    throw error
  }
}
