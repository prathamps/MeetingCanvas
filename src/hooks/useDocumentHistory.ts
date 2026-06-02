import { useCallback, useRef, useState } from "react"
import { SceneDocument } from "../types/meetingCanvas"

const MAX_HISTORY = 50

export function useDocumentHistory(initial: SceneDocument) {
	const [document, setDocumentRaw] = useState(initial)
	const pastRef = useRef<SceneDocument[]>([])
	const futureRef = useRef<SceneDocument[]>([])

	const setDocument = useCallback(
		(next: SceneDocument | ((prev: SceneDocument) => SceneDocument)) => {
			setDocumentRaw((current) => {
				const resolved = typeof next === "function" ? next(current) : next
				if (resolved === current) return current
				pastRef.current = [
					...pastRef.current.slice(-(MAX_HISTORY - 1)),
					current,
				]
				futureRef.current = []
				return resolved
			})
		},
		[]
	)

	const undo = useCallback(() => {
		setDocumentRaw((current) => {
			const prev = pastRef.current.pop()
			if (!prev) return current
			futureRef.current = [...futureRef.current, current]
			return prev
		})
	}, [])

	const redo = useCallback(() => {
		setDocumentRaw((current) => {
			const next = futureRef.current.pop()
			if (!next) return current
			pastRef.current = [...pastRef.current, current]
			return next
		})
	}, [])

	const resetHistory = useCallback((doc: SceneDocument) => {
		pastRef.current = []
		futureRef.current = []
		setDocumentRaw(doc)
	}, [])

	return { document, setDocument, undo, redo, resetHistory }
}
