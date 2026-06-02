import { createContext, useContext, type ReactNode } from "react"
import type { GestureState } from "../types/meetingCanvas"
import type { useMeetingRun } from "../hooks/useMeetingRun"

export type MeetingRun = ReturnType<typeof useMeetingRun>

/** Everything the operator UI needs: the run engine facade plus the bits App
 * owns (gesture tracking + camera status). Provided once, consumed via context
 * so pages don't thread 30 props through every layer. */
export type MeetingContextValue = MeetingRun & {
	gestureState: GestureState
	cameraError: string
}

const MeetingContext = createContext<MeetingContextValue | null>(null)

export function MeetingProvider({
	value,
	children,
}: {
	value: MeetingContextValue
	children: ReactNode
}) {
	return <MeetingContext.Provider value={value}>{children}</MeetingContext.Provider>
}

export function useMeeting(): MeetingContextValue {
	const value = useContext(MeetingContext)
	if (!value) {
		throw new Error("useMeeting must be used within a MeetingProvider")
	}
	return value
}
