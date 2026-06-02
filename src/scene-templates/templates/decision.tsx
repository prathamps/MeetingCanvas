import { motion } from "framer-motion"
import { decisionDataSchema, type DecisionData } from "../schema"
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
import "./decision.css"

function MetaCell({ label, value }: { label: string; value: string }) {
	if (!value) return null
	return (
		<div className="tmpl-decision__meta-cell">
			<span className="tmpl-decision__meta-label">{label}</span>
			<span className="tmpl-decision__meta-value">{value}</span>
		</div>
	)
}

function DecisionRender({ value, phase }: SceneTemplateRenderProps<DecisionData>) {
	return (
		<SceneFrame
			accent={value.accent}
			background={value.background}
			className="tmpl-decision tmpl-pad"
		>
			<motion.div
				className="tmpl-decision__inner"
				initial={phase === "live" ? { opacity: 0, y: 18 } : false}
				animate={{ opacity: 1, y: 0 }}
				transition={{ duration: 0.5 }}
			>
				<span className="tmpl-decision__eyebrow">Decision</span>
				<h2 className="tmpl-decision__headline">{value.headline}</h2>

				{value.options.length ? (
					<ul className="tmpl-decision__options">
						{value.options.map((opt, index) => (
							<li
								key={index}
								className={`tmpl-decision__option ${
									opt.chosen ? "is-chosen" : ""
								}`}
							>
								<span className="tmpl-decision__tick" aria-hidden>
									{opt.chosen ? "✓" : ""}
								</span>
								{opt.label}
							</li>
						))}
					</ul>
				) : null}

				<div className="tmpl-decision__meta">
					<MetaCell label="Owner" value={value.owner} />
					<MetaCell label="Next action" value={value.action} />
					<MetaCell label="By" value={value.date} />
				</div>
			</motion.div>
		</SceneFrame>
	)
}

function DecisionEditor({
	value,
	onChange,
}: SceneTemplateEditorProps<DecisionData>) {
	const set = (patch: Partial<DecisionData>) => onChange({ ...value, ...patch })
	return (
		<div className="tmpl-editor">
			<Row>
				<TextField
					label="Headline"
					value={value.headline}
					onChange={(headline) => set({ headline })}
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
			<Row>
				<TextField
					label="Owner"
					value={value.owner}
					onChange={(owner) => set({ owner })}
				/>
				<TextField
					label="By (date)"
					value={value.date}
					onChange={(date) => set({ date })}
				/>
			</Row>
			<TextField
				label="Next action"
				value={value.action}
				onChange={(action) => set({ action })}
			/>
			<ListEditor
				label="Options"
				addLabel="Add option"
				emptyHint="Optionally list the choices considered."
				items={value.options}
				create={() => ({ label: "Option", chosen: false })}
				onChange={(options) => set({ options })}
				renderRow={(item, update) => (
					<>
						<TextField
							label="Label"
							value={item.label}
							onChange={(label) => update({ label })}
						/>
						<label className="tmpl-decision__chosen">
							<input
								type="checkbox"
								checked={item.chosen}
								onChange={(e) => update({ chosen: e.target.checked })}
							/>
							Chosen
						</label>
					</>
				)}
			/>
		</div>
	)
}

const decisionTemplate: SceneTemplate<DecisionData> = {
	id: "decision",
	label: "Decision surface",
	description: "Land a decision with owner, action, and date.",
	accent: "#f0c060",
	schema: decisionDataSchema,
	defaults: () => decisionDataSchema.parse({ headline: "What we decided" }),
	Render: DecisionRender,
	Editor: DecisionEditor,
}

export default decisionTemplate
