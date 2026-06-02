import { AnimatePresence, motion } from "framer-motion"
import { RunPhase, SceneArtifact } from "../../types/meetingCanvas"
import { ArtifactContent } from "./artifactContent"
import { revealedIds } from "./reveal"
import "./ArtifactOverlay.css"

type ArtifactOverlayProps = {
	artifacts?: SceneArtifact[]
	/** "edit" reveals everything (authoring); "live" gates by each element's reveal rule. */
	phase?: RunPhase
	/** elapsed ms in the active scene (drives "scene"/"after" time reveals). */
	elapsedMs?: number
	/** the operator's build-step counter (drives "step" reveals). */
	revealStep?: number
}

const DEFAULT_DURATION_MS = 450

const animationFor = (artifact: SceneArtifact) => {
	const o = artifact.opacity
	const duration = Math.max(0, artifact.durationMs ?? DEFAULT_DURATION_MS) / 1000
	const ease = [0.22, 1, 0.36, 1] as const
	const t = { duration, ease }

	switch (artifact.animation) {
		case "none":
			return { initial: { opacity: o }, animate: { opacity: o }, exit: { opacity: 0 }, transition: { duration: 0 } }
		case "rise":
			return { initial: { opacity: 0, y: 24 }, animate: { opacity: o, y: 0 }, exit: { opacity: 0, y: -12 }, transition: t }
		case "fall":
			return { initial: { opacity: 0, y: -24 }, animate: { opacity: o, y: 0 }, exit: { opacity: 0, y: 12 }, transition: t }
		case "slide-left":
			return { initial: { opacity: 0, x: 48 }, animate: { opacity: o, x: 0 }, exit: { opacity: 0, x: 24 }, transition: t }
		case "slide-right":
			return { initial: { opacity: 0, x: -48 }, animate: { opacity: o, x: 0 }, exit: { opacity: 0, x: -24 }, transition: t }
		case "scale":
			return { initial: { opacity: 0, scale: 0.9 }, animate: { opacity: o, scale: 1 }, exit: { opacity: 0, scale: 0.95 }, transition: t }
		case "pop":
			return { initial: { opacity: 0, scale: 0.5 }, animate: { opacity: o, scale: 1 }, exit: { opacity: 0, scale: 0.6 }, transition: { type: "spring", stiffness: 420, damping: 18 } }
		case "blur":
			return { initial: { opacity: 0, filter: "blur(14px)" }, animate: { opacity: o, filter: "blur(0px)" }, exit: { opacity: 0, filter: "blur(8px)" }, transition: t }
		case "typewriter":
			return { initial: { opacity: 0, clipPath: "inset(0 100% 0 0)" }, animate: { opacity: o, clipPath: "inset(0 0 0 0)" }, exit: { opacity: 0 }, transition: { duration: Math.max(duration, 0.6), ease: "linear" as const } }
		case "pulse":
			return { initial: { opacity: 0, scale: 0.96 }, animate: { opacity: o, scale: [1, 1.04, 1] }, exit: { opacity: 0 }, transition: { duration: 1.8, repeat: Infinity } }
		case "fade":
		default:
			return { initial: { opacity: 0 }, animate: { opacity: o }, exit: { opacity: 0 }, transition: t }
	}
}

export function ArtifactOverlay({
	artifacts,
	phase = "edit",
	elapsedMs = 0,
	revealStep = 0,
}: ArtifactOverlayProps) {
	const visibleArtifacts = [...(artifacts ?? [])]
		.filter((artifact) => artifact.visible)
		.sort((a, b) => a.zIndex - b.zIndex)

	const revealed = revealedIds(visibleArtifacts, elapsedMs, revealStep, phase)

	return (
		<div className="artifact-overlay">
			<AnimatePresence>
				{visibleArtifacts
					.filter((artifact) => revealed.has(artifact.id))
					.map((artifact) => (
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
							<ArtifactContent artifact={artifact} />
						</motion.div>
					))}
			</AnimatePresence>
		</div>
	)
}
