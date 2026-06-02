import type { MeetingScene } from "../types/meetingCanvas"
import {
	parseTemplateData,
	sceneTemplateIds,
	type SceneData,
	type SceneTemplateId,
} from "./schema"
import type { AnySceneTemplate } from "./types"
import title from "./templates/title"
import agenda from "./templates/agenda"
import presence from "./templates/presence"
import timeline from "./templates/timeline"
import gallery from "./templates/gallery"
import network from "./templates/network"
import profile from "./templates/profile"
import quote from "./templates/quote"
import decision from "./templates/decision"
import stat from "./templates/stat"
import poll from "./templates/poll"
import compare from "./templates/compare"
import chapter from "./templates/chapter"
import countdown from "./templates/countdown"

/**
 * The scene template registry. Adding a new scene type is one entry here plus
 * one schema in schema.ts — no edits to a giant switch anywhere else.
 */
export const sceneTemplates: Record<SceneTemplateId, AnySceneTemplate> = {
	title,
	agenda,
	presence,
	timeline,
	gallery,
	network,
	profile,
	quote,
	decision,
	stat,
	poll,
	compare,
	chapter,
	countdown,
}

export const sceneTemplateList: AnySceneTemplate[] = sceneTemplateIds.map(
	(id) => sceneTemplates[id]
)

export function getSceneTemplate(id: SceneTemplateId): AnySceneTemplate {
	return sceneTemplates[id] ?? sceneTemplates.title
}

export function isSceneTemplateId(value: unknown): value is SceneTemplateId {
	return (
		typeof value === "string" &&
		(sceneTemplateIds as readonly string[]).includes(value)
	)
}

/** Validated payload for a scene, repaired to template defaults on mismatch. */
export function parseSceneData(
	scene: Pick<MeetingScene, "template" | "data">
): SceneData {
	return parseTemplateData(scene.template, scene.data)
}

export function defaultDataFor(id: SceneTemplateId): SceneData {
	return getSceneTemplate(id).defaults()
}

/** Build a fresh scene of a given template, with sensible metadata defaults. */
export function buildScene(
	template: SceneTemplateId,
	id: string
): MeetingScene {
	const t = getSceneTemplate(template)
	return {
		id,
		template,
		title: t.label,
		eyebrow: "",
		description: t.description,
		durationMs: 12000,
		enabled: true,
		layout: "wide",
		data: t.defaults(),
		artifacts: [],
		cues: [],
		aiMoments: [],
	}
}
