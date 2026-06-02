import { motion } from "framer-motion"
import { ErrorBoundary } from "../ErrorBoundary/ErrorBoundary"
import { ArtifactOverlay } from "../ArtifactOverlay/ArtifactOverlay"
import { getSceneTemplate, parseSceneData } from "../../scene-templates/registry"
import {
	MediaNavigationSignal,
	MeetingScene,
	RunPhase,
	SceneTransition,
} from "../../types/meetingCanvas"

type SceneRendererProps = {
	scene: MeetingScene
	mediaNavigation?: MediaNavigationSignal
	showArtifacts?: boolean
	phase?: RunPhase
	/** Fill the whole surface (OBS /output) instead of the layout-sized region. */
	fill?: boolean
	/** Live run context for element reveals. */
	elapsedMs?: number
	revealStep?: number
}

function sceneMotion(transition: SceneTransition | undefined) {
	switch (transition) {
		case "cut":
			return { initial: false, animate: { opacity: 1 }, exit: { opacity: 0 }, transition: { duration: 0 } }
		case "fade":
			return { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 }, transition: { duration: 0.4 } }
		case "slide":
			return { initial: { opacity: 0, x: 64 }, animate: { opacity: 1, x: 0 }, exit: { opacity: 0, x: -64 }, transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1] as const } }
		case "zoom":
			return { initial: { opacity: 0, scale: 1.06 }, animate: { opacity: 1, scale: 1 }, exit: { opacity: 0, scale: 0.98 }, transition: { duration: 0.45 } }
		case "rise":
		default:
			return { initial: { opacity: 0, y: 18 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -18 }, transition: { duration: 0.35 } }
	}
}

export function SceneRenderer({
	scene,
	mediaNavigation,
	showArtifacts = true,
	phase = "live",
	fill = false,
	elapsedMs = 0,
	revealStep = 0,
}: SceneRendererProps) {
	const template = getSceneTemplate(scene.template)
	const value = parseSceneData(scene)
	const Render = template.Render

	return (
		<motion.section
			key={scene.id}
			className={`scene-layer ${fill ? "scene-layer--fill" : `scene-layer--${scene.layout}`}`}
			{...sceneMotion(scene.transition)}
		>
			<ErrorBoundary>
				<Render value={value} scene={scene} phase={phase} nav={mediaNavigation} />
			</ErrorBoundary>
			{showArtifacts ? (
				<ArtifactOverlay
					artifacts={scene.artifacts}
					phase={phase}
					elapsedMs={elapsedMs}
					revealStep={revealStep}
				/>
			) : null}
		</motion.section>
	)
}
