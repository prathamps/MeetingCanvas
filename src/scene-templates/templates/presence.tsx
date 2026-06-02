import { motion } from "framer-motion"
import { presenceDataSchema, type PresenceData } from "../schema"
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
import "./presence.css"

function initials(name: string): string {
	const parts = name.trim().split(/\s+/).filter(Boolean)
	if (!parts.length) return "·"
	if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
	return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

function PresenceRender({
	value,
	phase,
}: SceneTemplateRenderProps<PresenceData>) {
	return (
		<SceneFrame
			accent={value.accent}
			background={value.background}
			className="tmpl-presence tmpl-pad"
		>
			<div className="tmpl-presence__head">
				<h2 className="tmpl-presence__heading">{value.heading}</h2>
				{value.caption ? (
					<p className="tmpl-presence__caption">{value.caption}</p>
				) : null}
			</div>
			<div className="tmpl-presence__grid">
				{value.participants.length ? (
					value.participants.map((p, index) => (
						<motion.div
							className="tmpl-presence__chip"
							key={index}
							initial={phase === "live" ? { opacity: 0, scale: 0.8 } : false}
							animate={{ opacity: 1, scale: 1 }}
							transition={{
								duration: 0.45,
								delay: phase === "live" ? index * 0.06 : 0,
							}}
						>
							<motion.span
								className="tmpl-presence__avatar"
								animate={{ y: [0, -5, 0] }}
								transition={{
									duration: 4 + (index % 4),
									repeat: Infinity,
									ease: "easeInOut",
								}}
							>
								{initials(p.name)}
							</motion.span>
							<span className="tmpl-presence__name">{p.name}</span>
							{p.role ? (
								<span className="tmpl-presence__role">{p.role}</span>
							) : null}
						</motion.div>
					))
				) : (
					<p className="tmpl-presence__empty">
						Add the people in the room in the inspector.
					</p>
				)}
			</div>
		</SceneFrame>
	)
}

function PresenceEditor({
	value,
	onChange,
}: SceneTemplateEditorProps<PresenceData>) {
	const set = (patch: Partial<PresenceData>) => onChange({ ...value, ...patch })
	return (
		<div className="tmpl-editor">
			<TextField
				label="Heading"
				value={value.heading}
				onChange={(heading) => set({ heading })}
			/>
			<Row>
				<TextField
					label="Caption"
					value={value.caption}
					onChange={(caption) => set({ caption })}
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
				label="Participants"
				addLabel="Add person"
				emptyHint="Add the people in the room."
				items={value.participants}
				create={() => ({ name: "New person", role: "" })}
				onChange={(participants) => set({ participants })}
				renderRow={(item, update) => (
					<>
						<TextField
							label="Name"
							value={item.name}
							onChange={(name) => update({ name })}
						/>
						<TextField
							label="Role"
							value={item.role}
							onChange={(role) => update({ role })}
						/>
					</>
				)}
			/>
		</div>
	)
}

const presenceTemplate: SceneTemplate<PresenceData> = {
	id: "presence",
	label: "Presence map",
	description: "A calm map of who is in the room.",
	accent: "#7aabff",
	schema: presenceDataSchema,
	defaults: () =>
		presenceDataSchema.parse({
			participants: [
				{ name: "Host", role: "Facilitator" },
				{ name: "Guest", role: "" },
			],
		}),
	Render: PresenceRender,
	Editor: PresenceEditor,
}

export default presenceTemplate
