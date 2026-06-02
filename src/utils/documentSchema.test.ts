import { describe, expect, it } from "vitest"
import { parseSceneDocument } from "./documentSchema"

const v1Document = {
	id: "old-doc",
	version: 1,
	title: "Old Meeting",
	updatedAt: "2024-01-01T00:00:00.000Z",
	scenes: [
		{
			id: "c",
			kind: "concept",
			title: "The Big Idea",
			eyebrow: "Frame it",
			description: "Why it matters",
			durationMs: 14000,
			enabled: true,
			layout: "right-panel",
			cues: ["one", "two"],
			aiMoments: [],
		},
		{
			id: "m",
			kind: "media",
			title: "Gallery",
			eyebrow: "",
			description: "",
			durationMs: 8000,
			enabled: true,
			layout: "wide",
			media: [{ id: 0, url: "/image/1.png", type: "image", title: "Ref" }],
			cues: [],
			aiMoments: [],
		},
	],
	timeline: [
		{ id: "event-m", sceneId: "m", startMs: 8000, durationMs: 8000, enabled: true, trigger: "manual" },
		{ id: "event-c", sceneId: "c", startMs: 0, durationMs: 14000, enabled: true, trigger: "manual" },
	],
}

describe("parseSceneDocument — migration", () => {
	it("migrates a v1 document to v2 with mapped templates", () => {
		const doc = parseSceneDocument(v1Document)
		expect(doc).not.toBeNull()
		expect(doc!.version).toBe(2)

		const concept = doc!.scenes.find((s) => s.id === "c")!
		expect(concept.template).toBe("title")
		expect((concept.data as { headline: string }).headline).toBe("The Big Idea")

		const media = doc!.scenes.find((s) => s.id === "m")!
		expect(media.template).toBe("gallery")
		expect((media.data as { items: { url: string }[] }).items[0].url).toBe(
			"/image/1.png"
		)
	})

	it("preserves original play order from the timeline", () => {
		const doc = parseSceneDocument(v1Document)!
		// event-c started at 0, event-m at 8000 → c before m
		expect(doc.scenes.map((s) => s.id)).toEqual(["c", "m"])
	})

	it("rebuilds a gap-free timeline with one event per scene", () => {
		const doc = parseSceneDocument(v1Document)!
		expect(doc.timeline).toHaveLength(doc.scenes.length)
		expect(doc.timeline[0].startMs).toBe(0)
		expect(doc.timeline[1].startMs).toBe(doc.timeline[0].durationMs)
	})

	it("preserves a timeline event's disabled state across load", () => {
		const doc = parseSceneDocument({
			version: 2,
			scenes: [
				{ id: "a", template: "title", data: {}, enabled: true },
				{ id: "b", template: "quote", data: {}, enabled: true },
			],
			timeline: [
				{ id: "event-a", sceneId: "a", startMs: 0, durationMs: 8000, enabled: true, trigger: "manual" },
				// Scene enabled, but disabled via the timeline — must survive.
				{ id: "event-b", sceneId: "b", startMs: 8000, durationMs: 8000, enabled: false, trigger: "manual" },
			],
		})!
		expect(doc.timeline.find((e) => e.sceneId === "b")!.enabled).toBe(false)
	})
})

describe("parseSceneDocument — robustness", () => {
	it("rejects non-objects and missing scenes", () => {
		expect(parseSceneDocument(null)).toBeNull()
		expect(parseSceneDocument("nope")).toBeNull()
		expect(parseSceneDocument({})).toBeNull()
		expect(parseSceneDocument({ scenes: [] })).toBeNull()
	})

	it("drops unusable scenes but keeps the document if any survive", () => {
		const doc = parseSceneDocument({
			scenes: [
				{ nonsense: true },
				{ id: "ok", template: "quote", data: { quote: "Hi" } },
			],
		})
		expect(doc).not.toBeNull()
		expect(doc!.scenes).toHaveLength(1)
		expect(doc!.scenes[0].id).toBe("ok")
	})

	it("repairs malformed artifacts and clamps short durations", () => {
		const doc = parseSceneDocument({
			scenes: [
				{
					id: "s",
					template: "title",
					data: {},
					durationMs: 10,
					artifacts: [
						{ id: "a", kind: "weird", x: "NaN", visible: "yes" },
						{ missingId: true },
					],
				},
			],
		})!
		const scene = doc.scenes[0]
		expect(doc.timeline[0].durationMs).toBeGreaterThanOrEqual(5000)
		// one artifact had no id → dropped; the other repaired
		expect(scene.artifacts).toHaveLength(1)
		expect(scene.artifacts![0].kind).toBe("callout")
		expect(scene.artifacts![0].x).toBe(50)
	})
})
