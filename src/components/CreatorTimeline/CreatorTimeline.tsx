import { useRef, useState } from "react"
import {
	MIN_SCENE_DURATION_MS,
	getDocumentTotalTime,
	reorderTimelineEvent,
	setSceneTrigger,
	sortTimeline,
	updateTimelineEvent,
} from "../../utils/sceneDocument"
import {
	SceneDocument,
	SceneTimelineEvent,
	SceneTriggerType,
} from "../../types/meetingCanvas"
import { getSceneTemplate } from "../../scene-templates/registry"
import { formatClock } from "../../utils/time"
import "./CreatorTimeline.css"

type CreatorTimelineProps = {
	activeSceneId: string
	document: SceneDocument
	jumpToTimelineEvent: (eventId: string) => void
	sceneProgress: number
	updateDocument: (updater: (doc: SceneDocument) => SceneDocument) => void
	height?: number
}

type DragState = {
	mode: "resize" | "reorder"
	eventId: string
	startX: number
	startDurationMs: number
	trackWidth: number
	blockStartPx: number
	blockWidthPx: number
	hasMoved: boolean
}

type MoveOffset = { id: string; deltaX: number } | null

const TRIGGER_LABELS: Record<string, string> = {
	manual: "M",
	time: "T",
	gesture: "G",
	ai: "AI",
}

const TRIGGER_CYCLE: SceneTriggerType[] = ["manual", "time", "gesture", "ai"]
const nextTrigger = (current: SceneTriggerType): SceneTriggerType =>
	TRIGGER_CYCLE[(TRIGGER_CYCLE.indexOf(current) + 1) % TRIGGER_CYCLE.length]

function computeDropLeft(
	events: SceneTimelineEvent[],
	dropIndex: number,
	totalTime: number
): number {
	if (events.length === 0) return 0
	if (dropIndex >= events.length) {
		const last = events[events.length - 1]
		return ((last.startMs + last.durationMs) / totalTime) * 100
	}
	return (events[dropIndex].startMs / totalTime) * 100
}

