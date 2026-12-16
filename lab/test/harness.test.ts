import { expect, test } from "bun:test"
import { run, type Driver, type Action } from "../src/harness"
const type = { op: "type", target: 1, text: "Orvii" }
const save = { op: "click", target: 2 }
const act = { kind: "act", actions: [type, save] }
const done = { kind: "done", evidence: "Saved Orvii" }
function setup() {
  const controller = new AbortController()
  const options = { signal: controller.signal, vision: false, approve: async () => true }
  const actions: Action[] = []
  const targets = new Map([
    [1, "Name"],
    [2, "Save"],
  ])
  const driver: Driver = {
    async observe(visual) {
      return {
        targets: new Map(targets),
        text: actions.length === 2 ? "Saved Orvii" : "Ready",
        image: visual ? { data: "aQ==", mime: "image/png" } : undefined,
      }
    },
    async apply(step) {
      actions.push(step)
    },
  }
  return { driver, controller, options, actions, targets }
}
test("one batch and a text readback", async () => {
  const { driver, options, actions } = setup()
  const report = await run("save", driver, async () => (actions.length ? done : act), options)
  expect(report).toMatchObject({ turns: 2, actions: 2, images: 0 })
})
test("only capture on request", async () => {
  const { driver, options, actions } = setup()
  const report = await run(
    "save",
    driver,
    async (_, view) => (actions.length ? done : view.image ? act : { kind: "look" }),
    { ...options, vision: true },
  )
  expect(report.images).toBe(1)
})
test("stop after the first action", async () => {
  const { driver, options, actions, controller } = setup()
  driver.apply = async (step) => {
    actions.push(step)
    controller.abort()
  }
  await expect(run("save", driver, async () => act, options)).rejects.toThrow()
  expect(actions).toHaveLength(1)
})
test("do not click a replaced button", async () => {
  const { driver, options, targets, actions } = setup()
  driver.apply = async (step) => {
    actions.push(step)
    targets.set(2, "Delete")
  }
  await expect(run("save", driver, async () => act, options)).rejects.toThrow("Target changed")
  expect(actions).toHaveLength(1)
})
test("recheck after user approval", async () => {
  const { driver, options, targets, actions } = setup()
  options.approve = async () => {
    targets.set(1, "Address")
    return true
  }
  await expect(run("save", driver, async () => act, options)).rejects.toThrow("Window changed")
  expect(actions).toHaveLength(0)
})
test("refuse unknown and repeated targets, extra fields, unsupported actions, fake success, disallowed screenshots", async () => {
  const { driver, options, actions } = setup()
  for (const request of [
    { ...act, actions: [type, { ...save, target: 55 }] },
    { ...act, actions: [type, type] },
    { ...act, pid: 99 },
    { ...act, actions: [{ op: "shell" }] },
    done,
    { kind: "look" },
  ])
    await expect(run("save", driver, async () => request, options)).rejects.toThrow()
  expect(actions).toHaveLength(0)
})
test("limit excessive turns", async () => {
  const { driver, options } = setup()
  await expect(run("save", driver, async () => act, { ...options, turns: 1 })).rejects.toThrow(
    "Turn limit",
  )
})
