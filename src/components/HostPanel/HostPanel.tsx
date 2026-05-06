import {
	GestureState,
	MeetingScene,
	SceneDocument,
	WorkspaceMode,
} from "../../types/meetingCanvas"
import { formatClock } from "../../utils/time"
import { LivePanel } from "./LivePanel"
import { PreparePanel } from "./PreparePanel"
import { ReviewPanel } from "./ReviewPanel"

type HostPanelProps = {
	activeScene: MeetingScene
	autoAdvance: boolean
	enabledScenes: MeetingScene[]
	gestureEnabled: boolean
	gestureState: GestureState
	lastAiMoment: string
	jumpToTimelineEvent: (eventId: string) => void
	nextScene?: MeetingScene
	overlayHidden: boolean
	paused: boolean
	remainingMs: number
	resetScript: () => void
	runProgress: number
	sceneDocument: SceneDocument
	selectScene: (sceneId: string) => void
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
	updateDocument: (updater: (document: SceneDocument) => SceneDocument) => void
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
	jumpToTimelineEvent,
	nextScene,
	overlayHidden,
	paused,
	remainingMs,
	resetScript,
	runProgress,
	sceneDocument,
	selectScene,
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
	updateDocument,
	workspaceMode,
	goNext,
	goPrevious,
}: HostPanelProps) {
	return (
		<aside className="host-panel">
			<header className="panel-section panel-header">
				<div>
					<p className="eyebrow">MeetingCanvas</p>
					<h1>Run the room</h1>
				</div>
				<div className="privacy-pill">Camera stays local</div>
			</header>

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

			<section className="panel-section run-card">
				<div className="run-card__top">
					<div>
						<p className="eyebrow">Now</p>
						<h2>{activeScene.title}</h2>
					</div>
					<strong>{formatClock(remainingMs)}</strong>
				</div>
				<div className="run-progress">
					<span style={{ width: `${runProgress * 100}%` }} />
				</div>
				<div className="run-meta">
					<span>{enabledScenes.length} enabled scenes</span>
					<span>{formatClock(totalRunTime)} total</span>
				</div>
			</section>

			<section className="panel-section control-deck">
				<button className="primary-action" onClick={goNext}>
					Take next
				</button>
				<div className="controls-grid">
					<button onClick={goPrevious}>Back</button>
					<button onClick={() => setActiveIndex(0)}>Start over</button>
				</div>
				<button onClick={() => setPaused((current) => !current)}>
					{paused ? "Resume" : "Pause"}
				</button>
				<button onClick={() => setOverlayHidden((current) => !current)}>
					{overlayHidden ? "Reveal" : "Dismiss"}
				</button>
				<label className="control-toggle">
					<input
						type="checkbox"
						checked={autoAdvance}
						onChange={() => setAutoAdvance((current) => !current)}
					/>
					<span>Auto-advance by scene time</span>
				</label>
			</section>

			{workspaceMode === "prepare" ? (
				<PreparePanel
					activeScene={activeScene}
					document={sceneDocument}
					jumpToTimelineEvent={jumpToTimelineEvent}
					resetScript={resetScript}
					selectScene={selectScene}
					updateDocument={updateDocument}
				/>
			) : null}

			{workspaceMode === "live" ? (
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
			) : null}

			{workspaceMode === "review" ? (
				<ReviewPanel
					scenes={enabledScenes}
					activeScene={activeScene}
					lastAiMoment={lastAiMoment}
				/>
			) : null}
		</aside>
	)
}
