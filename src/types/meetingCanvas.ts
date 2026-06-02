import type { SceneData, SceneTemplateId } from "../scene-templates/schema"

export type { SceneTemplateId, SceneData } from "../scene-templates/schema"

export type SceneLayout = "right-panel" | "wide" | "minimal"

/** Whether a template is rendering inside the editor preview or live output. */
export type RunPhase = "edit" | "live"

export type SceneArtifactKind =
	| "lower-third"
	| "callout"
	| "badge"
	| "image"
	| "shape"
	| "title"
	| "caption"
	| "progress"
	| "icon"
	| "divider"
	| "arrow"

export type SceneArtifactAnimation =
	| "none"
	| "fade"
	| "rise"
	| "fall"
	| "slide-left"
	| "slide-right"
	| "scale"
	| "pop"
	| "blur"
	| "pulse"
	| "typewriter"

/** When an element reveals during a live run. */
export type ArtifactReveal = "scene" | "step" | "after"

export type SceneArtifact = {
	id: string
	name: string
	kind: SceneArtifactKind
	text?: string
	imageUrl?: string
	/** 0–100 fill for the `progress` element. */
	value?: number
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
	/** --- reveal & timing (live run only; the editor shows everything) --- */
	/** ms before this element animates in (for "scene" / "after"). */
	delayMs?: number
	/** enter-animation duration in ms. */
	durationMs?: number
	/** what triggers the reveal: scene time, a manual build-step, or after another element. */
	revealOn?: ArtifactReveal
	/** for revealOn "step": which build step (1-based) reveals it. */
	step?: number
	/** for revealOn "after": the artifact id this one follows. */
	dependsOn?: string
}

/** How a scene enters when it becomes active during a run. */
export type SceneTransition = "cut" | "fade" | "rise" | "slide" | "zoom"

/**
 * A scene = a template id + a validated data payload the operator authors.
 * The hero visual is rendered by `template`'s `Render(data)`; `artifacts` are
 * the annotation layer floating on top. Title/eyebrow/description/cues remain
 * operator-facing metadata used by the console.
 */
export type MeetingScene = {
	id: string
	template: SceneTemplateId
	title: string
	eyebrow: string
	description: string
	durationMs: number
	enabled: boolean
	layout: SceneLayout
	data: SceneData
	artifacts?: SceneArtifact[]
	cues: string[]
	aiMoments: string[]
	/** Entrance transition when this scene becomes active during a run. */
	transition?: SceneTransition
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

export const SCENE_DOCUMENT_VERSION = 2

export type SceneDocument = {
	id: string
	version: typeof SCENE_DOCUMENT_VERSION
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

/** Run state broadcast from the operator window to the chrome-free /output window. */
export type OutputBroadcast = {
	scene: MeetingScene | null
	overlayHidden: boolean
	mediaNavigation?: MediaNavigationSignal
	/** Live run context so /output reveals elements in lockstep. */
	elapsedMs: number
	revealStep: number
}

// Re-export the scene data payload types so consumers have one import home.
export type {
	TitleData,
	AgendaData,
	PresenceData,
	TimelineData,
	GalleryData,
	GalleryItem,
	NetworkData,
	ProfileData,
	QuoteData,
	DecisionData,
	StatData,
	PollData,
	CompareData,
	ChapterData,
	CountdownData,
	SceneBackground,
} from "../scene-templates/schema"
