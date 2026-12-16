// Validates the generated SVG assets. Usage: bun scripts/validate-svgs.ts [--frames DIR]
// Static checks: XML, root attributes, accessibility, forbidden content, internal references, size.
// Browser checks (headless Chromium via playwright-core): <img> rendering at README and
// mobile widths, loop seams, and visible text leaving the canvas at sampled times.
import { chromium } from "playwright-core"
import { existsSync } from "node:fs"
import { mkdir, readFile, readdir } from "node:fs/promises"
import { homedir } from "node:os"
import { join, relative } from "node:path"

const root = join(import.meta.dir, "..")
const args = process.argv.slice(2)
const framesDir = args.includes("--frames") ? args[args.indexOf("--frames") + 1] : undefined
const dirs = ["assets/animations", "assets/brand"]
const files: string[] = []
for (const d of dirs) for (const f of (await readdir(join(root, d))).sort()) if (f.endsWith(".svg")) files.push(join(root, d, f))

let errors = 0
let warnings = 0
const fail = (file: string, msg: string) => (errors++, console.log(`  ✗ ${relative(root, file)}: ${msg}`))
const warn = (file: string, msg: string) => (warnings++, console.log(`  ! ${relative(root, file)}: ${msg}`))

const forbidden: [RegExp, string][] = [
  [/<script/i, "script element"],
  [/<foreignObject/i, "foreignObject"],
  [/<(video|audio|canvas|iframe|embed|object)\b/i, "embedded media or HTML"],
  [/<image\b/i, "raster image element"],
  [/\s(xlink:)?href="(?!#)/i, "external href"],
  [/url\((?!#)/i, "external url()"],
  [/@import/i, "@import"],
  [/@font-face/i, "@font-face"],
  [/\son[a-z]+=/i, "event handler attribute"],
  [/javascript:/i, "javascript: URL"],
  [/base64|data:/i, "embedded data URI"],
]

console.log("Static checks")
const docs: { file: string; svg: string; w: number; h: number; dur: number }[] = []
for (const file of files) {
  const svg = await readFile(file, "utf8")
  const size = svg.length
  for (const [re, what] of forbidden) if (re.test(svg)) fail(file, `forbidden: ${what}`)
  const vb = svg.match(/<svg[^>]*viewBox="0 0 ([\d.]+) ([\d.]+)"/)
  if (!vb) fail(file, "missing viewBox")
  const w = Number(vb?.[1])
  const h = Number(vb?.[2])
  const ww = Number(svg.match(/<svg[^>]*\swidth="([\d.]+)"/)?.[1])
  const hh = Number(svg.match(/<svg[^>]*\sheight="([\d.]+)"/)?.[1])
  if (ww !== w || hh !== h) fail(file, `width/height ${ww}×${hh} do not match viewBox ${w}×${h}`)
  if (!/xmlns="http:\/\/www\.w3\.org\/2000\/svg"/.test(svg)) fail(file, "missing SVG namespace")
  if (!/<title[^>]*>[^<]+<\/title>/.test(svg)) fail(file, "missing <title>")
  if (!/role="img"/.test(svg)) fail(file, 'missing role="img"')
  const animated = /@keyframes/.test(svg)
  if (animated && !/<desc[^>]*>[^<]{20,}<\/desc>/.test(svg)) fail(file, "animated asset without a meaningful <desc>")
  if (animated && !/prefers-reduced-motion/.test(svg)) fail(file, "no prefers-reduced-motion rule")
  const ids = [...svg.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1])
  const dup = ids.filter((id, i) => ids.indexOf(id) !== i)
  if (dup.length) fail(file, `duplicate ids: ${[...new Set(dup)].join(", ")}`)
  const refs = [...svg.matchAll(/url\(#([^)]+)\)|href="#([^"]+)"|aria-labelledby="([^"]+)"/g)].flatMap((m) => (m[3] ? m[3].split(/\s+/) : [m[1] ?? m[2]]))
  for (const r of new Set(refs)) if (!ids.includes(r)) fail(file, `unresolved reference #${r}`)
  const unused = ids.filter((id) => !refs.includes(id))
  if (unused.length) warn(file, `unused ids: ${unused.join(", ")}`)
  if (size > 150 * 1024) warn(file, `large file: ${(size / 1024).toFixed(1)} KB`)
  const dur = Number(svg.match(/animation:k\w+ ([\d.]+)s/)?.[1] ?? 0)
  const durs = new Set([...svg.matchAll(/animation:k\w+ ([\d.]+)s/g)].map((m) => m[1]))
  if (durs.size > 1) fail(file, `mixed animation durations: ${[...durs].join(", ")}`)
  docs.push({ file, svg, w, h, dur })
  console.log(`  ✓ ${relative(root, file).padEnd(40)} ${(size / 1024).toFixed(1).padStart(6)} KB${dur ? `  ${dur}s loop` : "  static"}`)
}

console.log("Browser checks")
const cache = join(homedir(), ".cache/ms-playwright")
const executablePath =
  process.env.CHROME_PATH ||
  (existsSync(cache) ? Array.from(new Bun.Glob("chromium-*/chrome-linux*/chrome").scanSync({ cwd: cache, absolute: true })).sort().at(-1) : undefined)
const browser = await chromium.launch({ executablePath, headless: true })
// Serve the repository over HTTP so <img> loads SVGs with image/svg+xml, as GitHub does.
const server = Bun.serve({
  port: 0,
  async fetch(req) {
    const { pathname, searchParams } = new URL(req.url)
    if (pathname === "/img")
      return new Response(
        `<!doctype html><body style="margin:20px;background:#0d1117"><img id="i" src="/${searchParams.get("src")}" style="width:${searchParams.get("w")}px;display:block"></body>`,
        { headers: { "content-type": "text/html" } },
      )
    const path = join(root, decodeURIComponent(pathname))
    if (!path.startsWith(join(root, "assets")) || !existsSync(path)) return new Response("not found", { status: 404 })
    return new Response(Bun.file(path), { headers: { "content-type": "image/svg+xml" } })
  },
})
if (framesDir) await mkdir(framesDir, { recursive: true })
try {
  for (const { file, svg, w, h, dur } of docs) {
    const name = relative(root, file)
    // 1. XML well-formedness
    const page = await browser.newPage({ viewport: { width: Math.max(w, 400), height: Math.max(h, 200) } })
    const parseError = await page.evaluate((src) => {
      const d = new DOMParser().parseFromString(src, "image/svg+xml")
      return d.querySelector("parsererror")?.textContent ?? null
    }, svg)
    if (parseError) {
      fail(file, "XML parse error: " + parseError.slice(0, 160))
      await page.close()
      continue
    }
    // 2. <img> rendering at README and mobile widths
    for (const width of [830, 375]) {
      await page.setViewportSize({ width: width + 40, height: Math.ceil((width * h) / w) + 40 })
      await page.goto(`http://localhost:${server.port}/img?w=${width}&src=${encodeURIComponent(name)}`)
      const ok = await page.evaluate(async () => {
        const img = document.getElementById("i") as HTMLImageElement
        if (!img.complete) await new Promise((r) => ((img.onload = r), (img.onerror = r)))
        return img.naturalWidth > 0
      })
      if (!ok) fail(file, `failed to load in <img> at ${width}px`)
      if (framesDir) await page.screenshot({ path: join(framesDir, name.replace(/[/.]/g, "_") + `-img-${width}.png`) })
    }
    // 3. Inline checks with paused timelines
    if (dur) {
      await page.setViewportSize({ width: w, height: h })
      await page.setContent(`<!doctype html><style>html,body{margin:0;background:#08090B}</style>${svg}`)
      const seek = (t: number) =>
        page.evaluate((ms) => {
          for (const a of document.getAnimations()) {
            a.pause()
            a.currentTime = ms
          }
        }, t * 1000)
      await seek(0)
      const a = await page.screenshot()
      await seek(dur - 0.001)
      const b = await page.screenshot()
      const diff = await page.evaluate(
        async ([x, y]) => {
          const load = (src: string) => new Promise<HTMLImageElement>((r) => { const i = new Image(); i.onload = () => r(i); i.src = src })
          const [ia, ib] = await Promise.all([load(x), load(y)])
          const c = document.createElement("canvas")
          c.width = ia.width
          c.height = ia.height
          const g = c.getContext("2d")!
          g.drawImage(ia, 0, 0)
          const da = g.getImageData(0, 0, c.width, c.height).data
          g.drawImage(ib, 0, 0)
          const db = g.getImageData(0, 0, c.width, c.height).data
          let n = 0
          for (let i = 0; i < da.length; i += 4) if (Math.abs(da[i] - db[i]) + Math.abs(da[i + 1] - db[i + 1]) + Math.abs(da[i + 2] - db[i + 2]) > 48) n++
          return n / (da.length / 4)
        },
        ["data:image/png;base64," + a.toString("base64"), "data:image/png;base64," + b.toString("base64")],
      )
      if (diff > 0.002) fail(file, `loop seam differs in ${(diff * 100).toFixed(2)}% of pixels`)
      // visible text leaving the canvas
      for (const p of [0, 0.25, 0.5, 0.75, 0.95]) {
        await seek(p * dur)
        const out = await page.evaluate(() => {
          const svg = document.querySelector("svg")!
          const box = svg.getBoundingClientRect()
          const bad: string[] = []
          for (const t of svg.querySelectorAll("text")) {
            let o = 1
            for (let el: Element | null = t; el && el !== svg; el = el.parentElement) o *= Number(getComputedStyle(el).opacity)
            if (o < 0.05) continue
            const r = t.getBoundingClientRect()
            if (r.width === 0) continue
            if (r.left < box.left - 1 || r.right > box.right + 1 || r.top < box.top - 1 || r.bottom > box.bottom + 1) bad.push(t.textContent!.slice(0, 40))
          }
          return bad
        })
        for (const t of out) fail(file, `text outside canvas at ${Math.round(p * 100)}%: "${t}"`)
      }
    }
    // 4. Reduced motion: no running animations, static poster frame instead
    if (dur) {
      const still = await browser.newPage({ viewport: { width: w, height: h }, reducedMotion: "reduce" })
      await still.setContent(`<!doctype html>${svg}`)
      const running = await still.evaluate(() => document.getAnimations().length)
      if (running) fail(file, `${running} animations still run with prefers-reduced-motion: reduce`)
      if (framesDir) await still.screenshot({ path: join(framesDir, name.replace(/[/.]/g, "_") + "-reduced.png") })
      await still.close()
    }
    await page.close()
    console.log(`  ✓ ${name}`)
  }
} finally {
  await browser.close()
  server.stop(true)
}
console.log(`\n${errors} error(s), ${warnings} warning(s)`)
if (errors) process.exit(1)
