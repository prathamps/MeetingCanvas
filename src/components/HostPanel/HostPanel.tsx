import { WorkspaceMode } from "../../types/meetingCanvas"
import { parseTemplateData } from "../../scene-templates/schema"
import { useMeeting } from "../../context/MeetingContext"
import { formatClock } from "../../utils/time"
import { LivePanel } from "./LivePanel"
import { ReviewPanel } from "./ReviewPanel"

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

export function HostPanel() {
	const {
		activeScene,
		autoAdvance,
		cameraError,
		enabledScenes,
		goNext,
		goPrevious,
		overlayHidden,
		paused,
		remainingMs,
		revealNext,
		revealPrev,
		revealStep,
		runProgress,
		setActiveIndex,
		setAutoAdvance,
		setOverlayHidden,
		setPaused,
		setWorkspaceMode,
		totalRunTime,
		workspaceMode,
	} = useMeeting()

	if (!activeScene) return null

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
				<div className="controls-grid reveal-controls">
					<button onClick={revealPrev} title="Hide last revealed element (,)">
						‹ Step
					</button>
					<button onClick={revealNext} title="Reveal next build-step element (.)">
						Reveal ›
					</button>
					<span className="reveal-controls__count" title="Current build step">
						{revealStep}
					</span>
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
									(s) =>
										s.template === "gallery" &&
										parseTemplateData("gallery", s.data).items.length > 0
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
									[".", "Reveal"],
									[",", "Hide step"],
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

				{workspaceMode === "live" && <LivePanel />}

				{workspaceMode === "review" && <ReviewPanel />}
			</div>
		</aside>
	)
}
