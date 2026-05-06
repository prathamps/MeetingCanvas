import { useEffect, useRef, useState } from "react"
import Webcam from "react-webcam"

import "./App.css"
import { AppShell } from "./components/AppShell/AppShell"
import { CreatorPage } from "./components/CreatorPage/CreatorPage"
import { HostPanel } from "./components/HostPanel/HostPanel"
import { MeetingStage } from "./components/MeetingStage/MeetingStage"
import { useGestureControls } from "./hooks/useGestureControls"
import { useMeetingRun } from "./hooks/useMeetingRun"
import { AppPage } from "./types/meetingCanvas"

export default function App() {
	const webcamRef = useRef<Webcam>(null)
	const [videoElement, setVideoElement] = useState<HTMLVideoElement | null>(null)
	const [cameraError, setCameraError] = useState("")
	const [currentPage, setCurrentPage] = useState<AppPage>("live")
	const run = useMeetingRun()

	const gestureState = useGestureControls({
		enabled: run.gestureEnabled,
		videoElement,
		onGesture: run.handleGesture,
	})

	// Stable ref so keyboard handler doesn't need to re-subscribe on each render
	const runRef = useRef(run)
	runRef.current = run

	useEffect(() => {
		const handleKey = (e: KeyboardEvent) => {
			const tag = (e.target as HTMLElement).tagName
			if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return

			const r = runRef.current
			switch (e.key) {
				case " ":
					e.preventDefault()
					r.setPaused((p) => !p)
					break
				case "ArrowRight":
				case "]":
					e.preventDefault()
					r.goNext()
					break
				case "ArrowLeft":
				case "[":
					e.preventDefault()
					r.goPrevious()
					break
				case "v":
				case "V":
					r.setViewerMode((v) => !v)
					break
				case "o":
				case "O":
					r.setOverlayHidden((o) => !o)
					break
				case "a":
				case "A":
					r.setAutoAdvance((a) => !a)
					break
				case "g":
				case "G":
					r.setGestureEnabled((g) => !g)
					break
			}
		}

		window.addEventListener("keydown", handleKey)
		return () => window.removeEventListener("keydown", handleKey)
	}, [])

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
		<AppShell currentPage={currentPage} onSelectPage={setCurrentPage}>
			{currentPage === "creator" ? (
				<CreatorPage
					activeScene={run.activeScene}
					cameraError={cameraError}
					document={run.sceneDocument}
					jumpToTimelineEvent={run.jumpToTimelineEvent}
					mediaNavigation={run.mediaNavigation}
					onCameraReady={handleCameraReady}
					onCameraError={setCameraError}
					resetScript={run.resetScript}
					sceneProgress={run.sceneProgress}
					selectScene={run.selectScene}
					setViewerMode={run.setViewerMode}
					updateDocument={run.updateDocument}
					webcamRef={webcamRef}
				/>
			) : (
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

					{!run.viewerMode && (
						<HostPanel
							activeScene={run.activeScene}
							autoAdvance={run.autoAdvance}
							enabledScenes={run.enabledScenes}
							gestureEnabled={run.gestureEnabled}
							gestureState={gestureState}
							lastAiMoment={run.lastAiMoment}
							nextScene={run.nextScene}
							overlayHidden={run.overlayHidden}
							paused={run.paused}
							remainingMs={run.remainingMs}
							runProgress={run.runProgress}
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
							workspaceMode={run.workspaceMode}
							goNext={run.goNext}
							goPrevious={run.goPrevious}
						/>
					)}
				</div>
			)}
		</AppShell>
	)
}
