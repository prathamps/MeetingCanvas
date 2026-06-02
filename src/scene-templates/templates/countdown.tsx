import { useEffect, useState } from "react"
import { motion } from "framer-motion"
import { countdownDataSchema, type CountdownData } from "../schema"
import type {
	SceneTemplate,
	SceneTemplateEditorProps,
	SceneTemplateRenderProps,
} from "../types"
import {
	ColorField,
	NumberField,
	Row,
	SceneFrame,
	SelectField,
	TextField,
	backgroundOptions,
} from "../primitives"
import "./countdown.css"

function formatClock(totalSeconds: number): string {
	const safe = Math.max(0, Math.round(totalSeconds))
	const minutes = Math.floor(safe / 60)
	const seconds = safe % 60
	const mm = String(minutes).padStart(2, "0")
	const ss = String(seconds).padStart(2, "0")
	return `${mm}:${ss}`
}

function CountdownRender({ value, phase }: SceneTemplateRenderProps<CountdownData>) {
	const total = Math.max(0, Math.round(value.minutes * 60))
	const [remaining, setRemaining] = useState(total)

	// Reset whenever the duration changes or we (re)enter a phase, so going
	// live always starts a fresh countdown from the configured time.
	useEffect(() => {
		setRemaining(total)
	}, [total, phase])

	// Tick once per second, but only while the scene is live so the editor
	// preview stays stable at the start time.
	useEffect(() => {
		if (phase !== "live") return
		const id = window.setInterval(() => {
			setRemaining((r) => Math.max(0, r - 1))
		}, 1000)
		return () => window.clearInterval(id)
	}, [phase, total])

	// Off the live surface, always show the static start time.
	const displaySeconds = phase === "live" ? remaining : total
	const isDone = displaySeconds === 0

	return (
		<SceneFrame
			accent={value.accent}
			background={value.background}
			className="tmpl-countdown tmpl-pad"
		>
			<motion.div
				className="tmpl-countdown__inner"
				initial={phase === "live" ? { opacity: 0, y: 18 } : false}
				animate={{ opacity: 1, y: 0 }}
				transition={{ duration: 0.5 }}
			>
				{value.label ? (
					<span className="tmpl-countdown__label">{value.label}</span>
				) : null}
				{isDone ? (
					<div className="tmpl-countdown__done">{value.doneText}</div>
				) : (
					<div className="tmpl-countdown__clock" aria-live="polite">
						{formatClock(displaySeconds)}
					</div>
				)}
			</motion.div>
		</SceneFrame>
	)
}

function CountdownEditor({
	value,
	onChange,
}: SceneTemplateEditorProps<CountdownData>) {
	const set = (patch: Partial<CountdownData>) => onChange({ ...value, ...patch })
	return (
		<div className="tmpl-editor">
			<TextField
				label="Label"
				value={value.label}
				placeholder="e.g. Back in"
				onChange={(label) => set({ label })}
			/>
			<Row>
				<NumberField
					label="Minutes"
					value={value.minutes}
					min={0}
					max={180}
					onChange={(minutes) => set({ minutes })}
				/>
				<TextField
					label="Done text"
					value={value.doneText}
					placeholder="Shown at 00:00"
					onChange={(doneText) => set({ doneText })}
				/>
			</Row>
			<ColorField
				label="Accent"
				value={value.accent}
				onChange={(accent) => set({ accent })}
			/>
			<SelectField
				label="Background"
				value={value.background}
				options={backgroundOptions}
				onChange={(background) => set({ background })}
			/>
		</div>
	)
}

const countdownTemplate: SceneTemplate<CountdownData> = {
	id: "countdown",
	label: "Countdown",
	description: "A break timer that counts down live.",
	accent: "#f0c060",
	schema: countdownDataSchema,
	defaults: () =>
		countdownDataSchema.parse({
			label: "Back in",
			minutes: 5,
			doneText: "We're back!",
		}),
	Render: CountdownRender,
	Editor: CountdownEditor,
}

export default countdownTemplate
