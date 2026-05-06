import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { defaultSceneDocument } from "../data/defaultSceneDocument"
import { routeAiMoment } from "../utils/aiMomentRouter"
import {
	getRuntimeScenes,
	migrateScenesToDocument,
	updateTimelineEvent,
} from "../utils/sceneDocument"
import {
	readBooleanStorage,
	readStorage,
	writeBooleanStorage,
	writeStorage,
} from "../utils/storage"
import {
	GestureEvent,
	MediaNavigationSignal,
	MeetingScene,
	SceneDocument,
	WorkspaceMode,
} from "../types/meetingCanvas"

const DOCUMENT_STORAGE_KEY = "meetingcanvas.document.v1"
const LEGACY_SCRIPT_STORAGE_KEY = "meetingcanvas.script.v1"
const VIEWER_STORAGE_KEY = "meetingcanvas.viewerMode.v1"
const AUTO_ADVANCE_STORAGE_KEY = "meetingcanvas.autoAdvance.v1"

const isSceneDocument = (value: SceneDocument) =>
	Array.isArray(value.scenes) &&
	Array.isArray(value.timeline) &&
	value.scenes.length > 0 &&
	value.timeline.length > 0

const loadDocument = () => {
	const document = readStorage<SceneDocument>(
		DOCUMENT_STORAGE_KEY,
		defaultSceneDocument,
		isSceneDocument
	)
	if (document !== defaultSceneDocument) {
		return document
	}

	const legacyScenes = readStorage<MeetingScene[]>(
		LEGACY_SCRIPT_STORAGE_KEY,
		[],
		(value) => Array.isArray(value) && value.length > 0
	)

	return legacyScenes.length
		? migrateScenesToDocument(legacyScenes)
		: defaultSceneDocument
}

export function useMeetingRun() {
	const [sceneDocument, setSceneDocument] = useState<SceneDocument>(loadDocument)
	const [activeIndex, setActiveIndex] = useState(0)
	const [paused, setPaused] = useState(false)
	const [workspaceMode, setWorkspaceMode] = useState<WorkspaceMode>("live")
	const [autoAdvance, setAutoAdvance] = useState(() =>
		readBooleanStorage(AUTO_ADVANCE_STORAGE_KEY)
	)
	const [elapsedMs, setElapsedMs] = useState(0)
	const [gestureEnabled, setGestureEnabled] = useState(false)
	const [overlayHidden, setOverlayHidden] = useState(false)
	const [mediaNavigation, setMediaNavigation] =
		useState<MediaNavigationSignal>()
	const [viewerMode, setViewerMode] = useState(() =>
		readBooleanStorage(VIEWER_STORAGE_KEY)
	)
	const [simulatedPrompt, setSimulatedPrompt] = useState("")
	const [lastAiMoment, setLastAiMoment] = useState("No simulated AI moment yet")
	const lastTickRef = useRef(Date.now())

	const scenes = useMemo(() => getRuntimeScenes(sceneDocument), [sceneDocument])
	const enabledScenes = useMemo(
		() => scenes.filter((scene) => scene.enabled),
		[scenes]
	)
	const activeScene = enabledScenes[activeIndex] ?? enabledScenes[0]
	const nextScene = enabledScenes[(activeIndex + 1) % enabledScenes.length]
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

	useEffect(
		() => writeStorage(DOCUMENT_STORAGE_KEY, sceneDocument),
		[sceneDocument]
	)
	useEffect(() => writeBooleanStorage(VIEWER_STORAGE_KEY, viewerMode), [viewerMode])
	useEffect(
		() => writeBooleanStorage(AUTO_ADVANCE_STORAGE_KEY, autoAdvance),
		[autoAdvance]
	)

	useEffect(() => {
		if (activeIndex >= enabledScenes.length) {
			setActiveIndex(Math.max(enabledScenes.length - 1, 0))
		}
	}, [activeIndex, enabledScenes.length])

	useEffect(() => {
		setElapsedMs(0)
		lastTickRef.current = Date.now()
	}, [activeScene?.id])

	useEffect(() => {
		if (paused) {
			return
		}

		lastTickRef.current = Date.now()
		const ticker = window.setInterval(() => {
			const now = Date.now()
			const delta = now - lastTickRef.current
			lastTickRef.current = now
			setElapsedMs((current) => current + delta)
		}, 250)

		return () => window.clearInterval(ticker)
	}, [paused, activeScene?.id])

	const goToScene = useCallback(
		(sceneId: string) => {
			const nextIndex = enabledScenes.findIndex((scene) => scene.id === sceneId)
			if (nextIndex >= 0) {
				setOverlayHidden(false)
				setActiveIndex(nextIndex)
			}
		},
		[enabledScenes]
	)

	const goNext = useCallback(() => {
		if (!enabledScenes.length) {
			return
		}

		setOverlayHidden(false)
		setActiveIndex((index) => (index + 1) % enabledScenes.length)
	}, [enabledScenes.length])

	const goPrevious = useCallback(() => {
		if (!enabledScenes.length) {
			return
		}

		setOverlayHidden(false)
		setActiveIndex(
			(index) => (index - 1 + enabledScenes.length) % enabledScenes.length
		)
	}, [enabledScenes.length])

	useEffect(() => {
		if (!activeScene || paused || !autoAdvance) {
			return
		}

		const timer = window.setTimeout(goNext, activeScene.durationMs)
		return () => window.clearTimeout(timer)
	}, [activeScene, autoAdvance, goNext, paused])

	const handleGesture = useCallback(
		(event: GestureEvent) => {
			if (!activeScene) {
				return
			}

			if (event.type === "pinch") {
				setPaused((current) => !current)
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
				if (activeScene.media?.length) {
					setMediaNavigation({ direction, nonce: event.timestamp })
					return
				}

				direction === "next" ? goNext() : goPrevious()
			}
		},
		[activeScene, goNext, goPrevious]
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
		const nextIndex = enabledScenes.findIndex((scene) => scene.id === sceneId)
		if (nextIndex >= 0) {
			setActiveIndex(nextIndex)
		}
	}

	const jumpToTimelineEvent = (eventId: string) => {
		const event = sceneDocument.timeline.find((item) => item.id === eventId)
		if (event) {
			selectScene(event.sceneId)
		}
	}

	const resetScript = () => {
		setSceneDocument(defaultSceneDocument)
		setActiveIndex(0)
		setPaused(false)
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

	return {
		activeIndex,
		activeScene,
		autoAdvance,
		enabledScenes,
		gestureEnabled,
		handleGesture,
		jumpToTimelineEvent,
		lastAiMoment,
		mediaNavigation,
		nextScene,
		overlayHidden,
		paused,
		remainingMs,
		resetScript,
		runProgress,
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
		updateDocument,
		updateDuration,
		viewerMode,
		workspaceMode,
		goNext,
		goPrevious,
	}
}
