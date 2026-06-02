import { afterEach, describe, expect, it } from "vitest"
import { cleanup, render } from "@testing-library/react"
import App from "./App"
import { OutputWindow } from "./components/OutputWindow/OutputWindow"

afterEach(cleanup)

describe("app integration smoke", () => {
	it("mounts the operator app and shows the live stage", () => {
		const { container } = render(<App />)
		expect(container.querySelector(".app-shell")).not.toBeNull()
		// A scene template renders its hero into the stage.
		expect(container.querySelector(".scene-layer")).not.toBeNull()
	})

	it("mounts the chrome-free output window", () => {
		const { container } = render(<OutputWindow />)
		expect(container.querySelector(".output-root")).not.toBeNull()
	})
})
