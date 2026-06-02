import { defaultMeetingScript } from "./defaultMeetingScript"
import {
	MeetingScene,
	SceneDocument,
	SceneTimelineEvent,
	SCENE_DOCUMENT_VERSION,
} from "../types/meetingCanvas"

const createTimeline = (scenes: MeetingScene[]): SceneTimelineEvent[] => {
	let cursor = 0
	return scenes.map((scene) => {
		const event = {
			id: `event-${scene.id}`,
			sceneId: scene.id,
			startMs: cursor,
			durationMs: scene.durationMs,
			enabled: scene.enabled,
			// "time" so the Auto-advance toggle works out of the box; set a scene
			// to "manual" in the timeline to make it a hold point.
			trigger: "time" as const,
		}
		cursor += scene.durationMs
		return event
	})
}

export const defaultSceneDocument: SceneDocument = {
	id: "default-meetingcanvas-document",
	version: SCENE_DOCUMENT_VERSION,
	title: "MeetingCanvas Live Run",
	updatedAt: new Date(0).toISOString(),
	scenes: defaultMeetingScript,
	timeline: createTimeline(defaultMeetingScript),
}
