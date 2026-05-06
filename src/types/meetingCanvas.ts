export type SceneKind =
	| "presence"
	| "concept"
	| "timeline"
	| "media"
	| "network"
	| "profile"
	| "closing"

export type SceneLayout = "right-panel" | "wide" | "minimal"

export type MediaAsset = {
	id: number
	title: string
	url: string
	type: "image" | "video"
	thumbnail?: string
}

export type MeetingScene = {
	id: string
	kind: SceneKind
	title: string
	eyebrow: string
	description: string
	durationMs: number
	enabled: boolean
	layout: SceneLayout
	media?: MediaAsset[]
	cues: string[]
	aiMoments: string[]
}

export type SceneTriggerType = "manual" | "time" | "gesture" | "ai"

export type SceneTimelineEvent = {
	id: string
	sceneId: string
	startMs: number
	durationMs: number
	enabled: boolean
	trigger: SceneTriggerType
}

export type SceneDocument = {
	id: string
	version: 1
	title: string
	updatedAt: string
	scenes: MeetingScene[]
	timeline: SceneTimelineEvent[]
}

export type GestureEventName =
	| "swipeLeft"
	| "swipeRight"
	| "pinch"
	| "openPalm"
	| "point"

export type GestureEvent = {
	type: GestureEventName
	confidence: number
	timestamp: number
}

export type GestureState = {
	status: "idle" | "starting" | "tracking" | "unavailable" | "error"
	message: string
	lastEvent?: GestureEvent
}

export type WorkspaceMode = "prepare" | "live" | "review"

export type MediaNavigationSignal = {
	direction: "next" | "previous"
	nonce: number
}
