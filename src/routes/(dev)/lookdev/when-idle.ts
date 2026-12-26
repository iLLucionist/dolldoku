/** SPIKE-007 (throwaway): run work when the browser is idle, also in Safari, which has no `requestIdleCallback`. */

/** Runs `work` once when idle (at the latest after `timeout` ms, if given); returns a function that cancels it. */
export const whenIdle = (work: () => void, timeout?: number): (() => void) => {
	if (typeof window.requestIdleCallback === 'function') {
		const id = window.requestIdleCallback(() => work(), timeout ? { timeout } : undefined);
		return () => window.cancelIdleCallback(id);
	}
	// no idle signal: a short delay lets the current frame paint first
	const id = window.setTimeout(work, 200);
	return () => window.clearTimeout(id);
};
