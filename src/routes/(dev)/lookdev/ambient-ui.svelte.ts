/**
 * SPIKE-002 (throwaway): the ambient layer's switches as the theme bar shows them. `ambientUi.labels`
 * lists this theme's animations by label (filled once the layer is built, in scan order); the
 * owner's choice (layer on or off, which labels are off) is saved per theme in localStorage.
 */

/** The labels of the running theme's ambient effects, for the ✦ Ambient menu. */
export const ambientUi = $state({ labels: [] as string[] });

/** What a theme's switches look like in storage. */
export type SavedSwitches = { on?: boolean; off: string[] };

const key = (theme: string): string => `lookdev.ambient.${theme}`;

/** The saved switches for a theme (none saved: everything on, layer as the default). */
export const loadSwitches = (theme: string): SavedSwitches => {
	try {
		const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(key(theme)) : null;
		const s = raw ? (JSON.parse(raw) as Partial<SavedSwitches>) : {};
		return {
			on: typeof s.on === 'boolean' ? s.on : undefined,
			off: Array.isArray(s.off) ? s.off : []
		};
	} catch {
		return { off: [] };
	}
};

/** Saves a theme's switches: the layer on or off and the labels switched off. */
export const saveSwitches = (theme: string, on: boolean, off: string[]): void => {
	try {
		localStorage.setItem(key(theme), JSON.stringify({ on, off }));
	} catch {
		// private mode or storage full: the choice just doesn't survive a reload
	}
};
