import { describe, expect, it } from "vitest"
import type { SceneArtifact } from "../../types/meetingCanvas"
import { revealedIds } from "./reveal"

const art = (p: Partial<SceneArtifact> & { id: string }): SceneArtifact => ({
	name: p.id,
	kind: "callout",
	x: 0,
	y: 0,
	width: 10,
	height: 10,
	opacity: 1,
	color: "#fff",
	background: "#000",
	borderRadius: 0,
	zIndex: 1,
	animation: "fade",
	visible: true,
	...p,
})

describe("revealedIds", () => {
	it("reveals everything in edit phase", () => {
		const a = [art({ id: "a", revealOn: "step", step: 9 }), art({ id: "b", delayMs: 99999 })]
		expect(revealedIds(a, 0, 0, "edit")).toEqual(new Set(["a", "b"]))
	})

	it("scene elements reveal once their delay elapses", () => {
		const a = [art({ id: "a", delayMs: 1000 })]
		expect(revealedIds(a, 999, 0, "live").has("a")).toBe(false)
		expect(revealedIds(a, 1000, 0, "live").has("a")).toBe(true)
	})

	it("step elements wait for the build step", () => {
		const a = [art({ id: "a", revealOn: "step", step: 2 })]
		expect(revealedIds(a, 999999, 1, "live").has("a")).toBe(false)
		expect(revealedIds(a, 0, 2, "live").has("a")).toBe(true)
	})

	it("'after' a step-gated dependency waits for that step, not just time", () => {
		const a = [
			art({ id: "A", revealOn: "step", step: 2 }),
			art({ id: "B", revealOn: "after", dependsOn: "A", delayMs: 100 }),
		]
		const beforeStep = revealedIds(a, 5000, 1, "live")
		expect(beforeStep.has("A")).toBe(false)
		expect(beforeStep.has("B")).toBe(false)

		const afterStep = revealedIds(a, 5000, 2, "live")
		expect(afterStep.has("A")).toBe(true)
		expect(afterStep.has("B")).toBe(true)
	})

	it("chains 'after' → 'after' with cumulative time delays", () => {
		const a = [
			art({ id: "A", delayMs: 0 }),
			art({ id: "B", revealOn: "after", dependsOn: "A", delayMs: 200 }),
			art({ id: "C", revealOn: "after", dependsOn: "B", delayMs: 200 }),
		]
		expect([...revealedIds(a, 100, 0, "live")]).toEqual(["A"])
		expect(revealedIds(a, 250, 0, "live").has("B")).toBe(true)
		expect(revealedIds(a, 250, 0, "live").has("C")).toBe(false)
		expect(revealedIds(a, 450, 0, "live").has("C")).toBe(true)
	})

	it("tolerates a dependency cycle without hanging", () => {
		const a = [
			art({ id: "A", revealOn: "after", dependsOn: "B" }),
			art({ id: "B", revealOn: "after", dependsOn: "A" }),
		]
		expect(revealedIds(a, 1000, 0, "live") instanceof Set).toBe(true)
	})
})
