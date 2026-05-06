import { useEffect, useMemo } from "react"
import {
	MeetingScene,
	SceneArtifact,
	SceneArtifactAnimation,
	SceneDocument,
	SceneLayout,
	SceneTimelineEvent,
	SceneTriggerType,
} from "../../types/meetingCanvas"
import { formatClock } from "../../utils/time"
import {
	moveTimelineEvent,
	moveSceneArtifact,
	removeSceneArtifact,
	sortTimeline,
	updateSceneArtifact,
	updateSceneField,
	updateTimelineEvent,
} from "../../utils/sceneDocument"
import "./SceneEditor.css"

type SceneEditorProps = {
	activeScene: MeetingScene
	document: SceneDocument
	onSelectArtifact: (artifactId: string) => void
	resetScript: () => void
	selectScene: (sceneId: string) => void
	selectedArtifactId: string
	updateDocument: (updater: (document: SceneDocument) => SceneDocument) => void
}

const sceneLayouts: SceneLayout[] = ["right-panel", "wide", "minimal"]
const triggerTypes: SceneTriggerType[] = ["manual", "time", "gesture", "ai"]
const animationTypes: SceneArtifactAnimation[] = ["none", "fade", "rise", "pulse"]

export function SceneEditor({
	activeScene,
	document,
	onSelectArtifact,
	resetScript,
	selectScene,
	selectedArtifactId,
	updateDocument,
}: SceneEditorProps) {
	const orderedTimeline = useMemo(
		() => sortTimeline(document.timeline),
		[document.timeline]
	)
	const selectedEvent = orderedTimeline.find((e) => e.sceneId === activeScene.id)
	const selectedArtifact = activeScene.artifacts?.find(
		(a) => a.id === selectedArtifactId
	)

	useEffect(() => {
		const artifacts = activeScene.artifacts ?? []
		if (!artifacts.some((a) => a.id === selectedArtifactId)) {
			onSelectArtifact(artifacts[artifacts.length - 1]?.id ?? "")
		}
	}, [activeScene.artifacts, onSelectArtifact, selectedArtifactId])

	if (!selectedEvent) {
		return (
			<section className="scene-editor">
				<div className="scene-editor__header">
					<h2>No scene selected</h2>
					<button className="link-button" onClick={resetScript}>
						Reset
					</button>
				</div>
			</section>
		)
	}

	return (
		<section className="scene-editor">
			<div className="scene-editor__header">
				<h2>{document.title}</h2>
				<button className="link-button" onClick={resetScript}>
					Reset
				</button>
			</div>

			<ArtifactLibrary
				scene={activeScene}
				onSelectArtifact={onSelectArtifact}
				selectedArtifactId={selectedArtifactId}
				onUpdateArtifact={(artifactId, patch) =>
					updateDocument((current) =>
						updateSceneArtifact(current, activeScene.id, artifactId, patch)
					)
				}
			/>

			<div className="scene-editor__inspector">
				<SceneInspector
					event={selectedEvent}
					scene={activeScene}
					selectedArtifact={selectedArtifact}
					onMove={(direction) =>
						updateDocument((current) =>
							moveTimelineEvent(current, selectedEvent.id, direction)
						)
					}
					onSelectScene={() => selectScene(activeScene.id)}
					onUpdateEvent={(patch) =>
						updateDocument((current) =>
							updateTimelineEvent(current, selectedEvent.id, patch)
						)
					}
					onUpdateScene={(field, value) =>
						updateDocument((current) =>
							updateSceneField(current, activeScene.id, field, value)
						)
					}
					onUpdateArtifact={(artifactId, patch) =>
						updateDocument((current) =>
							updateSceneArtifact(current, activeScene.id, artifactId, patch)
						)
					}
					onRemoveArtifact={(artifactId) => {
						updateDocument((current) =>
							removeSceneArtifact(current, activeScene.id, artifactId)
						)
						onSelectArtifact("")
					}}
					onMoveArtifact={(artifactId, direction) =>
						updateDocument((current) =>
							moveSceneArtifact(current, activeScene.id, artifactId, direction)
						)
					}
				/>
			</div>
		</section>
	)
}

