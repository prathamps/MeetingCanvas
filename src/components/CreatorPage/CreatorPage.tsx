import { useEffect, useState } from "react"
import { ArtifactCanvasEditor } from "../ArtifactCanvasEditor/ArtifactCanvasEditor"
import { CreatorTimeline } from "../CreatorTimeline/CreatorTimeline"
import { SceneEditor } from "../SceneEditor/SceneEditor"
import { MeetingStage } from "../MeetingStage/MeetingStage"
import { artifactPresets } from "../../data/artifactPresets"
import {
	MediaNavigationSignal,
	MeetingScene,
	SceneDocument,
} from "../../types/meetingCanvas"
import { formatClock } from "../../utils/time"
import {
	addSceneArtifact,
	getDocumentTotalTime,
	updateSceneArtifact,
} from "../../utils/sceneDocument"

type CreatorPageProps = {
	activeScene: MeetingScene
	cameraError: string
	document: SceneDocument
	jumpToTimelineEvent: (eventId: string) => void
	mediaNavigation?: MediaNavigationSignal
	onCameraError: (error: string) => void
	onCameraReady: () => void
	resetScript: () => void
	sceneProgress: number
	selectScene: (sceneId: string) => void
	setViewerMode: (updater: (current: boolean) => boolean) => void
	updateDocument: (updater: (document: SceneDocument) => SceneDocument) => void
	webcamRef: React.RefObject<import("react-webcam").default>
}

export function CreatorPage({
	activeScene,
	cameraError,
	document,
	jumpToTimelineEvent,
	mediaNavigation,
	onCameraError,
	onCameraReady,
	resetScript,
	sceneProgress,
	selectScene,
	setViewerMode,
	updateDocument,
	webcamRef,
}: CreatorPageProps) {
	const sceneCount = document.scenes.length
	const eventCount = document.timeline.length
	const totalTime = getDocumentTotalTime(document)
	const [selectedArtifactId, setSelectedArtifactId] = useState("")

	useEffect(() => {
		const artifacts = activeScene.artifacts ?? []
		if (!artifacts.some((a) => a.id === selectedArtifactId)) {
			setSelectedArtifactId(artifacts[artifacts.length - 1]?.id ?? "")
		}
	}, [activeScene.artifacts, selectedArtifactId])

	const updateArtifact = (
		artifactId: string,
		patch: Parameters<typeof updateSceneArtifact>[3]
	) => {
		updateDocument((current) =>
			updateSceneArtifact(current, activeScene.id, artifactId, patch)
		)
	}

	const addArtifactFromPreset = (
		presetId: string,
		position?: { x: number; y: number }
	) => {
		const preset = artifactPresets.find((item) => item.id === presetId)
		if (!preset) return

		const zIndex =
			Math.max(0, ...(activeScene.artifacts ?? []).map((a) => a.zIndex)) + 1
		const artifact = preset.create(`artifact-${preset.id}-${Date.now()}`, zIndex)
		const positionedArtifact = position
			? {
					...artifact,
					x: Math.max(0, Math.min(position.x - artifact.width / 2, 100 - artifact.width)),
					y: Math.max(0, Math.min(position.y - artifact.height / 2, 100 - artifact.height)),
				}
			: artifact

		updateDocument((current) =>
			addSceneArtifact(current, activeScene.id, positionedArtifact)
		)
		setSelectedArtifactId(positionedArtifact.id)
	}

	return (
		<main className="creator-page">
			{/* Left: Project panel */}
			<aside className="creator-page__project panel-chrome">
				<div className="panel-chrome__header">
					<span>Project</span>
					<strong>{document.title}</strong>
				</div>

				<div className="project-bin">
					<div className="project-principle">
						<span>Principle</span>
						<strong>Canvas-first, timeline-aware</strong>
					</div>
					<div>
						<span>Scenes</span>
						<strong>{sceneCount}</strong>
					</div>
					<div>
						<span>Events</span>
						<strong>{eventCount}</strong>
					</div>
					<div>
						<span>Duration</span>
						<strong style={{ fontFamily: "var(--mono)" }}>{formatClock(totalTime)}</strong>
					</div>
				</div>

				<div className="artifact-dock">
					<div className="artifact-dock__header">
						<span>Elements</span>
						<strong>Drag to canvas</strong>
					</div>
					<div className="artifact-dock__items">
						{artifactPresets.map((preset) => (
							<button
								key={preset.id}
								draggable
								onClick={() => addArtifactFromPreset(preset.id)}
								onDragStart={(e) => {
									e.dataTransfer.setData(
										"application/meetingcanvas-artifact",
										preset.id
									)
									e.dataTransfer.effectAllowed = "copy"
								}}
							>
								<span>{preset.kind}</span>
								<strong>{preset.name}</strong>
								<em>{preset.description}</em>
							</button>
						))}
					</div>
				</div>

				<div className="project-scene-list">
					{document.scenes.map((scene) => (
						<button
							key={scene.id}
							className={scene.id === activeScene.id ? "active" : ""}
							onClick={() => selectScene(scene.id)}
						>
							<span className={`scene-kind-badge ${scene.kind}`}>{scene.kind}</span>
							<strong>{scene.title}</strong>
						</button>
					))}
				</div>
			</aside>

			{/* Center: Canvas */}
			<section className="creator-page__composition panel-chrome">
				<div className="canvas-toolbar">
					<span className="canvas-toolbar__scene">
						{activeScene.title}
						<span className="canvas-toolbar__scene-sub">/ {activeScene.layout}</span>
					</span>
					<div className="canvas-toolbar__sep" />
					<span className="canvas-toolbar__zoom-label">100%</span>
					<div className="canvas-toolbar__sep" />
					<button
						className="canvas-toolbar__btn"
						title="Fit to frame"
						aria-label="Fit canvas to frame"
					>
						⊡
					</button>
					<button
						className="canvas-toolbar__btn"
						title="Toggle grid"
						aria-label="Toggle grid overlay"
					>
						⊞
					</button>
				</div>

				<div className="creator-page__stage-frame">
					<div className="creator-page__canvas-shell">
						<div className="creator-page__canvas-hint">
							<span>Drop elements here</span>
							<strong>
								{selectedArtifactId ? "Layer selected" : "No selection"}
							</strong>
						</div>
						<MeetingStage
							activeScene={activeScene}
							autoAdvance={false}
							cameraError={cameraError}
							mediaNavigation={mediaNavigation}
							overlayHidden={false}
							paused={false}
							remainingMs={activeScene.durationMs}
							sceneProgress={sceneProgress}
							setViewerMode={setViewerMode}
							showArtifacts={false}
							viewerMode={false}
							webcamRef={webcamRef}
							onCameraReady={onCameraReady}
							onCameraError={onCameraError}
						/>
						<ArtifactCanvasEditor
							artifacts={activeScene.artifacts}
							selectedArtifactId={selectedArtifactId}
							onDropPreset={addArtifactFromPreset}
							onSelectArtifact={setSelectedArtifactId}
							onUpdateArtifact={updateArtifact}
						/>
					</div>
				</div>
			</section>

			{/* Right: Editor */}
			<section className="creator-page__editor">
				<SceneEditor
					activeScene={activeScene}
					document={document}
					resetScript={resetScript}
					selectScene={selectScene}
					selectedArtifactId={selectedArtifactId}
					onSelectArtifact={setSelectedArtifactId}
					updateDocument={updateDocument}
				/>
			</section>

			{/* Bottom: Timeline */}
			<CreatorTimeline
				activeSceneId={activeScene.id}
				document={document}
				jumpToTimelineEvent={jumpToTimelineEvent}
			/>
		</main>
	)
}
