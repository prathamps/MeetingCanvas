import { motion } from "framer-motion"
import { networkDataSchema, type NetworkData } from "../schema"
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
import "./network.css"

const VIEW_W = 1000
const VIEW_H = 600

function layout(count: number): Array<{ x: number; y: number }> {
	const cx = VIEW_W / 2
	const cy = VIEW_H / 2
	if (count <= 0) return []
	if (count === 1) return [{ x: cx, y: cy }]
	const radius = Math.min(VIEW_W, VIEW_H) * 0.36
	return Array.from({ length: count }, (_, i) => {
		const angle = (i / count) * Math.PI * 2 - Math.PI / 2
		return { x: cx + radius * Math.cos(angle), y: cy + radius * Math.sin(angle) }
	})
}

function NetworkRender({ value, phase }: SceneTemplateRenderProps<NetworkData>) {
	const positions = layout(value.nodes.length)
	const posById = new Map(
		value.nodes.map((node, index) => [node.id, positions[index]])
	)

	return (
		<SceneFrame
			accent={value.accent}
			background={value.background}
			className="tmpl-network tmpl-pad"
		>
			<h2 className="tmpl-network__heading">{value.heading}</h2>
			{value.nodes.length ? (
				<svg
					className="tmpl-network__svg"
					viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
					preserveAspectRatio="xMidYMid meet"
				>
					{value.edges.map((edge, index) => {
						const a = posById.get(edge.from)
						const b = posById.get(edge.to)
						if (!a || !b) return null
						return (
							<motion.line
								key={`e${index}`}
								x1={a.x}
								y1={a.y}
								x2={b.x}
								y2={b.y}
								className="tmpl-network__edge"
								initial={phase === "live" ? { pathLength: 0, opacity: 0 } : false}
								animate={{ pathLength: 1, opacity: 1 }}
								transition={{ duration: 0.5, delay: phase === "live" ? 0.1 : 0 }}
							/>
						)
					})}
					{value.nodes.map((node, index) => {
						const p = positions[index]
						return (
							<motion.g
								key={node.id}
								initial={phase === "live" ? { opacity: 0, scale: 0.6 } : false}
								animate={{ opacity: 1, scale: 1 }}
								transition={{
									duration: 0.4,
									delay: phase === "live" ? index * 0.07 : 0,
								}}
								style={{ transformOrigin: `${p.x}px ${p.y}px` }}
							>
								<circle
									cx={p.x}
									cy={p.y}
									r={30}
									className="tmpl-network__node"
								/>
								<text
									x={p.x}
									y={p.y + 58}
									className="tmpl-network__node-label"
									textAnchor="middle"
								>
									{node.label || node.id}
								</text>
							</motion.g>
						)
					})}
				</svg>
			) : (
				<p className="tmpl-network__empty">
					Add nodes and connections in the inspector.
				</p>
			)}
		</SceneFrame>
	)
}

let nodeSeq = 0
const newNodeId = () => `n${nodeSeq++}-${Math.random().toString(36).slice(2, 6)}`

function NetworkEditor({
	value,
	onChange,
}: SceneTemplateEditorProps<NetworkData>) {
	const set = (patch: Partial<NetworkData>) => onChange({ ...value, ...patch })
	const nodeOptions = value.nodes.map((node) => ({
		value: node.id,
		label: node.label || node.id,
	}))

	return (
		<div className="tmpl-editor">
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
			<SelectField
				label="Background"
				value={value.background}
				options={backgroundOptions}
				onChange={(background) => set({ background })}
			/>
			<ListEditor
				label="Nodes"
				addLabel="Add node"
				emptyHint="Add the people, teams, or systems."
				items={value.nodes}
				create={() => ({ id: newNodeId(), label: "Node", group: "" })}
				onChange={(nodes) => {
					const ids = new Set(nodes.map((n) => n.id))
					// Drop edges that point at removed nodes.
					const edges = value.edges.filter(
						(e) => ids.has(e.from) && ids.has(e.to)
					)
					onChange({ ...value, nodes, edges })
				}}
				renderRow={(item, update) => (
					<TextField
						label="Label"
						value={item.label}
						onChange={(label) => update({ label })}
					/>
				)}
			/>
			<ListEditor
				label="Connections"
				addLabel="Add connection"
				emptyHint="Link nodes together."
				items={value.edges}
				create={() => ({
					from: value.nodes[0]?.id ?? "",
					to: value.nodes[1]?.id ?? value.nodes[0]?.id ?? "",
					label: "",
				})}
				onChange={(edges) => set({ edges })}
				renderRow={(item, update) => (
					<Row>
						<SelectField
							label="From"
							value={item.from}
							options={nodeOptions}
							onChange={(from) => update({ from })}
						/>
						<SelectField
							label="To"
							value={item.to}
							options={nodeOptions}
							onChange={(to) => update({ to })}
						/>
					</Row>
				)}
			/>
		</div>
	)
}

const networkTemplate: SceneTemplate<NetworkData> = {
	id: "network",
	label: "Network graph",
	description: "Nodes and connections — people, systems, dependencies.",
	accent: "#82d8f0",
	schema: networkDataSchema,
	defaults: () => {
		const a = newNodeId()
		const b = newNodeId()
		const c = newNodeId()
		return networkDataSchema.parse({
			nodes: [
				{ id: a, label: "Team A" },
				{ id: b, label: "Team B" },
				{ id: c, label: "Shared goal" },
			],
			edges: [
				{ from: a, to: c },
				{ from: b, to: c },
			],
		})
	},
	Render: NetworkRender,
	Editor: NetworkEditor,
}

export default networkTemplate
