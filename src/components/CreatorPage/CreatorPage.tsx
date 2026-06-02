import { useEffect, useState } from "react"
import { ArtifactCanvasEditor } from "../ArtifactCanvasEditor/ArtifactCanvasEditor"
import { CreatorTimeline } from "../CreatorTimeline/CreatorTimeline"
import { ElementPalette } from "../ElementPalette/ElementPalette"
import { PanelDragger } from "../PanelDragger/PanelDragger"
import { SceneEditor } from "../SceneEditor/SceneEditor"
import { MeetingStage } from "../MeetingStage/MeetingStage"
import { artifactPresets } from "../../data/artifactPresets"
import {
	MediaNavigationSignal,
	MeetingScene,
	SceneDocument,
	SceneTemplateId,
} from "../../types/meetingCanvas"
import {
	getSceneTemplate,
	sceneTemplateList,
} from "../../scene-templates/registry"
import { uid } from "../../utils/ids"
import { formatClock } from "../../utils/time"
import {
	addSceneArtifact,
	getDocumentTotalTime,
	updateSceneArtifact,
} from "../../utils/sceneDocument"

type CreatorPageProps = {
	activeScene: MeetingScene
	addNewScene: (template: SceneTemplateId) => void
	cameraError: string
	document: SceneDocument
	duplicateScene: (sceneId: string) => void
	jumpToTimelineEvent: (eventId: string) => void
	mediaNavigation?: MediaNavigationSignal
	onCameraError: (error: string) => void
	onCameraReady: () => void
	removeScene: (sceneId: string) => void
	resetScript: () => void
	sceneProgress: number
	selectScene: (sceneId: string) => void
	setViewerMode: (updater: (current: boolean) => boolean) => void
	updateDocument: (updater: (document: SceneDocument) => SceneDocument) => void
	webcamRef: React.RefObject<import("react-webcam").default>
}

const MIN_LEFT = 160
const MAX_LEFT = 420
const MIN_RIGHT = 240
const MAX_RIGHT = 520
const MIN_TIMELINE = 96
const MAX_TIMELINE = 320

