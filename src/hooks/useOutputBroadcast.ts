import { useEffect, useRef } from "react"
import type { OutputBroadcast } from "../types/meetingCanvas"
import { OUTPUT_CHANNEL, type OutputMessage } from "../utils/outputChannel"

/**
 * Operator side of the OBS output link. Broadcasts the active run state over a
 * BroadcastChannel so a popped-out /output window can render the same scene,
 * and replays the latest state whenever an output window joins and asks for it.
 */
export function useOutputBroadcast(state: OutputBroadcast) {
	const channelRef = useRef<BroadcastChannel | null>(null)
	const stateRef = useRef(state)
	stateRef.current = state

	useEffect(() => {
		if (typeof BroadcastChannel === "undefined") return
		const channel = new BroadcastChannel(OUTPUT_CHANNEL)
		channelRef.current = channel

		const handleMessage = (event: MessageEvent<OutputMessage>) => {
			if (event.data?.kind === "request") {
				const reply: OutputMessage = { kind: "state", payload: stateRef.current }
				channel.postMessage(reply)
			}
		}

		channel.addEventListener("message", handleMessage)
		return () => {
			channel.removeEventListener("message", handleMessage)
			channel.close()
			channelRef.current = null
		}
	}, [])

	const { scene, overlayHidden, mediaNavigation, elapsedMs, revealStep } = state
	useEffect(() => {
		if (!channelRef.current) return
		const message: OutputMessage = {
			kind: "state",
			payload: { scene, overlayHidden, mediaNavigation, elapsedMs, revealStep },
		}
		channelRef.current.postMessage(message)
	}, [scene, overlayHidden, mediaNavigation, elapsedMs, revealStep])
}
