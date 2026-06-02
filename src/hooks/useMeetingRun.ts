import {
	Dispatch,
	SetStateAction,
	useCallback,
	useEffect,
	useMemo,
	useReducer,
	useRef,
	useState,
} from "react"
import { defaultSceneDocument } from "../data/defaultSceneDocument"
import { routeAiMoment } from "../utils/aiMomentRouter"
import {
	addScene as addSceneToDoc,
	duplicateScene as duplicateSceneInDoc,
	getRuntimeScenes,
	removeScene as removeSceneFromDoc,
	updateScene,
	updateTimelineEvent,
} from "../utils/sceneDocument"
import { parseSceneDocument } from "../utils/documentSchema"
import { uid } from "../utils/ids"
import { buildScene } from "../scene-templates/registry"
import { parseTemplateData } from "../scene-templates/schema"
import {
	createRunState,
	runReducer,
	type RunScene,
} from "../run-engine/runEngine"
import { useRunClock } from "../run-engine/useRunClock"
import {
	readBooleanStorage,
	writeBooleanStorage,
	writeStorage,
} from "../utils/storage"
import {
	GestureEvent,
	MeetingScene,
	MediaNavigationSignal,
	SceneDocument,
	SceneTemplateId,
	WorkspaceMode,
} from "../types/meetingCanvas"
import { useDocumentHistory } from "./useDocumentHistory"

/** Derive the engine's lightweight scene list (id + duration + trigger). */
const toRunScenes = (
	enabledScenes: MeetingScene[],
	document: SceneDocument
): RunScene[] =>
	enabledScenes.map((scene) => {
		const event = document.timeline.find((e) => e.sceneId === scene.id)
		return {
			id: scene.id,
			durationMs: scene.durationMs,
			trigger: event?.trigger ?? "manual",
		}
	})

const DOCUMENT_STORAGE_KEY = "meetingcanvas.document.v1"
const LEGACY_SCRIPT_STORAGE_KEY = "meetingcanvas.script.v1"
const VIEWER_STORAGE_KEY = "meetingcanvas.viewerMode.v1"
const AUTO_ADVANCE_STORAGE_KEY = "meetingcanvas.autoAdvance.v1"

const loadDocument = (): SceneDocument => {
	// Stored documents are untrusted: validate + migrate (v1 → v2) before use.
	const stored = window.localStorage.getItem(DOCUMENT_STORAGE_KEY)
	if (stored) {
		try {
			const parsed = parseSceneDocument(JSON.parse(stored))
			if (parsed) return parsed
		} catch {
			/* fall through to legacy / default */
		}
	}

	// Very old format: a bare array of scenes under a legacy key.
	const legacy = window.localStorage.getItem(LEGACY_SCRIPT_STORAGE_KEY)
	if (legacy) {
		try {
			const migrated = parseSceneDocument({ scenes: JSON.parse(legacy) })
			if (migrated) return migrated
		} catch {
			/* ignore */
		}
	}

	return defaultSceneDocument
}

