import { useState } from "react"
import {
	ACCENT_PRESETS,
	applyAccent,
	getPreset,
	loadAccentId,
	saveAccentId,
} from "../../utils/accentTheme"
import "./ThemeSwitcher.css"

/** Header control: a row of accent swatches that recolour the console. */
export function ThemeSwitcher() {
	const [activeId, setActiveId] = useState(loadAccentId)

	const select = (id: string) => {
		setActiveId(id)
		const preset = getPreset(id)
		applyAccent(preset)
		saveAccentId(id)
	}

	return (
		<div className="theme-switcher" role="group" aria-label="Accent colour">
			{ACCENT_PRESETS.map((preset) => (
				<button
					key={preset.id}
					type="button"
					className={`theme-switcher__dot ${
						preset.id === activeId ? "active" : ""
					}`}
					style={{ background: preset.accent }}
					title={preset.label}
					aria-label={`${preset.label} accent`}
					aria-pressed={preset.id === activeId}
					onClick={() => select(preset.id)}
				/>
			))}
		</div>
	)
}
