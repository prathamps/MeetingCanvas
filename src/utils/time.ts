export const formatClock = (milliseconds: number) => {
	const seconds = Math.max(0, Math.ceil(milliseconds / 1000))
	const minutes = Math.floor(seconds / 60)
	const remainder = seconds % 60
	return `${minutes}:${String(remainder).padStart(2, "0")}`
}
