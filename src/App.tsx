import { useRef, useState } from "react"
import Webcam from "react-webcam"

import "./App.css"
import { HostPanel } from "./components/HostPanel/HostPanel"
import { MeetingStage } from "./components/MeetingStage/MeetingStage"
import { useGestureControls } from "./hooks/useGestureControls"
import { useMeetingRun } from "./hooks/useMeetingRun"

export default function App() {
	const webcamRef = useRef<Webcam>(null)
	const [videoElement, setVideoElement] = useState<HTMLVideoElement | null>(null)
	const [cameraError, setCameraError] = useState("")
	const run = useMeetingRun()

	const gestureState = useGestureControls({
		enabled: run.gestureEnabled,
		videoElement,
		onGesture: run.handleGesture,
	})

	const handleCameraReady = () => {
		setCameraError("")
		setVideoElement(webcamRef.current?.video ?? null)
	}

	if (!run.activeScene) {
		return (
			<div className="empty-state">
				<p>No scenes are enabled.</p>
				<button onClick={run.resetScript}>Restore default script</button>
			</div>
		)
	}

	return (
		<div className={`meeting-canvas ${run.viewerMode ? "viewer-mode" : ""}`}>
			<MeetingStage
				activeScene={run.activeScene}
				autoAdvance={run.autoAdvance}
				cameraError={cameraError}
				mediaNavigation={run.mediaNavigation}
				overlayHidden={run.overlayHidden}
				paused={run.paused}
				remainingMs={run.remainingMs}
				sceneProgress={run.sceneProgress}
				setViewerMode={run.setViewerMode}
				viewerMode={run.viewerMode}
				webcamRef={webcamRef}
				onCameraReady={handleCameraReady}
				onCameraError={setCameraError}
			/>

			{!run.viewerMode ? (
				<HostPanel
					activeScene={run.activeScene}
					autoAdvance={run.autoAdvance}
					enabledScenes={run.enabledScenes}
					gestureEnabled={run.gestureEnabled}
					gestureState={gestureState}
					lastAiMoment={run.lastAiMoment}
					jumpToTimelineEvent={run.jumpToTimelineEvent}
					nextScene={run.nextScene}
					overlayHidden={run.overlayHidden}
					paused={run.paused}
					remainingMs={run.remainingMs}
					resetScript={run.resetScript}
					runProgress={run.runProgress}
					sceneDocument={run.sceneDocument}
					selectScene={run.selectScene}
					setActiveIndex={run.setActiveIndex}
					setAutoAdvance={run.setAutoAdvance}
					setGestureEnabled={run.setGestureEnabled}
					setOverlayHidden={run.setOverlayHidden}
					setPaused={run.setPaused}
					setSimulatedPrompt={run.setSimulatedPrompt}
					setWorkspaceMode={run.setWorkspaceMode}
					simulateAiMoment={run.simulateAiMoment}
					simulatedPrompt={run.simulatedPrompt}
					totalRunTime={run.totalRunTime}
					updateDocument={run.updateDocument}
					workspaceMode={run.workspaceMode}
					goNext={run.goNext}
					goPrevious={run.goPrevious}
				/>
			) : null}
		</div>
	)
}
