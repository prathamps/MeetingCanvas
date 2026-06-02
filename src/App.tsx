import { useEffect, useRef, useState } from "react"
import Webcam from "react-webcam"

import "./App.css"
import { AppShell } from "./components/AppShell/AppShell"
import { CreatorPage } from "./components/CreatorPage/CreatorPage"
import { HostPanel } from "./components/HostPanel/HostPanel"
import { MeetingStage } from "./components/MeetingStage/MeetingStage"
import { PanelDragger } from "./components/PanelDragger/PanelDragger"
import { useGestureControls } from "./hooks/useGestureControls"
import { useMeetingRun } from "./hooks/useMeetingRun"
import { useOutputBroadcast } from "./hooks/useOutputBroadcast"
import { MeetingProvider } from "./context/MeetingContext"
import { AppPage } from "./types/meetingCanvas"

const MIN_HOST_WIDTH = 280
const MAX_HOST_WIDTH = 520

export default function App() {
	const webcamRef = useRef<Webcam>(null)
	const [videoElement, setVideoElement] = useState<HTMLVideoElement | null>(null)
	const [cameraError, setCameraError] = useState("")
	const [currentPage, setCurrentPage] = useState<AppPage>("live")
	const [hostPanelWidth, setHostPanelWidth] = useState(360)
	const run = useMeetingRun()

	const gestureState = useGestureControls({
		enabled: run.gestureEnabled,
		videoElement,
		onGesture: run.handleGesture,
	})

	// Mirror the active scene to a popped-out /output window for OBS capture.
	useOutputBroadcast({
		scene: run.activeScene ?? null,
		overlayHidden: run.overlayHidden,
		mediaNavigation: run.mediaNavigation,
		elapsedMs: run.elapsedMs,
		revealStep: run.revealStep,
	})

	const runRef = useRef(run)
	runRef.current = run

	useEffect(() => {
		const handleKey = (e: KeyboardEvent) => {
			const tag = (e.target as HTMLElement).tagName
			if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return

			const r = runRef.current

			// Undo: Ctrl+Z / Cmd+Z
			if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key === "z") {
				e.preventDefault()
				r.undo()
				return
			}
			// Redo: Ctrl+Shift+Z / Cmd+Shift+Z or Ctrl+Y
			if (
				((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === "z") ||
				((e.ctrlKey || e.metaKey) && e.key === "y")
			) {
				e.preventDefault()
				r.redo()
				return
			}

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
				case ".":
				case ">":
				case "ArrowDown":
					e.preventDefault()
					r.revealNext()
					break
				case ",":
				case "<":
				case "ArrowUp":
					e.preventDefault()
					r.revealPrev()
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
		<AppShell
			currentPage={currentPage}
			onSelectPage={setCurrentPage}
			saveStatus={run.saveStatus}
		>
			<MeetingProvider value={{ ...run, gestureState, cameraError }}>
			{currentPage === "creator" ? (
				<CreatorPage
					activeScene={run.activeScene}
					addNewScene={run.addNewScene}
					cameraError={cameraError}
					document={run.sceneDocument}
					duplicateScene={run.duplicateScene}
					jumpToTimelineEvent={run.jumpToTimelineEvent}
					mediaNavigation={run.mediaNavigation}
					onCameraReady={handleCameraReady}
					onCameraError={setCameraError}
					removeScene={run.removeExistingScene}
					resetScript={run.resetScript}
					sceneProgress={run.sceneProgress}
					selectScene={run.selectScene}
					setViewerMode={run.setViewerMode}
					updateDocument={run.updateDocument}
					webcamRef={webcamRef}
				/>
			) : (
				<div className="meeting-canvas">
					<div className="meeting-canvas__stage">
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
							elapsedMs={run.elapsedMs}
							revealStep={run.revealStep}
						/>
					</div>

					{!run.viewerMode && (
						<>
							<PanelDragger
								direction="vertical"
								onResize={(delta) =>
									setHostPanelWidth((w) =>
										Math.max(MIN_HOST_WIDTH, Math.min(MAX_HOST_WIDTH, w - delta))
									)
								}
							/>
							<div
								className="meeting-canvas__host"
								style={{ width: hostPanelWidth }}
							>
								<HostPanel />
							</div>
						</>
					)}
				</div>
			)}
			</MeetingProvider>
		</AppShell>
	)
}
