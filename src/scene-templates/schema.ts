import { z } from "zod"

/**
 * Zod schemas for every scene template's data payload.
 *
 * These are the single source of truth: the TypeScript payload types are
 * `z.infer`-ed from them, and the same schemas validate/repair data on load,
 * on import, and before rendering. A scene is `{ template, data }` where `data`
 * always matches the schema for `template`.
 */

/**
 * An array that drops individual malformed items instead of discarding the
 * whole array. Plain `z.array(x).catch([])` loses *every* item if even one is
 * invalid; this keeps the valid ones and never throws.
 */
const resilientArray = <T extends z.ZodType>(item: T) =>
	z
		.array(z.unknown())
		.catch([])
		.transform((items) =>
			items.flatMap((value) => {
				const result = item.safeParse(value)
				return result.success ? [result.data] : []
			})
		)

// ---- shared appearance ------------------------------------------------------

/** Background treatment a SceneFrame paints behind a template's content. */
export const sceneBackgrounds = [
	"wash",
	"solid",
	"gradient",
	"grid",
	"dots",
	"spotlight",
] as const
export type SceneBackground = (typeof sceneBackgrounds)[number]
export const backgroundSchema = z.enum(sceneBackgrounds).catch("wash")

// ---- shared leaf schemas ----------------------------------------------------

export const galleryItemSchema = z.object({
	id: z.number(),
	url: z.string(),
	type: z.enum(["image", "video"]).catch("image"),
	title: z.string().catch(""),
})
export type GalleryItem = z.infer<typeof galleryItemSchema>

// ---- per-template payloads --------------------------------------------------

export const titleDataSchema = z.object({
	kicker: z.string().catch(""),
	headline: z.string().catch("Set the headline"),
	subhead: z.string().catch(""),
	accent: z.string().catch("#7ad8bd"),
	align: z.enum(["left", "center"]).catch("center"),
	background: backgroundSchema,
})
export type TitleData = z.infer<typeof titleDataSchema>

export const agendaItemSchema = z.object({
	label: z.string().catch("Agenda item"),
	detail: z.string().catch(""),
})
export const agendaDataSchema = z.object({
	heading: z.string().catch("Agenda"),
	accent: z.string().catch("#7aabff"),
	items: resilientArray(agendaItemSchema),
	background: backgroundSchema,
})
export type AgendaData = z.infer<typeof agendaDataSchema>

export const presenceParticipantSchema = z.object({
	name: z.string().catch("Guest"),
	role: z.string().catch(""),
})
export const presenceDataSchema = z.object({
	heading: z.string().catch("In the room"),
	caption: z.string().catch(""),
	accent: z.string().catch("#7aabff"),
	participants: resilientArray(presenceParticipantSchema),
	background: backgroundSchema,
})
export type PresenceData = z.infer<typeof presenceDataSchema>

export const milestoneSchema = z.object({
	label: z.string().catch("Milestone"),
	caption: z.string().catch(""),
	status: z.enum(["done", "active", "upcoming"]).catch("upcoming"),
})
export const timelineDataSchema = z.object({
	heading: z.string().catch("Timeline"),
	accent: z.string().catch("#5ed8ae"),
	orientation: z.enum(["horizontal", "vertical"]).catch("horizontal"),
	milestones: resilientArray(milestoneSchema),
	background: backgroundSchema,
})
export type TimelineData = z.infer<typeof timelineDataSchema>

export const galleryDataSchema = z.object({
	aspect: z.enum(["16:9", "4:3", "1:1", "auto"]).catch("16:9"),
	showRail: z.boolean().catch(true),
	accent: z.string().catch("#e8a838"),
	items: resilientArray(galleryItemSchema),
})
export type GalleryData = z.infer<typeof galleryDataSchema>

export const networkNodeSchema = z.object({
	id: z.string(),
	label: z.string().catch(""),
	group: z.string().catch(""),
})
export const networkEdgeSchema = z.object({
	from: z.string(),
	to: z.string(),
	label: z.string().catch(""),
})
export const networkDataSchema = z.object({
	heading: z.string().catch("Relationships"),
	accent: z.string().catch("#82d8f0"),
	nodes: resilientArray(networkNodeSchema),
	edges: resilientArray(networkEdgeSchema),
	background: backgroundSchema,
})
export type NetworkData = z.infer<typeof networkDataSchema>

export const profileStatSchema = z.object({
	label: z.string().catch(""),
	value: z.string().catch(""),
})
export const profileDataSchema = z.object({
	name: z.string().catch("Name"),
	role: z.string().catch(""),
	tagline: z.string().catch(""),
	photoUrl: z.string().catch(""),
	accent: z.string().catch("#f0a0a0"),
	stats: resilientArray(profileStatSchema),
	background: backgroundSchema,
})
export type ProfileData = z.infer<typeof profileDataSchema>

