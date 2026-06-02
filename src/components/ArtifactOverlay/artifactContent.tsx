import type { SceneArtifact } from "../../types/meetingCanvas"

const clampPct = (value: number) => Math.min(100, Math.max(0, value))

/**
 * The inner content of an artifact, shared by the live ArtifactOverlay and the
 * Creator's canvas editor preview so new element kinds render identically in both.
 * The positioned/styled box (background, colour, radius) is the caller's; this
 * renders only what goes inside it.
 */
export function ArtifactContent({ artifact }: { artifact: SceneArtifact }) {
	switch (artifact.kind) {
		case "image":
			return artifact.imageUrl ? (
				<img src={artifact.imageUrl} alt={artifact.name} />
			) : null

		case "shape":
		case "divider":
			// The styled box itself is the visual (a block / a rule).
			return null

		case "progress":
			return (
				<div className="artifact-progress">
					{artifact.text ? (
						<span className="artifact-progress__label">{artifact.text}</span>
					) : null}
					<div className="artifact-progress__track">
						<div
							className="artifact-progress__fill"
							style={{
								width: `${clampPct(artifact.value ?? 0)}%`,
								background: artifact.color,
							}}
						/>
					</div>
				</div>
			)

		case "arrow":
			return (
				<svg
					className="artifact-arrow"
					viewBox="0 0 120 24"
					preserveAspectRatio="xMidYMid meet"
				>
					<line
						x1="4"
						y1="12"
						x2="104"
						y2="12"
						stroke={artifact.color}
						strokeWidth="3"
						strokeLinecap="round"
					/>
					<polyline
						points="96,4 114,12 96,20"
						fill="none"
						stroke={artifact.color}
						strokeWidth="3"
						strokeLinecap="round"
						strokeLinejoin="round"
					/>
				</svg>
			)

		case "icon":
			return <span className="artifact-icon">{artifact.text}</span>

		default:
			return <span>{artifact.text}</span>
	}
}
