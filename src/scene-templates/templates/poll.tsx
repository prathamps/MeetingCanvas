import { motion } from "framer-motion"
import { pollDataSchema, type PollData } from "../schema"
import type {
	SceneTemplate,
	SceneTemplateEditorProps,
	SceneTemplateRenderProps,
} from "../types"
import {
	backgroundOptions,
	ColorField,
	ListEditor,
	NumberField,
	SceneFrame,
	SelectField,
	TextField,
} from "../primitives"
import "./poll.css"

function PollRender({ value, phase }: SceneTemplateRenderProps<PollData>) {
	const maxVotes = value.options.reduce(
		(max, opt) => Math.max(max, opt.votes),
		0
	)
	const totalVotes = value.options.reduce((sum, opt) => sum + opt.votes, 0)

	return (
		<SceneFrame
			accent={value.accent}
			background={value.background}
			className="tmpl-poll tmpl-pad"
		>
			<motion.div
				className="tmpl-poll__inner"
				initial={phase === "live" ? { opacity: 0, y: 18 } : false}
				animate={{ opacity: 1, y: 0 }}
				transition={{ duration: 0.5 }}
			>
				<span className="tmpl-poll__eyebrow">Poll</span>
				<h2 className="tmpl-poll__question">{value.question}</h2>

				{value.options.length ? (
					<ul className="tmpl-poll__bars">
						{value.options.map((opt, index) => {
							const fraction =
								maxVotes > 0 ? opt.votes / maxVotes : 0
							const isLeading =
								maxVotes > 0 && opt.votes === maxVotes
							const percent =
								totalVotes > 0
									? Math.round((opt.votes / totalVotes) * 100)
									: 0
							return (
								<li
									key={index}
									className={`tmpl-poll__row ${
										isLeading ? "is-leading" : ""
									}`}
								>
									<div className="tmpl-poll__row-head">
										<span className="tmpl-poll__label">
											{opt.label}
										</span>
										{value.showValues ? (
											<span className="tmpl-poll__values">
												<span className="tmpl-poll__percent">
													{percent}%
												</span>
												<span className="tmpl-poll__count">
													{opt.votes}
												</span>
											</span>
										) : null}
									</div>
									<div className="tmpl-poll__track">
										<motion.div
											className="tmpl-poll__fill"
											initial={
												phase === "live"
													? { width: "0%" }
													: false
											}
											animate={{
												width: `${fraction * 100}%`,
											}}
											transition={{
												duration: 0.8,
												delay:
													phase === "live"
														? 0.2 + index * 0.08
														: 0,
												ease: [0.22, 1, 0.36, 1],
											}}
										/>
									</div>
								</li>
							)
						})}
					</ul>
				) : (
					<p className="tmpl-poll__empty">
						Add options in the inspector to show results.
					</p>
				)}
			</motion.div>
		</SceneFrame>
	)
}

function PollEditor({ value, onChange }: SceneTemplateEditorProps<PollData>) {
	const set = (patch: Partial<PollData>) => onChange({ ...value, ...patch })
	return (
		<div className="tmpl-editor">
			<TextField
				label="Question"
				value={value.question}
				onChange={(question) => set({ question })}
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
			<SelectField
				label="Values"
				value={value.showValues ? "shown" : "hidden"}
				options={["shown", "hidden"] as const}
				onChange={(v) => set({ showValues: v === "shown" })}
			/>
			<ListEditor
				label="Options"
				addLabel="Add option"
				emptyHint="Add the choices people can vote on."
				items={value.options}
				create={(): PollData["options"][number] => ({
					label: "Option",
					votes: 0,
				})}
				onChange={(options) => set({ options })}
				renderRow={(item, update) => (
					<>
						<TextField
							label="Label"
							value={item.label}
							onChange={(label) => update({ label })}
						/>
						<NumberField
							label="Votes"
							value={item.votes}
							min={0}
							onChange={(votes) =>
								update({ votes: Math.max(0, votes) })
							}
						/>
					</>
				)}
			/>
		</div>
	)
}

const pollTemplate: SceneTemplate<PollData> = {
	id: "poll",
	label: "Poll",
	description: "Live-style results bars.",
	accent: "#7aabff",
	schema: pollDataSchema,
	defaults: () =>
		pollDataSchema.parse({
			question: "Which direction?",
			options: [
				{ label: "Ship now", votes: 18 },
				{ label: "Wait for Q2", votes: 7 },
				{ label: "Need more info", votes: 3 },
			],
		}),
	Render: PollRender,
	Editor: PollEditor,
}

export default pollTemplate