export function useMeetingRun() {
	const initialDocument = useMemo(loadDocument, [])
	const {
		document: sceneDocument,
		setDocument: setSceneDocument,
		undo,
		redo,
		resetHistory,
	} = useDocumentHistory(initialDocument)

	const [workspaceMode, setWorkspaceMode] = useState<WorkspaceMode>("live")
	const [gestureEnabled, setGestureEnabled] = useState(false)
	const [overlayHidden, setOverlayHidden] = useState(false)
	const [mediaNavigation, setMediaNavigation] =
		useState<MediaNavigationSignal>()
	const [viewerMode, setViewerMode] = useState(() =>
		readBooleanStorage(VIEWER_STORAGE_KEY)
	)
	const [simulatedPrompt, setSimulatedPrompt] = useState("")
	const [lastAiMoment, setLastAiMoment] = useState("No simulated AI moment yet")
	const [saveStatus, setSaveStatus] = useState<"saved" | "saving">("saved")
	const saveTimerRef = useRef<number>()

	const scenes = useMemo(() => getRuntimeScenes(sceneDocument), [sceneDocument])
	const enabledScenes = useMemo(
		() => scenes.filter((scene) => scene.enabled),
		[scenes]
	)

	// --- Run engine: one state machine, one clock ---------------------------
	const [run, dispatch] = useReducer(runReducer, undefined, () =>
		createRunState(
			toRunScenes(getRuntimeScenes(initialDocument).filter((s) => s.enabled), initialDocument),
			readBooleanStorage(AUTO_ADVANCE_STORAGE_KEY)
		)
	)

	const runScenes = useMemo(
		() => toRunScenes(enabledScenes, sceneDocument),
		[enabledScenes, sceneDocument]
	)
	useEffect(() => {
		dispatch({ type: "SET_SCENES", scenes: runScenes })
	}, [runScenes])

	const tick = useCallback((deltaMs: number) => {
		dispatch({ type: "TICK", deltaMs })
	}, [])
	useRunClock(run.status === "running", tick)

	const activeIndex = run.activeIndex
	const elapsedMs = run.elapsedMs
	const paused = run.status === "paused"
	const autoAdvance = run.autoAdvance
	const revealStep = run.revealStep

	const activeScene = enabledScenes[activeIndex] ?? enabledScenes[0]
	const nextScene = enabledScenes[(activeIndex + 1) % enabledScenes.length]

	// Active scene's trigger (from the engine), kept in a ref for handleGesture.
	const activeTriggerRef = useRef(run.scenes[activeIndex]?.trigger ?? "manual")
	activeTriggerRef.current = run.scenes[activeIndex]?.trigger ?? "manual"
	const totalRunTime = useMemo(
		() => enabledScenes.reduce((total, scene) => total + scene.durationMs, 0),
		[enabledScenes]
	)
	const completedRunTime = useMemo(
		() =>
			enabledScenes
				.slice(0, activeIndex)
				.reduce((total, scene) => total + scene.durationMs, 0),
		[activeIndex, enabledScenes]
	)
	const sceneProgress = activeScene
		? Math.min(elapsedMs / activeScene.durationMs, 1)
		: 0
	const runProgress = totalRunTime
		? Math.min((completedRunTime + elapsedMs) / totalRunTime, 1)
		: 0
	const remainingMs = activeScene
		? Math.max(activeScene.durationMs - elapsedMs, 0)
		: 0

	useEffect(() => {
		setSaveStatus("saving")
		writeStorage(DOCUMENT_STORAGE_KEY, sceneDocument)
		clearTimeout(saveTimerRef.current)
		saveTimerRef.current = window.setTimeout(() => setSaveStatus("saved"), 400)
	}, [sceneDocument])
	useEffect(() => writeBooleanStorage(VIEWER_STORAGE_KEY, viewerMode), [viewerMode])
	useEffect(
		() => writeBooleanStorage(AUTO_ADVANCE_STORAGE_KEY, autoAdvance),
		[autoAdvance]
	)

	const goNext = useCallback(() => {
		setOverlayHidden(false)
		dispatch({ type: "NEXT" })
	}, [])

	const goPrevious = useCallback(() => {
		setOverlayHidden(false)
		dispatch({ type: "PREV" })
	}, [])

	const goToScene = useCallback((sceneId: string) => {
		setOverlayHidden(false)
		dispatch({ type: "GOTO_ID", sceneId })
	}, [])

	const setActiveIndex = useCallback((index: number) => {
		dispatch({ type: "GOTO", index })
	}, [])

	// Build-step reveal (click-to-reveal elements within the active scene).
	const revealNext = useCallback(() => dispatch({ type: "REVEAL_NEXT" }), [])
	const revealPrev = useCallback(() => dispatch({ type: "REVEAL_PREV" }), [])

	// Preserve the old SetStateAction<boolean> signatures, backed by the engine.
	const pausedRef = useRef(paused)
	pausedRef.current = paused
	const setPaused: Dispatch<SetStateAction<boolean>> = useCallback((action) => {
		const value =
			typeof action === "function" ? action(pausedRef.current) : action
		dispatch({ type: value ? "PAUSE" : "PLAY" })
	}, [])

	const autoAdvanceRef = useRef(autoAdvance)
	autoAdvanceRef.current = autoAdvance
	const setAutoAdvance: Dispatch<SetStateAction<boolean>> = useCallback(
		(action) => {
			const value =
				typeof action === "function" ? action(autoAdvanceRef.current) : action
			dispatch({ type: "SET_AUTO_ADVANCE", value })
		},
		[]
	)

	const handleGesture = useCallback(
		(event: GestureEvent) => {
			if (event.type === "pinch") {
				dispatch({ type: "TOGGLE_PAUSE" })
				return
			}

			if (event.type === "openPalm") {
				setOverlayHidden(false)
				return
			}

			if (event.type === "point") {
				setOverlayHidden(true)
				return
			}

			if (event.type === "swipeRight" || event.type === "swipeLeft") {
				const direction = event.type === "swipeRight" ? "next" : "previous"
				if (activeScene?.template === "gallery") {
					setMediaNavigation({ direction, nonce: event.timestamp })
					return
				}

				// A "gesture"-triggered scene advances through the engine's trigger
				// system; everything else uses manual navigation.
				if (direction === "next" && activeTriggerRef.current === "gesture") {
					setOverlayHidden(false)
					dispatch({ type: "TRIGGER", kind: "gesture" })
					return
				}

				direction === "next" ? goNext() : goPrevious()
			}
		},
		[activeScene?.template, goNext, goPrevious]
	)

	const updateDocument = (updater: (document: SceneDocument) => SceneDocument) => {
		setSceneDocument((current) => updater(current))
	}

	const toggleScene = (sceneId: string) => {
		updateDocument((current) => {
			const event = current.timeline.find((item) => item.sceneId === sceneId)
			if (!event) {
				return current
			}

			return updateTimelineEvent(current, event.id, {
				enabled: !event.enabled,
			})
		})
	}

	const updateDuration = (sceneId: string, durationMs: number) => {
		updateDocument((current) => {
			const event = current.timeline.find((item) => item.sceneId === sceneId)
			if (!event) {
				return current
			}

			return updateTimelineEvent(current, event.id, { durationMs })
		})
	}

	const selectScene = (sceneId: string) => {
		dispatch({ type: "GOTO_ID", sceneId })
	}

	const jumpToTimelineEvent = (eventId: string) => {
		const event = sceneDocument.timeline.find((item) => item.id === eventId)
		if (event) {
			selectScene(event.sceneId)
		}
	}

	const resetScript = () => {
		resetHistory(defaultSceneDocument)
		dispatch({ type: "RESET" })
		setAutoAdvance(false)
		setLastAiMoment("Script reset to the default meeting flow")
	}

	const simulateAiMoment = (prompt: string) => {
		const result = routeAiMoment(prompt, enabledScenes)
		setLastAiMoment(result.message)
		if (result.scene) {
			goToScene(result.scene.id)
		}
	}

	const addNewScene = (template: SceneTemplateId) => {
		const id = uid(`scene-${template}`)
		updateDocument((current) => addSceneToDoc(current, buildScene(template, id)))
	}

	const removeExistingScene = (sceneId: string) => {
		updateDocument((current) => removeSceneFromDoc(current, sceneId))
	}

	const duplicateScene = (sceneId: string) => {
		updateDocument((current) =>
			duplicateSceneInDoc(current, sceneId, uid("scene-copy"))
		)
	}

	// Media lives in the gallery template's data; these are no-ops elsewhere.
	const addMedia = (sceneId: string, url: string) => {
		updateDocument((current) =>
			updateScene(current, sceneId, (scene) => {
				if (scene.template !== "gallery") return scene
				const data = parseTemplateData("gallery", scene.data)
				const nextId =
					data.items.reduce((max, item) => Math.max(max, item.id), 0) + 1
				const type = /\.(mp4|webm|mov)/i.test(url) ? "video" : "image"
				return {
					...scene,
					data: {
						...data,
						items: [
							...data.items,
							{ id: nextId, url, type, title: `Media ${data.items.length + 1}` },
						],
					},
				}
			})
		)
	}

	const removeMedia = (sceneId: string, mediaId: number) => {
		updateDocument((current) =>
			updateScene(current, sceneId, (scene) => {
				if (scene.template !== "gallery") return scene
				const data = parseTemplateData("gallery", scene.data)
				return {
					...scene,
					data: {
						...data,
						items: data.items.filter((item) => item.id !== mediaId),
					},
				}
			})
		)
	}

	return {
		activeIndex,
		activeScene,
		addMedia,
		addNewScene,
		autoAdvance,
		completedRunTime,
		duplicateScene,
		elapsedMs,
		enabledScenes,
		gestureEnabled,
		goNext,
		goPrevious,
		handleGesture,
		jumpToTimelineEvent,
		lastAiMoment,
		mediaNavigation,
		nextScene,
		overlayHidden,
		paused,
		redo,
		remainingMs,
		removeExistingScene,
		removeMedia,
		resetScript,
		revealNext,
		revealPrev,
		revealStep,
		runProgress,
		saveStatus,
		sceneDocument,
		sceneProgress,
		scenes,
		selectScene,
		setActiveIndex,
		setAutoAdvance,
		setGestureEnabled,
		setOverlayHidden,
		setPaused,
		setSceneDocument,
		setSimulatedPrompt,
		setViewerMode,
		setWorkspaceMode,
		simulateAiMoment,
		simulatedPrompt,
		toggleScene,
		totalRunTime,
		undo,
		updateDocument,
		updateDuration,
		viewerMode,
		workspaceMode,
	}
}
