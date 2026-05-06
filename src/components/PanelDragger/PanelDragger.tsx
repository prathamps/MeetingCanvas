import { useRef } from "react"
import "./PanelDragger.css"

type PanelDraggerProps = {
	direction: "vertical" | "horizontal"
	onResize: (delta: number) => void
}

export function PanelDragger({ direction, onResize }: PanelDraggerProps) {
	const dragging = useRef(false)
	const lastPos = useRef(0)
	const elRef = useRef<HTMLDivElement>(null)

	const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
		e.preventDefault()
		dragging.current = true
		lastPos.current = direction === "vertical" ? e.clientX : e.clientY
		e.currentTarget.setPointerCapture(e.pointerId)
		e.currentTarget.classList.add("is-dragging")

		// Lock cursor globally during drag
		document.body.style.cursor = direction === "vertical" ? "col-resize" : "row-resize"
		document.body.style.userSelect = "none"
	}

	const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
		if (!dragging.current) return
		const pos = direction === "vertical" ? e.clientX : e.clientY
		const delta = pos - lastPos.current
		lastPos.current = pos
		onResize(delta)
	}

	const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
		if (!dragging.current) return
		dragging.current = false
		e.currentTarget.classList.remove("is-dragging")
		document.body.style.cursor = ""
		document.body.style.userSelect = ""
	}

	return (
		<div
			ref={elRef}
			className={`panel-dragger panel-dragger--${direction}`}
			onPointerDown={handlePointerDown}
			onPointerMove={handlePointerMove}
			onPointerUp={handlePointerUp}
			onPointerCancel={handlePointerUp}
		>
			<div className="panel-dragger__grip">
				<span /><span />
				<span /><span />
				<span /><span />
			</div>
		</div>
	)
}