export function CreatorTimeline({
	activeSceneId,
	document,
	jumpToTimelineEvent,
	sceneProgress,
	updateDocument,
	height,
}: CreatorTimelineProps) {
	const trackRef = useRef<HTMLDivElement>(null)
	const dragRef = useRef<DragState | null>(null)
	const [moveOffset, setMoveOffset] = useState<MoveOffset>(null)
	const [dropIndex, setDropIndex] = useState<number | null>(null)

	const events = sortTimeline(document.timeline)
	const totalTime = Math.max(getDocumentTotalTime(document), 1)
	const sceneById = new Map(document.scenes.map((s) => [s.id, s]))

	const activeEvent = events.find((e) => e.sceneId === activeSceneId) ?? events[0]
	const cursorMs = activeEvent
		? activeEvent.startMs + sceneProgress * activeEvent.durationMs
		: 0
	const cursorPct = totalTime ? (cursorMs / totalTime) * 100 : 0

	const rulerMarkCount = 12
	const rulerMarks = Array.from({ length: rulerMarkCount + 1 }, (_, i) => ({
		id: `mark-${i}`,
		left: (i / rulerMarkCount) * 100,
		label: formatClock((totalTime / rulerMarkCount) * i),
	}))

	// ── Drag initiation from block body ──────────────────────────────────────

	const startReorder = (e: React.PointerEvent, eventId: string) => {
		e.stopPropagation()
		if (!trackRef.current) return
		const rect = trackRef.current.getBoundingClientRect()
		const event = events.find((ev) => ev.id === eventId)
		if (!event) return
		trackRef.current.setPointerCapture(e.pointerId)
		dragRef.current = {
			mode: "reorder",
			eventId,
			startX: e.clientX,
			startDurationMs: event.durationMs,
			trackWidth: rect.width,
			blockStartPx: (event.startMs / totalTime) * rect.width,
			blockWidthPx: (event.durationMs / totalTime) * rect.width,
			hasMoved: false,
		}
		window.document.body.style.userSelect = "none"
	}

	// ── Drag initiation from resize handle ───────────────────────────────────

	const startResize = (
		e: React.PointerEvent,
		eventId: string,
		durationMs: number
	) => {
		e.stopPropagation()
		if (!trackRef.current) return
		const rect = trackRef.current.getBoundingClientRect()
		trackRef.current.setPointerCapture(e.pointerId)
		dragRef.current = {
			mode: "resize",
			eventId,
			startX: e.clientX,
			startDurationMs: durationMs,
			trackWidth: rect.width,
			blockStartPx: 0,
			blockWidthPx: 0,
			hasMoved: false,
		}
		window.document.body.style.userSelect = "none"
		window.document.body.style.cursor = "ew-resize"
	}

	// ── Track-level pointer handlers (receive captured events) ───────────────

	const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
		const drag = dragRef.current
		if (!drag) return
		drag.hasMoved = true

		if (drag.mode === "resize") {
			const deltaPx = e.clientX - drag.startX
			const deltaDuration = (deltaPx / drag.trackWidth) * totalTime
			const newDuration = Math.max(
				MIN_SCENE_DURATION_MS,
				drag.startDurationMs + deltaDuration
			)
			updateDocument((doc) =>
				updateTimelineEvent(doc, drag.eventId, { durationMs: newDuration })
			)
		} else {
			const deltaX = e.clientX - drag.startX
			setMoveOffset({ id: drag.eventId, deltaX })

			// Determine drop index from dragged block center
			const centerPx = drag.blockStartPx + drag.blockWidthPx / 2 + deltaX
			const centerMs = (centerPx / drag.trackWidth) * totalTime
			const fromIdx = events.findIndex((ev) => ev.id === drag.eventId)
			const others = events.filter((ev) => ev.id !== drag.eventId)
			const insertAfter = others.filter(
				(ev) => ev.startMs + ev.durationMs / 2 < centerMs
			).length
			const raw = insertAfter > fromIdx ? insertAfter - 1 : insertAfter
			setDropIndex(Math.max(0, Math.min(raw, events.length - 1)))
		}
	}

	const handlePointerUp = (_e: React.PointerEvent<HTMLDivElement>) => {
		const drag = dragRef.current
		if (!drag) return

		if (!drag.hasMoved) {
			// Treat as click
			jumpToTimelineEvent(drag.eventId)
		} else if (drag.mode === "reorder" && dropIndex !== null) {
			updateDocument((doc) =>
				reorderTimelineEvent(doc, drag.eventId, dropIndex)
			)
		}

		dragRef.current = null
		setMoveOffset(null)
		setDropIndex(null)
		window.document.body.style.userSelect = ""
		window.document.body.style.cursor = ""
	}

	// ── Ruler click to jump ───────────────────────────────────────────────────

	const handleRulerClick = (e: React.MouseEvent<HTMLDivElement>) => {
		if (!events.length) return
		const rect = (e.currentTarget as HTMLDivElement).getBoundingClientRect()
		const frac = (e.clientX - rect.left) / rect.width
		const clickMs = frac * totalTime
		const nearest = [...events].sort(
			(a, b) => Math.abs(a.startMs - clickMs) - Math.abs(b.startMs - clickMs)
		)[0]
		if (nearest) jumpToTimelineEvent(nearest.id)
	}

	const dropLeft =
		dropIndex !== null ? computeDropLeft(events, dropIndex, totalTime) : null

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
					<span className="creator-timeline__cursor">{formatClock(cursorMs)}</span>
				</div>
			</div>

			<div className="creator-timeline__body">
				<div className="creator-timeline__rail-labels">
					<span>Scenes</span>
					<span>Triggers</span>
				</div>

				<div
					ref={trackRef}
					className={`creator-timeline__track${dragRef.current?.mode === "reorder" ? " is-reordering" : ""}`}
					onPointerMove={handlePointerMove}
					onPointerUp={handlePointerUp}
					onPointerCancel={handlePointerUp}
				>
					{/* Ruler */}
					<div className="creator-timeline__ruler" onClick={handleRulerClick}>
						{rulerMarks.map((mark) => (
							<span key={mark.id} style={{ left: `${mark.left}%` }}>
								{mark.label}
							</span>
						))}
					</div>

					{/* Blue playhead — selected scene start */}
					{activeEvent && (
						<div
							className="creator-timeline__playhead"
							style={{ left: `${(activeEvent.startMs / totalTime) * 100}%` }}
						/>
					)}

					{/* Green live cursor — current playback position */}
					<div
						className="creator-timeline__cursor-line"
						style={{ left: `${cursorPct}%` }}
					/>

					{/* Drop indicator */}
					{dropLeft !== null && (
						<div
							className="creator-timeline__drop-indicator"
							style={{ left: `${dropLeft}%` }}
						/>
					)}

					{/* Scene blocks */}
					{events.map((event) => {
						const scene = sceneById.get(event.sceneId)
						const kindColor = scene
							? getSceneTemplate(scene.template).accent
							: "#4d90f0"
						const isDragging = moveOffset?.id === event.id
						const leftPct = (event.startMs / totalTime) * 100
						const widthPct = Math.max((event.durationMs / totalTime) * 100, 1.5)

						return (
							<div
								key={event.id}
								role="button"
								tabIndex={0}
								className={[
									"creator-timeline__block",
									event.sceneId === activeSceneId ? "active" : "",
									isDragging ? "dragging" : "",
									event.enabled ? "" : "disabled",
								]
									.filter(Boolean)
									.join(" ")}
								style={
									{
										left: `${leftPct}%`,
										width: `${widthPct}%`,
										transform: isDragging
											? `translateX(${moveOffset.deltaX}px)`
											: undefined,
										"--kind-color": kindColor,
									} as React.CSSProperties
								}
								onPointerDown={(e) => startReorder(e, event.id)}
								onKeyDown={(e) => {
									if (e.key === "Enter" || e.key === " ") {
										e.preventDefault()
										jumpToTimelineEvent(event.id)
									}
								}}
								title={`${scene?.title ?? "?"} — ${formatClock(event.durationMs)} · ${event.trigger}`}
							>
								<span className="creator-timeline__block-dur">
									{formatClock(event.durationMs)}
								</span>
								<strong className="creator-timeline__block-title">
									{scene?.title ?? "—"}
								</strong>
								<div
									className="creator-timeline__resize-handle"
									onPointerDown={(e) =>
										startResize(e, event.id, event.durationMs)
									}
								/>
							</div>
						)
					})}

					{/* Trigger chips */}
					{events.map((event) => {
						const leftPct = (event.startMs / totalTime) * 100
						const widthPct = Math.max((event.durationMs / totalTime) * 100, 1.5)
						return (
							<div
								key={`chip-${event.id}`}
								className="creator-timeline__trigger-chip"
								style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
							>
								<button
									type="button"
									data-trigger={event.trigger}
									title={`Trigger: ${event.trigger} — click to change`}
									onPointerDown={(e) => e.stopPropagation()}
									onClick={(e) => {
										e.stopPropagation()
										updateDocument((doc) =>
											setSceneTrigger(doc, event.id, nextTrigger(event.trigger))
										)
									}}
								>
									{TRIGGER_LABELS[event.trigger] ?? event.trigger}
								</button>
							</div>
						)
					})}
				</div>
			</div>
		</section>
	)
}
