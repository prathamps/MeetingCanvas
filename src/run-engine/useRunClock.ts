import { useEffect, useRef } from "react"

const MAX_FRAME_DELTA_MS = 250 // ignore huge jumps after tab-backgrounding
const TICK_BATCH_MS = 200 // coalesce frames → ~5 dispatches/sec, not 60

/**
 * A requestAnimationFrame clock that emits batched elapsed-time deltas while
 * `running`. It pauses automatically when the tab is hidden (rAF stops) and
 * resets its baseline on return so a backgrounded tab never produces a single
 * giant delta. Coalescing to ~200ms keeps re-renders cheap.
 */
export function useRunClock(running: boolean, onTick: (deltaMs: number) => void) {
	const onTickRef = useRef(onTick)
	onTickRef.current = onTick

	useEffect(() => {
		if (!running) return
		if (typeof requestAnimationFrame === "undefined") return

		let frame = 0
		let last = performance.now()
		let accumulated = 0

		const loop = (now: number) => {
			const delta = Math.min(now - last, MAX_FRAME_DELTA_MS)
			last = now
			if (delta > 0) accumulated += delta
			if (accumulated >= TICK_BATCH_MS) {
				onTickRef.current(accumulated)
				accumulated = 0
			}
			frame = requestAnimationFrame(loop)
		}

		const resetBaseline = () => {
			last = performance.now()
		}

		document.addEventListener("visibilitychange", resetBaseline)
		frame = requestAnimationFrame(loop)

		return () => {
			cancelAnimationFrame(frame)
			document.removeEventListener("visibilitychange", resetBaseline)
		}
	}, [running])
}
