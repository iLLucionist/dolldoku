/** SPIKE-002 (throwaway): every look knob in one reactive object, bound to the Tweakpane panel. */
import type { Cutaway } from './board.ts';
import { THEME } from './themes.ts';

type AoMode = 'n8ao' | 'ssao' | 'off';
export type Mood = 'cozy' | 'gaslight';
type AoQuality = 'Performance' | 'Low' | 'Medium' | 'High' | 'Ultra';
/** world: painted rim and brass plaques; screen: crisp HTML text pinned to the board; badges: round 2's sprites. */
export type LabelStyle = 'world' | 'screen' | 'badges';
/** Round 5: the reader asked the system for less motion: snow and ambient animations start off. */
const reducedMotion =
	typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** No animation switched off yet (typed, so labels can be added as keys). */
const noSwitches: Record<string, boolean> = {};

/** Widens a literal to its union type, so the panel can switch it. */
const widen = <T>(v: T): T => v;

export const vibe = $state({
	tilt: { offset: 0, rotation: 0, focusArea: 0.9, feather: 0.35, kernel: 3 },
	key: { intensity: 2.4, azimuth: -40, elevation: 50, color: '#ffd7a8', softness: 3 },
	fill: { intensity: 0.35, sky: '#c9d8f5', ground: '#6a4a33' },
	env: { intensity: 0.55 },
	/** Round 4: a shadowless back light from the window walls (-x, -z): rim highlights that lift dolls and furniture off the floor. */
	rim: { intensity: 0.5, color: '#cfe0ff', azimuth: -135, elevation: 10 },
	/** `reach` scales every lamp's range: larger, softer pools of light. */
	lamp: { intensity: 2.2, color: '#ffb46b', reach: 1.3 },
	/** Round 4: film grade after tone mapping (grade.ts): lifted, tinted blacks and a split tone. */
	film: { lift: 0.03, floor: '#2a1e18', shadows: '#5a7aa8', highlights: '#ffc890', split: 0.12 },
	/** A warm light that follows the hovered room, so a dark mood stays readable where you look. */
	focus: { intensity: 0, color: '#ffc27a', height: 1.1 },
	mood: widen<Mood>('cozy'),
	background: '#160f0a',
	ao: {
		mode: widen<AoMode>('n8ao'),
		intensity: 2.5,
		radius: 0.35,
		halfRes: true,
		quality: widen<AoQuality>('Medium'),
		/** Skip AO while the camera moves (it comes back the moment it stops): about a third of a frame. */
		still: true
	},
	/** Antialiasing samples on the post buffers (0, 2 or 4); 4 costs a lot on integrated GPUs. */
	msaa: 0,
	/**
	 * Theme effects. Round 4 (Christmas): falling snow on or off. Round 5: the ambient animations
	 * (`ambient.ts`) on or off; round 2: `kinds` holds a switch per animation label ('Fireplace':
	 * false; a missing label is on), loaded and saved per theme by the page. Snow and the ambient
	 * layer start off under prefers-reduced-motion.
	 */
	fx: {
		snow: !reducedMotion,
		ambient: !reducedMotion,
		kinds: noSwitches
	},
	/**
	 * Round 4: the house picture's resolution. `budget`: at most this many megapixels (the canvas is
	 * scaled down to fit, hi-DPI screens especially). Round 5: no lower resolution while moving.
	 */
	res: { budget: 2.1 },
	/** SMAA: screen-space antialiasing, the cheap alternative to MSAA. */
	smaa: true,
	bloom: { intensity: 0.7, threshold: 0.82 },
	grade: { saturation: 0.12, contrast: 0.08, brightness: 0.0, vignette: 0.45, grain: 0.04 },
	board: {
		/** Round 4: `lower` (walls nearest the camera drop to stubs); the high main view needs no x-ray hole. */
		cutaway: widen<Cutaway>('lower'),
		/** X-ray: walls fade when their outside is within this many degrees of the camera direction. */
		xrayAngle: 55,
		/** X-ray: how visible a fully faded wall stays (0 = gone). */
		xrayMin: 0.04,
		/** X-ray: radius of the see-through hole round the cursor, as a fraction of screen height. */
		xrayRadius: 0.14,
		fold: 1.45,
		grid: 0.12,
		gridFocus: 0.9,
		gridRadius: 1.6,
		labelStyle: widen<LabelStyle>('world'),
		labels: true,
		/** Round 3's Top-view cameos over placed dolls; off since round 4's figures read by outline. */
		cameos: false,
		tags: true,
		tagHeight: 0.26
	}
});

// dev: lets a timing harness flip knobs from the console
if (typeof window !== 'undefined') (window as unknown as { __vibe: unknown }).__vibe = vibe;

/** Read-outs for the toolbar: the hovered cell and the last frame's render time. */
export const view = $state({
	/** The first frame is on screen (the loading card hides). */
	ready: false,
	hover: '',
	/** The last benchmark: average and worst-1% fps over a fixed camera flight, plus what it ran on. */
	bench: null as null | {
		running: boolean;
		avg: number;
		low1: number;
		frames: number;
		gpu: string;
		size: string;
		settings: string;
	},
	/** Screen-space labels (label style "screen"), in CSS pixels over the canvas. */
	screen: [] as {
		key: string;
		text: string;
		x: number;
		y: number;
		room: boolean;
		opacity: number;
	}[]
});

