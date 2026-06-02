import { motion } from "framer-motion"
import { chapterDataSchema, type ChapterData } from "../schema"
import type {
	SceneTemplate,
	SceneTemplateEditorProps,
	SceneTemplateRenderProps,
} from "../types"
import {
	ColorField,
	Row,
	SceneFrame,
	SelectField,
	TextField,
	backgroundOptions,
} from "../primitives"
import "./chapter.css"

function ChapterRender({ value, phase }: SceneTemplateRenderProps<ChapterData>) {
	const live = phase === "live"
	return (
		<SceneFrame
			accent={value.accent}
			background={value.background}
			className="tmpl-chapter tmpl-pad"
		>
			<div className="tmpl-chapter__inner">
				{value.number ? (
					<motion.span
						className="tmpl-chapter__number"
						aria-hidden
						initial={live ? { opacity: 0, x: -32 } : false}
						animate={{ opacity: 1, x: 0 }}
						transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
					>
						{value.number}
					</motion.span>
				) : null}

				<motion.div
					className="tmpl-chapter__text"
					initial={live ? { opacity: 0, y: 22 } : false}
					animate={{ opacity: 1, y: 0 }}
					transition={{ duration: 0.5, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
				>
					<span className="tmpl-chapter__rule" aria-hidden />
					<h1 className="tmpl-chapter__title">{value.title}</h1>
					{value.subtitle ? (
						<p className="tmpl-chapter__subtitle">{value.subtitle}</p>
					) : null}
				</motion.div>
			</div>
		</SceneFrame>
	)
}

function ChapterEditor({
	value,
	onChange,
}: SceneTemplateEditorProps<ChapterData>) {
	const set = (patch: Partial<ChapterData>) => onChange({ ...value, ...patch })
	return (
		<div className="tmpl-editor">
			<Row>
				<TextField
					label="Number"
					value={value.number}
					placeholder="01"
					onChange={(number) => set({ number })}
				/>
				<ColorField
					label="Accent"
					value={value.accent}
					onChange={(accent) => set({ accent })}
				/>
			</Row>
			<TextField
				label="Title"
				value={value.title}
				onChange={(title) => set({ title })}
			/>
			<TextField
				label="Subtitle"
				value={value.subtitle}
				placeholder="Optional supporting line"
				onChange={(subtitle) => set({ subtitle })}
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

const chapterTemplate: SceneTemplate<ChapterData> = {
	id: "chapter",
	label: "Chapter",
	description: "A bold section divider.",
	accent: "#c4a4ff",
	schema: chapterDataSchema,
	defaults: () =>
		chapterDataSchema.parse({
			number: "01",
			title: "Where we are",
			subtitle: "",
		}),
	Render: ChapterRender,
	Editor: ChapterEditor,
}

export default chapterTemplate
