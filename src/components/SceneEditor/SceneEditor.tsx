import { useEffect, useMemo, useState } from "react"
import {
	MeetingScene,
	SceneDocument,
	SceneLayout,
	SceneTimelineEvent,
	SceneTriggerType,
} from "../../types/meetingCanvas"
import { formatClock } from "../../utils/time"
import {
	getDocumentTotalTime,
	moveTimelineEvent,
	setSceneLayout,
	sortTimeline,
	updateSceneField,
	updateTimelineEvent,
} from "../../utils/sceneDocument"
import "./SceneEditor.css"

type SceneEditorProps = {
	activeScene: MeetingScene
	document: SceneDocument
	jumpToTimelineEvent: (eventId: string) => void
	resetScript: () => void
	selectScene: (sceneId: string) => void
	updateDocument: (updater: (document: SceneDocument) => SceneDocument) => void
}

const sceneLayouts: SceneLayout[] = ["right-panel", "wide", "minimal"]
const triggerTypes: SceneTriggerType[] = ["manual", "time", "gesture", "ai"]

export function SceneEditor({
	activeScene,
	document,
	jumpToTimelineEvent,
	resetScript,
	selectScene,
	updateDocument,
}: SceneEditorProps) {
	const orderedTimeline = useMemo(
		() => sortTimeline(document.timeline),
		[document.timeline]
	)
	const totalTime = Math.max(getDocumentTotalTime(document), 1)
	const [selectedEventId, setSelectedEventId] = useState(
		() =>
			orderedTimeline.find((event) => event.sceneId === activeScene.id)?.id ??
			orderedTimeline[0]?.id ??
			""
	)

	useEffect(() => {
		const activeEvent = orderedTimeline.find(
			(event) => event.sceneId === activeScene.id
		)
		if (activeEvent) {
			setSelectedEventId(activeEvent.id)
		}
	}, [activeScene.id, orderedTimeline])

	const selectedEvent = orderedTimeline.find(
		(event) => event.id === selectedEventId
	)
	const selectedScene = document.scenes.find(
		(scene) => scene.id === selectedEvent?.sceneId
	)

	const selectEvent = (event: SceneTimelineEvent) => {
		setSelectedEventId(event.id)
		jumpToTimelineEvent(event.id)
	}

	if (!selectedEvent || !selectedScene) {
		return (
			<section className="panel-section scene-editor">
				<div className="section-title">
					<div>
						<p className="eyebrow">Scene editor</p>
						<h2>No scene selected</h2>
					</div>
					<button className="link-button" onClick={resetScript}>
						Reset
					</button>
				</div>
			</section>
		)
	}

	return (
		<section className="panel-section scene-editor">
			<div className="section-title">
				<div>
					<p className="eyebrow">Scene editor</p>
					<h2>{document.title}</h2>
				</div>
				<button className="link-button" onClick={resetScript}>
					Reset
				</button>
			</div>

			<TimelineEditor
				events={orderedTimeline}
				scenes={document.scenes}
				selectedEventId={selectedEvent.id}
				totalTime={totalTime}
				onSelect={selectEvent}
			/>

			<CanvasPlacementEditor
				scene={selectedScene}
				onSelectLayout={(layout) =>
					updateDocument((current) =>
						setSceneLayout(current, selectedScene.id, layout)
					)
				}
			/>

			<SceneInspector
				event={selectedEvent}
				scene={selectedScene}
				onMove={(direction) =>
					updateDocument((current) =>
						moveTimelineEvent(current, selectedEvent.id, direction)
					)
				}
				onSelectScene={() => selectScene(selectedScene.id)}
				onUpdateEvent={(patch) =>
					updateDocument((current) =>
						updateTimelineEvent(current, selectedEvent.id, patch)
					)
				}
				onUpdateScene={(field, value) =>
					updateDocument((current) =>
						updateSceneField(current, selectedScene.id, field, value)
					)
				}
			/>
		</section>
	)
}

type TimelineEditorProps = {
	events: SceneTimelineEvent[]
	scenes: MeetingScene[]
	selectedEventId: string
	totalTime: number
	onSelect: (event: SceneTimelineEvent) => void
}

