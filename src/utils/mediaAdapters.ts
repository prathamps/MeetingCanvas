import { ImageType } from "../components/ImageCarousel/ImageCarousel"
import { MediaType } from "../components/VideoCarousel/VideoCarousel"
import { MeetingScene } from "../types/meetingCanvas"

export const asImageAssets = (scene: MeetingScene): ImageType[] =>
	(scene.media ?? [])
		.filter((item) => item.type === "image")
		.map((item) => ({
			id: item.id,
			url: item.url,
			title: item.title,
		}))

export const asMediaAssets = (scene: MeetingScene): MediaType[] =>
	(scene.media ?? []).map((item) => ({
		id: item.id,
		url: item.url,
		type: item.type,
		thumbnail: item.thumbnail,
		title: item.title,
	}))
