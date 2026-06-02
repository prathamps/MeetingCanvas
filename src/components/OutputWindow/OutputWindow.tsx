import { useEffect, useState } from "react"
import { AnimatePresence } from "framer-motion"
import { SceneRenderer } from "../SceneRenderer/SceneRenderer"
import type { OutputBroadcast } from "../../types/meetingCanvas"
import {
	OUTPUT_CHANNEL,
	OUTPUT_WINDOW_TITLE,
	type OutputMessage,
} from "../../utils/outputChannel"
import "./OutputWindow.css"

const STAGE_W = 1920
const STAGE_H = 1080

/**
 * The chrome-free broadcast surface OBS window-captures. Renders only the active
 * scene at a fixed 1920×1080, letterbox-scaled to the window, driven entirely by
 * BroadcastChannel state from the operator window. Same Render() → WYSIWYG.
 */
export function OutputWindow() {
	const [state, setState] = useState<OutputBroadcast>({
		scene: null,
		overlayHidden: false,
		elapsedMs: 0,
		revealStep: 0,
	})
	const [scale, setScale] = useState(1)

	useEffect(() => {
		window.document.title = OUTPUT_WINDOW_TITLE
	}, [])

	useEffect(() => {
		const fit = () =>
			setScale(
				Math.min(window.innerWidth / STAGE_W, window.innerHeight / STAGE_H)
			)
		fit()
		window.addEventListener("resize", fit)
		return () => window.removeEventListener("resize", fit)
	}, [])

	useEffect(() => {
		if (typeof BroadcastChannel === "undefined") return
		const channel = new BroadcastChannel(OUTPUT_CHANNEL)
		const handleMessage = (event: MessageEvent<OutputMessage>) => {
			if (event.data?.kind === "state") {
				setState(event.data.payload)
			}
		}
		channel.addEventListener("message", handleMessage)
		// Ask the operator for the current state as soon as we join.
		const request: OutputMessage = { kind: "request" }
		channel.postMessage(request)
		return () => {
			channel.removeEventListener("message", handleMessage)
			channel.close()
		}
	}, [])

	const scene = state.overlayHidden ? null : state.scene

	return (
		<div className="output-root">
			<div
				className="output-stage"
				style={{
					width: STAGE_W,
					height: STAGE_H,
					transform: `translate(-50%, -50%) scale(${scale})`,
				}}
			>
				<AnimatePresence mode="wait">
					{scene ? (
						<SceneRenderer
							key={scene.id}
							scene={scene}
							mediaNavigation={state.mediaNavigation}
							phase="live"
							fill
							showArtifacts
							elapsedMs={state.elapsedMs}
							revealStep={state.revealStep}
						/>
					) : null}
				</AnimatePresence>
				{scene ? null : (
					<div className="output-idle">
						<span className="output-idle__mark">MC</span>
						<span className="output-idle__hint">Waiting for the operator…</span>
					</div>
				)}
			</div>
		</div>
	)
}
