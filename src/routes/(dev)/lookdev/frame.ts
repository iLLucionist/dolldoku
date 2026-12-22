/**
 * SPIKE-002 (throwaway): what the next frame must redraw. Most frames only move the cursor (the hand,
 * its shadow, the hover grid and marker): those redraw a cheap top layer over the cached picture of
 * the house. The house itself (every mesh, ambient occlusion, bloom, blur) is redrawn only when
 * something in it changed; its shadow map only when something that casts a shadow moved.
 */
import type { Camera } from 'three';

export const frame = {
	/** The house must be redrawn through the whole post chain. */
	scene: true,
	/** The key light's shadow map must be redrawn too (dolls, walls or the light moved). */
	shadows: true,
	/** When the house was last redrawn (performance.now). */
	lastFull: 0,
	/** Counters for the read-out: all frames and full house redraws. */
	frames: [] as number[],
	fulls: [] as number[]
};

/**
 * `?legacy` in the URL: the round 2 behaviour (every frame redraws the house and its shadows, merge
 * by material identity, hover raycasts against every triangle), for before/after measurements.
 */
export const legacy = typeof location !== 'undefined' && location.search.includes('legacy');

/**
 * dev, round 5: the frame-time savings as switches, for A/B timing from the console (`__perf`).
 * Kept on `window`, so they survive hot reloads. cacheShelf: the bookcase's picture is cached;
 * mergePost: one post pass instead of four; tableStandard: the table in a cheaper material.
 */
export const perf: { cacheShelf: boolean; mergePost: boolean; tableStandard: boolean } =
	typeof window === 'undefined'
		? { cacheShelf: true, mergePost: true, tableStandard: false }
		: ((window as unknown as { __perf?: typeof perf }).__perf ??= {
				cacheShelf: true,
				mergePost: true,
				tableStandard: false
			});

/** Round 5: work to do right before the house is rendered (set by Room: its draw order for the camera). */
export const houseHooks: { beforeRender?: (camera: Camera) => void } = {};

/** Marks the house (and optionally its shadows) for a redraw on the next frame. */
export const dirty = (shadows = false): void => {
	frame.scene = true;
	if (shadows) frame.shadows = true;
};

const THROTTLE = 90;
let timer = 0;

/**
 * Asks for a house redraw at most every 90 ms (with a trailing one), for things that follow the
 * cursor but live in the house, like the x-ray hole in the walls.
 */
export const dirtySoon = (invalidate: () => void): void => {
	const wait = frame.lastFull + THROTTLE - performance.now();
	if (wait <= 0) {
		dirty();
		invalidate();
	} else if (!timer)
		timer = window.setTimeout(() => {
			timer = 0;
			dirty();
			invalidate();
		}, wait);
};

/** Keeps the last second of timestamps in a list (plain array, not reactive: written every frame). */
export const tick = (list: number[], now: number): void => {
	list.push(now);
	while (list.length && now - list[0] > 1000) list.shift();
};
