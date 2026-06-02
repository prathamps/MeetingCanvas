export function readStorage<T>(key: string, fallback: T, validate?: (value: T) => boolean) {
	const stored = window.localStorage.getItem(key)
	if (!stored) {
		return fallback
	}

	try {
		const parsed = JSON.parse(stored) as T
		return validate && !validate(parsed) ? fallback : parsed
	} catch {
		return fallback
	}
}

export function readBooleanStorage(key: string, fallback = false) {
	const stored = window.localStorage.getItem(key)
	return stored === null ? fallback : stored === "true"
}

export function writeStorage<T>(key: string, value: T) {
	window.localStorage.setItem(key, JSON.stringify(value))
}

export function writeBooleanStorage(key: string, value: boolean) {
	window.localStorage.setItem(key, String(value))
}
