import { MeetingScene, SceneKind } from "../types/meetingCanvas"

const routingRules: Array<{ pattern: RegExp; targetKind: SceneKind }> = [
	{ pattern: /(decision|action|owner|next step|follow up)/, targetKind: "closing" },
	{ pattern: /(date|timeline|roadmap|history|sequence)/, targetKind: "timeline" },
	{ pattern: /(person|people|stakeholder|dependency|network)/, targetKind: "network" },
	{ pattern: /(image|video|example|media|reference|show)/, targetKind: "media" },
	{ pattern: /(join|welcome|presence|start|room)/, targetKind: "presence" },
	{ pattern: /(idea|concept|theme|thesis|metaphor|butterfly|frame)/, targetKind: "concept" },
	{ pattern: /(profile|speaker|spotlight|team|community|recognition|introduce)/, targetKind: "profile" },
]

export function routeAiMoment(prompt: string, scenes: MeetingScene[]) {
	const normalized = prompt.toLowerCase()
	const rule = routingRules.find((item) => item.pattern.test(normalized))

	if (!rule) {
		return {
			message: "No scene matched. Try: decision, timeline, people, show example, idea, or spotlight.",
		}
	}

	const scene = scenes.find((item) => item.kind === rule.targetKind)
	if (!scene) {
		return {
			message: `No enabled scene exists for ${rule.targetKind}.`,
		}
	}

	return {
		scene,
		message: `Simulated AI routed to ${scene.title}`,
	}
}
