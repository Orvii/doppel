// Renders frames of the generated SVGs with headless Chromium for visual QA.
// Usage: bun scripts/generate-animations/render.ts [--out DIR] [--times 0,25,50,75,95] [name ...]
// Frames are captured by pausing every CSS animation at a given fraction of its duration.
import { chromium } from "playwright-core"
import { existsSync } from "node:fs"
import { mkdir, readFile } from "node:fs/promises"
import { homedir, tmpdir } from "node:os"
import { join } from "node:path"
import { assets } from "./registry"

const args = process.argv.slice(2)
const flag = (name: string) => {
  const i = args.indexOf(name)
  if (i < 0) return undefined
  const v = args[i + 1]
  args.splice(i, 2)
  return v
}
const outDir = flag("--out") ?? join(tmpdir(), "doppel-frames")
const times = (flag("--times") ?? "0,25,50,75,95").split(",").map(Number)
const absolute = flag("--seconds")?.split(",").map(Number)
const root = join(import.meta.dir, "../..")
const cache = join(homedir(), ".cache/ms-playwright")
const executablePath =
  process.env.CHROME_PATH ||
  (existsSync(cache)
    ? Array.from(new Bun.Glob("chromium-*/chrome-linux*/chrome").scanSync({ cwd: cache, absolute: true })).sort().at(-1)
    : undefined)

await mkdir(outDir, { recursive: true })
const browser = await chromium.launch({ executablePath, headless: true })
try {
  for (const path of Object.keys(assets)) {
    const name = path.split("/").pop()!.replace(".svg", "")
    if (args.length && !args.includes(name)) continue
    const svg = await readFile(join(root, path), "utf8")
    const [, w, h] = svg.match(/viewBox="0 0 (\d+) (\d+)"/)!.map(Number) as unknown as [string, number, number]
    const dur = Number(svg.match(/animation:k\w+ ([\d.]+)s/)?.[1] ?? 1)
    const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 })
    await page.setContent(`<!doctype html><style>html,body{margin:0;background:#08090B}</style>${svg}`)
    await page.evaluate(() => document.fonts.ready)
    const shots: string[] = []
    const list = absolute ?? times.map((p) => (p / 100) * dur)
    for (const t of list) {
      await page.evaluate((ms) => {
        for (const a of document.getAnimations()) {
          a.pause()
          a.currentTime = ms
        }
      }, t * 1000)
      const file = join(outDir, `${name}-${t.toFixed(2).padStart(6, "0")}s.png`)
      await page.screenshot({ path: file })
      shots.push(file)
    }
    // contact sheet
    const sheet = await browser.newPage({ viewport: { width: 1600, height: 400 } })
    const imgs = await Promise.all(shots.map(async (f) => "data:image/png;base64," + (await readFile(f)).toString("base64")))
    const cols = 2
    await sheet.setContent(
      `<!doctype html><body style="margin:0;background:#222;font:12px monospace;color:#ccc;display:grid;grid-template-columns:repeat(${cols},1fr);gap:6px;padding:6px">${imgs
        .map((src, i) => `<figure style="margin:0"><img src="${src}" style="width:100%;display:block"><figcaption>${name} t=${list[i].toFixed(2)}s</figcaption></figure>`)
        .join("")}</body>`,
    )
    const sheetFile = join(outDir, `${name}-sheet.png`)
    await sheet.screenshot({ path: sheetFile, fullPage: true })
    await sheet.close()
    await page.close()
    console.log(sheetFile)
  }
} finally {
  await browser.close()
}
