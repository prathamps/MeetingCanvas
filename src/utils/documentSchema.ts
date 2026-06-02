import { z } from "zod"
import {
	parseTemplateData,
	sceneTemplateIds,
	type SceneTemplateId,
} from "../scene-templates/schema"
import {
	SCENE_DOCUMENT_VERSION,
	type MeetingScene,
	type SceneArtifact,
	type SceneDocument,
	type SceneTimelineEvent,
	type SceneTriggerType,
} from "../types/meetingCanvas"

const MIN_SCENE_DURATION_MS = 5000
const DEFAULT_SCENE_DURATION_MS = 12000
const TRIGGERS: SceneTriggerType[] = ["manual", "time", "gesture", "ai"]

const layoutSchema = z.enum(["right-panel", "wide", "minimal"]).catch("wide")
const animationSchema = z
	.enum([
		"none",
		"fade",
		"rise",
		"fall",
		"slide-left",
		"slide-right",
		"scale",
		"pop",
		"blur",
		"pulse",
		"typewriter",
	])
	.catch("fade")
const transitionSchema = z
	.enum(["cut", "fade", "rise", "slide", "zoom"])
	.optional()
	.catch(undefined)
const artifactKindSchema = z
	.enum([
		"lower-third",
		"callout",
		"badge",
		"image",
		"shape",
		"title",
		"caption",
		"progress",
		"icon",
		"divider",
		"arrow",
	])
	.catch("callout")

/** Tolerant artifact schema — repairs individual fields, keeps the layer. */
const artifactSchema = z.object({
	id: z.string(),
	name: z.string().catch("Layer"),
	kind: artifactKindSchema,
	text: z.string().optional().catch(undefined),
	imageUrl: z.string().optional().catch(undefined),
	value: z.number().optional().catch(undefined),
	x: z.number().catch(50),
	y: z.number().catch(50),
	width: z.number().catch(30),
	height: z.number().catch(12),
	opacity: z.number().catch(1),
	color: z.string().catch("#f7f4ef"),
	background: z.string().catch("rgba(16, 18, 20, 0.78)"),
	borderRadius: z.number().catch(8),
	zIndex: z.number().catch(1),
	animation: animationSchema,
	visible: z.boolean().catch(true),
	delayMs: z.number().optional().catch(undefined),
	durationMs: z.number().optional().catch(undefined),
	revealOn: z.enum(["scene", "step", "after"]).optional().catch(undefined),
	step: z.number().optional().catch(undefined),
	dependsOn: z.string().optional().catch(undefined),
})

// Legacy v1 scene.kind → v2 template mapping.
const KIND_TO_TEMPLATE: Record<string, SceneTemplateId> = {
	presence: "presence",
	concept: "title",
	timeline: "timeline",
	media: "gallery",
	network: "network",
	profile: "profile",
	closing: "decision",
}

const isTemplateId = (value: unknown): value is SceneTemplateId =>
	typeof value === "string" &&
	(sceneTemplateIds as readonly string[]).includes(value)

const asString = (value: unknown, fallback = ""): string =>
	typeof value === "string" ? value : fallback

const toStringArray = (value: unknown): string[] =>
	Array.isArray(value) ? value.filter((v): v is string => typeof v === "string") : []

const clampDuration = (value: unknown): number => {
	const n = typeof value === "number" && Number.isFinite(value) ? value : DEFAULT_SCENE_DURATION_MS
	return Math.max(MIN_SCENE_DURATION_MS, n)
}

type Raw = Record<string, unknown>

/** Synthesize a v2 data payload from a legacy v1 scene's flat fields. */
function legacyData(template: SceneTemplateId, raw: Raw): unknown {
	const cues = toStringArray(raw.cues)
	switch (template) {
		case "title":
			return {
				headline: asString(raw.title, "Set the headline"),
				subhead: asString(raw.description),
				kicker: asString(raw.eyebrow),
			}
		case "presence":
			return { heading: asString(raw.title, "In the room"), caption: asString(raw.description) }
		case "timeline":
			return {
				heading: asString(raw.title, "Timeline"),
				milestones: cues.map((label) => ({ label })),
			}
		case "gallery": {
			const media = Array.isArray(raw.media) ? raw.media : []
			return {
				items: media.map((m, idx) => {
					const item = (m ?? {}) as Raw
					return {
						id: typeof item.id === "number" ? item.id : idx,
						url: asString(item.url),
						type: item.type === "video" ? "video" : "image",
						title: asString(item.title),
					}
				}),
			}
		}
		case "network":
			return { heading: asString(raw.title, "Relationships") }
		case "profile":
			return {
				name: asString(raw.title, "Name"),
				role: asString(raw.eyebrow),
				tagline: asString(raw.description),
			}
		case "decision":
			return { headline: asString(raw.title, "Decision") }
		default:
			return {}
	}
}

