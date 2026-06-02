import {
	MeetingScene,
	SceneArtifact,
	SceneData,
	SceneDocument,
	SceneLayout,
	SceneTimelineEvent,
	SceneTriggerType,
} from "../types/meetingCanvas"
import { parseSceneDocument } from "./documentSchema"

export const addScene = (
	document: SceneDocument,
	scene: MeetingScene
): SceneDocument => {
	const sorted = sortTimeline(document.timeline)
	const lastEvent = sorted[sorted.length - 1]
	const startMs = lastEvent ? lastEvent.startMs + lastEvent.durationMs : 0
	const newEvent: SceneTimelineEvent = {
		id: `event-${scene.id}`,
		sceneId: scene.id,
		startMs,
		durationMs: scene.durationMs,
		enabled: scene.enabled,
		trigger: "time",
	}
	return {
		...document,
		updatedAt: new Date().toISOString(),
		scenes: [...document.scenes, scene],
		timeline: normalizeTimeline([...document.timeline, newEvent]),
	}
}

export const duplicateScene = (
	document: SceneDocument,
	sceneId: string,
	newId: string
): SceneDocument => {
	const scene = document.scenes.find((s) => s.id === sceneId)
	if (!scene) return document
	const srcEvent = document.timeline.find((e) => e.sceneId === sceneId)

	// Copy artifacts with fresh ids, remapping any dependsOn references.
	const artifacts = scene.artifacts ?? []
	const idMap = new Map(artifacts.map((a, i) => [a.id, `art-${newId}-${i}`]))
	const copiedArtifacts: SceneArtifact[] = artifacts.map((a, i) => ({
		...a,
		id: idMap.get(a.id) ?? `art-${newId}-${i}`,
		dependsOn: a.dependsOn ? idMap.get(a.dependsOn) : undefined,
	}))

	const copy: MeetingScene = {
		...scene,
		id: newId,
		title: `${scene.title} copy`,
		artifacts: copiedArtifacts,
	}

	const ordered = sortTimeline(document.timeline)
	const srcIndex = ordered.findIndex((e) => e.sceneId === sceneId)
	const newEvent: SceneTimelineEvent = {
		id: `event-${newId}`,
		sceneId: newId,
		startMs: 0,
		durationMs: srcEvent?.durationMs ?? scene.durationMs,
		enabled: srcEvent?.enabled ?? scene.enabled,
		trigger: srcEvent?.trigger ?? "time",
	}
	const timeline = [...ordered]
	timeline.splice(srcIndex < 0 ? timeline.length : srcIndex + 1, 0, newEvent)

	return {
		...document,
		updatedAt: new Date().toISOString(),
		scenes: [...document.scenes, copy],
		timeline: normalizeTimeline(timeline),
	}
}

export const removeScene = (
	document: SceneDocument,
	sceneId: string
): SceneDocument => {
	if (document.scenes.length <= 1) return document
	return {
		...document,
		updatedAt: new Date().toISOString(),
		scenes: document.scenes.filter((s) => s.id !== sceneId),
		timeline: normalizeTimeline(
			document.timeline.filter((e) => e.sceneId !== sceneId)
		),
	}
}

export const exportDocument = (document: SceneDocument): void => {
	const json = JSON.stringify(document, null, 2)
	const blob = new Blob([json], { type: "application/json" })
	const url = URL.createObjectURL(blob)
	const anchor = Object.assign(window.document.createElement("a"), {
		href: url,
		download: `${document.title.replace(/\s+/g, "-").toLowerCase()}-${Date.now()}.json`,
	})
	anchor.click()
	URL.revokeObjectURL(url)
}

export const importDocument = (): Promise<SceneDocument | null> => {
	return new Promise((resolve) => {
		const input = Object.assign(window.document.createElement("input"), {
			type: "file",
			accept: ".json",
		})
		input.addEventListener("change", () => {
			const file = input.files?.[0]
			if (!file) {
				resolve(null)
				return
			}
			const reader = new FileReader()
			reader.onload = () => {
				try {
					const parsed = JSON.parse(reader.result as string)
					const imported = parseSceneDocument(parsed)
					if (imported) {
						resolve(imported)
					} else {
						window.alert("Invalid MeetingCanvas document format.")
						resolve(null)
					}
				} catch {
					window.alert("Failed to parse JSON file.")
					resolve(null)
				}
			}
			reader.readAsText(file)
		})
		input.click()
	})
}

export const MIN_SCENE_DURATION_MS = 5000

export const sortTimeline = (timeline: SceneTimelineEvent[]) =>
	[...timeline].sort((a, b) => a.startMs - b.startMs)

export const getRuntimeScenes = (document: SceneDocument): MeetingScene[] => {
	const sceneById = new Map(document.scenes.map((scene) => [scene.id, scene]))

	return sortTimeline(document.timeline)
		.map((event) => {
			const scene = sceneById.get(event.sceneId)
			if (!scene) {
				return null
			}

			return {
				...scene,
				durationMs: event.durationMs,
				enabled: event.enabled,
			}
		})
		.filter((scene): scene is MeetingScene => Boolean(scene))
}

export const getDocumentTotalTime = (document: SceneDocument) =>
	document.timeline.reduce(
		(total, event) => Math.max(total, event.startMs + event.durationMs),
		0
	)

