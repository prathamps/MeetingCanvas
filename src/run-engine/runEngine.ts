import type { SceneTriggerType } from "../types/meetingCanvas"

/**
 * The run engine: an explicit, pure state machine for meeting playback.
 *
 *   idle ⇄ running ⇄ paused
 *
 * It is the single source of truth for activeIndex, elapsedMs, status and the
 * autoAdvance master toggle. All transitions go through `runReducer`, so the
 * fragile render-effect auto-advance and the drifting setInterval clock are gone,
 * and per-event `trigger` values actually drive transitions instead of being
 * decorative: a "time" scene auto-advances on its duration, a "manual" scene
 * holds until the operator advances it, and "gesture"/"ai" advance on a TRIGGER.
 * Auto-advancing past the last scene wraps back to the first (a "manual" trigger
 * on the closing scene is how an operator makes the run hold/stop).
 */

export type RunStatus = "idle" | "running" | "paused"

/** Minimal per-scene info the engine needs (derived from doc scenes + timeline). */
export type RunScene = {
	id: string
	durationMs: number
	trigger: SceneTriggerType
}

export type RunState = {
	status: RunStatus
	activeIndex: number
	elapsedMs: number
	autoAdvance: boolean
	scenes: RunScene[]
	/** Manual "build step" within the active scene (click-to-reveal). */
	revealStep: number
}

/** Trigger kinds that can auto-advance a scene (everything except "manual"). */
export type AutoTriggerKind = Exclude<SceneTriggerType, "manual">

export type RunAction =
	| { type: "SET_SCENES"; scenes: RunScene[] }
	| { type: "PLAY" }
	| { type: "PAUSE" }
	| { type: "TOGGLE_PAUSE" }
	| { type: "SET_AUTO_ADVANCE"; value: boolean }
	| { type: "NEXT" }
	| { type: "PREV" }
	| { type: "GOTO"; index: number }
	| { type: "GOTO_ID"; sceneId: string }
	| { type: "TICK"; deltaMs: number }
	| { type: "TRIGGER"; kind: AutoTriggerKind }
	| { type: "REVEAL_NEXT" }
	| { type: "REVEAL_PREV" }
	| { type: "REVEAL_RESET" }
	| { type: "RESET" }

export function createRunState(
	scenes: RunScene[],
	autoAdvance: boolean
): RunState {
	return {
		status: scenes.length ? "running" : "idle",
		activeIndex: 0,
		elapsedMs: 0,
		autoAdvance,
		scenes,
		revealStep: 0,
	}
}

const clampIndex = (index: number, length: number): number =>
	length ? Math.max(0, Math.min(index, length - 1)) : 0

const activeScene = (state: RunState): RunScene | undefined =>
	state.scenes[state.activeIndex]

/** Manual nav revives an idle run to running, but never overrides a pause. */
const navStatus = (status: RunStatus): RunStatus =>
	status === "paused" ? "paused" : "running"

/** Auto-advance one step, wrapping back to the first scene past the last. */
const advance = (state: RunState): RunState => {
	if (!state.scenes.length) return state
	return {
		...state,
		activeIndex: (state.activeIndex + 1) % state.scenes.length,
		elapsedMs: 0,
		revealStep: 0,
		status: "running",
	}
}

export function runReducer(state: RunState, action: RunAction): RunState {
	switch (action.type) {
		case "SET_SCENES": {
			const scenes = action.scenes
			if (!scenes.length) {
				return {
					...state,
					scenes,
					activeIndex: 0,
					elapsedMs: 0,
					revealStep: 0,
					status: "idle",
				}
			}
			const prevId = state.scenes[state.activeIndex]?.id
			const foundIndex = prevId
				? scenes.findIndex((s) => s.id === prevId)
				: -1
			const revived = state.status === "idle" ? "running" : state.status
			if (foundIndex >= 0) {
				// Same active scene survives an edit — keep elapsed time.
				return { ...state, scenes, activeIndex: foundIndex, status: revived }
			}
			// Active scene was removed/reordered away — clamp and restart its clock.
			return {
				...state,
				scenes,
				activeIndex: clampIndex(state.activeIndex, scenes.length),
				elapsedMs: 0,
				revealStep: 0,
				status: revived,
			}
		}

		case "PLAY":
			return state.scenes.length ? { ...state, status: "running" } : state

		case "PAUSE":
			return state.status === "running" ? { ...state, status: "paused" } : state

		case "TOGGLE_PAUSE":
			if (!state.scenes.length) return state
			return {
				...state,
				status: state.status === "running" ? "paused" : "running",
			}

		case "SET_AUTO_ADVANCE":
			return { ...state, autoAdvance: action.value }

		case "NEXT": {
			if (!state.scenes.length) return state
			return {
				...state,
				activeIndex: (state.activeIndex + 1) % state.scenes.length,
				elapsedMs: 0,
				revealStep: 0,
				status: navStatus(state.status),
			}
		}

		case "PREV": {
			if (!state.scenes.length) return state
			return {
				...state,
				activeIndex:
					(state.activeIndex - 1 + state.scenes.length) % state.scenes.length,
				elapsedMs: 0,
				revealStep: 0,
				status: navStatus(state.status),
			}
		}

		case "GOTO": {
			if (!state.scenes.length) return state
			return {
				...state,
				activeIndex: clampIndex(action.index, state.scenes.length),
				elapsedMs: 0,
				revealStep: 0,
				status: navStatus(state.status),
			}
		}

		case "GOTO_ID": {
			const index = state.scenes.findIndex((s) => s.id === action.sceneId)
			if (index < 0) return state
			return {
				...state,
				activeIndex: index,
				elapsedMs: 0,
				revealStep: 0,
				status: navStatus(state.status),
			}
		}

		case "TICK": {
			if (state.status !== "running") return state
			const elapsedMs = state.elapsedMs + Math.max(0, action.deltaMs)
			const meta = activeScene(state)
			if (
				meta &&
				state.autoAdvance &&
				meta.trigger === "time" &&
				elapsedMs >= meta.durationMs
			) {
				return advance(state)
			}
			return { ...state, elapsedMs }
		}

		case "TRIGGER": {
			if (state.status !== "running") return state
			const meta = activeScene(state)
			return meta && meta.trigger === action.kind ? advance(state) : state
		}

		case "REVEAL_NEXT":
			return { ...state, revealStep: state.revealStep + 1 }

		case "REVEAL_PREV":
			return { ...state, revealStep: Math.max(0, state.revealStep - 1) }

		case "REVEAL_RESET":
			return { ...state, revealStep: 0 }

		case "RESET":
			return {
				...state,
				activeIndex: 0,
				elapsedMs: 0,
				revealStep: 0,
				status: state.scenes.length ? "running" : "idle",
			}

		default:
			return state
	}
}
