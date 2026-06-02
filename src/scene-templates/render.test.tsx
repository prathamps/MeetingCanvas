import { afterEach, describe, expect, it } from "vitest"
import { cleanup, render } from "@testing-library/react"
import { buildScene, sceneTemplateList } from "./registry"

afterEach(cleanup)

describe("template Render + Editor smoke tests", () => {
	for (const template of sceneTemplateList) {
		it(`renders the ${template.id} hero from default data`, () => {
			const scene = buildScene(template.id, `s-${template.id}`)
			const Render = template.Render
			const { container } = render(
				<Render value={scene.data} scene={scene} phase="edit" />
			)
			expect(container.firstChild).not.toBeNull()
		})

		it(`renders the ${template.id} editor from default data`, () => {
			const scene = buildScene(template.id, `s-${template.id}`)
			const Editor = template.Editor
			const { container } = render(
				<Editor value={scene.data} onChange={() => undefined} />
			)
			expect(container.firstChild).not.toBeNull()
		})
	}
})
