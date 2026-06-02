import type { RunPhase, SceneArtifact } from "../../types/meetingCanvas"

/**
 * Decide which elements are revealed during a live run.
 * - "scene" (default): time-based — reveals once `delayMs` of scene time elapses.
 * - "after": reveals once its `dependsOn` element is actually revealed AND the
 *   cumulative time delay elapses (so it correctly waits for a step-gated dep).
 * - "step": waits for the operator's build-step counter.
 * The editor (phase "edit") reveals everything so the author sees the full scene.
 */
export function revealedIds(
	artifacts: SceneArtifact[],
	elapsedMs: number,
	revealStep: number,
	phase: RunPhase
): Set<string> {
	if (phase === "edit") return new Set(artifacts.map((a) => a.id))

	const byId = new Map(artifacts.map((a) => [a.id, a]))
	const cache = new Map<string, number>()
	const visiting = new Set<string>()

	const effectiveDelay = (a: SceneArtifact): number => {
		const cached = cache.get(a.id)
		if (cached !== undefined) return cached
		const base = Math.max(0, a.delayMs ?? 0)
		let delay = base
		if (a.revealOn === "after" && a.dependsOn && !visiting.has(a.id)) {
			const dep = byId.get(a.dependsOn)
			if (dep && dep.id !== a.id) {
				visiting.add(a.id)
				delay = effectiveDelay(dep) + base
				visiting.delete(a.id)
			}
		}
		cache.set(a.id, delay)
		return delay
	}

	const revealed = new Set<string>()
	// Seed the time-based ("scene") and operator-gated ("step") elements.
	for (const a of artifacts) {
		if (a.revealOn === "step") {
			if (revealStep >= (a.step ?? 1)) revealed.add(a.id)
		} else if (a.revealOn !== "after" && elapsedMs >= effectiveDelay(a)) {
			revealed.add(a.id)
		}
	}
	// Resolve "after" elements to a fixpoint: each reveals only once its
	// dependency is actually revealed (so it waits for a step-gated dependency)
	// AND its cumulative time delay has elapsed. Handles chains of "after".
	let changed = true
	while (changed) {
		changed = false
		for (const a of artifacts) {
			if (a.revealOn !== "after" || revealed.has(a.id)) continue
			const dependencyReady = !a.dependsOn || revealed.has(a.dependsOn)
			if (dependencyReady && elapsedMs >= effectiveDelay(a)) {
				revealed.add(a.id)
				changed = true
			}
		}
	}
	return revealed
}
