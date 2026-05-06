import React, { useCallback, useEffect, useRef, useState } from "react"
import "./ImageCarousel.css"
import { motion } from "framer-motion"
import { MediaNavigationSignal } from "../../types/meetingCanvas"

export type ImageType = { id: number; url: string; title?: string }

type ImageCarouselProps = {
	images?: ImageType[]
	navigationSignal?: MediaNavigationSignal
}

const ImageCarousel: React.FC<ImageCarouselProps> = ({
	images,
	navigationSignal,
}) => {
	const [selectedImageIndex, setSelectedImageIndex] = useState(0)
	const [selectedImage, setSelectedImage] = useState<ImageType | undefined>()
	const carouselItemsRef = useRef<HTMLDivElement[]>([])
	const lastNavigationNonceRef = useRef<number>()

	useEffect(() => {
		if (images && images.length > 0) {
			carouselItemsRef.current = carouselItemsRef.current.slice(
				0,
				images.length
			)
			setSelectedImage(images[0])
		}
	}, [images])

	const handleSelectedImageChange = useCallback((newIdx: number) => {
		if (images && images.length > 0) {
			const boundedIndex = Math.max(0, Math.min(newIdx, images.length - 1))
			setSelectedImage(images[boundedIndex])
			setSelectedImageIndex(boundedIndex)
			if (carouselItemsRef.current[boundedIndex]) {
				carouselItemsRef.current[boundedIndex].scrollIntoView({
					inline: "center",
					behavior: "smooth",
					block: "nearest",
				})
			}
		}
	}, [images])

	useEffect(() => {
		if (
			!navigationSignal ||
			!images?.length ||
			lastNavigationNonceRef.current === navigationSignal.nonce
		) {
			return
		}

		lastNavigationNonceRef.current = navigationSignal.nonce
		const delta = navigationSignal.direction === "next" ? 1 : -1
		const newIdx = (selectedImageIndex + delta + images.length) % images.length
		handleSelectedImageChange(newIdx)
	}, [handleSelectedImageChange, images, navigationSignal, selectedImageIndex])

	return (
		<div className="image-carousel">
			<div className="image-carousel__selected">
				<motion.div
					animate={{ height: ["360px", "550px"], width: ["550px", "380px"] }}
					transition={{ duration: 2, delay: 5 }}
					className="image-carousel__hero"
					style={{ backgroundImage: `url(${selectedImage?.url})` }}
				/>
			</div>
			<div className="image-carousel__rail">
				<div className="image-carousel__items">
					{images &&
						images.map((image, idx) => (
							<div
								onClick={() => handleSelectedImageChange(idx)}
								style={{ backgroundImage: `url(${image.url})` }}
								key={image.id}
								className={`image-carousel__thumb ${
									selectedImageIndex === idx
										? "image-carousel__thumb--selected"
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
			</div>
			<div className="image-carousel__handle">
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
		</div>
	)
}

export default ImageCarousel
