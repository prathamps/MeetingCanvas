import { MeetingScene } from "../../types/meetingCanvas"

type ReviewPanelProps = {
	scenes: MeetingScene[]
	activeScene: MeetingScene
	lastAiMoment: string
}

export function ReviewPanel({
	scenes,
	activeScene,
	lastAiMoment,
}: ReviewPanelProps) {
	return (
		<section className="panel-section review-panel">
			<p className="eyebrow">Product shape</p>
			<h2>What this is proving</h2>
			<p>
				MeetingCanvas is strongest as operator software for live visual
				facilitation: prepare a run, control the canvas in the meeting, and let
				AI or gestures surface scenes at the right moment.
			</p>
			<div className="review-stats">
				<div>
					<span>Scenes</span>
					<strong>{scenes.length}</strong>
				</div>
				<div>
					<span>Current</span>
					<strong>{activeScene.kind}</strong>
				</div>
			</div>
			<div className="next-card">
				<span>Latest routed moment</span>
				<strong>{lastAiMoment}</strong>
			</div>
		</section>
	)
}