function TimelineEditor({
	events,
	scenes,
	selectedEventId,
	totalTime,
	onSelect,
}: TimelineEditorProps) {
	const sceneById = new Map(scenes.map((scene) => [scene.id, scene]))

	return (
		<div className="scene-editor__timeline">
			<div className="scene-editor__timeline-header">
				<span>Timeline</span>
				<strong>{formatClock(totalTime)}</strong>
			</div>
			<div className="scene-editor__track">
				{events.map((event) => {
					const scene = sceneById.get(event.sceneId)
					const left = (event.startMs / totalTime) * 100
					const width = Math.max((event.durationMs / totalTime) * 100, 8)
					return (
						<button
							key={event.id}
							className={`scene-editor__block ${
								event.id === selectedEventId ? "selected" : ""
							} ${event.enabled ? "" : "disabled"}`}
							style={{ left: `${left}%`, width: `${width}%` }}
							onClick={() => onSelect(event)}
						>
							<span>{formatClock(event.startMs)}</span>
							<strong>{scene?.title ?? "Missing scene"}</strong>
						</button>
					)
				})}
			</div>
		</div>
	)
}

function CanvasPlacementEditor({
	scene,
	onSelectLayout,
}: {
	scene: MeetingScene
	onSelectLayout: (layout: SceneLayout) => void
}) {
	return (
		<div className="scene-editor__canvas">
			<div className="scene-editor__canvas-preview">
				<div className={`scene-editor__region ${scene.layout}`}>
					<span>{scene.layout}</span>
				</div>
				<div className="scene-editor__host-zone">Host camera</div>
			</div>
			<div className="scene-editor__layout-buttons">
				{sceneLayouts.map((layout) => (
					<button
						key={layout}
						className={scene.layout === layout ? "active" : ""}
						onClick={() => onSelectLayout(layout)}
					>
						{layout}
					</button>
				))}
			</div>
		</div>
	)
}

type SceneInspectorProps = {
	event: SceneTimelineEvent
	scene: MeetingScene
	onMove: (direction: "earlier" | "later") => void
	onSelectScene: () => void
	onUpdateEvent: (
		patch: Partial<
			Pick<SceneTimelineEvent, "durationMs" | "enabled" | "trigger">
		>
	) => void
	onUpdateScene: <K extends keyof MeetingScene>(
		field: K,
		value: MeetingScene[K]
	) => void
}

function SceneInspector({
	event,
	scene,
	onMove,
	onSelectScene,
	onUpdateEvent,
	onUpdateScene,
}: SceneInspectorProps) {
	return (
		<div className="scene-editor__inspector">
			<div className="scene-editor__row">
				<label>
					<span>Title</span>
					<input
						value={scene.title}
						onChange={(change) => onUpdateScene("title", change.target.value)}
					/>
				</label>
			</div>

			<div className="scene-editor__row two">
				<label>
					<span>Start</span>
					<input value={formatClock(event.startMs)} readOnly />
				</label>
				<label>
					<span>Duration</span>
					<input
						type="number"
						min={5}
						value={Math.round(event.durationMs / 1000)}
						onChange={(change) =>
							onUpdateEvent({
								durationMs: Number(change.target.value) * 1000,
							})
						}
					/>
				</label>
			</div>

			<div className="scene-editor__row two">
				<label>
					<span>Trigger</span>
					<select
						value={event.trigger}
						onChange={(change) =>
							onUpdateEvent({
								trigger: change.target.value as SceneTriggerType,
							})
						}
					>
						{triggerTypes.map((trigger) => (
							<option key={trigger} value={trigger}>
								{trigger}
							</option>
						))}
					</select>
				</label>
				<label>
					<span>Status</span>
					<select
						value={event.enabled ? "enabled" : "disabled"}
						onChange={(change) =>
							onUpdateEvent({ enabled: change.target.value === "enabled" })
						}
					>
						<option value="enabled">enabled</option>
						<option value="disabled">disabled</option>
					</select>
				</label>
			</div>

			<div className="scene-editor__row">
				<label>
					<span>Eyebrow</span>
					<input
						value={scene.eyebrow}
						onChange={(change) => onUpdateScene("eyebrow", change.target.value)}
					/>
				</label>
			</div>

			<div className="scene-editor__row">
				<label>
					<span>Description</span>
					<textarea
						value={scene.description}
						onChange={(change) =>
							onUpdateScene("description", change.target.value)
						}
					/>
				</label>
			</div>

			<div className="scene-editor__row two">
				<label>
					<span>Cues</span>
					<textarea
						value={scene.cues.join("\n")}
						onChange={(change) =>
							onUpdateScene(
								"cues",
								change.target.value.split("\n").filter(Boolean)
							)
						}
					/>
				</label>
				<label>
					<span>AI moments</span>
					<textarea
						value={scene.aiMoments.join("\n")}
						onChange={(change) =>
							onUpdateScene(
								"aiMoments",
								change.target.value.split("\n").filter(Boolean)
							)
						}
					/>
				</label>
			</div>

			<div className="scene-editor__actions">
				<button onClick={() => onMove("earlier")}>Move earlier</button>
				<button onClick={() => onMove("later")}>Move later</button>
				<button onClick={onSelectScene}>Preview live</button>
			</div>
		</div>
	)
}
