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

export type SceneArtifactKind =
	| "lower-third"
	| "callout"
	| "badge"
	| "image"
	| "shape"
	| "title"
	| "caption"

export type SceneArtifactAnimation = "none" | "fade" | "rise" | "pulse"

export type SceneArtifact = {
	id: string
	name: string
	kind: SceneArtifactKind
	text?: string
	imageUrl?: string
	x: number
	y: number
	width: number
	height: number
	opacity: number
	color: string
	background: string
	borderRadius: number
	zIndex: number
	animation: SceneArtifactAnimation
	visible: boolean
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
	artifacts?: SceneArtifact[]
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

export type AppPage = "live" | "creator"

export type MediaNavigationSignal = {
	direction: "next" | "previous"
	nonce: number
}
