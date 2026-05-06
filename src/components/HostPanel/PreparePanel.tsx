import { SceneEditor } from "../SceneEditor/SceneEditor"
import { MeetingScene, SceneDocument } from "../../types/meetingCanvas"

type PreparePanelProps = {
	activeScene: MeetingScene
	document: SceneDocument
	jumpToTimelineEvent: (eventId: string) => void
	resetScript: () => void
	selectScene: (sceneId: string) => void
	updateDocument: (updater: (document: SceneDocument) => SceneDocument) => void
}

export function PreparePanel({
	activeScene,
	document,
	jumpToTimelineEvent,
	resetScript,
	selectScene,
	updateDocument,
}: PreparePanelProps) {
	return (
		<SceneEditor
			activeScene={activeScene}
			document={document}
			jumpToTimelineEvent={jumpToTimelineEvent}
			resetScript={resetScript}
			selectScene={selectScene}
			updateDocument={updateDocument}
		/>
	)
}
