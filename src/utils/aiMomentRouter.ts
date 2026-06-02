import { MeetingScene, SceneTemplateId } from "../types/meetingCanvas"

const routingRules: Array<{ pattern: RegExp; target: SceneTemplateId }> = [
	{ pattern: /(decision|action|owner|next step|follow up)/, target: "decision" },
	{ pattern: /(agenda|outline|plan|sections)/, target: "agenda" },
	{ pattern: /(date|timeline|roadmap|history|sequence|milestone)/, target: "timeline" },
	{ pattern: /(person|people|stakeholder|dependency|network|connect)/, target: "network" },
	{ pattern: /(image|video|example|media|reference|show|gallery)/, target: "gallery" },
	{ pattern: /(join|welcome|presence|start|room|attendee)/, target: "presence" },
	{ pattern: /(quote|said|line)/, target: "quote" },
	{ pattern: /(profile|speaker|spotlight|team|community|recognition|introduce)/, target: "profile" },
	{ pattern: /(idea|concept|theme|thesis|metaphor|title|headline|frame)/, target: "title" },
]

export function routeAiMoment(prompt: string, scenes: MeetingScene[]) {
	const normalized = prompt.toLowerCase()
	const rule = routingRules.find((item) => item.pattern.test(normalized))

	if (!rule) {
		return {
			message:
				"No scene matched. Try: decision, agenda, timeline, people, show example, quote, or spotlight.",
		}
	}

	const scene = scenes.find((item) => item.template === rule.target)
	if (!scene) {
		return {
			message: `No enabled ${rule.target} scene to route to.`,
		}
	}

	return {
		scene,
		message: `Suggested → ${scene.title}`,
	}
}
