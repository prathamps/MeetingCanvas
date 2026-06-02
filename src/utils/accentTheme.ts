/**
 * Operator-console accent theme. Recolours the dark UI's accent (buttons,
 * selection, highlights) without touching the dark base. Persisted locally and
 * applied to the document root as CSS custom properties.
 */
export type AccentPreset = {
	id: string
	label: string
	accent: string
	hover: string
	glow: string
	text: string
}

export const ACCENT_PRESETS: AccentPreset[] = [
	{ id: "blue", label: "Blue", accent: "#4d90f0", hover: "#6ba4f8", glow: "rgba(77, 144, 240, 0.18)", text: "#84b5f8" },
	{ id: "teal", label: "Teal", accent: "#2bb6a3", hover: "#52cfbd", glow: "rgba(43, 182, 163, 0.18)", text: "#6fded0" },
	{ id: "violet", label: "Violet", accent: "#9b72ef", hover: "#b18ff5", glow: "rgba(155, 114, 239, 0.18)", text: "#c4a4ff" },
	{ id: "amber", label: "Amber", accent: "#e8a838", hover: "#f0bd5e", glow: "rgba(232, 168, 56, 0.18)", text: "#f0c060" },
	{ id: "rose", label: "Rose", accent: "#e05266", hover: "#ec7384", glow: "rgba(224, 82, 102, 0.18)", text: "#f0909c" },
	{ id: "cyan", label: "Cyan", accent: "#3bb6d6", hover: "#5fcae6", glow: "rgba(59, 182, 214, 0.18)", text: "#7fd2ec" },
]

const STORAGE_KEY = "meetingcanvas.accent.v1"

export const getPreset = (id: string): AccentPreset =>
	ACCENT_PRESETS.find((p) => p.id === id) ?? ACCENT_PRESETS[0]

export function applyAccent(preset: AccentPreset): void {
	const root = window.document.documentElement
	root.style.setProperty("--accent", preset.accent)
	root.style.setProperty("--accent-hover", preset.hover)
	root.style.setProperty("--accent-glow", preset.glow)
	root.style.setProperty("--text-accent", preset.text)
	root.style.setProperty("--border-hi", preset.accent)
	root.style.setProperty("--bg-selected", preset.glow)
}

export function loadAccentId(): string {
	try {
		return window.localStorage.getItem(STORAGE_KEY) ?? ACCENT_PRESETS[0].id
	} catch {
		return ACCENT_PRESETS[0].id
	}
}

export function saveAccentId(id: string): void {
	try {
		window.localStorage.setItem(STORAGE_KEY, id)
	} catch {
		/* ignore */
	}
}

/** Apply the stored accent before first paint (called from main.tsx). */
export function initAccent(): void {
	applyAccent(getPreset(loadAccentId()))
}
