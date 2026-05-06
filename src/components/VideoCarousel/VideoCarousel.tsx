import React, { useCallback, useEffect, useRef, useState } from "react"
import { motion } from "framer-motion"
import { MediaNavigationSignal } from "../../types/meetingCanvas"
import Video from "./Video"

import "./VideoCarousel.css"

export type MediaType = {
	id: number
	url: string
	type: "image" | "video"
	thumbnail?: string
	title?: string
}

type VideoCarouselProps = {
	media?: MediaType[]
	navigationSignal?: MediaNavigationSignal
}

const VideoCarousel: React.FC<VideoCarouselProps> = ({
	media,
	navigationSignal,
}) => {
	const [selectedMediaIndex, setSelectedMediaIndex] = useState(0)
	const [selectedMedia, setSelectedMedia] = useState<MediaType | undefined>()
	const carouselItemsRef = useRef<HTMLDivElement[]>([])
	const lastNavigationNonceRef = useRef<number>()
	const [visible, setVisible] = useState(true)

	useEffect(() => {
		if (media && media.length > 0) {
			carouselItemsRef.current = carouselItemsRef.current.slice(0, media.length)
			setSelectedMediaIndex(0)
			setSelectedMedia(media[0])
		}
	}, [media])

	const handleSelectedMediaChange = useCallback((newIdx: number) => {
		if (!media?.length) {
			return
		}

		const boundedIndex = Math.max(0, Math.min(newIdx, media.length - 1))
		setVisible(false)
		setSelectedMediaIndex(boundedIndex)
		setSelectedMedia(media[boundedIndex])
		window.setTimeout(() => setVisible(true), 160)

		if (carouselItemsRef.current[boundedIndex]) {
			carouselItemsRef.current[boundedIndex].scrollIntoView({
				inline: "center",
				behavior: "smooth",
				block: "nearest",
			})
		}
	}, [media])

	useEffect(() => {
		if (
			!navigationSignal ||
			!media?.length ||
			lastNavigationNonceRef.current === navigationSignal.nonce
		) {
			return
		}

		lastNavigationNonceRef.current = navigationSignal.nonce
		const delta = navigationSignal.direction === "next" ? 1 : -1
		const newIdx = (selectedMediaIndex + delta + media.length) % media.length
		handleSelectedMediaChange(newIdx)
	}, [handleSelectedMediaChange, media, navigationSignal, selectedMediaIndex])

	return (
		<motion.div className="video-carousel">
			<motion.div className="video-carousel__selected">
				{visible && selectedMedia?.type === "video" && (
					<Video url={selectedMedia.url} />
				)}
				{visible && selectedMedia?.type === "image" && (
					<motion.div
						className="video-carousel__image"
						style={{ backgroundImage: `url(${selectedMedia.url})` }}
					/>
				)}
				{!visible && selectedMedia?.type === "video" && (
					<div className="video-carousel__placeholder">
						<div className="placeholder" />
					</div>
				)}
			</motion.div>
			<motion.div className="video-carousel__rail">
				<div className="video-carousel__items">
					{media?.map((item, idx) => (
						<div
							onClick={() => handleSelectedMediaChange(idx)}
							style={{
								backgroundImage: `url(${
									item.type === "video" ? item.thumbnail : item.url
								})`,
							}}
							key={item.id}
							className={`video-carousel__thumb ${
								selectedMediaIndex === idx
									? "video-carousel__thumb--selected"
									: ""
							}`}
							ref={(el) => {
								if (el) {
									carouselItemsRef.current[idx] = el
								}
							}}
						/>
					))}
				</div>
			</motion.div>
			<div className="video-carousel__handle">
				<svg
					width="170"
					height="13"
					viewBox="0 0 170 13"
					fill="none"
					xmlns="http://www.w3.org/2000/svg"
				>
					<rect width="170" height="7" rx="6.5" fill="#CCC8C5" />
				</svg>
			</div>
		</motion.div>
	)
}

export default VideoCarousel
