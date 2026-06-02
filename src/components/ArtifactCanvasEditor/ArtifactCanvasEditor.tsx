import { PointerEvent, useRef } from "react"
import { SceneArtifact } from "../../types/meetingCanvas"
import { ArtifactContent } from "../ArtifactOverlay/artifactContent"
import "./ArtifactCanvasEditor.css"

type ArtifactCanvasEditorProps = {
	artifacts?: SceneArtifact[]
	selectedArtifactId: string
	onSelectArtifact: (artifactId: string) => void
	onDropPreset?: (presetId: string, position: { x: number; y: number }) => void
	onUpdateArtifact: (artifactId: string, patch: Partial<SceneArtifact>) => void
	/** Snap drag/resize to a 2% grid (matches the visual grid toggle). */
	snap?: boolean
}

type DragMode = "move" | "resize"

const SNAP_STEP = 2

const clamp = (value: number, min: number, max: number) =>
	Math.min(Math.max(value, min), max)

export function ArtifactCanvasEditor({
	artifacts,
	selectedArtifactId,
	onDropPreset,
	onSelectArtifact,
	onUpdateArtifact,
	snap = false,
}: ArtifactCanvasEditorProps) {
	const canvasRef = useRef<HTMLDivElement>(null)
	const snapValue = (value: number) =>
		snap ? Math.round(value / SNAP_STEP) * SNAP_STEP : value
	const orderedArtifacts = [...(artifacts ?? [])].sort(
		(a, b) => a.zIndex - b.zIndex
	)

	const startDrag = (
		event: PointerEvent<HTMLDivElement | HTMLButtonElement>,
		artifact: SceneArtifact,
		mode: DragMode
	) => {
		event.preventDefault()
		event.stopPropagation()
		onSelectArtifact(artifact.id)

		const canvas = canvasRef.current
		if (!canvas) {
			return
		}

		const rect = canvas.getBoundingClientRect()
		const startX = event.clientX
		const startY = event.clientY
		const originX = artifact.x
		const originY = artifact.y
		const originW = artifact.width
		const originH = artifact.height

		const handleMove = (moveEvent: globalThis.PointerEvent) => {
			const deltaX = ((moveEvent.clientX - startX) / rect.width) * 100
			const deltaY = ((moveEvent.clientY - startY) / rect.height) * 100

			if (mode === "move") {
				onUpdateArtifact(artifact.id, {
					x: clamp(snapValue(originX + deltaX), 0, 100 - originW),
					y: clamp(snapValue(originY + deltaY), 0, 100 - originH),
				})
				return
			}

			onUpdateArtifact(artifact.id, {
				width: clamp(snapValue(originW + deltaX), 4, 100 - originX),
				height: clamp(snapValue(originH + deltaY), 4, 100 - originY),
			})
		}

		const stopDrag = () => {
			window.removeEventListener("pointermove", handleMove)
			window.removeEventListener("pointerup", stopDrag)
		}

		window.addEventListener("pointermove", handleMove)
		window.addEventListener("pointerup", stopDrag)
	}

	return (
		<div
			className="artifact-canvas-editor"
			ref={canvasRef}
			onDragOver={(event) => {
				if (onDropPreset) {
					event.preventDefault()
				}
			}}
			onDrop={(event) => {
				const presetId = event.dataTransfer.getData("application/meetingcanvas-artifact")
				const canvas = canvasRef.current
				if (!presetId || !canvas || !onDropPreset) {
					return
				}

				event.preventDefault()
				const rect = canvas.getBoundingClientRect()
				onDropPreset(presetId, {
					x: clamp(snapValue(((event.clientX - rect.left) / rect.width) * 100), 0, 96),
					y: clamp(snapValue(((event.clientY - rect.top) / rect.height) * 100), 0, 96),
				})
			}}
		>
			{orderedArtifacts.map((artifact) => {
				const selected = artifact.id === selectedArtifactId
				return (
					<div
						key={artifact.id}
						className={`editable-artifact ${selected ? "selected" : ""} ${
							artifact.visible ? "" : "hidden-layer"
						}`}
						style={{
							left: `${artifact.x}%`,
							top: `${artifact.y}%`,
							width: `${artifact.width}%`,
							height: `${artifact.height}%`,
							zIndex: artifact.zIndex,
						}}
						onPointerDown={(event) => startDrag(event, artifact, "move")}
					>
						<div
							className={`editable-artifact__preview editable-artifact__preview--${artifact.kind}`}
							style={{
								color: artifact.color,
								background: artifact.background,
								borderRadius: artifact.borderRadius,
								opacity: artifact.opacity,
							}}
						>
							<ArtifactContent artifact={artifact} />
						</div>
						{selected ? (
							<>
								<div className="editable-artifact__label">
								{artifact.name}
								<span className="editable-artifact__coords">
									{Math.round(artifact.x)}, {Math.round(artifact.y)}
								</span>
							</div>
								<button
									className="editable-artifact__handle"
									aria-label={`Resize ${artifact.name}`}
									onPointerDown={(event) => startDrag(event, artifact, "resize")}
								/>
							</>
						) : null}
					</div>
				)
			})}
		</div>
	)
}
