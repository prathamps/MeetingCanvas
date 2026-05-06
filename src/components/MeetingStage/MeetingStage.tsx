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
	viewerMode: boolean
	webcamRef: RefObject<Webcam>
	onCameraReady: () => void
	onCameraError: (error: string) => void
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
	viewerMode,
	webcamRef,
	onCameraReady,
	onCameraError,
}: MeetingStageProps) {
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
				/>
			)}

			<div className="stage-status">
				<span>{paused ? "Paused" : autoAdvance ? "Timed" : "Manual"}</span>
				<span>{activeScene.title}</span>
			</div>

			<div className="stage-timer">
				<div>
					<span>{autoAdvance ? "Auto timing" : "Manual control"}</span>
					<strong>{formatClock(remainingMs)}</strong>
				</div>
				<div className="stage-progress">
					<span style={{ width: `${sceneProgress * 100}%` }} />
				</div>
			</div>

			<button
				className="viewer-toggle"
				onClick={() => setViewerMode((current) => !current)}
			>
				{viewerMode ? "Show controls" : "Viewer output"}
			</button>
		</main>
	)
}
