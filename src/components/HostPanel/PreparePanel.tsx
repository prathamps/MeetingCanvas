import { MeetingScene } from "../../types/meetingCanvas"

type PreparePanelProps = {
	scenes: MeetingScene[]
	enabledScenes: MeetingScene[]
	activeScene: MeetingScene
	setActiveIndex: (index: number) => void
	toggleScene: (sceneId: string) => void
	updateDuration: (sceneId: string, durationMs: number) => void
	resetScript: () => void
}

export function PreparePanel({
	scenes,
	enabledScenes,
	activeScene,
	setActiveIndex,
	toggleScene,
	updateDuration,
	resetScript,
}: PreparePanelProps) {
	return (
		<section className="panel-section">
			<div className="section-title">
				<div>
					<p className="eyebrow">Run of show</p>
					<h2>Prepare the flow</h2>
				</div>
				<button className="link-button" onClick={resetScript}>
					Reset
				</button>
			</div>
			<div className="scene-list">
				{scenes.map((scene, sceneIndex) => {
					const enabledIndex = enabledScenes.findIndex(
						(item) => item.id === scene.id
					)
					const isActive = activeScene.id === scene.id
					return (
						<div
							key={scene.id}
							className={`scene-row ${isActive ? "active" : ""}`}
						>
							<div className="scene-index">{sceneIndex + 1}</div>
							<button
								className="scene-name"
								disabled={!scene.enabled}
								onClick={() => setActiveIndex(enabledIndex)}
							>
								<span>{scene.eyebrow}</span>
								<strong>{scene.title}</strong>
							</button>
							<label className="duration-field">
								<input
									type="number"
									min={5}
									step={1}
									value={Math.round(scene.durationMs / 1000)}
									onChange={(event) =>
										updateDuration(scene.id, Number(event.target.value) * 1000)
									}
									aria-label={`${scene.title} duration in seconds`}
								/>
								<span>s</span>
							</label>
							<label className="toggle">
								<input
									type="checkbox"
									checked={scene.enabled}
									onChange={() => toggleScene(scene.id)}
								/>
								<span />
							</label>
						</div>
					)
				})}
			</div>
		</section>
	)
}
