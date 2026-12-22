/**
 * SPIKE-002 round 5 (throwaway): the steampunk office's own ambient hook (see `ambient.ts`): the
 * printer. Every 20–40 s (a seeded timetable per printer) a page slides out of the output slot onto
 * the tray, rests there, then fades into the stack. Now and then (about one print in four) it jams
 * halfway, slightly buckled, and the status lamp blinks red instead of its steady green, echoing the
 * jammed shredder in the director's study. The page lives in the top layer, glued to the printer's
 * `printer` anchor (so it folds with nothing: the printer stands on the floor) and is hidden behind
 * the printer body by the house's depth while it is still inside. The status lamp is two `lamps`
 * effects the hook dims and lights by their opacity.
 * The other office effects need no hook: they are plain anchors placed by the props (steam on the
 * espresso machine, the marquee's bulb chaser, the candles, Edison-bulb glows, LCD screens).
 */
import {
	BoxGeometry,
	Group,
	Mesh,
	MeshStandardMaterial,
	type Points,
	type ShaderMaterial
} from 'three';
import {
	type AmbientEffect,
	type AmbientHook,
	type AnchorInfo,
	PRIMITIVES,
	param,
	schedule
} from './ambient.ts';
import { rng } from './textures.ts';
import { occludeByHouse } from './toplayer.ts';

type V3 = [number, number, number];

/** One print's timeline (seconds from the event): warm up, slide out, rest, fade. */
const T = { warm: 0.8, out: 2.4, jamOut: 1.4, rest: 10, fade: 1.6 };

/** Smoothstep easing between 0 and 1. */
const ease = (x: number): number => {
	const t = Math.min(1, Math.max(0, x));
	return t * t * (3 - 2 * t);
};

/** Sets a lamps effect's brightness (its material's opacity uniform). */
const dim = (e: AmbientEffect | null, k: number): void => {
	const m = (e?.object as Points | undefined)?.material as ShaderMaterial | undefined;
	if (m?.uniforms.uOpacity) m.uniforms.uOpacity.value = k;
};

/** The effects for one printer anchor: the page, the green and the red status lamps. */
const printer = (a: AnchorInfo): AmbientEffect[] => {
	const [w, d] = param<[number, number]>(a.params, 'sheet', [0.16, 0.22]);
	const out = param(a.params, 'out', 0.18);
	const lamp = param<V3>(a.params, 'lamp', [0.2, 0.05, 0.06]);
	const when = schedule(a.seed, 20, 40, 5);
	const jams = rng(a.seed ^ 0x5eed);
	const jammed = new Map<number, boolean>();
	const isJam = (i: number): boolean => {
		// one seeded draw per event, in order, so the pattern never depends on frame timing
		while (jammed.size <= i) jammed.set(jammed.size, jams() < 0.25);
		return jammed.get(i)!;
	};
	const green =
		PRIMITIVES.lamps?.({
			...a,
			kind: 'lamps',
			params: {
				points: [lamp],
				colors: ['#4aff6a'],
				pattern: 'status',
				rate: 0.8,
				duty: 0.85,
				size: 0.02,
				nudge: 0.015
			}
		}) ?? null;
	const red =
		PRIMITIVES.lamps?.({
			...a,
			kind: 'lamps',
			params: {
				points: [lamp],
				colors: ['#ff3a24'],
				pattern: 'status',
				rate: 3,
				duty: 0.5,
				size: 0.024,
				nudge: 0.016
			}
		}) ?? null;
	dim(red, 0);

	const mat = new MeshStandardMaterial({ color: '#f6f3ea', roughness: 0.85, transparent: true });
	occludeByHouse(mat);
	const geo = new BoxGeometry(w, 0.002, d);
	const sheet = new Mesh(geo, mat);
	const page = new Group();
	page.add(sheet);
	sheet.visible = false;

	const effect: AmbientEffect = {
		object: page,
		kind: 'custom',
		follow: a.object,
		update: (t, running) => {
			if (!running) return;
			const e = when(t.time);
			const age = e.age;
			const busy = e.index >= 0 && age < T.warm + T.out + T.rest + T.fade;
			if (!busy) {
				sheet.visible = false;
				dim(green, 1);
				dim(red, 0);
				return;
			}
			const jam = isJam(e.index);
			const travel = jam ? 0.45 : 1;
			const s = ease((age - T.warm) / (jam ? T.jamOut : T.out)) * travel;
			sheet.visible = age > T.warm;
			// from deep inside the engine (hidden by the printer body) out over the tray's lip
			sheet.position.set(0, 0.008, -d * 0.55 + s * (d * 0.55 + out));
			sheet.rotation.set(jam ? -0.08 * s : 0, jam ? 0.06 * s : 0, 0);
			mat.opacity = 1 - ease((age - T.warm - T.out - T.rest) / T.fade);
			dim(green, jam ? 0.12 : 1);
			dim(red, jam && age > T.warm + T.jamOut * 0.6 ? 1 : 0);
		},
		dispose: () => {
			geo.dispose();
			mat.dispose();
		}
	};
	// one switch for the lot: the page and both status lamps
	return [...(green ? [green] : []), ...(red ? [red] : []), effect].map((e) => ({
		...e,
		label: 'Printer'
	}));
};

/** The office's hook: every printer prints now and then, and sometimes jams. */
export const printing: AmbientHook = (ctx) => ctx.anchors('printer').flatMap(printer);
