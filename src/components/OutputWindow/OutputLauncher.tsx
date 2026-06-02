import { useState } from "react"
import { OUTPUT_WINDOW_TITLE, openOutputWindow } from "../../utils/outputChannel"
import "./OutputLauncher.css"

/** Header control: pops out the OBS-captured output window + a one-time setup guide. */
export function OutputLauncher() {
	const [showHelp, setShowHelp] = useState(false)

	return (
		<div className="output-launcher">
			<button
				className="output-launcher__btn"
				onClick={() => openOutputWindow()}
				title="Open the chrome-free output window for OBS"
			>
				⧉ Output
			</button>
			<button
				className={`output-launcher__help ${showHelp ? "active" : ""}`}
				onClick={() => setShowHelp((v) => !v)}
				aria-label="OBS setup help"
			>
				?
			</button>
			{showHelp ? (
				<>
					<div
						className="output-launcher__scrim"
						onClick={() => setShowHelp(false)}
					/>
					<div className="output-launcher__popover" role="dialog">
						<h4>Send your scenes to Zoom / Meet</h4>
						<ol>
							<li>
								Click <strong>Output</strong> — a clean window titled
								“{OUTPUT_WINDOW_TITLE}” opens. Drag it to a second monitor.
							</li>
							<li>
								In OBS, add a <strong>Window Capture</strong> source and pick
								that window.
							</li>
							<li>
								Click <strong>Start Virtual Camera</strong> in OBS.
							</li>
							<li>
								In Zoom/Meet, choose <strong>OBS Virtual Camera</strong> as
								your camera.
							</li>
						</ol>
						<p>
							The output mirrors your active scene at a fixed 1920×1080 with
							zero operator chrome — resize the window freely, the captured
							frame stays stable.
						</p>
					</div>
				</>
			) : null}
		</div>
	)
}
