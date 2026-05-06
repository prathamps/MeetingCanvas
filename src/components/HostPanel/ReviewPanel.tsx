import { MeetingScene } from "../../types/meetingCanvas"
import { formatClock } from "../../utils/time"

type ReviewPanelProps = {
	scenes: MeetingScene[]
	activeScene: MeetingScene
	lastAiMoment: string
}

export function ReviewPanel({ scenes, activeScene, lastAiMoment }: ReviewPanelProps) {
	const totalMs = scenes.reduce((sum, s) => sum + s.durationMs, 0)
	const enabledCount = scenes.filter((s) => s.enabled).length

	return (
		<section className="panel-section review-panel">
			<div>
				<p className="eyebrow">Session review</p>
				<h2>Run summary</h2>
				<p>
					MeetingCanvas runs live visual facilitation: scenes for presence,
					concepts, timelines, media, and decisions — all navigable by gesture or
					AI routing.
				</p>
			</div>

			<div className="review-stats">
				<div>
					<span>Scenes</span>
					<strong>{scenes.length}</strong>
				</div>
				<div>
					<span>Enabled</span>
					<strong>{enabledCount}</strong>
				</div>
				<div>
					<span>Duration</span>
					<strong>{formatClock(totalMs)}</strong>
				</div>
				<div>
					<span>Active kind</span>
					<strong style={{ fontSize: 14 }}>{activeScene.kind}</strong>
				</div>
			</div>

			{lastAiMoment && (
				<div className="next-card">
					<span>Last AI route</span>
					<strong>{lastAiMoment}</strong>
				</div>
			)}
		</section>
	)
}