export const quoteDataSchema = z.object({
	quote: z.string().catch("A short, memorable line."),
	attribution: z.string().catch(""),
	role: z.string().catch(""),
	accent: z.string().catch("#c4a4ff"),
	background: backgroundSchema,
})
export type QuoteData = z.infer<typeof quoteDataSchema>

export const decisionOptionSchema = z.object({
	label: z.string().catch("Option"),
	chosen: z.boolean().catch(false),
})
export const decisionDataSchema = z.object({
	headline: z.string().catch("Decision"),
	accent: z.string().catch("#f0c060"),
	owner: z.string().catch(""),
	action: z.string().catch(""),
	date: z.string().catch(""),
	options: resilientArray(decisionOptionSchema),
	background: backgroundSchema,
})
export type DecisionData = z.infer<typeof decisionDataSchema>

export const statItemSchema = z.object({
	value: z.string().catch("0"),
	label: z.string().catch("Metric"),
	caption: z.string().catch(""),
})
export const statDataSchema = z.object({
	heading: z.string().catch(""),
	accent: z.string().catch("#5ed8ae"),
	background: backgroundSchema,
	stats: resilientArray(statItemSchema),
})
export type StatData = z.infer<typeof statDataSchema>

export const pollOptionSchema = z.object({
	label: z.string().catch("Option"),
	votes: z.number().catch(0),
})
export const pollDataSchema = z.object({
	question: z.string().catch("What do you think?"),
	accent: z.string().catch("#7aabff"),
	background: backgroundSchema,
	showValues: z.boolean().catch(true),
	options: resilientArray(pollOptionSchema),
})
export type PollData = z.infer<typeof pollDataSchema>

export const compareDataSchema = z.object({
	heading: z.string().catch("Compare"),
	accent: z.string().catch("#f0c060"),
	background: backgroundSchema,
	leftTitle: z.string().catch("Option A"),
	leftPoints: resilientArray(z.string()),
	rightTitle: z.string().catch("Option B"),
	rightPoints: resilientArray(z.string()),
})
export type CompareData = z.infer<typeof compareDataSchema>

export const chapterDataSchema = z.object({
	number: z.string().catch("01"),
	title: z.string().catch("Chapter title"),
	subtitle: z.string().catch(""),
	accent: z.string().catch("#c4a4ff"),
	background: backgroundSchema,
})
export type ChapterData = z.infer<typeof chapterDataSchema>

export const countdownDataSchema = z.object({
	label: z.string().catch("Back in"),
	minutes: z.number().catch(5),
	doneText: z.string().catch("We're back!"),
	accent: z.string().catch("#f0c060"),
	background: backgroundSchema,
})
export type CountdownData = z.infer<typeof countdownDataSchema>

// ---- registry of payload schemas -------------------------------------------

export const sceneTemplateIds = [
	"title",
	"agenda",
	"presence",
	"timeline",
	"gallery",
	"network",
	"profile",
	"quote",
	"decision",
	"stat",
	"poll",
	"compare",
	"chapter",
	"countdown",
] as const

export type SceneTemplateId = (typeof sceneTemplateIds)[number]

export const sceneTemplateIdSchema = z.enum(sceneTemplateIds)

export const sceneDataSchemas = {
	title: titleDataSchema,
	agenda: agendaDataSchema,
	presence: presenceDataSchema,
	timeline: timelineDataSchema,
	gallery: galleryDataSchema,
	network: networkDataSchema,
	profile: profileDataSchema,
	quote: quoteDataSchema,
	decision: decisionDataSchema,
	stat: statDataSchema,
	poll: pollDataSchema,
	compare: compareDataSchema,
	chapter: chapterDataSchema,
	countdown: countdownDataSchema,
} as const

export type SceneDataMap = {
	title: TitleData
	agenda: AgendaData
	presence: PresenceData
	timeline: TimelineData
	gallery: GalleryData
	network: NetworkData
	profile: ProfileData
	quote: QuoteData
	decision: DecisionData
	stat: StatData
	poll: PollData
	compare: CompareData
	chapter: ChapterData
	countdown: CountdownData
}

export type SceneData = SceneDataMap[SceneTemplateId]

/** Validate/repair an unknown payload against a template, falling back to that
 * template's defaults for anything missing or malformed. Never throws. */
export function parseTemplateData<K extends SceneTemplateId>(
	template: K,
	data: unknown
): SceneDataMap[K] {
	const schema = sceneDataSchemas[template]
	const result = schema.safeParse(data ?? {})
	if (result.success) {
		return result.data as SceneDataMap[K]
	}
	// Last resort: parse an empty object so every field falls back to its default.
	return schema.parse({}) as SceneDataMap[K]
}
