import { SceneArtifact, SceneArtifactKind } from "../types/meetingCanvas"

export type ArtifactPreset = {
	id: string
	name: string
	kind: SceneArtifactKind
	description: string
	create: (id: string, zIndex: number) => SceneArtifact
}

const baseArtifact = (id: string, zIndex: number): Omit<SceneArtifact, "name" | "kind"> => ({
	id,
	x: 58,
	y: 64,
	width: 30,
	height: 12,
	opacity: 1,
	color: "#f7f4ef",
	background: "rgba(16, 18, 20, 0.78)",
	borderRadius: 8,
	zIndex,
	animation: "fade",
	visible: true,
})

export const artifactPresets: ArtifactPreset[] = [
	{
		id: "lower-third",
		name: "Lower Third",
		kind: "lower-third",
		description: "Speaker or topic strap for live context.",
		create: (id, zIndex) => ({
			...baseArtifact(id, zIndex),
			name: "Lower Third",
			kind: "lower-third",
			text: "Key decision: align on next step",
			x: 8,
			y: 72,
			width: 42,
			height: 12,
			background: "rgba(15, 17, 19, 0.82)",
		}),
	},
	{
		id: "callout",
		name: "Callout",
		kind: "callout",
		description: "Pinned note for a useful meeting moment.",
		create: (id, zIndex) => ({
			...baseArtifact(id, zIndex),
			name: "Callout",
			kind: "callout",
			text: "Bring this back in Q&A",
			x: 62,
			y: 18,
			width: 28,
			height: 18,
			background: "rgba(255, 210, 122, 0.92)",
			color: "#161718",
			animation: "rise",
		}),
	},
	{
		id: "badge",
		name: "Badge",
		kind: "badge",
		description: "Small status chip for live mode.",
		create: (id, zIndex) => ({
			...baseArtifact(id, zIndex),
			name: "Badge",
			kind: "badge",
			text: "LIVE DECISION",
			x: 72,
			y: 8,
			width: 18,
			height: 8,
			background: "rgba(121, 216, 189, 0.92)",
			color: "#06110e",
			borderRadius: 999,
			animation: "pulse",
		}),
	},
	{
		id: "shape",
		name: "Focus Shape",
		kind: "shape",
		description: "Plain visual block for emphasis or masking.",
		create: (id, zIndex) => ({
			...baseArtifact(id, zIndex),
			name: "Focus Shape",
			kind: "shape",
			x: 56,
			y: 24,
			width: 28,
			height: 28,
			background: "rgba(126, 215, 255, 0.2)",
			borderRadius: 999,
			animation: "none",
		}),
	},
	{
		id: "image",
		name: "Custom Image",
		kind: "image",
		description: "Image artifact using a public or local URL.",
		create: (id, zIndex) => ({
			...baseArtifact(id, zIndex),
			name: "Custom Image",
			kind: "image",
			imageUrl: "/image/1.png",
			x: 60,
			y: 18,
			width: 26,
			height: 24,
			background: "transparent",
			borderRadius: 8,
			animation: "fade",
		}),
	},
]
