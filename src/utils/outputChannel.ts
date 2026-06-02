import type { OutputBroadcast } from "../types/meetingCanvas"

/** BroadcastChannel name shared by the operator window and the /output window. */
export const OUTPUT_CHANNEL = "meetingcanvas-output"

/** Hash the popped-out window loads so main.tsx mounts the output surface. */
export const OUTPUT_HASH = "output"

/** The window name OBS should target with a Window Capture source. */
export const OUTPUT_WINDOW_TITLE = "MeetingCanvas — Output"

export type OutputMessage =
	| { kind: "state"; payload: OutputBroadcast }
	| { kind: "request" }

export function isOutputSurface(): boolean {
	const hash = window.location.hash.replace(/^#\/?/, "")
	const path = window.location.pathname.replace(/\/+$/, "")
	return hash === OUTPUT_HASH || path === "/output"
}

/** Open (or focus) the pop-out output window OBS will capture. */
export function openOutputWindow(): Window | null {
	const base = window.location.href.split("#")[0]
	const win = window.open(
		`${base}#${OUTPUT_HASH}`,
		"meetingcanvas-output",
		"width=1280,height=720,menubar=no,toolbar=no,location=no,status=no"
	)
	win?.focus()
	return win
}
