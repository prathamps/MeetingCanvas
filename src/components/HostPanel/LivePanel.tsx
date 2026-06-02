import { parseTemplateData } from "../../scene-templates/schema"
import { useMeeting } from "../../context/MeetingContext"

export function LivePanel() {
	const {
		activeScene,
		addMedia,
		gestureEnabled,
		gestureState,
		lastAiMoment,
		nextScene,
		removeMedia,
		setGestureEnabled,
		setSimulatedPrompt,
		simulateAiMoment,
		simulatedPrompt,
	} = useMeeting()

	if (!activeScene) return null

	const handleRoute = () => {
		if (simulatedPrompt.trim()) {
			simulateAiMoment(simulatedPrompt)
			setSimulatedPrompt("")
		}
	}

	const galleryItems =
		activeScene.template === "gallery"
			? parseTemplateData("gallery", activeScene.data).items
			: []

	return (
		<>
			<section className="panel-section now-next">
				<div>
					<p className="eyebrow">Current cue</p>
					<h2>{activeScene.eyebrow || activeScene.title}</h2>
					<p>{activeScene.description}</p>
				</div>
				<div className="next-card">
					<span>Up next</span>
					<strong>{nextScene?.title ?? "End of run"}</strong>
				</div>
			</section>

			<section className="panel-section">
				<div className="section-title">
					<h2>Gesture control</h2>
					<label className="toggle">
						<input
							type="checkbox"
							checked={gestureEnabled}
							onChange={() => setGestureEnabled((c) => !c)}
						/>
						<span />
					</label>
				</div>
				<div className={`gesture-status ${gestureState.status}`}>
					{gestureState.status === "starting" && (
						<span className="gesture-loading-spinner" />
					)}
					<strong>{gestureState.status}</strong>
					<span>{gestureState.message}</span>
				</div>
				<p className="microcopy">
					Swipe to navigate, pinch to pause, open palm to reveal, point to
					dismiss.
				</p>
			</section>

			<section className="panel-section">
				<div className="section-title">
					<h2>AI moment router</h2>
				</div>
				<textarea
					value={simulatedPrompt}
					onChange={(e) => setSimulatedPrompt(e.target.value)}
					placeholder="e.g. decision made, show the timeline, context came up"
					onKeyDown={(e) => {
						if (
							e.key === "Enter" &&
							(e.metaKey || e.ctrlKey) &&
							simulatedPrompt.trim()
						) {
							e.preventDefault()
							handleRoute()
						}
					}}
				/>
				<button
					className="primary-action"
					style={{ width: "100%" }}
					onClick={handleRoute}
					disabled={!simulatedPrompt.trim()}
				>
					Route moment
				</button>
				{lastAiMoment && (
					<p className="microcopy" style={{ marginTop: 6 }}>
						{lastAiMoment}
					</p>
				)}
			</section>

			{activeScene.template === "gallery" ? (
				<section className="panel-section">
					<div className="section-title">
						<h2>Media tray</h2>
					</div>
					<div className="media-tray">
						{galleryItems.length ? (
							galleryItems.map((item) => (
								<div className="media-chip" key={item.id}>
									<span>{item.type}</span>
									<strong>{item.title || item.url}</strong>
									<button
										onClick={() => removeMedia(activeScene.id, item.id)}
										title="Remove"
										style={{
											marginLeft: "auto",
											padding: "0 4px",
											border: "none",
											background: "transparent",
											color: "var(--red)",
											cursor: "pointer",
											fontSize: 11,
											fontWeight: 700,
										}}
									>
										&times;
									</button>
								</div>
							))
						) : (
							<p className="microcopy">No media in this gallery yet.</p>
						)}
					</div>
					<button
						style={{ width: "100%", marginTop: 6 }}
						onClick={() => {
							const url = window.prompt("Media URL (image or video):")
							if (url?.trim()) {
								addMedia(activeScene.id, url.trim())
							}
						}}
					>
						+ Add media
					</button>
				</section>
			) : null}
		</>
	)
}
