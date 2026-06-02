import { galleryDataSchema, type GalleryData, type GalleryItem } from "../schema"
import type {
	SceneTemplate,
	SceneTemplateEditorProps,
	SceneTemplateRenderProps,
} from "../types"
import VideoCarousel from "../../components/VideoCarousel/VideoCarousel"
import {
	ColorField,
	ListEditor,
	Row,
	SceneFrame,
	SelectField,
	TextField,
} from "../primitives"
import "./gallery.css"

function GalleryRender({ value, nav }: SceneTemplateRenderProps<GalleryData>) {
	if (!value.items.length) {
		return (
			<SceneFrame
				accent={value.accent}
				className="tmpl-gallery tmpl-gallery--empty"
			>
				<p className="tmpl-gallery__empty">
					Add images or videos to this gallery in the inspector.
				</p>
			</SceneFrame>
		)
	}

	return (
		<SceneFrame
			accent={value.accent}
			className={`tmpl-gallery tmpl-gallery--${value.aspect.replace(":", "-")} ${
				value.showRail ? "" : "tmpl-gallery--no-rail"
			}`}
		>
			<VideoCarousel media={value.items} navigationSignal={nav} />
		</SceneFrame>
	)
}

const nextItemId = (items: GalleryItem[]) =>
	items.reduce((max, item) => Math.max(max, item.id), 0) + 1

function GalleryEditor({ value, onChange }: SceneTemplateEditorProps<GalleryData>) {
	const set = (patch: Partial<GalleryData>) => onChange({ ...value, ...patch })
	return (
		<div className="tmpl-editor">
			<Row>
				<SelectField
					label="Aspect"
					value={value.aspect}
					options={["16:9", "4:3", "1:1", "auto"] as const}
					onChange={(aspect) => set({ aspect })}
				/>
				<SelectField
					label="Thumbnail rail"
					value={value.showRail ? "shown" : "hidden"}
					options={["shown", "hidden"] as const}
					onChange={(v) => set({ showRail: v === "shown" })}
				/>
			</Row>
			<ColorField
				label="Accent"
				value={value.accent}
				onChange={(accent) => set({ accent })}
			/>
			<ListEditor
				label="Media"
				addLabel="Add media"
				emptyHint="Add image or video URLs (local /image/… or https://…)."
				items={value.items}
				create={(): GalleryItem => ({
					id: nextItemId(value.items),
					url: "",
					type: "image",
					title: "",
				})}
				onChange={(items) => set({ items })}
				renderRow={(item, update) => (
					<>
						<TextField
							label="URL"
							value={item.url}
							placeholder="/image/1.png or https://…"
							onChange={(url) => update({ url })}
						/>
						<Row>
							<SelectField
								label="Type"
								value={item.type}
								options={["image", "video"] as const}
								onChange={(type) => update({ type })}
							/>
							<TextField
								label="Title"
								value={item.title}
								onChange={(title) => update({ title })}
							/>
						</Row>
					</>
				)}
			/>
		</div>
	)
}

const galleryTemplate: SceneTemplate<GalleryData> = {
	id: "gallery",
	label: "Gallery",
	description: "A swipeable carousel of images and clips.",
	accent: "#e8a838",
	schema: galleryDataSchema,
	defaults: () => galleryDataSchema.parse({}),
	Render: GalleryRender,
	Editor: GalleryEditor,
}

export default galleryTemplate
