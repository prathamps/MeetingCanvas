import { motion } from "framer-motion"
import { SceneArtifact } from "../../types/meetingCanvas"
import "./ArtifactOverlay.css"

type ArtifactOverlayProps = {
	artifacts?: SceneArtifact[]
}

const animationFor = (artifact: SceneArtifact) => {
	if (artifact.animation === "rise") {
		return {
			initial: { opacity: 0, y: 18 },
			animate: { opacity: artifact.opacity, y: 0 },
			transition: { duration: 0.4 },
		}
	}

	if (artifact.animation === "pulse") {
		return {
			initial: { opacity: 0, scale: 0.96 },
			animate: { opacity: artifact.opacity, scale: [1, 1.04, 1] },
			transition: { duration: 1.8, repeat: Infinity },
		}
	}

	if (artifact.animation === "fade") {
		return {
			initial: { opacity: 0 },
			animate: { opacity: artifact.opacity },
			transition: { duration: 0.35 },
		}
	}

	return {
		initial: { opacity: artifact.opacity },
		animate: { opacity: artifact.opacity },
		transition: { duration: 0 },
	}
}

export function ArtifactOverlay({ artifacts }: ArtifactOverlayProps) {
	const visibleArtifacts = [...(artifacts ?? [])]
		.filter((artifact) => artifact.visible)
		.sort((a, b) => a.zIndex - b.zIndex)

	return (
		<div className="artifact-overlay">
			{visibleArtifacts.map((artifact) => (
				<motion.div
					key={artifact.id}
					className={`artifact artifact--${artifact.kind}`}
					style={{
						left: `${artifact.x}%`,
						top: `${artifact.y}%`,
						width: `${artifact.width}%`,
						height: `${artifact.height}%`,
						zIndex: artifact.zIndex,
						color: artifact.color,
						background: artifact.background,
						borderRadius: artifact.borderRadius,
					}}
					{...animationFor(artifact)}
				>
					{artifact.kind === "image" && artifact.imageUrl ? (
						<img src={artifact.imageUrl} alt={artifact.name} />
					) : null}
					{artifact.kind !== "shape" && artifact.kind !== "image" ? (
						<span>{artifact.text}</span>
					) : null}
				</motion.div>
			))}
		</div>
	)
}
