import { useEffect, useMemo } from "react"
import {
	ArtifactReveal,
	MeetingScene,
	SceneArtifact,
	SceneArtifactAnimation,
	SceneData,
	SceneDocument,
	SceneLayout,
	SceneTimelineEvent,
	SceneTransition,
	SceneTriggerType,
} from "../../types/meetingCanvas"
import { getSceneTemplate, parseSceneData } from "../../scene-templates/registry"
import { formatClock } from "../../utils/time"
import {
	exportDocument,
	importDocument,
	moveTimelineEvent,
	moveSceneArtifact,
	removeSceneArtifact,
	sortTimeline,
	updateSceneArtifact,
	updateSceneData,
	updateSceneField,
	updateTimelineEvent,
} from "../../utils/sceneDocument"
import "./SceneEditor.css"

type SceneEditorProps = {
	activeScene: MeetingScene
	document: SceneDocument
	duplicateScene: (sceneId: string) => void
	onSelectArtifact: (artifactId: string) => void
	removeScene: (sceneId: string) => void
	resetScript: () => void
	selectScene: (sceneId: string) => void
	selectedArtifactId: string
	updateDocument: (updater: (document: SceneDocument) => SceneDocument) => void
}

const sceneLayouts: SceneLayout[] = ["right-panel", "wide", "minimal"]
const triggerTypes: SceneTriggerType[] = ["manual", "time", "gesture", "ai"]
const transitionTypes: SceneTransition[] = ["cut", "fade", "rise", "slide", "zoom"]
const animationTypes: SceneArtifactAnimation[] = [
	"none",
	"fade",
	"rise",
	"fall",
	"slide-left",
	"slide-right",
	"scale",
	"pop",
	"blur",
	"pulse",
	"typewriter",
]

