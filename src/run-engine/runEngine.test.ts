import { describe, expect, it } from "vitest"
import { createRunState, runReducer, type RunScene, type RunState } from "./runEngine"

const scene = (id: string, durationMs = 10000, trigger: RunScene["trigger"] = "time"): RunScene => ({
	id,
	durationMs,
	trigger,
})

const threeScenes = [scene("a"), scene("b"), scene("c")]

const base = (overrides: Partial<RunState> = {}): RunState => ({
	...createRunState(threeScenes, true),
	...overrides,
})

describe("createRunState", () => {
	it("is idle with no scenes, running with scenes", () => {
		expect(createRunState([], false).status).toBe("idle")
		expect(createRunState(threeScenes, false).status).toBe("running")
	})
})

describe("navigation", () => {
	it("NEXT advances and wraps, resetting elapsed", () => {
		let s = base({ activeIndex: 0, elapsedMs: 5000 })
		s = runReducer(s, { type: "NEXT" })
		expect(s.activeIndex).toBe(1)
		expect(s.elapsedMs).toBe(0)
		s = runReducer(base({ activeIndex: 2 }), { type: "NEXT" })
		expect(s.activeIndex).toBe(0)
	})

	it("PREV wraps backwards", () => {
		expect(runReducer(base({ activeIndex: 0 }), { type: "PREV" }).activeIndex).toBe(2)
	})

	it("GOTO clamps out-of-range and GOTO_ID resolves by id", () => {
		expect(runReducer(base(), { type: "GOTO", index: 99 }).activeIndex).toBe(2)
		expect(runReducer(base(), { type: "GOTO_ID", sceneId: "c" }).activeIndex).toBe(2)
		expect(runReducer(base(), { type: "GOTO_ID", sceneId: "nope" }).activeIndex).toBe(0)
	})

	it("manual nav keeps a paused run paused but revives an idle run", () => {
		expect(runReducer(base({ status: "paused" }), { type: "NEXT" }).status).toBe("paused")
		expect(runReducer(base({ status: "idle", activeIndex: 0 }), { type: "NEXT" }).status).toBe("running")
	})
})

describe("clock + auto-advance", () => {
	it("TICK accumulates elapsed while running and is ignored when paused", () => {
		expect(runReducer(base({ elapsedMs: 0 }), { type: "TICK", deltaMs: 300 }).elapsedMs).toBe(300)
		expect(runReducer(base({ status: "paused", elapsedMs: 100 }), { type: "TICK", deltaMs: 300 }).elapsedMs).toBe(100)
	})

	it("auto-advances a time-triggered scene once its duration elapses", () => {
		const s = runReducer(base({ activeIndex: 0, elapsedMs: 9900 }), { type: "TICK", deltaMs: 200 })
		expect(s.activeIndex).toBe(1)
		expect(s.elapsedMs).toBe(0)
	})

	it("does NOT auto-advance a manual-triggered scene", () => {
		const manual = base({ scenes: [scene("a", 10000, "manual"), scene("b")], activeIndex: 0, elapsedMs: 50000 })
		const s = runReducer(manual, { type: "TICK", deltaMs: 200 })
		expect(s.activeIndex).toBe(0)
	})

	it("does NOT auto-advance when the master autoAdvance toggle is off", () => {
		const s = runReducer(base({ autoAdvance: false, elapsedMs: 50000 }), { type: "TICK", deltaMs: 200 })
		expect(s.activeIndex).toBe(0)
	})

	it("wraps to the first scene when the last time-triggered scene auto-advances", () => {
		const s = runReducer(base({ activeIndex: 2, elapsedMs: 9900 }), { type: "TICK", deltaMs: 200 })
		expect(s.status).toBe("running")
		expect(s.activeIndex).toBe(0)
		expect(s.elapsedMs).toBe(0)
	})

	it("a manual trigger on a scene makes it hold (never auto-advances)", () => {
		const lastManual = base({
			scenes: [scene("a"), scene("b"), scene("c", 10000, "manual")],
			activeIndex: 2,
			elapsedMs: 999999,
		})
		expect(runReducer(lastManual, { type: "TICK", deltaMs: 200 }).activeIndex).toBe(2)
	})
})

