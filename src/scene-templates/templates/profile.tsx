import { motion } from "framer-motion"
import { profileDataSchema, type ProfileData } from "../schema"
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
import "./profile.css"

function initials(name: string): string {
	const parts = name.trim().split(/\s+/).filter(Boolean)
	if (!parts.length) return "·"
	if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
	return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

function ProfileRender({ value, phase }: SceneTemplateRenderProps<ProfileData>) {
	return (
		<SceneFrame
			accent={value.accent}
			background={value.background}
			className="tmpl-profile tmpl-pad"
		>
			<motion.div
				className="tmpl-profile__inner"
				initial={phase === "live" ? { opacity: 0, y: 18 } : false}
				animate={{ opacity: 1, y: 0 }}
				transition={{ duration: 0.5 }}
			>
				<div className="tmpl-profile__photo">
					{value.photoUrl ? (
						<img src={value.photoUrl} alt={value.name} />
					) : (
						<span className="tmpl-profile__initials">
							{initials(value.name)}
						</span>
					)}
				</div>
				<div className="tmpl-profile__body">
					{value.role ? (
						<span className="tmpl-profile__role">{value.role}</span>
					) : null}
					<h2 className="tmpl-profile__name">{value.name}</h2>
					{value.tagline ? (
						<p className="tmpl-profile__tagline">{value.tagline}</p>
					) : null}
					{value.stats.length ? (
						<dl className="tmpl-profile__stats">
							{value.stats.map((stat, index) => (
								<div className="tmpl-profile__stat" key={index}>
									<dt>{stat.value}</dt>
									<dd>{stat.label}</dd>
								</div>
							))}
						</dl>
					) : null}
				</div>
			</motion.div>
		</SceneFrame>
	)
}

function ProfileEditor({
	value,
	onChange,
}: SceneTemplateEditorProps<ProfileData>) {
	const set = (patch: Partial<ProfileData>) => onChange({ ...value, ...patch })
	return (
		<div className="tmpl-editor">
			<Row>
				<TextField
					label="Name"
					value={value.name}
					onChange={(name) => set({ name })}
				/>
				<TextField
					label="Role"
					value={value.role}
					onChange={(role) => set({ role })}
				/>
			</Row>
			<TextField
				label="Tagline"
				value={value.tagline}
				onChange={(tagline) => set({ tagline })}
			/>
			<Row>
				<TextField
					label="Photo URL"
					value={value.photoUrl}
					placeholder="/image/… or https://…"
					onChange={(photoUrl) => set({ photoUrl })}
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
				label="Stats"
				addLabel="Add stat"
				emptyHint="Optional highlight numbers."
				items={value.stats}
				create={() => ({ label: "Label", value: "0" })}
				onChange={(stats) => set({ stats })}
				renderRow={(item, update) => (
					<Row>
						<TextField
							label="Value"
							value={item.value}
							onChange={(v) => update({ value: v })}
						/>
						<TextField
							label="Label"
							value={item.label}
							onChange={(label) => update({ label })}
						/>
					</Row>
				)}
			/>
		</div>
	)
}

const profileTemplate: SceneTemplate<ProfileData> = {
	id: "profile",
	label: "Spotlight profile",
	description: "Feature a person, team, or project.",
	accent: "#f0a0a0",
	schema: profileDataSchema,
	defaults: () =>
		profileDataSchema.parse({ name: "Name", role: "Role / team" }),
	Render: ProfileRender,
	Editor: ProfileEditor,
}

export default profileTemplate
