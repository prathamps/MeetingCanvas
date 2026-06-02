import { RefObject } from "react"
import Webcam from "react-webcam"
import { SceneRenderer } from "../SceneRenderer/SceneRenderer"
import { formatClock } from "../../utils/time"
import { MediaNavigationSignal, MeetingScene } from "../../types/meetingCanvas"

type MeetingStageProps = {
	activeScene: MeetingScene
	autoAdvance: boolean
	cameraError: string
	mediaNavigation?: MediaNavigationSignal
	overlayHidden: boolean
	paused: boolean
	remainingMs: number
	sceneProgress: number
	setViewerMode: (updater: (current: boolean) => boolean) => void
	showArtifacts?: boolean
	viewerMode: boolean
	webcamRef: RefObject<Webcam>
	onCameraReady: () => void
	onCameraError: (error: string) => void
	elapsedMs?: number
	revealStep?: number
}

export function MeetingStage({
	activeScene,
	autoAdvance,
	cameraError,
	mediaNavigation,
	overlayHidden,
	paused,
	remainingMs,
	sceneProgress,
	setViewerMode,
	showArtifacts = true,
	viewerMode,
	webcamRef,
	onCameraReady,
	onCameraError,
	elapsedMs = 0,
	revealStep = 0,
}: MeetingStageProps) {
	const modeLabel = paused ? "Paused" : autoAdvance ? "Timed" : "Manual"

	return (
		<main className="stage">
			<Webcam
				ref={webcamRef}
				mirrored
				audio={false}
				width={1280}
				height={720}
				className="camera-feed"
				videoConstraints={{ width: 1280, height: 720, facingMode: "user" }}
				onUserMedia={onCameraReady}
				onUserMediaError={(error) =>
					onCameraError(
						error instanceof Error ? error.message : "Camera permission was denied"
					)
				}
			/>

			{cameraError ? (
				<div className="camera-fallback">
					<strong>Camera unavailable</strong>
					<span>{cameraError}</span>
				</div>
			) : null}

			{overlayHidden ? (
				<div className="overlay-hidden">Overlay hidden</div>
			) : (
				<SceneRenderer
					scene={activeScene}
					mediaNavigation={mediaNavigation}
					showArtifacts={showArtifacts}
					elapsedMs={elapsedMs}
					revealStep={revealStep}
				/>
			)}

			<div className="stage-status">
				<div
					className={`stage-status__dot ${paused ? "stage-status__dot--paused" : ""}`}
				/>
				<span className={`stage-status__mode ${paused ? "stage-status__mode--paused" : ""}`}>
					{modeLabel}
				</span>
				<span style={{ color: "var(--text-muted)" }}>·</span>
				<span>{activeScene.title}</span>
			</div>

			<div className="stage-timer">
				<div className="stage-timer__header">
					<span className="stage-timer__label">
						{autoAdvance ? "Auto timing" : "Manual"}
					</span>
					<span className="stage-timer__time">{formatClock(remainingMs)}</span>
				</div>
				<div className="stage-progress">
					<span style={{ width: `${sceneProgress * 100}%` }} />
				</div>
			</div>

			<button
				className="viewer-toggle"
				onClick={() => setViewerMode((c) => !c)}
			>
				{viewerMode ? "Presenter view" : "Audience view"}
			</button>
		</main>
	)
}
