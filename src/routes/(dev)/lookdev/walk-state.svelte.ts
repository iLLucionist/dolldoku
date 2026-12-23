/**
 * SPIKE-003 (throwaway): the first-person walk mode's shared state, read by the in-canvas Walk
 * component and the page's HUD: whether walking, what the crosshair points at, the inspected thing.
 */
import type { Object3D } from 'three';

/** What the crosshair points at (or what is being inspected). */
export type Pointed = {
	name: string;
	kind: string;
	/** A line of text about it (shown in the inspect view). */
	line: string;
	/** Its visible state, if it has one ("stopped at ten past four", "steaming"). */
	state?: string;
	/** The object to show close up (a clone is made for the inspect view). */
	object: Object3D;
	/** SPIKE-004: a searchable thing (a clue paper, the desk drawer): the search opens it, not this view. */
	search?: string;
	/** SPIKE-005: a suspect doll (its id): a click picks it up. */
	doll?: string;
	/** How far away, in board units. */
	distance: number;
	/** A light to put inside it in the inspect view (lit lamps), as a fraction of its height. */
	glow?: number;
	/** Steam puffs over it in the inspect view, at this fraction of its height. */
	steam?: [number, number, number];
};

/** SPIKE-005: the hold A/B from the URL (`?holdscale=none`), shrink by default. */
const startScale: 'shrink' | 'none' =
	typeof location !== 'undefined' && location.search.includes('holdscale=none') ? 'none' : 'shrink';

export const walk = $state({
	/** First person is on. */
	on: false,
	/** The pointer is locked (mouse look); otherwise drag to look. */
	locked: false,
	/** The crosshair's target (without the object: plain data for the HUD). */
	pointed: null as null | {
		name: string;
		kind: string;
		distance: number;
		search?: string;
		doll?: string;
	},
	/** The inspect view is open on this. */
	inspecting: null as null | Omit<Pointed, 'object' | 'distance'>,
	/**
	 * Eye height above the floor (board units). Default: a person at the furniture's scale (doors are
	 * 0.7 high, a sofa 0.8 long: about 1 unit to 2.7 m, eyes at 1.5 m). The dolls are about twice that
	 * scale: a doll's eye (Y) sees over the interior walls.
	 */
	eye: 0.55,
	/** A standing doll's eye height, measured when walking starts. */
	dollEye: 1,
	/** Collision mode: furniture footprints, or whole blocked grid cells. */
	collide: 'footprint',
	/** Tilt-shift in first person: off, or a weak band. */
	blur: 'off',
	/** Looking up shows: the theme's ceiling (the garden: a sky), the dark void (the scene background), or the studio room (environment map). */
	sky: 'ceiling',
	/** The last walk benchmark. */
	bench: '',
	/** SPIKE-004 round 4: ambient occlusion while walking (O): close-up settings, or off. */
	ao: 'off',
	/** SPIKE-004 round 4: show the free-look prompt (until the mouse first turns the view). */
	lookHint: false,
	/** SPIKE-005: the doll held in first person (its id and name), or null. */
	holding: null as null | { id: string; name: string },
	/**
	 * SPIKE-005: how a picked-up doll gets to the hand: `shrink` flies and shrinks it to hand size
	 * (and grows it back on the way down), `none` makes it appear in the hand at once (`?holdscale=`).
	 */
	holdScale: startScale,
	/** SPIKE-005: where the held doll would go: the prompt under the crosshair (ok: a click puts it there). */
	aim: null as null | { text: string; ok: boolean }
});

/** Commands registered by the Walk component, called from the HUD's buttons. */
export const walkActions: {
	toggle?: () => void;
	inspect?: () => void;
	closeInspect?: () => void;
	/** The inspect view's canvas mounted (or went away). */
	inspectCanvas?: (c: HTMLCanvasElement | null) => void;
	/** The inspect view's turn and zoom, driven by the locked mouse (set by the HUD while it is open). */
	inspectTurn?: (dx: number, dy: number) => void;
	inspectZoom?: (deltaY: number) => void;
} = {};

/** The object behind `walk.inspecting` (kept out of the reactive state: Three.js objects). */
export const inspected: { current: Pointed | null } = { current: null };
