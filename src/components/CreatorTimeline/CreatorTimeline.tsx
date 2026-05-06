import { SceneDocument, SceneTimelineEvent } from "../../types/meetingCanvas"
import { getDocumentTotalTime, sortTimeline } from "../../utils/sceneDocument"
import { formatClock } from "../../utils/time"
import "./CreatorTimeline.css"

type CreatorTimelineProps = {
	activeSceneId: string
	document: SceneDocument
	jumpToTimelineEvent: (eventId: string) => void
	height?: number
}

export function CreatorTimeline({
	activeSceneId,
	document,
	jumpToTimelineEvent,
	height,
}: CreatorTimelineProps) {
	const events = sortTimeline(document.timeline)
	const totalTime = Math.max(getDocumentTotalTime(document), 1)
	const activeEvent =
		events.find((e) => e.sceneId === activeSceneId) ?? events[0]
	const sceneById = new Map(document.scenes.map((s) => [s.id, s]))

	const rulerMarkCount = 12
	const rulerMarks = Array.from({ length: rulerMarkCount + 1 }, (_, i) => {
		const time = (totalTime / rulerMarkCount) * i
		return {
			id: `mark-${i}`,
			left: (i / rulerMarkCount) * 100,
			label: formatClock(time),
		}
	})

	return (
		<section
			className="creator-timeline panel-chrome"
			style={height !== undefined ? { height, minHeight: height } : undefined}
		>
			<div className="creator-timeline__header">
				<div className="creator-timeline__header-left">
					<span className="creator-timeline__title">Timeline</span>
					<span className="creator-timeline__total">{formatClock(totalTime)}</span>
				</div>
				<div className="creator-timeline__header-right">
					<span className="creator-timeline__event-count">
						{events.length} scene{events.length !== 1 ? "s" : ""}
					</span>
					<span className="creator-timeline__cursor">
						{activeEvent ? formatClock(activeEvent.startMs) : "00:00"}
					</span>
				</div>
			</div>

			<div className="creator-timeline__body">
				<div className="creator-timeline__rail-labels">
					<span>Scenes</span>
					<span>Triggers</span>
				</div>
				<div className="creator-timeline__track">
					<div className="creator-timeline__ruler">
						{rulerMarks.map((mark) => (
							<span key={mark.id} style={{ left: `${mark.left}%` }}>
								{mark.label}
							</span>
						))}
					</div>

					{activeEvent && (
						<div
							className="creator-timeline__playhead"
							style={{ left: `${(activeEvent.startMs / totalTime) * 100}%` }}
						/>
					)}

					{events.map((event) => (
						<TimelineBlock
							key={event.id}
							event={event}
							isActive={event.sceneId === activeSceneId}
							sceneTitle={sceneById.get(event.sceneId)?.title ?? "Missing scene"}
							totalTime={totalTime}
							onSelect={() => jumpToTimelineEvent(event.id)}
						/>
					))}
				</div>
			</div>
		</section>
	)
}

function TimelineBlock({
	event,
	isActive,
	sceneTitle,
	totalTime,
	onSelect,
}: {
	event: SceneTimelineEvent
	isActive: boolean
	sceneTitle: string
	totalTime: number
	onSelect: () => void
}) {
	const left = (event.startMs / totalTime) * 100
	const width = Math.max((event.durationMs / totalTime) * 100, 4)

	return (
		<button
			className={`creator-timeline__block${isActive ? " active" : ""}${
				event.enabled ? "" : " disabled"
			}`}
			style={{ left: `${left}%`, width: `${width}%` }}
			onClick={onSelect}
			title={`${sceneTitle} — ${formatClock(event.durationMs)} · ${event.trigger}`}
		>
			<span>{formatClock(event.durationMs)}</span>
			<strong>{sceneTitle}</strong>
			<em>{event.trigger}</em>
		</button>
	)
}