/** Round 4's spread of the six dolls over the board (`?dolls=board`: for screenshots and benchmarks). */
const SPREAD: Record<string, [number, number]> = {
	ashby: [1, 2],
	wren: [3, 2],
	bramble: [3, 4],
	pell: [2, 4],
	hartley: [4, 2],
	finch: [0, 3]
};
const spread = typeof location !== 'undefined' && location.search.includes('dolls=board');

/**
 * The suspects' state: which cell each one stands on (null = on the shelf), which one the player
 * is carrying, the hovered one (for the tooltip, in CSS pixels). A game starts with every doll on
 * the shelf (round 5 follow-up); `?dolls=board` spreads them over the board as before.
 */
export const cast = $state({
	placed: widen<Record<string, [number, number] | null>>(
		Object.fromEntries(Object.entries(SPREAD).map(([id, at]) => [id, spread ? at : null]))
	),
	carrying: null as string | null,
	hover: null as null | { id: string; x: number; y: number }
});

/**
 * SPIKE-005: Cast's doll moves for the walk mode's held doll. `lift` takes a doll off the board
 * (stops its idle, its fall; it goes to the shelf state); `land` lets it fall onto a cell from a
 * world point, with Cast's bounce and rock.
 */
export const castActions: {
	lift?: (id: string) => void;
	land?: (id: string, cell: [number, number], from: { x: number; y: number; z: number }) => void;
} = {};

/** A deterministic 0..1 value per index (no Math.random). */
export const hash01 = (i: number): number => (((i + 1) * 2654435761) >>> 0) / 4294967296;

/** Camera commands, registered by Scene and called from the page's buttons and keys. */
export type CameraAction =
	'top' | 'iso' | 'side' | 'left' | 'right' | 'zoomIn' | 'zoomOut' | 'reset' | 'bench';
export const cameraActions: Partial<Record<CameraAction, () => void>> = {};

/**
 * Lighting moods. cozy: round 2's warm daylight. gaslight: a Victorian evening (cold moonlight
 * through the windows, very little fill, lamps and fires as the main light, strong bloom, deep
 * vignette, a cooler and slightly desaturated grade) plus a warm light on the hovered room.
 */
const MOODS: Record<Mood, () => void> = {
	// Round 4: a sunny table by a window. Lower, warmer key for longer shadows; less flat fill;
	// a cool rim from the windows; tighter bloom; warm highlights over cool shadows.
	cozy: () => {
		Object.assign(vibe.key, {
			intensity: 2.8,
			azimuth: 110,
			elevation: 40,
			color: '#ffd9ae',
			softness: 4
		});
		Object.assign(vibe.fill, { intensity: 0.25, sky: '#c9d8f5', ground: '#6a4a33' });
		vibe.env.intensity = 0.42;
		Object.assign(vibe.rim, { intensity: 0.5, color: '#cfe0ff' });
		Object.assign(vibe.lamp, { intensity: 1.6, color: '#ffb46b' });
		vibe.focus.intensity = 0;
		Object.assign(vibe.bloom, { intensity: 0.45, threshold: 0.9 });
		Object.assign(vibe.grade, {
			saturation: 0.16,
			contrast: 0.1,
			brightness: 0,
			vignette: 0.4,
			grain: 0.035
		});
		Object.assign(vibe.film, {
			lift: 0.025,
			floor: '#2a1e18',
			shadows: '#5a7aa8',
			highlights: '#ffc890',
			split: 0.07
		});
		vibe.background = '#160f0a';
	},
	// Round 4: moonlight through the windows, gas and fire as the main light. Less crushed: the
	// blacks lift to a cool ink, faces get a little more ambient, the bloom stays on the flames
	// instead of hazing the room, and a cool rim keeps the dolls off the floor.
	gaslight: () => {
		Object.assign(vibe.key, {
			intensity: 0.55,
			azimuth: -60,
			elevation: 32,
			color: '#7f9bd6',
			softness: 3
		});
		Object.assign(vibe.fill, { intensity: 0.14, sky: '#3a4a78', ground: '#1e140e' });
		vibe.env.intensity = 0.17;
		Object.assign(vibe.rim, { intensity: 0.6, color: '#8fa8ff' });
		Object.assign(vibe.lamp, { intensity: 4.0, color: '#ff9a3c' });
		vibe.focus.intensity = 2.6;
		Object.assign(vibe.bloom, { intensity: 0.8, threshold: 0.78 });
		Object.assign(vibe.grade, {
			saturation: -0.04,
			contrast: 0.12,
			brightness: 0,
			vignette: 0.6,
			grain: 0.05
		});
		Object.assign(vibe.film, {
			lift: 0.025,
			floor: '#141826',
			shadows: '#3d5a9a',
			highlights: '#ffb070',
			split: 0.22
		});
		vibe.background = '#07090f';
	}
};

/** Switches every lighting and grading knob to a mood's values. */
export const applyMood = (m: Mood): void => {
	vibe.mood = m;
	MOODS[m]();
	THEME.mood?.(m, vibe);
};

// The owner's pick: start in the gaslight mood (`?mood=cozy` starts in daylight).
applyMood(
	typeof location !== 'undefined' && new URLSearchParams(location.search).get('mood') === 'cozy'
		? 'cozy'
		: 'gaslight'
);
