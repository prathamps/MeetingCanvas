import { motion } from "framer-motion"
import Butterfly from "../Butterfly/Butterfly"
import { ErrorBoundary } from "../ErrorBoundary/ErrorBoundary"
import ImageCarousel from "../ImageCarousel/ImageCarousel"
import NetworkDots from "../NetworkDots/NetworkDots"
import NetworkGraph from "../NetworkGraph/NetworkGraph"
import Saahaya from "../Saahaya/Saahaya"
import Timeline from "../Timeline/Timeline"
import Toastmasters from "../Toastmasters/Toastmasters"
import VideoCarousel from "../VideoCarousel/VideoCarousel"
import { ArtifactOverlay } from "../ArtifactOverlay/ArtifactOverlay"
import { asImageAssets, asMediaAssets } from "../../utils/mediaAdapters"
import { MediaNavigationSignal, MeetingScene } from "../../types/meetingCanvas"

type SceneRendererProps = {
	scene: MeetingScene
	mediaNavigation?: MediaNavigationSignal
	showArtifacts?: boolean
}

export function SceneRenderer({
	scene,
	mediaNavigation,
	showArtifacts = true,
}: SceneRendererProps) {
	return (
		<motion.section
			key={scene.id}
			className={`scene-layer scene-layer--${scene.layout}`}
			initial={{ opacity: 0, y: 18 }}
			animate={{ opacity: 1, y: 0 }}
			exit={{ opacity: 0, y: -18 }}
			transition={{ duration: 0.35 }}
		>
			<ErrorBoundary>
				<SceneVisual scene={scene} mediaNavigation={mediaNavigation} />
			</ErrorBoundary>
			<SceneInfo scene={scene} />
			{showArtifacts ? <ArtifactOverlay artifacts={scene.artifacts} /> : null}
		</motion.section>
	)
}

function SceneVisual({ scene, mediaNavigation }: SceneRendererProps) {
	if (scene.kind === "presence") {
		return <NetworkDots />
	}

	if (scene.kind === "concept") {
		return <Butterfly />
	}

	if (scene.kind === "timeline") {
		return <Timeline />
	}

	if (scene.kind === "media") {
		return (
			<ImageCarousel
				images={asImageAssets(scene)}
				navigationSignal={mediaNavigation}
			/>
		)
	}

	if (scene.kind === "network") {
		return <NetworkGraph />
	}

	if (scene.kind === "profile") {
		return <Saahaya />
	}

	return scene.media?.length ? (
		<VideoCarousel
			media={asMediaAssets(scene)}
			navigationSignal={mediaNavigation}
		/>
	) : (
		<Toastmasters />
	)
}

function SceneInfo({ scene }: { scene: MeetingScene }) {
	return (
		<article className="scene-info">
			<p className="eyebrow">{scene.eyebrow}</p>
			<h2>{scene.title}</h2>
			<p>{scene.description}</p>
			<div className="cue-list">
				{scene.cues.map((cue, index) => (
					<span key={`${index}-${cue}`}>{cue}</span>
				))}
			</div>
		</article>
	)
}