function ArtifactLibrary({
	scene,
	onSelectArtifact,
	selectedArtifactId,
	onUpdateArtifact,
}: {
	scene: MeetingScene
	onSelectArtifact: (artifactId: string) => void
	selectedArtifactId: string
	onUpdateArtifact: (artifactId: string, patch: Partial<SceneArtifact>) => void
}) {
	const artifacts = [...(scene.artifacts ?? [])].sort((a, b) => b.zIndex - a.zIndex)

	return (
		<div className="scene-editor__artifacts">
			<div className="scene-editor__panel-title">
				<span>Layers</span>
				<strong>{artifacts.length} layer{artifacts.length !== 1 ? "s" : ""}</strong>
			</div>
			<div className="artifact-layers">
				{artifacts.length ? (
					artifacts.map((artifact) => (
						<button
							key={artifact.id}
							className={artifact.id === selectedArtifactId ? "selected" : ""}
							onClick={() => onSelectArtifact(artifact.id)}
						>
							<span
								className={`artifact-layer__vis ${artifact.visible ? "" : "hidden"}`}
								title={artifact.visible ? "Visible" : "Hidden"}
								onClick={(e) => {
									e.stopPropagation()
									onUpdateArtifact(artifact.id, { visible: !artifact.visible })
								}}
							>
								{artifact.visible ? "●" : "○"}
							</span>
							<strong>{artifact.name}</strong>
							<span>{artifact.kind}</span>
							<em>{artifact.visible ? "" : "off"}</em>
						</button>
					))
				) : (
					<p className="scene-editor__empty">
						Drag an element from the left panel onto the canvas.
					</p>
				)}
			</div>
		</div>
	)
}

type SceneInspectorProps = {
	event: SceneTimelineEvent
	scene: MeetingScene
	selectedArtifact?: SceneArtifact
	onMove: (direction: "earlier" | "later") => void
	onSelectScene: () => void
	onUpdateEvent: (
		patch: Partial<Pick<SceneTimelineEvent, "durationMs" | "enabled" | "trigger">>
	) => void
	onUpdateScene: <K extends keyof MeetingScene>(field: K, value: MeetingScene[K]) => void
	onUpdateArtifact: (artifactId: string, patch: Partial<SceneArtifact>) => void
	onRemoveArtifact: (artifactId: string) => void
	onMoveArtifact: (artifactId: string, direction: "up" | "down") => void
}

function SceneInspector({
	event,
	scene,
	selectedArtifact,
	onMove,
	onSelectScene,
	onUpdateEvent,
	onUpdateScene,
	onUpdateArtifact,
	onRemoveArtifact,
	onMoveArtifact,
}: SceneInspectorProps) {
	return (
		<>
			<div className="scene-editor__panel-title">
				<span>Effect Controls</span>
				<strong>{scene.kind}</strong>
			</div>

			<div className="scene-editor__row">
				<label>
					Title
					<input
						value={scene.title}
						onChange={(e) => onUpdateScene("title", e.target.value)}
					/>
				</label>
			</div>

			<div className="scene-editor__row two">
				<label>
					Start
					<input value={formatClock(event.startMs)} readOnly />
				</label>
				<label>
					Duration (s)
					<input
						type="number"
						min={5}
						value={Math.round(event.durationMs / 1000)}
						onChange={(e) => onUpdateEvent({ durationMs: Number(e.target.value) * 1000 })}
					/>
				</label>
			</div>

			<div className="scene-editor__row two">
				<label>
					Trigger
					<select
						value={event.trigger}
						onChange={(e) =>
							onUpdateEvent({ trigger: e.target.value as SceneTriggerType })
						}
					>
						{triggerTypes.map((t) => (
							<option key={t} value={t}>
								{t}
							</option>
						))}
					</select>
				</label>
				<label>
					Canvas region
					<select
						value={scene.layout}
						onChange={(e) => onUpdateScene("layout", e.target.value as SceneLayout)}
					>
						{sceneLayouts.map((l) => (
							<option key={l} value={l}>
								{l}
							</option>
						))}
					</select>
				</label>
			</div>

			<div className="scene-editor__row two">
				<label>
					Status
					<select
						value={event.enabled ? "enabled" : "disabled"}
						onChange={(e) => onUpdateEvent({ enabled: e.target.value === "enabled" })}
					>
						<option value="enabled">enabled</option>
						<option value="disabled">disabled</option>
					</select>
				</label>
				<label>
					Eyebrow
					<input
						value={scene.eyebrow}
						onChange={(e) => onUpdateScene("eyebrow", e.target.value)}
					/>
				</label>
			</div>

			<div className="scene-editor__row">
				<label>
					Description
					<textarea
						value={scene.description}
						onChange={(e) => onUpdateScene("description", e.target.value)}
					/>
				</label>
			</div>

			<div className="scene-editor__row two">
				<label>
					Cues
					<textarea
						value={scene.cues.join("\n")}
						onChange={(e) =>
							onUpdateScene("cues", e.target.value.split("\n").filter(Boolean))
						}
					/>
				</label>
				<label>
					AI moments
					<textarea
						value={scene.aiMoments.join("\n")}
						onChange={(e) =>
							onUpdateScene("aiMoments", e.target.value.split("\n").filter(Boolean))
						}
					/>
				</label>
			</div>

			<div className="scene-editor__actions">
				<button onClick={() => onMove("earlier")}>← Earlier</button>
				<button onClick={() => onMove("later")}>Later →</button>
				<button onClick={onSelectScene}>Preview</button>
			</div>

			{selectedArtifact ? (
				<ArtifactInspector
					artifact={selectedArtifact}
					onMoveArtifact={onMoveArtifact}
					onRemoveArtifact={onRemoveArtifact}
					onUpdateArtifact={onUpdateArtifact}
				/>
			) : (
				<div className="scene-editor__empty-block">
					Select a layer to edit its position, style, and animation.
				</div>
			)}
		</>
	)
}

