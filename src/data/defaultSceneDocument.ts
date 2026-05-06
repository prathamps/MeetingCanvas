import { defaultMeetingScript } from "./defaultMeetingScript"
import { MeetingScene, SceneDocument, SceneTimelineEvent } from "../types/meetingCanvas"

const createTimeline = (scenes: MeetingScene[]): SceneTimelineEvent[] => {
	let cursor = 0
	return scenes.map((scene) => {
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
}

export const defaultSceneDocument: SceneDocument = {
	id: "default-meetingcanvas-document",
	version: 1,
	title: "MeetingCanvas Live Run",
	updatedAt: new Date(0).toISOString(),
	scenes: defaultMeetingScript,
	timeline: createTimeline(defaultMeetingScript),
}
