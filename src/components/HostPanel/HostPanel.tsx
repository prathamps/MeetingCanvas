import {
	GestureState,
	MeetingScene,
	WorkspaceMode,
} from "../../types/meetingCanvas"
import { formatClock } from "../../utils/time"
import { LivePanel } from "./LivePanel"
import { ReviewPanel } from "./ReviewPanel"

type HostPanelProps = {
	activeIndex: number
	activeScene: MeetingScene
	addMedia: (sceneId: string, url: string) => void
	autoAdvance: boolean
	cameraError: string
	completedRunTime: number
	elapsedMs: number
	enabledScenes: MeetingScene[]
	gestureEnabled: boolean
	gestureState: GestureState
	goNext: () => void
	goPrevious: () => void
	lastAiMoment: string
	nextScene?: MeetingScene
	overlayHidden: boolean
	paused: boolean
	remainingMs: number
	removeMedia: (sceneId: string, mediaId: number) => void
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
}

function ChecklistItem({ checked, label }: { checked: boolean; label: string }) {
	return (
		<div
			className="checklist-item"
			style={{
				display: "flex",
				alignItems: "center",
				gap: 8,
				padding: "4px 0",
				fontSize: 12,
				color: checked ? "var(--green)" : "var(--text-muted)",
			}}
		>
			<span style={{ fontWeight: 700, fontSize: 11 }}>
				{checked ? "✓" : "○"}
			</span>
			<span>{label}</span>
		</div>
	)
}

export function HostPanel({
	activeIndex,
	activeScene,
	addMedia,
	autoAdvance,
	cameraError,
	completedRunTime,
	elapsedMs,
	enabledScenes,
	gestureEnabled,
	gestureState,
	goNext,
	goPrevious,
	lastAiMoment,
	nextScene,
	overlayHidden,
	paused,
	remainingMs,
	removeMedia,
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
}: HostPanelProps) {
	const activeSceneIndex =
		enabledScenes.findIndex((s) => s.id === activeScene.id)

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
					<div className="run-card__time-display">
						{formatClock(remainingMs)}
					</div>
				</div>
				<div className="run-progress">
					<span style={{ width: `${runProgress * 100}%` }} />
				</div>
				<div className="run-meta">
					<span>
						Scene {activeSceneIndex + 1} of {enabledScenes.length}
					</span>
					<span>{formatClock(totalRunTime)} total</span>
				</div>
			</div>

			<div className="control-deck">
				<button className="primary-action" onClick={goNext}>
					Take next &rarr;
				</button>
				<div className="controls-grid">
					<button onClick={goPrevious}>&larr; Back</button>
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
								<h2>Pre-show checklist</h2>
								<p>Review before going live.</p>
							</div>
						</div>
						<div style={{ padding: "6px 0" }}>
							<ChecklistItem
								checked={enabledScenes.length >= 2}
								label={`${enabledScenes.length} scene${enabledScenes.length !== 1 ? "s" : ""} enabled`}
							/>
							<ChecklistItem
								checked={enabledScenes.some(
									(s) => (s.artifacts?.length ?? 0) > 0
								)}
								label="At least one scene has artifacts"
							/>
							<ChecklistItem
								checked={enabledScenes.every(
									(s) => s.cues.length > 0
								)}
								label="All scenes have speaker cues"
							/>
							<ChecklistItem
								checked={!cameraError}
								label="Camera is available"
							/>
							<ChecklistItem
								checked={enabledScenes.some(
									(s) => (s.media?.length ?? 0) > 0
								)}
								label="Media assets loaded"
							/>
						</div>
						<div
							style={{
								marginTop: 8,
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
									["⌘Z", "Undo"],
									["⌘⇧Z", "Redo"],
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
						addMedia={addMedia}
						gestureEnabled={gestureEnabled}
						gestureState={gestureState}
						lastAiMoment={lastAiMoment}
						nextScene={nextScene}
						removeMedia={removeMedia}
						setGestureEnabled={setGestureEnabled}
						setSimulatedPrompt={setSimulatedPrompt}
						simulateAiMoment={simulateAiMoment}
						simulatedPrompt={simulatedPrompt}
					/>
				)}

				{workspaceMode === "review" && (
					<ReviewPanel
						activeIndex={activeIndex}
						activeScene={activeScene}
						completedRunTime={completedRunTime}
						elapsedMs={elapsedMs}
						lastAiMoment={lastAiMoment}
						scenes={enabledScenes}
					/>
				)}
			</div>
		</aside>
	)
}