function ArtifactInspector({
	artifact,
	onMoveArtifact,
	onRemoveArtifact,
	onUpdateArtifact,
}: {
	artifact: SceneArtifact
	onMoveArtifact: (artifactId: string, direction: "up" | "down") => void
	onRemoveArtifact: (artifactId: string) => void
	onUpdateArtifact: (artifactId: string, patch: Partial<SceneArtifact>) => void
}) {
	const updateNum = (field: keyof SceneArtifact, value: string) =>
		onUpdateArtifact(artifact.id, { [field]: Number(value) } as Partial<SceneArtifact>)

	return (
		<div className="artifact-inspector">
			<div className="scene-editor__panel-title">
				<span>Layer Controls</span>
				<strong>{artifact.kind}</strong>
			</div>

			<div className="scene-editor__row two">
				<label>
					Name
					<input
						value={artifact.name}
						onChange={(e) => onUpdateArtifact(artifact.id, { name: e.target.value })}
					/>
				</label>
				<label>
					Visible
					<select
						value={artifact.visible ? "visible" : "hidden"}
						onChange={(e) =>
							onUpdateArtifact(artifact.id, {
								visible: e.target.value === "visible",
							})
						}
					>
						<option value="visible">visible</option>
						<option value="hidden">hidden</option>
					</select>
				</label>
			</div>

			{artifact.kind !== "shape" && artifact.kind !== "image" ? (
				<div className="scene-editor__row">
					<label>
						Text
						<input
							value={artifact.text ?? ""}
							onChange={(e) => onUpdateArtifact(artifact.id, { text: e.target.value })}
						/>
					</label>
				</div>
			) : null}

			{artifact.kind === "image" ? (
				<div className="scene-editor__row">
					<label>
						Image URL
						<input
							value={artifact.imageUrl ?? ""}
							placeholder="/image/1.png or https://..."
							onChange={(e) =>
								onUpdateArtifact(artifact.id, { imageUrl: e.target.value })
							}
						/>
					</label>
				</div>
			) : null}

			<div className="scene-editor__row two">
				<label>
					X %
					<input
						type="number"
						min={0}
						max={100}
						value={artifact.x}
						onChange={(e) => updateNum("x", e.target.value)}
					/>
				</label>
				<label>
					Y %
					<input
						type="number"
						min={0}
						max={100}
						value={artifact.y}
						onChange={(e) => updateNum("y", e.target.value)}
					/>
				</label>
			</div>

			<div className="scene-editor__row two">
				<label>
					Width %
					<input
						type="number"
						min={4}
						max={100}
						value={artifact.width}
						onChange={(e) => updateNum("width", e.target.value)}
					/>
				</label>
				<label>
					Height %
					<input
						type="number"
						min={4}
						max={100}
						value={artifact.height}
						onChange={(e) => updateNum("height", e.target.value)}
					/>
				</label>
			</div>

			<div className="scene-editor__row two">
				<label>
					Text color
					<input
						type="color"
						value={artifact.color}
						onChange={(e) => onUpdateArtifact(artifact.id, { color: e.target.value })}
					/>
				</label>
				<label>
					Background
					<input
						value={artifact.background}
						onChange={(e) =>
							onUpdateArtifact(artifact.id, { background: e.target.value })
						}
					/>
				</label>
			</div>

			<div className="scene-editor__row two">
				<label>
					Opacity
					<input
						type="number"
						min={0}
						max={1}
						step={0.05}
						value={artifact.opacity}
						onChange={(e) => updateNum("opacity", e.target.value)}
					/>
				</label>
				<label>
					Animation
					<select
						value={artifact.animation}
						onChange={(e) =>
							onUpdateArtifact(artifact.id, {
								animation: e.target.value as SceneArtifactAnimation,
							})
						}
					>
						{animationTypes.map((a) => (
							<option key={a} value={a}>
								{a}
							</option>
						))}
					</select>
				</label>
			</div>

			<div className="scene-editor__actions">
				<button onClick={() => onMoveArtifact(artifact.id, "down")}>↓ Down</button>
				<button onClick={() => onMoveArtifact(artifact.id, "up")}>↑ Up</button>
				<button
					onClick={() => onRemoveArtifact(artifact.id)}
					style={{
						color: "var(--red)",
						borderColor: "rgba(224,82,82,0.3)",
						background: "rgba(224,82,82,0.08)",
					}}
				>
					Delete
				</button>
			</div>
		</div>
	)
}
