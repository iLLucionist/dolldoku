/** SPIKE-002 (throwaway): every look knob in one reactive object, bound to the Tweakpane panel. */
import type { Cutaway } from './board.ts';

type AoMode = 'n8ao' | 'ssao' | 'off';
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
	ao: {
		mode: widen<AoMode>('n8ao'),
		intensity: 2.5,
		radius: 0.35,
		halfRes: true,
		quality: widen<AoQuality>('Medium')
	},
	/** Antialiasing samples on the post buffers (0, 2 or 4); 4 costs a lot on integrated GPUs. */
	msaa: 0,
	/** SMAA: screen-space antialiasing, the cheap alternative to MSAA. */
	smaa: true,
	bloom: { intensity: 0.7, threshold: 0.82 },
	grade: { saturation: 0.12, contrast: 0.08, brightness: 0.0, vignette: 0.45, grain: 0.04 },
	board: {
		cutaway: widen<Cutaway>('lower'),
		fold: 1.45,
		grid: 0.12,
		gridFocus: 0.9,
		gridRadius: 1.6,
		labelStyle: widen<LabelStyle>('world'),
		labels: true,
		tags: true,
		tagHeight: 0.26
	}
});

/** Read-outs for the toolbar: the hovered cell and the last frame's render time. */
export const view = $state({
	hover: '',
	ms: 0,
	/** Timestamps of the frames rendered in the last second, for the fps read-out. */
	frames: [] as number[],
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

/** A deterministic 0..1 value per index (no Math.random). */
export const hash01 = (i: number): number => (((i + 1) * 2654435761) >>> 0) / 4294967296;

/** Camera commands, registered by Scene and called from the page's buttons and keys. */
export type CameraAction =
	'top' | 'iso' | 'side' | 'left' | 'right' | 'zoomIn' | 'zoomOut' | 'reset' | 'bench';
export const cameraActions: Partial<Record<CameraAction, () => void>> = {};
