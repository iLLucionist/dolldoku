/**
 * SPIKE-004 (throwaway): the search's shared state, read by the in-canvas Search component and the
 * page's SearchHud: which clues are found (and their polaroids), what the pointer is over, what is
 * being inspected, whether the journal is open and on which page, and the hover cue being tried.
 */
import type { Object3D } from 'three';
import type { Kind } from './search-props.ts';

/** The hover cues to compare: an outline, a twinkling glint, a warm tint, or none (only the hand). */
export type Cue = 'outline' | 'glint' | 'tint' | 'none';
const CUES: Cue[] = ['outline', 'glint', 'tint', 'none'];
const params = typeof location === 'undefined' ? null : new URLSearchParams(location.search);
const askedCue = params?.get('cue') as Cue | null;

/** When to hint that a prop can be turned over: never, after a while, or always. */
export type Hint = 'none' | 'late' | 'always';

export const search = $state({
	/** Found clue ids, in the order found. */
	found: [] as string[],
	/** Found clues the journal hasn't shown being written yet (they write on when it opens). */
	unwritten: [] as string[],
	/** Things looked at (flavour included), for the search counter. */
	looked: [] as string[],
	/** What the pointer is over: its name, kind and screen position (CSS px). */
	hover: null as null | { id: string; name: string; kind: Kind; x: number; y: number },
	/** The inspect view is open on this thing. */
	inspecting: null as null | { id: string; name: string; line: string; kind: Kind },
	/** In the inspect view: the back is showing. */
	back: false,
	/** The clue just found in the inspect view (its pencil line shows on the card). */
	justFound: null as null | string,
	/** The journal's reading view is open, at this page (0-based, even = left page of a spread). */
	journal: false,
	page: 0,
	cue: (CUES.includes(askedCue!) ? askedCue : 'outline') as Cue,
	hint: (['none', 'late', 'always'].includes(params?.get('hint') ?? '')
		? params!.get('hint')
		: 'late') as Hint,
	/** Open the journal by itself after a clue is found (else only the toast and the counter). */
	autoJournal: params?.get('journal') !== 'manual',
	/** A short message at the bottom of the screen (a clue noted, a drawer locked…). */
	toast: null as null | { text: string; clue?: string; at: number },
	/** Perf read-outs: the last hover cue frame, drawer frames, snapshot, in ms. */
	perf: { cue: 0, drawer: 0, drawerFrames: 0, snapshot: 0 }
});

/** Cycles the hover cue. */
export const nextCue = (): void => {
	search.cue = CUES[(CUES.indexOf(search.cue) + 1) % CUES.length];
};

/** Polaroids of where each clue was found (canvases: kept out of the reactive state). */
// eslint-disable-next-line svelte/prefer-svelte-reactivity -- canvases; the found list is the reactive part
export const photos = new Map<string, HTMLCanvasElement>();

/** Commands registered by the Search component, called from the HUD. */
export const searchActions: {
	closeInspect?: () => void;
	/** The thing being inspected, for the inspect view's own renderer. */
	inspected?: () => Object3D | null;
	/** The inspect view saw the back (or read the front) of the current thing. */
	read?: (side: 'front' | 'back') => void;
	/** The journal's spread changed: repaint its texture in the house. */
	journalChanged?: () => void;
	/** Resets the case (dev). */
	reset?: () => void;
} = {};
