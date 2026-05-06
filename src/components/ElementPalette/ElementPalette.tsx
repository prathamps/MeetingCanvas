import { artifactPresets } from "../../data/artifactPresets"
import "./ElementPalette.css"

type ElementPaletteProps = {
	onAdd: (presetId: string, position?: { x: number; y: number }) => void
}

export function ElementPalette({ onAdd }: ElementPaletteProps) {
	return (
		<div className="element-palette">
			<div className="element-palette__header">
				<span>Elements</span>
				<em>{artifactPresets.length} presets · drag or click</em>
			</div>
			<div className="element-palette__scroll">
				<div className="element-palette__grid">
					{artifactPresets.map((preset) => (
						<button
							key={preset.id}
							className="element-card"
							draggable
							title={preset.description}
							onClick={() => onAdd(preset.id)}
							onDragStart={(e) => {
								e.dataTransfer.setData(
									"application/meetingcanvas-artifact",
									preset.id
								)
								e.dataTransfer.effectAllowed = "copy"
							}}
						>
							<div className="element-card__preview">
								<PreviewSvg id={preset.id} />
							</div>
							<div className="element-card__meta">
								<span className="element-card__kind" data-kind={preset.kind}>
									{preset.kind}
								</span>
								<strong className="element-card__name">{preset.name}</strong>
							</div>
						</button>
					))}
				</div>
			</div>
		</div>
	)
}

function PreviewSvg({ id }: { id: string }) {
	switch (id) {
		case "lower-third":
			return (
				<svg viewBox="0 0 48 27" xmlns="http://www.w3.org/2000/svg">
					<rect width="48" height="27" fill="#090a0e" />
					<rect x="1" y="18.5" width="28" height="7" rx="2" fill="#141720" />
					<rect x="3" y="20.5" width="10" height="1.5" rx="0.75" fill="#4d90f0" />
					<rect x="3" y="22.8" width="20" height="1" rx="0.5" fill="#d4d6dc" opacity="0.4" />
				</svg>
			)
		case "callout":
			return (
				<svg viewBox="0 0 48 27" xmlns="http://www.w3.org/2000/svg">
					<rect width="48" height="27" fill="#090a0e" />
					<rect x="30" y="3.5" width="16" height="11" rx="2.5" fill="#f5ca5c" opacity="0.92" />
					<rect x="32" y="7" width="12" height="1.5" rx="0.75" fill="#1a1207" />
					<rect x="32" y="9.5" width="9" height="1" rx="0.5" fill="#1a1207" opacity="0.45" />
				</svg>
			)
		case "badge":
			return (
				<svg viewBox="0 0 48 27" xmlns="http://www.w3.org/2000/svg">
					<rect width="48" height="27" fill="#090a0e" />
					<rect x="34.5" y="2.5" width="12" height="5" rx="2.5" fill="#79d8bd" opacity="0.95" />
					<rect x="36.5" y="4.5" width="8" height="1" rx="0.5" fill="#051a12" />
				</svg>
			)
		case "shape":
			return (
				<svg viewBox="0 0 48 27" xmlns="http://www.w3.org/2000/svg">
					<rect width="48" height="27" fill="#090a0e" />
					<circle
						cx="27"
						cy="13.5"
						r="8.5"
						fill="rgba(126,215,255,0.12)"
						stroke="rgba(126,215,255,0.48)"
						strokeWidth="0.7"
					/>
				</svg>
			)
		case "image":
			return (
				<svg viewBox="0 0 48 27" xmlns="http://www.w3.org/2000/svg">
					<rect width="48" height="27" fill="#090a0e" />
					<rect x="29" y="3" width="17" height="12" rx="2" fill="#12141a" stroke="#2e3140" strokeWidth="0.6" />
					<circle cx="33" cy="6.5" r="1.5" fill="#2e3140" />
					<polyline
						points="29,15 33,10 37.5,13 41,9.5 46,15"
						fill="rgba(46,49,64,0.7)"
						stroke="none"
					/>
					<polyline
						points="29,15 33,10 37.5,13 41,9.5 46,15"
						fill="none"
						stroke="#3e4255"
						strokeWidth="0.7"
					/>
				</svg>
			)
		case "title":
			return (
				<svg viewBox="0 0 48 27" xmlns="http://www.w3.org/2000/svg">
					<rect width="48" height="27" fill="#090a0e" />
					<rect x="8" y="9" width="32" height="9" rx="2" fill="#10131a" stroke="#2a3045" strokeWidth="0.5" />
					<rect x="13" y="11.5" width="22" height="2" rx="1" fill="#f0f2f7" opacity="0.65" />
					<rect x="17" y="14.5" width="14" height="1.2" rx="0.6" fill="#8a8e99" opacity="0.35" />
				</svg>
			)
		case "caption":
			return (
				<svg viewBox="0 0 48 27" xmlns="http://www.w3.org/2000/svg">
					<rect width="48" height="27" fill="#090a0e" />
					<rect x="6" y="19" width="36" height="6.5" rx="2" fill="#0e1014" stroke="#272a33" strokeWidth="0.5" />
					<rect x="13" y="21" width="22" height="1.5" rx="0.75" fill="#d4d6dc" opacity="0.55" />
					<rect x="18" y="23" width="12" height="1" rx="0.5" fill="#8a8e99" opacity="0.3" />
				</svg>
			)
		default:
			return (
				<svg viewBox="0 0 48 27" xmlns="http://www.w3.org/2000/svg">
					<rect width="48" height="27" fill="#090a0e" />
					<rect x="12" y="9" width="24" height="9" rx="2" fill="#1a1c22" stroke="#2e3140" strokeWidth="0.5" />
				</svg>
			)
	}
}