export const normalizeTimeline = (
	timeline: SceneTimelineEvent[]
): SceneTimelineEvent[] => {
	let cursor = 0
	return sortTimeline(timeline).map((event) => {
		const normalized = {
			...event,
			startMs: cursor,
			durationMs: Math.max(MIN_SCENE_DURATION_MS, event.durationMs),
		}
		cursor += normalized.durationMs
		return normalized
	})
}

export const updateSceneField = <K extends keyof MeetingScene>(
	document: SceneDocument,
	sceneId: string,
	field: K,
	value: MeetingScene[K]
): SceneDocument => ({
	...document,
	updatedAt: new Date().toISOString(),
	scenes: document.scenes.map((scene) =>
		scene.id === sceneId ? { ...scene, [field]: value } : scene
	),
})

export const updateScene = (
	document: SceneDocument,
	sceneId: string,
	updater: (scene: MeetingScene) => MeetingScene
): SceneDocument => ({
	...document,
	updatedAt: new Date().toISOString(),
	scenes: document.scenes.map((scene) =>
		scene.id === sceneId ? updater(scene) : scene
	),
})

export const updateSceneData = (
	document: SceneDocument,
	sceneId: string,
	data: SceneData
): SceneDocument =>
	updateScene(document, sceneId, (scene) => ({ ...scene, data }))

export const addSceneArtifact = (
	document: SceneDocument,
	sceneId: string,
	artifact: SceneArtifact
) =>
	updateScene(document, sceneId, (scene) => ({
		...scene,
		artifacts: [...(scene.artifacts ?? []), artifact],
	}))

export const updateSceneArtifact = (
	document: SceneDocument,
	sceneId: string,
	artifactId: string,
	patch: Partial<SceneArtifact>
) =>
	updateScene(document, sceneId, (scene) => ({
		...scene,
		artifacts: (scene.artifacts ?? []).map((artifact) =>
			artifact.id === artifactId ? { ...artifact, ...patch } : artifact
		),
	}))

export const removeSceneArtifact = (
	document: SceneDocument,
	sceneId: string,
	artifactId: string
) =>
	updateScene(document, sceneId, (scene) => ({
		...scene,
		artifacts: (scene.artifacts ?? []).filter(
			(artifact) => artifact.id !== artifactId
		),
	}))

export const moveSceneArtifact = (
	document: SceneDocument,
	sceneId: string,
	artifactId: string,
	direction: "up" | "down"
) =>
	updateScene(document, sceneId, (scene) => {
		const artifacts = [...(scene.artifacts ?? [])].sort(
			(a, b) => a.zIndex - b.zIndex
		)
		const index = artifacts.findIndex((artifact) => artifact.id === artifactId)
		const swapIndex = direction === "up" ? index + 1 : index - 1

		if (index < 0 || swapIndex < 0 || swapIndex >= artifacts.length) {
			return scene
		}

		const next = [...artifacts]
		const target = next[index]
		next[index] = next[swapIndex]
		next[swapIndex] = target

		return {
			...scene,
			artifacts: next.map((artifact, nextIndex) => ({
				...artifact,
				zIndex: nextIndex + 1,
			})),
		}
	})

export const updateTimelineEvent = (
	document: SceneDocument,
	eventId: string,
	patch: Partial<Pick<SceneTimelineEvent, "durationMs" | "enabled" | "startMs" | "trigger">>
): SceneDocument => ({
	...document,
	updatedAt: new Date().toISOString(),
	timeline: normalizeTimeline(
		document.timeline.map((event) =>
			event.id === eventId
				? {
						...event,
						...patch,
						durationMs:
							patch.durationMs === undefined
								? event.durationMs
								: Math.max(MIN_SCENE_DURATION_MS, patch.durationMs),
					}
				: event
		)
	),
})

export const moveTimelineEvent = (
	document: SceneDocument,
	eventId: string,
	direction: "earlier" | "later"
): SceneDocument => {
	const ordered = sortTimeline(document.timeline)
	const index = ordered.findIndex((event) => event.id === eventId)
	const swapIndex = direction === "earlier" ? index - 1 : index + 1

	if (index < 0 || swapIndex < 0 || swapIndex >= ordered.length) {
		return document
	}

	const next = [...ordered]
	const target = next[index]
	next[index] = next[swapIndex]
	next[swapIndex] = target

	return {
		...document,
		updatedAt: new Date().toISOString(),
		timeline: normalizeTimeline(next),
	}
}

export const setSceneLayout = (
	document: SceneDocument,
	sceneId: string,
	layout: SceneLayout
) => updateSceneField(document, sceneId, "layout", layout)

export const reorderTimelineEvent = (
	document: SceneDocument,
	eventId: string,
	newIndex: number
): SceneDocument => {
	const ordered = sortTimeline(document.timeline)
	const fromIndex = ordered.findIndex((e) => e.id === eventId)
	if (fromIndex < 0) return document

	const clamped = Math.max(0, Math.min(newIndex, ordered.length - 1))
	if (clamped === fromIndex) return document

	const next = [...ordered]
	const [removed] = next.splice(fromIndex, 1)
	next.splice(clamped, 0, removed)

	return {
		...document,
		updatedAt: new Date().toISOString(),
		timeline: normalizeTimeline(next),
	}
}

export const setSceneTrigger = (
	document: SceneDocument,
	eventId: string,
	trigger: SceneTriggerType
) => updateTimelineEvent(document, eventId, { trigger })