export function SceneEditor({
	activeScene,
	document,
	duplicateScene,
	onSelectArtifact,
	removeScene,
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

	const handleReset = () => {
		if (window.confirm("Reset all scenes to defaults? This will clear your undo history.")) {
			resetScript()
		}
	}

	const handleImport = async () => {
		const imported = await importDocument()
		if (imported) {
			if (window.confirm("Replace current document with imported file?")) {
				updateDocument(() => imported)
			}
		}
	}

	if (!selectedEvent) {
		return (
			<section className="scene-editor">
				<div className="scene-editor__header">
					<h2>No scene selected</h2>
					<button className="link-button" onClick={handleReset}>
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
				<div style={{ display: "flex", gap: 6 }}>
					<button
						className="link-button"
						onClick={() => exportDocument(document)}
					>
						Export
					</button>
					<button className="link-button" onClick={handleImport}>
						Import
					</button>
					<button className="link-button" onClick={handleReset}>
						Reset
					</button>
				</div>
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
					onDeleteScene={() => {
						if (
							window.confirm(
								`Delete "${activeScene.title}"? This cannot be undone.`
							)
						) {
							removeScene(activeScene.id)
						}
					}}
					onDuplicateScene={() => duplicateScene(activeScene.id)}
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
					onUpdateData={(data) =>
						updateDocument((current) =>
							updateSceneData(current, activeScene.id, data)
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
				<strong>
					{artifacts.length} layer{artifacts.length !== 1 ? "s" : ""}
				</strong>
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
									onUpdateArtifact(artifact.id, {
										visible: !artifact.visible,
									})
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

function LayoutIcon({ layout }: { layout: SceneLayout }) {
	const w = 24
	const h = 16
	if (layout === "right-panel") {
		return (
			<svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
				<rect width={w} height={h} rx={2} fill="var(--bg-input)" />
				<rect x={15} y={1} width={8} height={14} rx={1} fill="var(--accent)" opacity={0.5} />
			</svg>
		)
	}
	if (layout === "wide") {
		return (
			<svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
				<rect width={w} height={h} rx={2} fill="var(--bg-input)" />
				<rect x={1} y={3} width={22} height={10} rx={1} fill="var(--accent)" opacity={0.5} />
			</svg>
		)
	}
	return (
		<svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
			<rect width={w} height={h} rx={2} fill="var(--bg-input)" />
			<rect x={6} y={4} width={12} height={8} rx={1} fill="var(--accent)" opacity={0.5} />
		</svg>
	)
}

type SceneInspectorProps = {
	event: SceneTimelineEvent
	scene: MeetingScene
	selectedArtifact?: SceneArtifact
	onDeleteScene: () => void
	onDuplicateScene: () => void
	onMove: (direction: "earlier" | "later") => void
	onSelectScene: () => void
	onUpdateEvent: (
		patch: Partial<Pick<SceneTimelineEvent, "durationMs" | "enabled" | "trigger">>
	) => void
	onUpdateScene: <K extends keyof MeetingScene>(
		field: K,
		value: MeetingScene[K]
	) => void
	onUpdateData: (data: SceneData) => void
	onUpdateArtifact: (artifactId: string, patch: Partial<SceneArtifact>) => void
	onRemoveArtifact: (artifactId: string) => void
	onMoveArtifact: (artifactId: string, direction: "up" | "down") => void
}

function SceneInspector({
	event,
	scene,
	selectedArtifact,
	onDeleteScene,
	onDuplicateScene,
	onMove,
	onSelectScene,
	onUpdateEvent,
	onUpdateScene,
	onUpdateData,
	onUpdateArtifact,
	onRemoveArtifact,
	onMoveArtifact,
}: SceneInspectorProps) {
	const template = getSceneTemplate(scene.template)
	const TemplateEditor = template.Editor
	const value = parseSceneData(scene)

	return (
		<>
			<div className="scene-editor__panel-title">
				<span>Content</span>
				<strong>{template.label}</strong>
			</div>

			<div className="scene-editor__template">
				<TemplateEditor value={value} onChange={onUpdateData} />
			</div>

			<div className="scene-editor__panel-title">
				<span>Scene</span>
				<strong>{scene.template}</strong>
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
						onChange={(e) =>
							onUpdateEvent({
								durationMs: Number(e.target.value) * 1000,
							})
						}
					/>
				</label>
			</div>

			<div className="scene-editor__row two">
				<label>
					Trigger
					<select
						value={event.trigger}
						onChange={(e) =>
							onUpdateEvent({
								trigger: e.target.value as SceneTriggerType,
							})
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
					<div className="scene-editor__layout-buttons">
						{sceneLayouts.map((layout) => (
							<button
								key={layout}
								className={scene.layout === layout ? "active" : ""}
								onClick={() => onUpdateScene("layout", layout)}
								title={layout}
							>
								<LayoutIcon layout={layout} />
							</button>
						))}
					</div>
				</label>
			</div>

			<div className="scene-editor__row two">
				<label>
					Status
					<select
						value={event.enabled ? "enabled" : "disabled"}
						onChange={(e) =>
							onUpdateEvent({
								enabled: e.target.value === "enabled",
							})
						}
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
					Transition in
					<select
						value={scene.transition ?? "rise"}
						onChange={(e) =>
							onUpdateScene("transition", e.target.value as SceneTransition)
						}
					>
						{transitionTypes.map((tr) => (
							<option key={tr} value={tr}>
								{tr}
							</option>
						))}
					</select>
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
							onUpdateScene(
								"cues",
								e.target.value.split("\n").filter(Boolean)
							)
						}
					/>
				</label>
				<label>
					AI moments
					<textarea
						value={scene.aiMoments.join("\n")}
						onChange={(e) =>
							onUpdateScene(
								"aiMoments",
								e.target.value.split("\n").filter(Boolean)
							)
						}
					/>
				</label>
			</div>

			<div className="scene-editor__actions">
				<button onClick={() => onMove("earlier")}>&larr; Earlier</button>
				<button onClick={() => onMove("later")}>Later &rarr;</button>
				<button onClick={onSelectScene}>Preview</button>
				<button onClick={onDuplicateScene}>Duplicate</button>
				<button className="btn-danger" onClick={onDeleteScene}>
					Delete scene
				</button>
			</div>

			{selectedArtifact ? (
				<ArtifactInspector
					artifact={selectedArtifact}
					siblings={(scene.artifacts ?? []).filter(
						(a) => a.id !== selectedArtifact.id
					)}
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
	siblings,
	onMoveArtifact,
	onRemoveArtifact,
	onUpdateArtifact,
}: {
	artifact: SceneArtifact
	siblings: SceneArtifact[]
	onMoveArtifact: (artifactId: string, direction: "up" | "down") => void
	onRemoveArtifact: (artifactId: string) => void
	onUpdateArtifact: (artifactId: string, patch: Partial<SceneArtifact>) => void
}) {
	const updateNum = (field: keyof SceneArtifact, value: string) =>
		onUpdateArtifact(artifact.id, {
			[field]: Number(value),
		} as Partial<SceneArtifact>)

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
						onChange={(e) =>
							onUpdateArtifact(artifact.id, { name: e.target.value })
						}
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

			{artifact.kind !== "shape" &&
			artifact.kind !== "image" &&
			artifact.kind !== "divider" &&
			artifact.kind !== "arrow" ? (
				<div className="scene-editor__row">
					<label>
						{artifact.kind === "icon"
							? "Glyph / emoji"
							: artifact.kind === "progress"
								? "Label"
								: "Text"}
						<input
							value={artifact.text ?? ""}
							onChange={(e) =>
								onUpdateArtifact(artifact.id, {
									text: e.target.value,
								})
							}
						/>
					</label>
				</div>
			) : null}

			{artifact.kind === "progress" ? (
				<div className="scene-editor__row">
					<label>
						Fill %
						<input
							type="number"
							min={0}
							max={100}
							value={artifact.value ?? 0}
							onChange={(e) =>
								onUpdateArtifact(artifact.id, {
									value: Math.max(0, Math.min(100, Number(e.target.value))),
								})
							}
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
								onUpdateArtifact(artifact.id, {
									imageUrl: e.target.value,
								})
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
						onChange={(e) =>
							onUpdateArtifact(artifact.id, {
								color: e.target.value,
							})
						}
					/>
				</label>
				<label>
					Background
					<input
						value={artifact.background}
						onChange={(e) =>
							onUpdateArtifact(artifact.id, {
								background: e.target.value,
							})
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

			<div className="scene-editor__panel-title">
				<span>Reveal &amp; timing</span>
				<strong>{artifact.revealOn ?? "scene"}</strong>
			</div>

			<div className="scene-editor__row two">
				<label>
					Delay (ms)
					<input
						type="number"
						min={0}
						step={50}
						value={artifact.delayMs ?? 0}
						onChange={(e) =>
							onUpdateArtifact(artifact.id, {
								delayMs: Math.max(0, Number(e.target.value)),
							})
						}
					/>
				</label>
				<label>
					Anim (ms)
					<input
						type="number"
						min={0}
						step={50}
						value={artifact.durationMs ?? 450}
						onChange={(e) =>
							onUpdateArtifact(artifact.id, {
								durationMs: Math.max(0, Number(e.target.value)),
							})
						}
					/>
				</label>
			</div>

			<div className="scene-editor__row two">
				<label>
					Reveal on
					<select
						value={artifact.revealOn ?? "scene"}
						onChange={(e) =>
							onUpdateArtifact(artifact.id, {
								revealOn: e.target.value as ArtifactReveal,
							})
						}
					>
						<option value="scene">scene time</option>
						<option value="step">build step</option>
						<option value="after">after element</option>
					</select>
				</label>
				{artifact.revealOn === "step" ? (
					<label>
						Step #
						<input
							type="number"
							min={1}
							value={artifact.step ?? 1}
							onChange={(e) =>
								onUpdateArtifact(artifact.id, {
									step: Math.max(1, Number(e.target.value)),
								})
							}
						/>
					</label>
				) : artifact.revealOn === "after" ? (
					<label>
						After
						<select
							value={artifact.dependsOn ?? ""}
							onChange={(e) =>
								onUpdateArtifact(artifact.id, {
									dependsOn: e.target.value || undefined,
								})
							}
						>
							<option value="">— pick element —</option>
							{siblings.map((s) => (
								<option key={s.id} value={s.id}>
									{s.name}
								</option>
							))}
						</select>
					</label>
				) : (
					<label>
						Appears
						<input value="on scene time" readOnly />
					</label>
				)}
			</div>

			<div className="scene-editor__actions">
				<button onClick={() => onMoveArtifact(artifact.id, "down")}>
					&darr; Down
				</button>
				<button onClick={() => onMoveArtifact(artifact.id, "up")}>
					&uarr; Up
				</button>
				<button className="btn-danger" onClick={() => onRemoveArtifact(artifact.id)}>
					Delete
				</button>
			</div>
		</div>
	)
}
