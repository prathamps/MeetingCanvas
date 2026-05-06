import {
	GestureState,
	MeetingScene,
	WorkspaceMode,
} from "../../types/meetingCanvas"
import { formatClock } from "../../utils/time"
import { LivePanel } from "./LivePanel"
import { ReviewPanel } from "./ReviewPanel"

type HostPanelProps = {
	activeScene: MeetingScene
	autoAdvance: boolean
	enabledScenes: MeetingScene[]
	gestureEnabled: boolean
	gestureState: GestureState
	lastAiMoment: string
	nextScene?: MeetingScene
	overlayHidden: boolean
	paused: boolean
	remainingMs: number
	runProgress: number
	setActiveIndex: (index: number) => void
	setAutoAdvance: (updater: (current: boolean) => boolean) => void
	setGestureEnabled: (updater: (current: boolean) => boolean) => void
	setOverlayHidden: (updater: (current: boolean) => boolean) => void
	setPaused: (updater: (current: boolean) => boolean) => void
	setSimulatedPrompt: (value: string) => void
	setWorkspaceMode: (mode: WorkspaceMode) => void
	simulateAiMoment: (prompt: string) => void
	simulatedPrompt: string
	totalRunTime: number
	workspaceMode: WorkspaceMode
	goNext: () => void
	goPrevious: () => void
}

export function HostPanel({
	activeScene,
	autoAdvance,
	enabledScenes,
	gestureEnabled,
	gestureState,
	lastAiMoment,
	nextScene,
	overlayHidden,
	paused,
	remainingMs,
	runProgress,
	setActiveIndex,
	setAutoAdvance,
	setGestureEnabled,
	setOverlayHidden,
	setPaused,
	setSimulatedPrompt,
	setWorkspaceMode,
	simulateAiMoment,
	simulatedPrompt,
	totalRunTime,
	workspaceMode,
	goNext,
	goPrevious,
}: HostPanelProps) {
	const activeIndex = enabledScenes.findIndex(s => s.id === activeScene.id)

	return (
		<aside className="host-panel">
			<div className="host-panel__title-row">
				<div>
					<p className="host-panel__eyebrow">Live Room</p>
					<h1 className="host-panel__heading">Run the room</h1>
				</div>
				<span className="privacy-pill">Camera local</span>
			</div>

			<nav className="workspace-tabs" aria-label="Workspace mode">
				{(["prepare", "live", "review"] as WorkspaceMode[]).map((mode) => (
					<button
						key={mode}
						className={workspaceMode === mode ? "active" : ""}
						onClick={() => setWorkspaceMode(mode)}
					>
						{mode}
					</button>
				))}
			</nav>

			<div className="run-card">
				<div className="run-card__scene-row">
					<div>
						<p className="run-card__now-label">Now playing</p>
						<div className="run-card__scene-title">{activeScene.title}</div>
					</div>
					<div className="run-card__time-display">{formatClock(remainingMs)}</div>
				</div>
				<div className="run-progress">
					<span style={{ width: `${runProgress * 100}%` }} />
				</div>
				<div className="run-meta">
					<span>
						Scene {activeIndex + 1} of {enabledScenes.length}
					</span>
					<span>{formatClock(totalRunTime)} total</span>
				</div>
			</div>

			<div className="control-deck">
				<button className="primary-action" onClick={goNext}>
					Take next →
				</button>
				<div className="controls-grid">
					<button onClick={goPrevious}>← Back</button>
					<button onClick={() => setActiveIndex(0)}>Restart</button>
				</div>
				<div className="controls-grid">
					<button onClick={() => setPaused((c) => !c)}>
						{paused ? "▶ Resume" : "⏸ Pause"}
					</button>
					<button onClick={() => setOverlayHidden((c) => !c)}>
						{overlayHidden ? "Show overlay" : "Hide overlay"}
					</button>
				</div>
				<label className="control-toggle">
					<input
						type="checkbox"
						checked={autoAdvance}
						onChange={() => setAutoAdvance((c) => !c)}
					/>
					Auto-advance by scene time
				</label>
			</div>

			<div className="panel-scroll">
				{workspaceMode === "prepare" && (
					<div className="panel-section">
						<div className="now-next">
							<div>
								<p className="eyebrow">Prepare mode</p>
								<h2>Open the Creator tab</h2>
								<p>
									Build scenes, set timing, and lay out artifacts in the Creator.
									Return here to run the room live.
								</p>
							</div>
						</div>
						<div
							style={{
								marginTop: 12,
								padding: "8px 0",
								borderTop: "1px solid var(--border)",
							}}
						>
							<p
								style={{
									margin: "0 0 6px",
									fontSize: 10,
									fontWeight: 700,
									textTransform: "uppercase",
									letterSpacing: "0.5px",
									color: "var(--text-muted)",
								}}
							>
								Keyboard shortcuts
							</p>
							<div className="key-hints">
								{[
									["Space", "Pause"],
									["→", "Next"],
									["←", "Back"],
									["V", "Viewer"],
									["O", "Overlay"],
									["A", "Auto"],
									["G", "Gesture"],
								].map(([key, label]) => (
									<div key={key} className="key-hint-pair">
										<span className="key-hint">{key}</span>
										<span className="key-hint-label">{label}</span>
									</div>
								))}
							</div>
						</div>
					</div>
				)}

				{workspaceMode === "live" && (
					<LivePanel
						activeScene={activeScene}
						nextScene={nextScene}
						gestureEnabled={gestureEnabled}
						setGestureEnabled={setGestureEnabled}
						gestureState={gestureState}
						simulatedPrompt={simulatedPrompt}
						setSimulatedPrompt={setSimulatedPrompt}
						simulateAiMoment={simulateAiMoment}
						lastAiMoment={lastAiMoment}
					/>
				)}

				{workspaceMode === "review" && (
					<ReviewPanel
						scenes={enabledScenes}
						activeScene={activeScene}
						lastAiMoment={lastAiMoment}
					/>
				)}
			</div>
		</aside>
	)
}
