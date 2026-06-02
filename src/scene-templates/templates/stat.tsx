import { motion } from "framer-motion"
import { statDataSchema, type StatData } from "../schema"
import type {
	SceneTemplate,
	SceneTemplateEditorProps,
	SceneTemplateRenderProps,
} from "../types"
import {
	backgroundOptions,
	ColorField,
	ListEditor,
	SceneFrame,
	SelectField,
	TextField,
} from "../primitives"
import "./stat.css"

function StatRender({ value, phase }: SceneTemplateRenderProps<StatData>) {
	const live = phase === "live"
	return (
		<SceneFrame
			accent={value.accent}
			background={value.background}
			className="tmpl-stat tmpl-pad"
		>
			<div className="tmpl-stat__inner">
				{value.heading ? (
					<motion.h2
						className="tmpl-stat__heading"
						initial={live ? { opacity: 0, y: 18 } : false}
						animate={{ opacity: 1, y: 0 }}
						transition={{ duration: 0.5 }}
					>
						{value.heading}
					</motion.h2>
				) : null}

				{value.stats.length ? (
					<div
						className="tmpl-stat__grid"
						data-count={Math.min(value.stats.length, 4)}
					>
						{value.stats.map((stat, index) => (
							<motion.div
								className="tmpl-stat__card"
								key={index}
								initial={live ? { opacity: 0, y: 24 } : false}
								animate={{ opacity: 1, y: 0 }}
								transition={{
									duration: 0.5,
									delay: live ? 0.12 + index * 0.1 : 0,
									ease: [0.22, 1, 0.36, 1],
								}}
							>
								<span className="tmpl-stat__rule" aria-hidden />
								<span className="tmpl-stat__value">{stat.value}</span>
								<span className="tmpl-stat__label">{stat.label}</span>
								{stat.caption ? (
									<span className="tmpl-stat__caption">{stat.caption}</span>
								) : null}
							</motion.div>
						))}
					</div>
				) : (
					<p className="tmpl-stat__empty">
						Add headline metrics in the inspector.
					</p>
				)}
			</div>
		</SceneFrame>
	)
}

function StatEditor({ value, onChange }: SceneTemplateEditorProps<StatData>) {
	const set = (patch: Partial<StatData>) => onChange({ ...value, ...patch })
	return (
		<div className="tmpl-editor">
			<TextField
				label="Heading"
				value={value.heading}
				placeholder="Optional section heading"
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
			<ListEditor
				label="Stats"
				addLabel="Add stat"
				emptyHint="Add one to four headline metrics."
				items={value.stats}
				create={(): StatData["stats"][number] => ({
					value: "0",
					label: "Metric",
					caption: "",
				})}
				onChange={(stats) => set({ stats })}
				renderRow={(item, update) => (
					<>
						<TextField
							label="Value"
							value={item.value}
							placeholder="3×, 92%, 12…"
							onChange={(v) => update({ value: v })}
						/>
						<TextField
							label="Label"
							value={item.label}
							onChange={(label) => update({ label })}
						/>
						<TextField
							label="Caption"
							value={item.caption}
							placeholder="Optional supporting line"
							onChange={(caption) => update({ caption })}
						/>
					</>
				)}
			/>
		</div>
	)
}

const statTemplate: SceneTemplate<StatData> = {
	id: "stat",
	label: "Big stats",
	description: "Headline metrics, big and legible.",
	accent: "#5ed8ae",
	schema: statDataSchema,
	defaults: () =>
		statDataSchema.parse({
			heading: "By the numbers",
			stats: [
				{ value: "3×", label: "Faster", caption: "Time to first draft" },
				{ value: "92%", label: "Satisfaction", caption: "Across pilot teams" },
				{ value: "12", label: "Pilots", caption: "Shipped this quarter" },
			],
		}),
	Render: StatRender,
	Editor: StatEditor,
}

export default statTemplate
