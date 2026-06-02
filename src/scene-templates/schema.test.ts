import { describe, expect, it } from "vitest"
import { parseTemplateData, sceneDataSchemas, sceneTemplateIds } from "./schema"

describe("parseTemplateData", () => {
	it("fills defaults for an empty payload", () => {
		const data = parseTemplateData("title", {})
		expect(data.headline).toBe("Set the headline")
		expect(data.align).toBe("center")
	})

	it("keeps valid fields and strips unknown ones", () => {
		const data = parseTemplateData("title", {
			headline: "Hello",
			bogus: 123,
		}) as Record<string, unknown>
		expect(data.headline).toBe("Hello")
		expect("bogus" in data).toBe(false)
	})

	it("falls back to defaults for null / wrong-type input", () => {
		expect(parseTemplateData("title", null).headline).toBe("Set the headline")
		expect(parseTemplateData("agenda", "nope").items).toEqual([])
	})

	it("repairs a malformed enum field instead of dropping the item", () => {
		const data = parseTemplateData("timeline", {
			milestones: [{ label: "A", status: "bogus" }],
		})
		expect(data.milestones[0].label).toBe("A")
		expect(data.milestones[0].status).toBe("upcoming")
	})

	it("recovers a bad array to an empty array", () => {
		expect(parseTemplateData("gallery", { items: "not-an-array" }).items).toEqual([])
	})

	it("drops only the malformed items in an array, keeping the valid ones", () => {
		const data = parseTemplateData("gallery", {
			items: [
				{ id: 0, url: "/a.png", type: "image", title: "A" },
				{ noId: true }, // invalid: missing required id/url
				42, // invalid: not an object
				{ id: 2, url: "/c.png", type: "image", title: "C" },
			],
		})
		expect(data.items.map((i) => i.url)).toEqual(["/a.png", "/c.png"])
	})

	it("has a schema for every template id", () => {
		for (const id of sceneTemplateIds) {
			expect(sceneDataSchemas[id]).toBeDefined()
			// Every schema must produce a value from an empty object.
			expect(() => sceneDataSchemas[id].parse({})).not.toThrow()
		}
	})
})
