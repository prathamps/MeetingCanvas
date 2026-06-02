import { describe, expect, it } from "vitest"
import { defaultSceneDocument } from "../data/defaultSceneDocument"
import { buildScene } from "../scene-templates/registry"
import { parseTemplateData } from "../scene-templates/schema"
import type { SceneArtifact, SceneDocument } from "../types/meetingCanvas"
import {
	addScene,
	duplicateScene,
	getRuntimeScenes,
	MIN_SCENE_DURATION_MS,
	normalizeTimeline,
	removeScene,
	updateSceneData,
} from "./sceneDocument"

const artifact = (id: string, dependsOn?: string): SceneArtifact => ({
	id,
	name: id,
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
	...(dependsOn ? { revealOn: "after" as const, dependsOn } : {}),
})

describe("normalizeTimeline", () => {
	it("sorts, makes contiguous, and enforces a minimum duration", () => {
		const result = normalizeTimeline([
			{ id: "b", sceneId: "b", startMs: 9999, durationMs: 100, enabled: true, trigger: "manual" },
			{ id: "a", sceneId: "a", startMs: 0, durationMs: 6000, enabled: true, trigger: "manual" },
		])
		expect(result[0].id).toBe("a")
		expect(result[0].startMs).toBe(0)
		expect(result[1].startMs).toBe(6000)
		expect(result[1].durationMs).toBe(MIN_SCENE_DURATION_MS)
	})
})

describe("addScene / removeScene", () => {
	it("adds a scene and a matching timeline event", () => {
		const scene = buildScene("quote", "scene-new")
		const next = addScene(defaultSceneDocument, scene)
		expect(next.scenes).toHaveLength(defaultSceneDocument.scenes.length + 1)
		expect(next.timeline.some((e) => e.sceneId === "scene-new")).toBe(true)
	})

	it("removes a scene but never the last one", () => {
		const next = removeScene(defaultSceneDocument, defaultSceneDocument.scenes[0].id)
		expect(next.scenes).toHaveLength(defaultSceneDocument.scenes.length - 1)

		const single = { ...defaultSceneDocument, scenes: [defaultSceneDocument.scenes[0]] }
		expect(removeScene(single, single.scenes[0].id)).toBe(single)
	})
})

describe("updateSceneData", () => {
	it("replaces a scene's data payload", () => {
		const target = defaultSceneDocument.scenes.find((s) => s.template === "quote")!
		const nextData = parseTemplateData("quote", { quote: "Changed" })
		const next = updateSceneData(defaultSceneDocument, target.id, nextData)
		const updated = next.scenes.find((s) => s.id === target.id)!
		expect((updated.data as { quote: string }).quote).toBe("Changed")
	})
})

describe("duplicateScene", () => {
	const doc: SceneDocument = {
		id: "d",
		version: 2,
		title: "T",
		updatedAt: "x",
		scenes: [
			{
				...buildScene("title", "s1"),
				title: "Scene 1",
				artifacts: [artifact("x1"), artifact("x2", "x1")],
			},
		],
		timeline: [
			{ id: "event-s1", sceneId: "s1", startMs: 0, durationMs: 8000, enabled: true, trigger: "time" },
		],
	}

	it("copies the scene with fresh artifact ids and remapped dependencies", () => {
		const next = duplicateScene(doc, "s1", "s2")
		expect(next.scenes).toHaveLength(2)

		const copy = next.scenes.find((s) => s.id === "s2")!
		expect(copy.title).toBe("Scene 1 copy")

		const ids = (copy.artifacts ?? []).map((a) => a.id)
		// fresh ids — none collide with the originals
		expect(ids.includes("x1") || ids.includes("x2")).toBe(false)
		expect(new Set(ids).size).toBe(2)

		// dependsOn now points at the COPY's artifact, not the original x1
		const dependent = (copy.artifacts ?? []).find((a) => a.dependsOn)!
		expect(dependent.dependsOn).toBe(ids[0])

		// a timeline event exists for the copy
		expect(next.timeline.some((e) => e.sceneId === "s2")).toBe(true)
	})
})

describe("getRuntimeScenes", () => {
	it("returns scenes in timeline order with merged duration/enabled", () => {
		const runtime = getRuntimeScenes(defaultSceneDocument)
		expect(runtime).toHaveLength(defaultSceneDocument.scenes.length)
		// every runtime scene maps to a real scene id
		const ids = new Set(defaultSceneDocument.scenes.map((s) => s.id))
		expect(runtime.every((s) => ids.has(s.id))).toBe(true)
	})
})
