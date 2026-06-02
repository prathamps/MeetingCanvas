import { motion } from "framer-motion"
import { agendaDataSchema, type AgendaData } from "../schema"
import type {
	SceneTemplate,
	SceneTemplateEditorProps,
	SceneTemplateRenderProps,
} from "../types"
import {
	backgroundOptions,
	ColorField,
	ListEditor,
	Row,
	SceneFrame,
	SelectField,
	TextField,
} from "../primitives"
import "./agenda.css"

function AgendaRender({ value, phase }: SceneTemplateRenderProps<AgendaData>) {
	return (
		<SceneFrame
			accent={value.accent}
			background={value.background}
			className="tmpl-agenda tmpl-pad"
		>
			<div className="tmpl-agenda__inner">
				<h2 className="tmpl-agenda__heading">{value.heading}</h2>
				<ol className="tmpl-agenda__list">
					{value.items.map((item, index) => (
						<motion.li
							className="tmpl-agenda__item"
							key={index}
							initial={phase === "live" ? { opacity: 0, x: -18 } : false}
							animate={{ opacity: 1, x: 0 }}
							transition={{ duration: 0.4, delay: phase === "live" ? index * 0.08 : 0 }}
						>
							<span className="tmpl-agenda__num">
								{String(index + 1).padStart(2, "0")}
							</span>
							<span className="tmpl-agenda__body">
								<span className="tmpl-agenda__label">{item.label}</span>
								{item.detail ? (
									<span className="tmpl-agenda__detail">{item.detail}</span>
								) : null}
							</span>
						</motion.li>
					))}
				</ol>
			</div>
		</SceneFrame>
	)
}

function AgendaEditor({ value, onChange }: SceneTemplateEditorProps<AgendaData>) {
	const set = (patch: Partial<AgendaData>) => onChange({ ...value, ...patch })
	return (
		<div className="tmpl-editor">
			<Row>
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
			</Row>
			<SelectField
				label="Background"
				value={value.background}
				options={backgroundOptions}
				onChange={(background) => set({ background })}
			/>
			<ListEditor
				label="Items"
				addLabel="Add item"
				emptyHint="Add the agenda items to show."
				items={value.items}
				create={() => ({ label: "New item", detail: "" })}
				onChange={(items) => set({ items })}
				renderRow={(item, update) => (
					<>
						<TextField
							label="Label"
							value={item.label}
							onChange={(label) => update({ label })}
						/>
						<TextField
							label="Detail"
							value={item.detail}
							onChange={(detail) => update({ detail })}
						/>
					</>
				)}
			/>
		</div>
	)
}

const agendaTemplate: SceneTemplate<AgendaData> = {
	id: "agenda",
	label: "Agenda",
	description: "An ordered list of topics or sections.",
	accent: "#7aabff",
	schema: agendaDataSchema,
	defaults: () =>
		agendaDataSchema.parse({
			items: [
				{ label: "Welcome & context", detail: "" },
				{ label: "Discussion", detail: "" },
				{ label: "Decisions & next steps", detail: "" },
			],
		}),
	Render: AgendaRender,
	Editor: AgendaEditor,
}

export default agendaTemplate
