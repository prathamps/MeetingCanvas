import { useEffect, useRef, useState } from "react"
import { GestureEvent, GestureEventName, GestureState } from "../types/meetingCanvas"

type UseGestureControlsOptions = {
	enabled: boolean
	videoElement: HTMLVideoElement | null
	onGesture: (event: GestureEvent) => void
}

type HandLandmark = {
	x: number
	y: number
	z?: number
}

type HandResults = {
	multiHandLandmarks?: HandLandmark[][]
}

const idleState: GestureState = {
	status: "idle",
	message: "Gesture control is off",
}

const distance = (a: HandLandmark, b: HandLandmark) =>
	Math.hypot(a.x - b.x, a.y - b.y)

const isFingerExtended = (
	landmarks: HandLandmark[],
	tipIndex: number,
	pipIndex: number
) => landmarks[tipIndex].y < landmarks[pipIndex].y

const classifyPose = (landmarks: HandLandmark[]): GestureEventName | null => {
	const thumbTip = landmarks[4]
	const indexTip = landmarks[8]
	const indexExtended = isFingerExtended(landmarks, 8, 6)
	const middleExtended = isFingerExtended(landmarks, 12, 10)
	const ringExtended = isFingerExtended(landmarks, 16, 14)
	const pinkyExtended = isFingerExtended(landmarks, 20, 18)
	const extendedCount = [
		indexExtended,
		middleExtended,
		ringExtended,
		pinkyExtended,
	].filter(Boolean).length

	if (distance(thumbTip, indexTip) < 0.045) {
		return "pinch"
	}

	if (extendedCount >= 4) {
		return "openPalm"
	}

	if (indexExtended && !middleExtended && !ringExtended && !pinkyExtended) {
		return "point"
	}

	return null
}

export function useGestureControls({
	enabled,
	videoElement,
	onGesture,
}: UseGestureControlsOptions) {
	const [state, setState] = useState<GestureState>(idleState)
	const lastWristRef = useRef<HandLandmark | null>(null)
	const lastEmitRef = useRef(0)
	const activeRef = useRef(false)

	useEffect(() => {
		if (!enabled) {
			activeRef.current = false
			setState(idleState)
			return
		}

		if (!videoElement) {
			setState({
				status: "starting",
				message: "Waiting for camera stream",
			})
			return
		}

		let cancelled = false
		let camera: { start: () => Promise<void>; stop?: () => void } | null = null
		let hands: {
			send: (input: { image: HTMLVideoElement }) => Promise<void>
			setOptions: (options: Record<string, unknown>) => void
			onResults: (handler: (results: HandResults) => void) => void
			close?: () => void
		} | null = null

		const emit = (type: GestureEventName, confidence: number) => {
			const now = Date.now()
			if (now - lastEmitRef.current < 1000) {
				return
			}

			const event = { type, confidence, timestamp: now }
			lastEmitRef.current = now
			setState({
				status: "tracking",
				message: `Detected ${type}`,
				lastEvent: event,
			})
			onGesture(event)
		}

		const handleResults = (results: HandResults) => {
			if (cancelled || !activeRef.current) {
				return
			}

			const landmarks = results.multiHandLandmarks?.[0]
			if (!landmarks) {
				lastWristRef.current = null
				setState((current) => ({
					...current,
					status: "starting",
					message: "Looking for a hand",
				}))
				return
			}

			const wrist = landmarks[0]
			const previousWrist = lastWristRef.current
			lastWristRef.current = wrist

			if (previousWrist) {
				const dx = wrist.x - previousWrist.x
				const dy = wrist.y - previousWrist.y
				if (Math.abs(dx) > 0.12 && Math.abs(dy) < 0.1) {
					emit(dx > 0 ? "swipeRight" : "swipeLeft", Math.min(Math.abs(dx) * 5, 1))
					return
				}
			}

			const pose = classifyPose(landmarks)
			if (pose) {
				emit(pose, 0.8)
				return
			}

			setState((current) => ({
				...current,
				status: "tracking",
				message: "Hand tracked",
			}))
		}

		const start = async () => {
			try {
				activeRef.current = true
				setState({
					status: "starting",
					message: "Starting gesture model",
				})

				const [{ Hands }, { Camera }] = await Promise.all([
					import("@mediapipe/hands"),
					import("@mediapipe/camera_utils"),
				])

				if (cancelled) {
					return
				}

				hands = new Hands({
					locateFile: (file: string) =>
						`https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`,
				})
				hands.setOptions({
					maxNumHands: 1,
					modelComplexity: 0,
					minDetectionConfidence: 0.75,
					minTrackingConfidence: 0.75,
				})
				hands.onResults(handleResults)

				camera = new Camera(videoElement, {
					onFrame: async () => {
						if (hands && !cancelled) {
							await hands.send({ image: videoElement })
						}
					},
					width: 640,
					height: 360,
				})
				await camera.start()

				setState({
					status: "starting",
					message: "Looking for a hand",
				})
			} catch (error) {
				activeRef.current = false
				setState({
					status: "error",
					message:
						error instanceof Error
							? error.message
							: "Gesture model could not start",
				})
			}
		}

		void start()

		return () => {
			cancelled = true
			activeRef.current = false
			camera?.stop?.()
			hands?.close?.()
		}
	}, [enabled, onGesture, videoElement])

	return state
}
