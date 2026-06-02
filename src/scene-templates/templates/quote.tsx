import { motion } from "framer-motion"
import { quoteDataSchema, type QuoteData } from "../schema"
import type {
	SceneTemplate,
	SceneTemplateEditorProps,
	SceneTemplateRenderProps,
} from "../types"
import {
	backgroundOptions,
	ColorField,
	SceneFrame,
	SelectField,
	TextArea,
	TextField,
} from "../primitives"
import "./quote.css"

function QuoteRender({ value, phase }: SceneTemplateRenderProps<QuoteData>) {
	return (
		<SceneFrame
			accent={value.accent}
			background={value.background}
			className="tmpl-quote tmpl-pad"
		>
			<motion.figure
				className="tmpl-quote__inner"
				initial={phase === "live" ? { opacity: 0, y: 20 } : false}
				animate={{ opacity: 1, y: 0 }}
				transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
			>
				<span className="tmpl-quote__mark" aria-hidden>
					“
				</span>
				<blockquote className="tmpl-quote__text">{value.quote}</blockquote>
				{value.attribution || value.role ? (
					<figcaption className="tmpl-quote__cite">
						{value.attribution ? (
							<span className="tmpl-quote__name">{value.attribution}</span>
						) : null}
						{value.role ? (
							<span className="tmpl-quote__role">{value.role}</span>
						) : null}
					</figcaption>
				) : null}
			</motion.figure>
		</SceneFrame>
	)
}

function QuoteEditor({ value, onChange }: SceneTemplateEditorProps<QuoteData>) {
	const set = (patch: Partial<QuoteData>) => onChange({ ...value, ...patch })
	return (
		<div className="tmpl-editor">
			<TextArea
				label="Quote"
				value={value.quote}
				rows={4}
				onChange={(quote) => set({ quote })}
			/>
			<TextField
				label="Attribution"
				value={value.attribution}
				placeholder="Who said it"
				onChange={(attribution) => set({ attribution })}
			/>
			<TextField
				label="Role"
				value={value.role}
				placeholder="Title / context"
				onChange={(role) => set({ role })}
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
		</div>
	)
}

const quoteTemplate: SceneTemplate<QuoteData> = {
	id: "quote",
	label: "Quote",
	description: "A large pull-quote with attribution.",
	accent: "#c4a4ff",
	schema: quoteDataSchema,
	defaults: () => quoteDataSchema.parse({}),
	Render: QuoteRender,
	Editor: QuoteEditor,
}

export default quoteTemplate
