import { motion } from "framer-motion"
import { timelineDataSchema, type TimelineData } from "../schema"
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
import "./timeline.css"

function TimelineRender({
	value,
	phase,
}: SceneTemplateRenderProps<TimelineData>) {
	return (
		<SceneFrame
			accent={value.accent}
			background={value.background}
			className={`tmpl-timeline tmpl-pad tmpl-timeline--${value.orientation}`}
		>
			<h2 className="tmpl-timeline__heading">{value.heading}</h2>
			<div className="tmpl-timeline__track">
				<span className="tmpl-timeline__rail" />
				{value.milestones.map((m, index) => (
					<motion.div
						className={`tmpl-timeline__node tmpl-timeline__node--${m.status}`}
						key={index}
						initial={phase === "live" ? { opacity: 0, y: 12 } : false}
						animate={{ opacity: 1, y: 0 }}
						transition={{
							duration: 0.4,
							delay: phase === "live" ? index * 0.1 : 0,
						}}
					>
						<span className="tmpl-timeline__dot">
							{m.status === "done" ? "✓" : ""}
						</span>
						<span className="tmpl-timeline__label">{m.label}</span>
						{m.caption ? (
							<span className="tmpl-timeline__caption">{m.caption}</span>
						) : null}
					</motion.div>
				))}
			</div>
		</SceneFrame>
	)
}

function TimelineEditor({
	value,
	onChange,
}: SceneTemplateEditorProps<TimelineData>) {
	const set = (patch: Partial<TimelineData>) => onChange({ ...value, ...patch })
	return (
		<div className="tmpl-editor">
			<TextField
				label="Heading"
				value={value.heading}
				onChange={(heading) => set({ heading })}
			/>
			<Row>
				<SelectField
					label="Orientation"
					value={value.orientation}
					options={["horizontal", "vertical"] as const}
					onChange={(orientation) => set({ orientation })}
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
				label="Milestones"
				addLabel="Add milestone"
				emptyHint="Add the points along the timeline."
				items={value.milestones}
				create={(): TimelineData["milestones"][number] => ({
					label: "Milestone",
					caption: "",
					status: "upcoming",
				})}
				onChange={(milestones) => set({ milestones })}
				renderRow={(item, update) => (
					<>
						<TextField
							label="Label"
							value={item.label}
							onChange={(label) => update({ label })}
						/>
						<Row>
							<TextField
								label="Caption"
								value={item.caption}
								onChange={(caption) => update({ caption })}
							/>
							<SelectField
								label="Status"
								value={item.status}
								options={["done", "active", "upcoming"] as const}
								onChange={(status) => update({ status })}
							/>
						</Row>
					</>
				)}
			/>
		</div>
	)
}

const timelineTemplate: SceneTemplate<TimelineData> = {
	id: "timeline",
	label: "Timeline",
	description: "Milestones along a horizontal or vertical track.",
	accent: "#5ed8ae",
	schema: timelineDataSchema,
	defaults: () =>
		timelineDataSchema.parse({
			milestones: [
				{ label: "Past", caption: "", status: "done" },
				{ label: "Now", caption: "", status: "active" },
				{ label: "Next", caption: "", status: "upcoming" },
			],
		}),
	Render: TimelineRender,
	Editor: TimelineEditor,
}

export default timelineTemplate
