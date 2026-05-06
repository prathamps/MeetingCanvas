import { Component, ErrorInfo, ReactNode } from "react"

type Props = { children: ReactNode }
type State = { hasError: boolean; error?: Error }

export class ErrorBoundary extends Component<Props, State> {
	state: State = { hasError: false }

	static getDerivedStateFromError(error: Error): State {
		return { hasError: true, error }
	}

	componentDidCatch(error: Error, info: ErrorInfo) {
		console.error("Scene visualization error:", error, info.componentStack)
	}

	render() {
		if (this.state.hasError) {
			return (
				<div
					style={{
						padding: 24,
						color: "var(--text-muted)",
						textAlign: "center",
						display: "flex",
						flexDirection: "column",
						alignItems: "center",
						gap: 8,
					}}
				>
					<strong style={{ color: "var(--text)" }}>
						Visualization failed to render
					</strong>
					<span style={{ fontSize: 11 }}>{this.state.error?.message}</span>
					<button onClick={() => this.setState({ hasError: false })}>
						Retry
					</button>
				</div>
			)
		}
		return this.props.children
	}
}
