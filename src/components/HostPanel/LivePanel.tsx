import { GestureState, MeetingScene } from "../../types/meetingCanvas"

type LivePanelProps = {
	activeScene: MeetingScene
	nextScene?: MeetingScene
	gestureEnabled: boolean
	setGestureEnabled: (updater: (current: boolean) => boolean) => void
	gestureState: GestureState
	simulatedPrompt: string
	setSimulatedPrompt: (value: string) => void
	simulateAiMoment: (prompt: string) => void
	lastAiMoment: string
}

export function LivePanel({
	activeScene,
	nextScene,
	gestureEnabled,
	setGestureEnabled,
	gestureState,
	simulatedPrompt,
	setSimulatedPrompt,
	simulateAiMoment,
	lastAiMoment,
}: LivePanelProps) {
	return (
		<>
			<section className="panel-section now-next">
				<div>
					<p className="eyebrow">Current cue</p>
					<h2>{activeScene.eyebrow}</h2>
					<p>{activeScene.description}</p>
				</div>
				<div className="next-card">
					<span>Next</span>
					<strong>{nextScene?.title ?? "End"}</strong>
				</div>
			</section>

			<section className="panel-section">
				<div className="section-title">
					<h2>Gesture control</h2>
					<label className="toggle">
						<input
							type="checkbox"
							checked={gestureEnabled}
							onChange={() => setGestureEnabled((current) => !current)}
						/>
						<span />
					</label>
				</div>
				<div className={`gesture-status ${gestureState.status}`}>
					<strong>{gestureState.status}</strong>
					<span>{gestureState.message}</span>
				</div>
				<p className="microcopy">
					Swipe to move media, pinch to pause, open palm to reveal, point to
					dismiss.
				</p>
			</section>

			<section className="panel-section">
				<div className="section-title">
					<h2>AI moment simulator</h2>
				</div>
				<textarea
					value={simulatedPrompt}
					onChange={(event) => setSimulatedPrompt(event.target.value)}
					placeholder="Example: decision made, show the example, timeline came up"
				/>
				<button
					onClick={() => simulateAiMoment(simulatedPrompt)}
					disabled={!simulatedPrompt.trim()}
				>
					Route moment
				</button>
				<p className="microcopy">{lastAiMoment}</p>
			</section>

			<section className="panel-section">
				<div className="section-title">
					<h2>Media tray</h2>
				</div>
				<div className="media-tray">
					{activeScene.media?.length ? (
						activeScene.media.map((item) => (
							<div className="media-chip" key={item.id}>
								<span>{item.type}</span>
								<strong>{item.title}</strong>
							</div>
						))
					) : (
						<p className="microcopy">No media in this scene.</p>
					)}
				</div>
			</section>
		</>
	)
}
