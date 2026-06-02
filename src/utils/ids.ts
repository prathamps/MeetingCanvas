let counter = 0

/**
 * A collision-proof id for scenes / artifacts / events. A plain `Date.now()`
 * repeats within the same millisecond (e.g. a double-click), which would create
 * duplicate React keys and corrupt id-based lookups; the monotonic counter makes
 * every call unique within the session regardless of timing.
 */
export function uid(prefix: string): string {
	counter += 1
	return `${prefix}-${Date.now().toString(36)}-${counter.toString(36)}`
}