/** Repair one raw scene (v1 or v2) into a clean MeetingScene, or null if unusable. */
function repairScene(input: unknown): MeetingScene | null {
	if (!input || typeof input !== "object") return null
	const raw = input as Raw
	const id = asString(raw.id)
	if (!id) return null

	let template: SceneTemplateId
	let dataSource: unknown
	if (isTemplateId(raw.template)) {
		template = raw.template
		dataSource = raw.data
	} else {
		// Legacy v1 scene keyed by `kind`.
		template = KIND_TO_TEMPLATE[asString(raw.kind)] ?? "title"
		dataSource = legacyData(template, raw)
	}

	const artifacts: SceneArtifact[] = (
		Array.isArray(raw.artifacts) ? raw.artifacts : []
	).flatMap((a) => {
		const result = artifactSchema.safeParse(a)
		return result.success ? [result.data as SceneArtifact] : []
	})

	const enabled = raw.enabled !== false
	return {
		id,
		template,
		title: asString(raw.title, "Untitled scene"),
		eyebrow: asString(raw.eyebrow),
		description: asString(raw.description),
		durationMs: clampDuration(raw.durationMs),
		enabled,
		layout: layoutSchema.parse(raw.layout),
		data: parseTemplateData(template, dataSource),
		artifacts,
		cues: toStringArray(raw.cues),
		aiMoments: toStringArray(raw.aiMoments),
		transition: transitionSchema.parse(raw.transition),
	}
}

/** Rebuild a normalized, gap-free timeline with exactly one event per scene. */
function rebuildTimeline(
	scenes: MeetingScene[],
	rawTimeline: unknown,
	legacy: boolean
): SceneTimelineEvent[] {
	const byScene = new Map<string, Raw>()
	if (Array.isArray(rawTimeline)) {
		for (const e of rawTimeline) {
			if (e && typeof e === "object" && typeof (e as Raw).sceneId === "string") {
				byScene.set((e as Raw).sceneId as string, e as Raw)
			}
		}
	}

	let cursor = 0
	return scenes.map((scene) => {
		const e = byScene.get(scene.id)
		const durationMs = clampDuration(e?.durationMs ?? scene.durationMs)
		// v1 triggers were decorative (auto-advance looped every scene), so map
		// them to "time" to preserve that behaviour; v2 triggers are authored.
		const trigger: SceneTriggerType = legacy
			? "time"
			: TRIGGERS.includes(e?.trigger as SceneTriggerType)
				? (e?.trigger as SceneTriggerType)
				: "time"
		const event: SceneTimelineEvent = {
			id: `event-${scene.id}`,
			sceneId: scene.id,
			startMs: cursor,
			durationMs,
			// The timeline event is the source of truth for enabled (it can be
			// toggled independently of the scene), so preserve it when present.
			enabled: typeof e?.enabled === "boolean" ? e.enabled : scene.enabled,
			trigger,
		}
		cursor += durationMs
		return event
	})
}

/**
 * Validate + migrate an untrusted value (from localStorage or an imported file)
 * into a clean, current-version SceneDocument. Returns null if nothing usable.
 */
export function parseSceneDocument(input: unknown): SceneDocument | null {
	if (!input || typeof input !== "object") return null
	const raw = input as Raw
	if (!Array.isArray(raw.scenes)) return null

	// Preserve original play order (v1 ordered scenes by timeline.startMs).
	const startById = new Map<string, number>()
	if (Array.isArray(raw.timeline)) {
		raw.timeline.forEach((e) => {
			if (e && typeof e === "object") {
				const ev = e as Raw
				if (typeof ev.sceneId === "string" && typeof ev.startMs === "number") {
					startById.set(ev.sceneId, ev.startMs)
				}
			}
		})
	}

	const scenes = raw.scenes
		.map((s) => ({ scene: repairScene(s), start: startById.get(asString((s as Raw)?.id)) }))
		.filter((entry): entry is { scene: MeetingScene; start: number | undefined } =>
			Boolean(entry.scene)
		)
		.sort((a, b) => (a.start ?? Number.MAX_SAFE_INTEGER) - (b.start ?? Number.MAX_SAFE_INTEGER))
		.map((entry) => entry.scene)

	if (!scenes.length) return null

	const legacy = raw.version !== SCENE_DOCUMENT_VERSION
	return {
		id: asString(raw.id, "meetingcanvas-document"),
		version: SCENE_DOCUMENT_VERSION,
		title: asString(raw.title, "MeetingCanvas Live Run"),
		updatedAt: asString(raw.updatedAt) || new Date(0).toISOString(),
		scenes,
		timeline: rebuildTimeline(scenes, raw.timeline, legacy),
	}
}

/** True when a value parses into a usable document (used as a storage guard). */
export function isValidSceneDocument(value: unknown): boolean {
	return parseSceneDocument(value) !== null
}