describe("explicit triggers", () => {
	it("TRIGGER advances only when the active scene's trigger matches", () => {
		const gestureScene = base({ scenes: [scene("a", 10000, "gesture"), scene("b")], activeIndex: 0, revealStep: 4 })
		const advanced = runReducer(gestureScene, { type: "TRIGGER", kind: "gesture" })
		expect(advanced.activeIndex).toBe(1)
		expect(advanced.revealStep).toBe(0)
		// a time-triggered scene ignores a gesture trigger
		expect(runReducer(base({ activeIndex: 0 }), { type: "TRIGGER", kind: "gesture" }).activeIndex).toBe(0)
	})

	it("TRIGGER is ignored when not running", () => {
		const paused = base({ scenes: [scene("a", 10000, "ai")], activeIndex: 0, status: "paused" })
		expect(runReducer(paused, { type: "TRIGGER", kind: "ai" }).status).toBe("paused")
	})
})

describe("pause + scenes sync", () => {
	it("TOGGLE_PAUSE flips running and paused", () => {
		const paused = runReducer(base(), { type: "TOGGLE_PAUSE" })
		expect(paused.status).toBe("paused")
		expect(runReducer(paused, { type: "TOGGLE_PAUSE" }).status).toBe("running")
	})

	it("SET_SCENES preserves the active scene by id and its elapsed time", () => {
		const s = runReducer(base({ activeIndex: 1, elapsedMs: 4000 }), {
			type: "SET_SCENES",
			scenes: [scene("a"), scene("b", 20000), scene("c")],
		})
		expect(s.activeIndex).toBe(1)
		expect(s.elapsedMs).toBe(4000)
	})

	it("SET_SCENES clamps and resets elapsed when the active scene is removed", () => {
		const s = runReducer(base({ activeIndex: 2, elapsedMs: 4000 }), {
			type: "SET_SCENES",
			scenes: [scene("a"), scene("b")],
		})
		expect(s.activeIndex).toBe(1)
		expect(s.elapsedMs).toBe(0)
	})

	it("SET_SCENES to empty goes idle and resets the build step", () => {
		const s = runReducer(base({ revealStep: 5 }), { type: "SET_SCENES", scenes: [] })
		expect(s.status).toBe("idle")
		expect(s.revealStep).toBe(0)
	})

	it("SET_SCENES keeps the build step when the active scene survives", () => {
		const s = runReducer(base({ activeIndex: 1, revealStep: 3 }), {
			type: "SET_SCENES",
			scenes: [scene("a"), scene("b", 20000), scene("c")],
		})
		expect(s.revealStep).toBe(3)
	})
})

describe("build-step reveal", () => {
	it("REVEAL_NEXT increments and REVEAL_PREV clamps at 0", () => {
		let s = runReducer(base(), { type: "REVEAL_NEXT" })
		s = runReducer(s, { type: "REVEAL_NEXT" })
		expect(s.revealStep).toBe(2)
		s = runReducer(s, { type: "REVEAL_PREV" })
		expect(s.revealStep).toBe(1)
		s = runReducer(runReducer(s, { type: "REVEAL_PREV" }), { type: "REVEAL_PREV" })
		expect(s.revealStep).toBe(0)
	})

	it("REVEAL_RESET zeroes the step", () => {
		expect(runReducer(base({ revealStep: 5 }), { type: "REVEAL_RESET" }).revealStep).toBe(0)
	})

	it("scene navigation and auto-advance reset the build step", () => {
		expect(runReducer(base({ revealStep: 3 }), { type: "NEXT" }).revealStep).toBe(0)
		expect(runReducer(base({ revealStep: 3 }), { type: "GOTO", index: 1 }).revealStep).toBe(0)
		// time auto-advance also resets it
		const advanced = runReducer(base({ activeIndex: 0, elapsedMs: 9900, revealStep: 4 }), { type: "TICK", deltaMs: 200 })
		expect(advanced.revealStep).toBe(0)
	})
})
