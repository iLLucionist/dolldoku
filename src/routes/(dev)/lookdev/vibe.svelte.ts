/** SPIKE-002 (throwaway): every look knob in one reactive object, bound to the Tweakpane panel. */
import type { Cutaway } from './board.ts';

type AoMode = 'n8ao' | 'ssao' | 'off';
export type Mood = 'cozy' | 'gaslight';
type AoQuality = 'Performance' | 'Low' | 'Medium' | 'High' | 'Ultra';
/** world: painted rim and brass plaques; screen: crisp HTML text pinned to the board; badges: round 2's sprites. */
export type LabelStyle = 'world' | 'screen' | 'badges';
/** Widens a literal to its union type, so the panel can switch it. */
const widen = <T>(v: T): T => v;

export const vibe = $state({
	tilt: { offset: 0, rotation: 0, focusArea: 0.8, feather: 0.3, kernel: 3 },
	key: { intensity: 2.4, azimuth: -40, elevation: 50, color: '#ffd7a8', softness: 3 },
	fill: { intensity: 0.35, sky: '#c9d8f5', ground: '#6a4a33' },
	env: { intensity: 0.55 },
	lamp: { intensity: 2.2, color: '#ffb46b' },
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

/**
 * The suspects' state: which cell each one stands on (null = on the shelf), which one the player
 * is carrying, the hovered one (for the tooltip, in CSS pixels).
 */
export const cast = $state({
	placed: widen<Record<string, [number, number] | null>>({
		ashby: [1, 2],
		wren: [3, 2],
		bramble: [3, 4],
		pell: [2, 4],
		hartley: [4, 2],
		finch: [0, 3]
	}),
	carrying: null as string | null,
	hover: null as null | { id: string; x: number; y: number }
});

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
	cozy: () => {
		Object.assign(vibe.key, { intensity: 2.4, azimuth: -40, elevation: 50, color: '#ffd7a8' });
		Object.assign(vibe.fill, { intensity: 0.35, sky: '#c9d8f5', ground: '#6a4a33' });
		vibe.env.intensity = 0.55;
		Object.assign(vibe.lamp, { intensity: 2.2, color: '#ffb46b' });
		vibe.focus.intensity = 0;
		Object.assign(vibe.bloom, { intensity: 0.7, threshold: 0.82 });
		Object.assign(vibe.grade, {
			saturation: 0.12,
			contrast: 0.08,
			brightness: 0,
			vignette: 0.45,
			grain: 0.04
		});
		vibe.background = '#160f0a';
	},
	gaslight: () => {
		Object.assign(vibe.key, { intensity: 0.75, azimuth: -60, elevation: 32, color: '#7f9bd6' });
		Object.assign(vibe.fill, { intensity: 0.12, sky: '#3a4a78', ground: '#1e140e' });
		vibe.env.intensity = 0.14;
		Object.assign(vibe.lamp, { intensity: 4.5, color: '#ff9a3c' });
		vibe.focus.intensity = 3.2;
		Object.assign(vibe.bloom, { intensity: 1.15, threshold: 0.55 });
		Object.assign(vibe.grade, {
			saturation: -0.08,
			contrast: 0.16,
			brightness: -0.02,
			vignette: 0.78,
			grain: 0.06
		});
		vibe.background = '#07090f';
	}
};

/** Switches every lighting and grading knob to a mood's values. */
export const applyMood = (m: Mood): void => {
	vibe.mood = m;
	MOODS[m]();
};

// The owner's pick: start in the gaslight mood.
applyMood('gaslight');
