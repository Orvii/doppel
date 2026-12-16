import { afterEach, beforeEach, test, expect } from "bun:test"
import { mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { run, type Driver, type Planner, type Action } from "../src/harness"
import { render, listRecipes, forgetRecipe } from "../src/cache"

let directory: string
beforeEach(async () => {
  directory = await mkdtemp(join(tmpdir(), "doppel-cache-test-"))
})
afterEach(async () => {
  await rm(directory, { recursive: true, force: true })
})

const noModel: Planner = async () => {
  throw Error("Planner called")
}
function form(value = "Orvii") {
  let field = ""
  const actions: Action[] = []
  const state = { status: "Ready", button: "Save" }
  const driver: Driver = {
    async observe() {
      return {
        text: "Name " + field + "\n" + state.button + "\n" + state.status,
        targets: new Map([
          [1, "Name " + field],
          [2, state.button],
        ]),
      }
    },
    async apply(action) {
      actions.push(action)
      if (action.op === "type") field = action.text
      else state.status = "Saved " + field
    },
  }
  const plan: Planner = async () =>
    actions.length
      ? { kind: "done", evidence: state.status }
      : {
          kind: "act",
          actions: [
            { op: "type", target: 1, text: value },
            { op: "click", target: 2 },
          ],
        }
  const cache = {
    scope: "form-1",
    directory,
    template: "Save {value}",
    expected: "Saved {value}",
    value,
  }
  const options = {
    signal: new AbortController().signal,
    approve: async () => true,
    vision: false,
    cache,
  }
  const execute = (planner = plan) =>
    run(render(cache.template, cache.value), driver, planner, options)
  return { actions, state, options, driver, execute }
}

test("persist only action templates and digests, then reuse with a new value", async () => {
  expect((await form().execute()).cache).toBe("stored")
  const [name] = await readdir(directory)
  const raw = await readFile(join(directory, name), "utf8")
  for (const secret of ["Orvii", "Ready", "Name", "Saved", "form-1"])
    expect(raw).not.toContain(secret)
  const second = form("Berkay")
  const result = await second.execute(noModel)
  expect(result).toMatchObject({
    cache: "hit",
    turns: 0,
    modelMs: 0,
    actions: 2,
    evidence: "Saved Berkay",
  })
  expect(second.state.status).toBe("Saved Berkay")
})
test("scope, prompt, success criterion and initial view are part of the key", async () => {
  await form().execute()
  for (const key of ["scope", "template", "expected", "button"] as const) {
    const next = form()
    if (key === "button") next.state.button = "Delete"
    else next.options.cache[key] += " updated"
    await expect(next.execute(noModel)).rejects.toThrow("Planner called")
    expect(next.actions).toHaveLength(0)
  }
})
test("halt before another effect when an intermediate result changes", async () => {
  await form().execute()
  const replay = form("Berkay")
  const apply = replay.driver.apply
  replay.driver.apply = async (step, signal) => {
    await apply(step, signal)
    replay.state.button = "Delete"
  }
  await expect(replay.execute(noModel)).rejects.toThrow("diverged")
  expect(replay.actions).toHaveLength(1)
})
test("replay respects denial and cancellation", async () => {
  await form().execute()
  const denied = form()
  denied.options.approve = async () => false
  await expect(denied.execute(noModel)).rejects.toThrow("Cancelled")
  expect(denied.actions).toHaveLength(0)
  const stopped = form()
  const controller = new AbortController()
  stopped.options.signal = controller.signal
  stopped.options.approve = async () => {
    controller.abort()
    return true
  }
  await expect(stopped.execute(noModel)).rejects.toThrow()
  expect(stopped.actions).toHaveLength(0)
})
test("no cache write on failed verification, vision or unbound input", async () => {
  const failed = form()
  failed.options.cache.expected = "Confirmed {value}"
  await expect(failed.execute()).rejects.toThrow("Expected cache result missing")
  const visual = form()
  visual.options.vision = true
  await expect(visual.execute()).rejects.toThrow("text-only")
  const other = form()
  other.options.cache.value = "Berkay"
  other.options.cache.expected = "Saved"
  expect((await other.execute()).cache).toBe("skipped")
  expect(await readdir(directory)).toHaveLength(0)
})
test("reject damaged entries before any action", async () => {
  await form().execute()
  const [file] = await readdir(directory)
  const path = join(directory, file)
  const parsed = JSON.parse(await readFile(path, "utf8"))
  parsed.steps[0].target = 2
  await writeFile(path, JSON.stringify(parsed))
  const replay = form()
  await expect(replay.execute(noModel)).rejects.toThrow("Unreadable cache entry")
  expect(replay.actions).toHaveLength(0)
})
test("inspect and forget a single recipe by full ID without exposing its inputs", async () => {
  const { cacheId } = await form().execute()
  const bad = "a".repeat(64)
  await writeFile(join(directory, bad + ".json"), "not JSON")
  await writeFile(join(directory, "notes.json"), "unrelated")
  const items = await listRecipes(directory)
  expect(items).toHaveLength(2)
  expect(items).toContainEqual({ id: cacheId!, valid: true, actions: ["type", "click"] })
  expect(items).toContainEqual({ id: bad, valid: false })
  await expect(forgetRecipe(directory, "../notes")).rejects.toThrow()
  await forgetRecipe(directory, cacheId!)
  expect(await listRecipes(directory)).toEqual([{ id: bad, valid: false }])
  expect(await readFile(join(directory, "notes.json"), "utf8")).toBe("unrelated")
  const next = form()
  await expect(run("Save Orvii", next.driver, { kind: "replay" }, next.options)).rejects.toThrow(
    "Cache miss",
  )
  expect(next.actions).toHaveLength(0)
})
