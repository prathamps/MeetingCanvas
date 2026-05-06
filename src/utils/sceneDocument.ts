import {
	MeetingScene,
	SceneDocument,
	SceneLayout,
	SceneTimelineEvent,
	SceneTriggerType,
} from "../types/meetingCanvas"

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

export const setSceneTrigger = (
	document: SceneDocument,
	eventId: string,
	trigger: SceneTriggerType
) => updateTimelineEvent(document, eventId, { trigger })

export const migrateScenesToDocument = (scenes: MeetingScene[]): SceneDocument => {
	let cursor = 0
	const timeline = scenes.map((scene) => {
		const event = {
			id: `event-${scene.id}`,
			sceneId: scene.id,
			startMs: cursor,
			durationMs: scene.durationMs,
			enabled: scene.enabled,
			trigger: "manual" as const,
		}
		cursor += scene.durationMs
		return event
	})

	return {
		id: "migrated-meetingcanvas-document",
		version: 1,
		title: "MeetingCanvas Live Run",
		updatedAt: new Date().toISOString(),
		scenes,
		timeline,
	}
}
