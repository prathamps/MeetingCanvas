import { describe, expect, it } from "vitest"
import { sceneTemplateIds } from "./schema"
import {
	buildScene,
	getSceneTemplate,
	isSceneTemplateId,
	parseSceneData,
	sceneTemplateList,
	sceneTemplates,
} from "./registry"

describe("scene template registry", () => {
	it("registers exactly one template per id", () => {
		expect(sceneTemplateList).toHaveLength(sceneTemplateIds.length)
		for (const id of sceneTemplateIds) {
			expect(sceneTemplates[id]).toBeDefined()
			expect(sceneTemplates[id].id).toBe(id)
		}
	})

	it("exposes label, description, accent, Render and Editor for each template", () => {
		for (const template of sceneTemplateList) {
			expect(template.label.length).toBeGreaterThan(0)
			expect(template.description.length).toBeGreaterThan(0)
			expect(template.accent).toMatch(/^#/)
			expect(typeof template.Render).toBe("function")
			expect(typeof template.Editor).toBe("function")
		}
	})

	it("produces defaults that pass their own schema", () => {
		for (const template of sceneTemplateList) {
			expect(() => template.schema.parse(template.defaults())).not.toThrow()
		}
	})

	it("buildScene returns a valid scene with matching template data", () => {
		for (const id of sceneTemplateIds) {
			const scene = buildScene(id, `scene-${id}`)
			expect(scene.template).toBe(id)
			expect(scene.durationMs).toBeGreaterThanOrEqual(5000)
			// data round-trips through validation unchanged in shape
			expect(() => parseSceneData(scene)).not.toThrow()
		}
	})

	it("getSceneTemplate falls back to title for unknown ids", () => {
		// @ts-expect-error intentionally invalid id
		expect(getSceneTemplate("does-not-exist").id).toBe("title")
	})

	it("isSceneTemplateId guards correctly", () => {
		expect(isSceneTemplateId("gallery")).toBe(true)
		expect(isSceneTemplateId("nope")).toBe(false)
		expect(isSceneTemplateId(42)).toBe(false)
	})
})
