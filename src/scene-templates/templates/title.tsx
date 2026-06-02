import { motion } from "framer-motion"
import { titleDataSchema, type TitleData } from "../schema"
import type {
	SceneTemplate,
	SceneTemplateEditorProps,
	SceneTemplateRenderProps,
} from "../types"
import {
	backgroundOptions,
	ColorField,
	Row,
	SceneFrame,
	SelectField,
	TextArea,
	TextField,
} from "../primitives"
import "./title.css"

function TitleRender({ value, phase }: SceneTemplateRenderProps<TitleData>) {
	return (
		<SceneFrame
			accent={value.accent}
			background={value.background}
			className={`tmpl-title tmpl-pad tmpl-title--${value.align}`}
		>
			<motion.div
				className="tmpl-title__inner"
				initial={phase === "live" ? { opacity: 0, y: 24 } : false}
				animate={{ opacity: 1, y: 0 }}
				transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
			>
				{value.kicker ? (
					<p className="tmpl-title__kicker">{value.kicker}</p>
				) : null}
				<h1 className="tmpl-title__headline">{value.headline}</h1>
				<span className="tmpl-title__rule" />
				{value.subhead ? (
					<p className="tmpl-title__subhead">{value.subhead}</p>
				) : null}
			</motion.div>
		</SceneFrame>
	)
}

function TitleEditor({ value, onChange }: SceneTemplateEditorProps<TitleData>) {
	const set = (patch: Partial<TitleData>) => onChange({ ...value, ...patch })
	return (
		<div className="tmpl-editor">
			<TextField
				label="Kicker"
				value={value.kicker}
				placeholder="Optional eyebrow line"
				onChange={(kicker) => set({ kicker })}
			/>
			<TextArea
				label="Headline"
				value={value.headline}
				rows={2}
				onChange={(headline) => set({ headline })}
			/>
			<TextArea
				label="Subhead"
				value={value.subhead}
				rows={2}
				placeholder="Optional supporting line"
				onChange={(subhead) => set({ subhead })}
			/>
			<Row>
				<SelectField
					label="Align"
					value={value.align}
					options={["center", "left"] as const}
					onChange={(align) => set({ align })}
				/>
				<ColorField
					label="Accent"
					value={value.accent}
					onChange={(accent) => set({ accent })}
				/>
			</Row>
			<SelectField
				label="Background"
				value={value.background}
				options={backgroundOptions}
				onChange={(background) => set({ background })}
			/>
		</div>
	)
}

const titleTemplate: SceneTemplate<TitleData> = {
	id: "title",
	label: "Title card",
	description: "A bold headline with optional kicker and subhead.",
	accent: "#7ad8bd",
	schema: titleDataSchema,
	defaults: () => titleDataSchema.parse({}),
	Render: TitleRender,
	Editor: TitleEditor,
}

export default titleTemplate
