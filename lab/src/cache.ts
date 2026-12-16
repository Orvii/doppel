import { createHash, randomUUID } from "node:crypto"
import { mkdir, readdir, readFile, rename, unlink, rm, writeFile } from "node:fs/promises"
import { homedir } from "node:os"
import { join } from "node:path"
import { z } from "zod"
import type { Action, View } from "./harness"

export function cacheDirectory() {
  return join(process.env.XDG_CACHE_HOME || join(homedir(), ".cache"), "orvii-doppel", "v1")
}

export function windowScope(kind: "atspi" | "cua", pid: string, windowId: string) {
  return JSON.stringify([kind, pid, windowId])
}

export type CacheTask = {
  directory: string
  scope: string
  template: string
  expected: string
  value?: string
}

const digest = z.string().regex(/^[0-9a-f]{64}$/)
const step = z.strictObject({
  op: z.enum(["click", "select", "type"]),
  target: z.int().nonnegative(),
  after: digest,
})
const recipe = z.strictObject({
  version: z.literal(1),
  key: digest,
  checksum: digest,
  steps: z.array(step).min(1).max(32),
})
type Step = z.infer<typeof step>

function hash(data: unknown) {
  return createHash("sha256").update(JSON.stringify(data)).digest("hex")
}

// Preserve row IDs and use separate strings for the parts around the variable.
// A literal placeholder in the window must not match an inserted value.
export function fingerprint(view: View, value?: string) {
  const parts = (text: string) => (value ? text.split(value) : [text])
  return hash([parts(view.text), Array.from(view.targets, ([id, label]) => [id, parts(label)])])
}

export function render(template: string, value?: string) {
  return value === undefined ? template : template.split("{value}").join(value)
}

async function readRecipe(directory: string, key: string) {
  const path = join(directory, digest.parse(key) + ".json")
  const saved = recipe.parse(JSON.parse(await readFile(path, "utf8")))
  if (saved.key !== key || saved.checksum !== hash([key, saved.steps]))
    throw Error("Invalid cached sequence")
  return saved.steps
}

export async function listRecipes(directory: string) {
  const files = await readdir(directory).catch((error) => {
    if (error.code === "ENOENT") return []
    throw error
  })
  const entries = []
  for (const file of files.sort()) {
    if (!/^[0-9a-f]{64}\.json$/.test(file)) continue
    const id = file.slice(0, -5)
    try {
      const steps = await readRecipe(directory, id)
      entries.push({ id, actions: steps.map(({ op }) => op), valid: true })
    } catch {
      entries.push({ id, valid: false })
    }
  }
  return entries
}

export async function forgetRecipe(directory: string, id: string) {
  await unlink(join(directory, digest.parse(id) + ".json"))
}

export async function beginCache(task: CacheTask, goal: string, initial: View) {
  const { directory, scope, template, expected, value } = task
  if (
    !scope.trim() ||
    !template.trim() ||
    expected.trim().length < 2 ||
    template.includes("{value}") !== (value !== undefined) ||
    (value !== undefined && (!value.trim() || value.length > 1000)) ||
    (value === undefined && expected.includes("{value}")) ||
    goal !== render(template, value)
  )
    throw Error("Invalid cache template or parameter")
  if (!expected.replaceAll("{value}", "").trim())
    throw Error("Expected result must include a status label")
  const evidence = render(expected, value)
  if (initial.text.includes(evidence))
    throw Error("Expected result is already present. No actions performed.")
  const key = hash([1, scope, template, expected, fingerprint(initial)])
  const path = join(directory, key + ".json")
  let replay: Step[] | undefined
  try {
    const steps = await readRecipe(directory, key)
    if (steps.some((s) => s.op === "type") !== (value !== undefined))
      throw Error("Invalid cached parameter")
    replay = steps
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT")
      throw Error("Unreadable cache entry. Remove " + path + " before retrying.", { cause: error })
  }

  let typed = false
  let reusable = true
  const steps: Step[] = []
  return {
    key,
    replay,
    evidence,
    action(saved: Step): Action {
      return saved.op !== "type"
        ? { op: saved.op, target: saved.target }
        : { op: "type", target: saved.target, text: value! }
    },
    observe(action: Action, view: View) {
      if (action.op === "type") {
        typed = true
        if (action.text !== value) reusable = false
      }
      const after = fingerprint(view, typed ? value : undefined)
      if (replay && replay[steps.length]?.after !== after)
        throw Error(
          "Cache replay diverged after action " +
            (steps.length + 1) +
            ". Stopped without retrying.",
        )
      steps.push({ op: action.op, target: action.target, after })
    },
    async finish(view: View) {
      if (!view.text.includes(evidence)) throw Error("Expected cache result missing")
      if (replay) return "hit" as const
      if (!reusable || typed !== (value !== undefined) || !steps.length || steps.length > 32)
        return "skipped" as const
      await mkdir(directory, { recursive: true, mode: 0o700 })
      const temp = path + "." + randomUUID() + ".tmp"
      try {
        await writeFile(
          temp,
          JSON.stringify({ version: 1, key, steps, checksum: hash([key, steps]) }),
          {
            flag: "wx",
            mode: 0o600,
          },
        )
        await rename(temp, path)
      } finally {
        await rm(temp, { force: true })
      }
      return "stored" as const
    },
  }
}

if (import.meta.main) {
  const [command, id, ...extra] = process.argv.slice(2)
  const directory = cacheDirectory()
  if (command === "list" && id === undefined)
    console.log(JSON.stringify(await listRecipes(directory), null, 2))
  else if (command === "forget" && id && !extra.length) {
    await forgetRecipe(directory, id)
    console.log("Removed " + id)
  } else throw Error("Usage: bun run cache list | bun run cache forget FULL_ID")
}