export function CreatorPage({
	activeScene,
	addNewScene,
	cameraError,
	document,
	duplicateScene,
	jumpToTimelineEvent,
	mediaNavigation,
	onCameraError,
	onCameraReady,
	removeScene,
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
	const [showGrid, setShowGrid] = useState(false)
	const [showAddMenu, setShowAddMenu] = useState(false)

	const [leftWidth, setLeftWidth] = useState(240)
	const [rightWidth, setRightWidth] = useState(320)
	const [timelineHeight, setTimelineHeight] = useState(140)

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
		const artifact = preset.create(uid(`artifact-${preset.id}`), zIndex)
		const positionedArtifact = position
			? {
					...artifact,
					x: Math.max(
						0,
						Math.min(position.x - artifact.width / 2, 100 - artifact.width)
					),
					y: Math.max(
						0,
						Math.min(
							position.y - artifact.height / 2,
							100 - artifact.height
						)
					),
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
			<aside
				className="creator-page__project panel-chrome"
				style={{ width: leftWidth, minWidth: leftWidth }}
			>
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
						<strong style={{ fontFamily: "var(--mono)" }}>
							{formatClock(totalTime)}
						</strong>
					</div>
				</div>

				<ElementPalette onAdd={addArtifactFromPreset} />

				<div className="project-scene-list">
					{document.scenes.map((scene) => {
						const event = document.timeline.find(
							(e) => e.sceneId === scene.id
						)
						const isDisabled = event ? !event.enabled : false
						const accent = getSceneTemplate(scene.template).accent
						return (
							<button
								key={scene.id}
								className={`${scene.id === activeScene.id ? "active" : ""} ${isDisabled ? "disabled" : ""}`}
								onClick={() =>
									isDisabled ? undefined : selectScene(scene.id)
								}
								title={
									isDisabled
										? "Scene is disabled — enable it in the inspector to select"
										: undefined
								}
								style={
									{
										"--scene-accent": accent,
										...(isDisabled
											? { opacity: 0.4, cursor: "not-allowed" }
											: {}),
									} as React.CSSProperties
								}
							>
								<span className="scene-kind-badge">{scene.template}</span>
								<strong>{scene.title}</strong>
								<em className="scene-duration">
									{formatClock(scene.durationMs)}
								</em>
							</button>
						)
					})}

					{/* Add scene menu */}
					<div className="scene-add-wrapper">
						<button
							className="scene-add-btn"
							onClick={() => setShowAddMenu((s) => !s)}
						>
							+ Add scene
						</button>
						{showAddMenu && (
							<div className="scene-add-menu">
								<div className="scene-add-menu__title">Add a scene</div>
								{sceneTemplateList.map((template) => (
									<button
										key={template.id}
										className="scene-add-item"
										onClick={() => {
											addNewScene(template.id)
											setShowAddMenu(false)
										}}
										style={
											{
												"--scene-accent": template.accent,
											} as React.CSSProperties
										}
									>
										<span className="scene-add-item__dot" />
										<span className="scene-add-item__text">
											<strong>{template.label}</strong>
											<em>{template.description}</em>
										</span>
									</button>
								))}
							</div>
						)}
					</div>
				</div>
			</aside>

			<PanelDragger
				direction="vertical"
				onResize={(delta) =>
					setLeftWidth((w) =>
						Math.max(MIN_LEFT, Math.min(MAX_LEFT, w + delta))
					)
				}
			/>

			{/* Center column: canvas + timeline */}
			<div className="creator-page__center">
				<section className="creator-page__composition panel-chrome">
					<div className="canvas-toolbar">
						<span className="canvas-toolbar__scene">
							{activeScene.title}
							<span className="canvas-toolbar__scene-sub">
								/ {activeScene.layout}
							</span>
						</span>
						<div className="canvas-toolbar__sep" />
						<span className="canvas-toolbar__zoom-label">100%</span>
						<div className="canvas-toolbar__sep" />
						<button
							className="canvas-toolbar__btn"
							title="Fit to frame"
							aria-label="Fit canvas to frame"
							onClick={() => {
								const frame =
									window.document.querySelector(
										".creator-page__stage-frame"
									)
								frame?.scrollIntoView({
									behavior: "smooth",
									block: "center",
								})
							}}
						>
							⊡
						</button>
						<button
							className={`canvas-toolbar__btn ${showGrid ? "active" : ""}`}
							title="Toggle grid"
							aria-label="Toggle grid overlay"
							onClick={() => setShowGrid((g) => !g)}
						>
							⊞
						</button>
					</div>

					<div className="creator-page__stage-frame">
						<div
							className={`creator-page__canvas-shell ${showGrid ? "show-grid" : ""}`}
						>
							<div className="creator-page__canvas-hint">
								<span>Drop elements here</span>
								<strong>
									{selectedArtifactId
										? "Layer selected"
										: "No selection"}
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
								snap={showGrid}
							/>
						</div>
					</div>
				</section>

				<PanelDragger
					direction="horizontal"
					onResize={(delta) =>
						setTimelineHeight((h) =>
							Math.max(
								MIN_TIMELINE,
								Math.min(MAX_TIMELINE, h - delta)
							)
						)
					}
				/>

				<CreatorTimeline
					activeSceneId={activeScene.id}
					document={document}
					jumpToTimelineEvent={jumpToTimelineEvent}
					sceneProgress={sceneProgress}
					updateDocument={updateDocument}
					height={timelineHeight}
				/>
			</div>

			<PanelDragger
				direction="vertical"
				onResize={(delta) =>
					setRightWidth((w) =>
						Math.max(MIN_RIGHT, Math.min(MAX_RIGHT, w - delta))
					)
				}
			/>

			{/* Right: Inspector */}
			<section
				className="creator-page__editor"
				style={{ width: rightWidth, minWidth: rightWidth }}
			>
				<SceneEditor
					activeScene={activeScene}
					document={document}
					duplicateScene={duplicateScene}
					removeScene={removeScene}
					resetScript={resetScript}
					selectScene={selectScene}
					selectedArtifactId={selectedArtifactId}
					onSelectArtifact={setSelectedArtifactId}
					updateDocument={updateDocument}
				/>
			</section>
		</main>
	)
}
