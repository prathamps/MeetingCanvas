import { AppPage } from "../../types/meetingCanvas"
import { OutputLauncher } from "../OutputWindow/OutputLauncher"
import { ThemeSwitcher } from "../ThemeSwitcher/ThemeSwitcher"

type AppShellProps = {
	currentPage: AppPage
	onSelectPage: (page: AppPage) => void
	saveStatus: "saved" | "saving"
	children: React.ReactNode
}

export function AppShell({
	currentPage,
	onSelectPage,
	saveStatus,
	children,
}: AppShellProps) {
	return (
		<div className="app-shell">
			<header className="app-shell__bar">
				<div className="app-shell__logo">
					<div className="app-shell__logo-mark">MC</div>
					<span className="app-shell__logo-text">MeetingCanvas</span>
				</div>

				<div className="app-shell__sep" />

				<span className="app-shell__project">
					{currentPage === "creator" ? "Scene Creator" : "Live Room"}
				</span>

				<nav className="app-shell__nav" aria-label="Primary">
					<button
						className={currentPage === "live" ? "active" : ""}
						onClick={() => onSelectPage("live")}
					>
						Live
					</button>
					<button
						className={currentPage === "creator" ? "active" : ""}
						onClick={() => onSelectPage("creator")}
					>
						Creator
					</button>
				</nav>

				<div className="app-shell__sep" />

				<ThemeSwitcher />

				<div className="app-shell__sep" />

				<OutputLauncher />

				<div className="app-shell__sep" />

				<div className="app-shell__status">
					<div
						className={`app-shell__status-dot ${saveStatus === "saving" ? "saving" : ""}`}
					/>
					<span>
						{saveStatus === "saving" ? "Saving…" : "Auto-saved"}
					</span>
				</div>
			</header>
			<main>{children}</main>
		</div>
	)
}
