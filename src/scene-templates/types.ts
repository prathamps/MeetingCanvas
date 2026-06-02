import type { FC } from "react"
import type { z } from "zod"
import type {
	MediaNavigationSignal,
	MeetingScene,
	RunPhase,
} from "../types/meetingCanvas"
import type { SceneTemplateId } from "./schema"

export interface SceneTemplateRenderProps<T> {
	/** Validated payload for this template. */
	value: T
	/** The full scene, for templates that also need metadata/artifacts context. */
	scene: MeetingScene
	/** Whether this is the editor preview or the live/output surface. */
	phase: RunPhase
	/** Carousel-style navigation pulses (gesture / keyboard), for media templates. */
	nav?: MediaNavigationSignal
}

export interface SceneTemplateEditorProps<T> {
	value: T
	onChange: (next: T) => void
}

/**
 * A scene template is a pure-ish function of typed, validated data. Adding a new
 * scene type is one registry entry — no edits to a giant switch.
 */
export interface SceneTemplate<T> {
	id: SceneTemplateId
	/** Human label for the palette / scene list. */
	label: string
	/** One-line description for the "add scene" menu. */
	description: string
	/** Signature accent colour used for chips and default scene styling. */
	accent: string
	/** Validates + repairs an unknown payload (typed parsing lives in schema.ts). */
	schema: z.ZodType
	/** A fresh default payload for new scenes of this template. */
	defaults: () => T
	/** The hero visual — shared by the editor preview and the OBS /output window. */
	Render: FC<SceneTemplateRenderProps<T>>
	/** The authoring UI for this template's data. */
	Editor: FC<SceneTemplateEditorProps<T>>
	/** Optional small preview for palettes. */
	Thumbnail?: FC<{ value: T }>
}

/** Loosely-typed template, for the registry record and generic call sites. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type AnySceneTemplate = SceneTemplate<any>
