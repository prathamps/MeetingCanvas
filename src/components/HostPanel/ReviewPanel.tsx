import { MeetingScene } from "../../types/meetingCanvas"
import { formatClock } from "../../utils/time"

type ReviewPanelProps = {
	activeIndex: number
	activeScene: MeetingScene
	completedRunTime: number
	elapsedMs: number
	lastAiMoment: string
	scenes: MeetingScene[]
}

export function ReviewPanel({
	activeIndex,
	activeScene,
	completedRunTime,
	elapsedMs,
	lastAiMoment,
	scenes,
}: ReviewPanelProps) {
	const totalMs = scenes.reduce((sum, s) => sum + s.durationMs, 0)
	const sessionTime = completedRunTime + elapsedMs
	const remainingTime = Math.max(totalMs - sessionTime, 0)

	return (
		<section className="panel-section review-panel">
			<div>
				<p className="eyebrow">Session review</p>
				<h2>Run summary</h2>
			</div>

			<div className="review-stats">
				<div>
					<span>Visited</span>
					<strong>
						{activeIndex + 1}/{scenes.length}
					</strong>
				</div>
				<div>
					<span>Session</span>
					<strong>{formatClock(sessionTime)}</strong>
				</div>
				<div>
					<span>Remaining</span>
					<strong>{formatClock(remainingTime)}</strong>
				</div>
				<div>
					<span>Active kind</span>
					<strong style={{ fontSize: 14 }}>{activeScene.kind}</strong>
				</div>
			</div>

			<div>
				<p
					className="eyebrow"
					style={{ marginBottom: 6, marginTop: 4 }}
				>
					Scene breakdown
				</p>
				{scenes.map((scene) => (
					<div
						key={scene.id}
						style={{
							display: "flex",
							alignItems: "center",
							gap: 6,
							marginBottom: 4,
						}}
					>
						<span
							style={{
								width: 80,
								fontSize: 11,
								color: "var(--text-dim)",
								overflow: "hidden",
								textOverflow: "ellipsis",
								whiteSpace: "nowrap",
								flexShrink: 0,
							}}
						>
							{scene.title}
						</span>
						<div
							style={{
								flex: 1,
								height: 6,
								borderRadius: 3,
								background: "var(--bg-input)",
								overflow: "hidden",
							}}
						>
							<div
								style={{
									width: `${totalMs ? (scene.durationMs / totalMs) * 100 : 0}%`,
									height: "100%",
									borderRadius: 3,
									background:
										scene.id === activeScene.id
											? "var(--accent)"
											: "var(--text-muted)",
									transition: "width 200ms",
								}}
							/>
						</div>
						<span
							style={{
								width: 36,
								textAlign: "right",
								fontSize: 10,
								fontFamily: "var(--mono)",
								color: "var(--text-muted)",
								flexShrink: 0,
							}}
						>
							{formatClock(scene.durationMs)}
						</span>
					</div>
				))}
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
