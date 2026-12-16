// Generates every Doppel SVG asset. Usage: bun scripts/generate-animations/index.ts [name ...]
import { mkdir, writeFile } from "node:fs/promises"
import { dirname, join } from "node:path"
import { assets } from "./registry"

const root = join(import.meta.dir, "../..")
const only = process.argv.slice(2)
let count = 0
for (const [path, build] of Object.entries(assets)) {
  const name = path.split("/").pop()!.replace(".svg", "")
  if (only.length && !only.includes(name)) continue
  const svg = build()
  const file = join(root, path)
  await mkdir(dirname(file), { recursive: true })
  await writeFile(file, svg)
  count++
  console.log(`${path.padEnd(38)} ${(svg.length / 1024).toFixed(1).padStart(6)} KB`)
}
if (!count) throw Error("No asset matched " + only.join(", "))
