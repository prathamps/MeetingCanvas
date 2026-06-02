import type { CSSProperties, ReactNode } from "react"
import type { SceneBackground } from "./schema"
import "./primitives.css"

/** Sets `--accent` locally so children can theme off the scene's accent colour. */
export function accentStyle(accent: string, extra?: CSSProperties): CSSProperties {
	return { ...extra, "--accent": accent } as CSSProperties
}

// ---------------------------------------------------------------------------
// Render helpers
// ---------------------------------------------------------------------------

export function SceneFrame({
	accent,
	background = "wash",
	className,
	style,
	children,
}: {
	accent: string
	background?: SceneBackground
	className?: string
	style?: CSSProperties
	children: ReactNode
}) {
	return (
		<div
			className={`tmpl-frame tmpl-bg-${background} ${className ?? ""}`}
			style={accentStyle(accent, style)}
		>
			{children}
		</div>
	)
}

export const backgroundOptions: readonly { value: SceneBackground; label: string }[] = [
	{ value: "wash", label: "Wash" },
	{ value: "solid", label: "Solid" },
	{ value: "gradient", label: "Gradient" },
	{ value: "grid", label: "Grid" },
	{ value: "dots", label: "Dots" },
	{ value: "spotlight", label: "Spotlight" },
]

// ---------------------------------------------------------------------------
// Editor field primitives (match the dark inspector look)
// ---------------------------------------------------------------------------

export function Field({
	label,
	children,
	hint,
}: {
	label: string
	children: ReactNode
	hint?: string
}) {
	return (
		<label className="tf-field">
			<span className="tf-field__label">{label}</span>
			{children}
			{hint ? <span className="tf-field__hint">{hint}</span> : null}
		</label>
	)
}

export function Row({ children }: { children: ReactNode }) {
	return <div className="tf-row">{children}</div>
}

export function TextField({
	label,
	value,
	onChange,
	placeholder,
	mono,
}: {
	label: string
	value: string
	onChange: (value: string) => void
	placeholder?: string
	mono?: boolean
}) {
	return (
		<Field label={label}>
			<input
				className={`tf-input ${mono ? "tf-input--mono" : ""}`}
				value={value}
				placeholder={placeholder}
				onChange={(e) => onChange(e.target.value)}
			/>
		</Field>
	)
}

export function TextArea({
	label,
	value,
	onChange,
	rows = 3,
	placeholder,
}: {
	label: string
	value: string
	onChange: (value: string) => void
	rows?: number
	placeholder?: string
}) {
	return (
		<Field label={label}>
			<textarea
				className="tf-input tf-textarea"
				rows={rows}
				value={value}
				placeholder={placeholder}
				onChange={(e) => onChange(e.target.value)}
			/>
		</Field>
	)
}

export function ColorField({
	label,
	value,
	onChange,
}: {
	label: string
	value: string
	onChange: (value: string) => void
}) {
	return (
		<Field label={label}>
			<div className="tf-color">
				<input
					type="color"
					value={/^#[0-9a-fA-F]{6}$/.test(value) ? value : "#7ad8bd"}
					onChange={(e) => onChange(e.target.value)}
				/>
				<input
					className="tf-input tf-input--mono"
					value={value}
					onChange={(e) => onChange(e.target.value)}
				/>
			</div>
		</Field>
	)
}

export function NumberField({
	label,
	value,
	onChange,
	min,
	max,
	step,
}: {
	label: string
	value: number
	onChange: (value: number) => void
	min?: number
	max?: number
	step?: number
}) {
	return (
		<Field label={label}>
			<input
				className="tf-input tf-input--mono"
				type="number"
				value={value}
				min={min}
				max={max}
				step={step}
				onChange={(e) => onChange(Number(e.target.value))}
			/>
		</Field>
	)
}

export function SelectField<V extends string>({
	label,
	value,
	options,
	onChange,
}: {
	label: string
	value: V
	options: readonly V[] | readonly { value: V; label: string }[]
	onChange: (value: V) => void
}) {
	const normalized = options.map((opt) =>
		typeof opt === "string" ? { value: opt, label: opt } : opt
	)
	return (
		<Field label={label}>
			<select
				className="tf-input tf-select"
				value={value}
				onChange={(e) => onChange(e.target.value as V)}
			>
				{normalized.map((opt) => (
					<option key={opt.value} value={opt.value}>
						{opt.label}
					</option>
				))}
			</select>
		</Field>
	)
}

/** Generic add / reorder / remove list editor used by multi-item templates. */
export function ListEditor<T>({
	label,
	items,
	onChange,
	create,
	addLabel = "Add item",
	renderRow,
	emptyHint,
}: {
	label: string
	items: T[]
	onChange: (next: T[]) => void
	create: () => T
	addLabel?: string
	emptyHint?: string
	renderRow: (
		item: T,
		update: (patch: Partial<T>) => void,
		index: number
	) => ReactNode
}) {
	const setAt = (index: number, patch: Partial<T>) =>
		onChange(items.map((item, i) => (i === index ? { ...item, ...patch } : item)))
	const removeAt = (index: number) =>
		onChange(items.filter((_, i) => i !== index))
	const move = (index: number, dir: -1 | 1) => {
		const target = index + dir
		if (target < 0 || target >= items.length) return
		const next = [...items]
		const [removed] = next.splice(index, 1)
		next.splice(target, 0, removed)
		onChange(next)
	}

	return (
		<div className="tf-list">
			<div className="tf-list__head">
				<span className="tf-field__label">{label}</span>
				<button
					type="button"
					className="tf-add"
					onClick={() => onChange([...items, create()])}
				>
					+ {addLabel}
				</button>
			</div>
			{items.length === 0 ? (
				<p className="tf-list__empty">{emptyHint ?? "No items yet."}</p>
			) : (
				items.map((item, index) => (
					<div className="tf-list__row" key={index}>
						<div className="tf-list__fields">
							{renderRow(item, (patch) => setAt(index, patch), index)}
						</div>
						<div className="tf-list__controls">
							<button
								type="button"
								title="Move up"
								onClick={() => move(index, -1)}
								disabled={index === 0}
							>
								↑
							</button>
							<button
								type="button"
								title="Move down"
								onClick={() => move(index, 1)}
								disabled={index === items.length - 1}
							>
								↓
							</button>
							<button
								type="button"
								title="Remove"
								className="tf-list__remove"
								onClick={() => removeAt(index)}
							>
								✕
							</button>
						</div>
					</div>
				))
			)}
		</div>
	)
}
