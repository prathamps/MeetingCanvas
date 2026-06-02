import { motion } from "framer-motion"
import { compareDataSchema, type CompareData } from "../schema"
import type {
	SceneTemplate,
	SceneTemplateEditorProps,
	SceneTemplateRenderProps,
} from "../types"
import {
	ColorField,
	SceneFrame,
	SelectField,
	TextArea,
	TextField,
	backgroundOptions,
} from "../primitives"
import "./compare.css"

function CompareColumn({
	title,
	points,
}: {
	title: string
	points: string[]
}) {
	// Blank lines are preserved in the data while editing; skip them on render.
	const shown = points.filter((point) => point.trim().length > 0)
	return (
		<div className="tmpl-compare__col">
			<h3 className="tmpl-compare__col-title">{title}</h3>
			{shown.length ? (
				<ul className="tmpl-compare__points">
					{shown.map((point, index) => (
						<li key={index} className="tmpl-compare__point">
							<span className="tmpl-compare__bullet" aria-hidden />
							<span className="tmpl-compare__point-text">{point}</span>
						</li>
					))}
				</ul>
			) : null}
		</div>
	)
}

function CompareRender({ value, phase }: SceneTemplateRenderProps<CompareData>) {
	const live = phase === "live"
	return (
		<SceneFrame
			accent={value.accent}
			background={value.background}
			className="tmpl-compare tmpl-pad"
		>
			<div className="tmpl-compare__inner">
				<motion.h2
					className="tmpl-compare__heading"
					initial={live ? { opacity: 0, y: 18 } : false}
					animate={{ opacity: 1, y: 0 }}
					transition={{ duration: 0.5 }}
				>
					{value.heading}
				</motion.h2>

				<div className="tmpl-compare__grid">
					<motion.div
						className="tmpl-compare__side"
						initial={live ? { opacity: 0, x: -48 } : false}
						animate={{ opacity: 1, x: 0 }}
						transition={{ duration: 0.5, delay: 0.1 }}
					>
						<CompareColumn title={value.leftTitle} points={value.leftPoints} />
					</motion.div>

					<motion.div
						className="tmpl-compare__divider"
						initial={live ? { opacity: 0, scale: 0.6 } : false}
						animate={{ opacity: 1, scale: 1 }}
						transition={{ duration: 0.4, delay: 0.2 }}
					>
						<span className="tmpl-compare__line" aria-hidden />
						<span className="tmpl-compare__vs">VS</span>
						<span className="tmpl-compare__line" aria-hidden />
					</motion.div>

					<motion.div
						className="tmpl-compare__side"
						initial={live ? { opacity: 0, x: 48 } : false}
						animate={{ opacity: 1, x: 0 }}
						transition={{ duration: 0.5, delay: 0.1 }}
					>
						<CompareColumn
							title={value.rightTitle}
							points={value.rightPoints}
						/>
					</motion.div>
				</div>
			</div>
		</SceneFrame>
	)
}

function CompareEditor({
	value,
	onChange,
}: SceneTemplateEditorProps<CompareData>) {
	const set = (patch: Partial<CompareData>) => onChange({ ...value, ...patch })
	const toLines = (points: string[]) => points.join("\n")
	// Keep blank lines while typing (don't fight the cursor); empties are
	// filtered out at render time instead.
	const fromLines = (text: string) => text.split("\n")
	return (
		<div className="tmpl-editor">
			<TextField
				label="Heading"
				value={value.heading}
				onChange={(heading) => set({ heading })}
			/>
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
			<TextField
				label="Left title"
				value={value.leftTitle}
				onChange={(leftTitle) => set({ leftTitle })}
			/>
			<TextArea
				label="Left points"
				value={toLines(value.leftPoints)}
				rows={4}
				placeholder="One point per line"
				onChange={(text) => set({ leftPoints: fromLines(text) })}
			/>
			<TextField
				label="Right title"
				value={value.rightTitle}
				onChange={(rightTitle) => set({ rightTitle })}
			/>
			<TextArea
				label="Right points"
				value={toLines(value.rightPoints)}
				rows={4}
				placeholder="One point per line"
				onChange={(text) => set({ rightPoints: fromLines(text) })}
			/>
		</div>
	)
}

const compareTemplate: SceneTemplate<CompareData> = {
	id: "compare",
	label: "Comparison",
	description: "Two options side by side.",
	accent: "#f0c060",
	schema: compareDataSchema,
	defaults: () =>
		compareDataSchema.parse({
			heading: "Option A vs Option B",
			leftTitle: "Build in-house",
			leftPoints: ["Full control", "Slower start"],
			rightTitle: "Use a vendor",
			rightPoints: ["Fast to launch", "Less flexible"],
		}),
	Render: CompareRender,
	Editor: CompareEditor,
}

export default compareTemplate
