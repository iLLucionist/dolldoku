/**
 * SPIKE-002 animations round 2 (throwaway): the mainframe office's own ambient hook (see
 * `ambient.ts`), for the motions the primitives can't do, each glued to an anchor a prop placed:
 * - **Line printer** (`lineprinter`): every 14–30 s (a seeded timetable) the status lamp turns from
 *   steady green to blinking amber, a fold of green-bar paper is fed up out of the hood in three
 *   line-feed bursts, then tips over and drops flat onto the stack in front, rests, and fades into it.
 * - **Desk fan** (`deskfan`): the head oscillates slowly left and right while its blades spin; the
 *   static head in the house is a `hide` stand-in with the same label, so it steps aside.
 * - **Wall clocks** (`clockhand`): a red second hand ticking once a second, with a small overshoot.
 * Everything lives in the top layer (lit by its own lights, hidden behind the house by its depth);
 * CPU work is a few transforms a frame. Round-5 effects (terminals, tape drives, lamp panels, the
 * strip light, the percolator) are plain anchors and tags in the props, labelled there.
 */
import {
	DoubleSide,
	Group,
	type Material,
	Mesh,
	MeshStandardMaterial,
	PlaneGeometry,
	type Points,
	type ShaderMaterial
} from 'three';
import {
	type AmbientEffect,
	type AmbientHook,
	type AnchorInfo,
	PRIMITIVES,
	schedule
} from './ambient.ts';
import { tiled } from './textures.ts';
import { fanHead } from './theme-retro-kit.ts';
import { greenBar } from './theme-retro-tex.ts';
import { occludeByHouse } from './toplayer.ts';

type V3 = [number, number, number];

/** Smoothstep easing, clamped to 0..1. */
const ease = (x: number): number => {
	const t = Math.min(1, Math.max(0, x));
	return t * t * (3 - 2 * t);
};

/** A plain material for a top-layer piece, hidden behind the house by its depth. */
const occluded = (
	o: ConstructorParameters<typeof MeshStandardMaterial>[0]
): MeshStandardMaterial => {
	const m = new MeshStandardMaterial(o);
	occludeByHouse(m);
	return m;
};

/** Sets a lamps effect's brightness (its material's opacity uniform). */
const dim = (e: AmbientEffect | null, k: number): void => {
	const m = (e?.object as Points | undefined)?.material as ShaderMaterial | undefined;
	if (m?.uniforms.uOpacity) m.uniforms.uOpacity.value = k;
};

/** A status lamp on an anchor's prop, as a `lamps` primitive (null if the primitive is missing). */
const statusLamp = (
	a: AnchorInfo,
	at: V3,
	color: string,
	rate: number,
	duty: number,
	label: string
): AmbientEffect | null => {
	const e =
		PRIMITIVES.lamps?.({
			...a,
			kind: 'lamps',
			params: {
				points: [at],
				colors: [color],
				pattern: 'status',
				rate,
				duty,
				size: 0.018,
				nudge: 0.012
			}
		}) ?? null;
	return e ? { ...e, kind: 'printer', label } : null;
};

// ---------------------------------------------------------------------------------------------
// The line printer
// ---------------------------------------------------------------------------------------------

/** One print job's timeline (seconds from its start): warm up, three feed bursts, hold, drop, rest, fade. */
const JOB = { warm: 0.7, burst: 0.32, gap: 0.28, hold: 0.5, drop: 0.5, rest: 6, fade: 1.2 };
/** The fold: width, height; the hood's slot (where it rises) and where it lands on the stack in front. */
const FOLD = { w: 0.34, h: 0.1, slot: [0, 0.4, 0.1] as V3, land: [0, 0.062, 0.17] as V3 };
/** The lamp on the printer's control panel. */
const LAMP: V3 = [0.13, 0.385, 0.15];

/** The printer's effects: the fold of paper, a green ready lamp and an amber busy lamp. */
const printer = (a: AnchorInfo): AmbientEffect[] => {
	const label = 'Line printer';
	const when = schedule(a.seed, 14, 30, 4);
	const ready = statusLamp(a, LAMP, '#4aff6a', 0.6, 0.92, label);
	const busy = statusLamp(a, LAMP, '#ffae3a', 4, 0.5, label);
	dim(busy, 0);

	const map = tiled(greenBar(), 1, 0.45);
	const mat = occluded({ map, roughness: 0.85, side: DoubleSide, transparent: true });
	const geo = new PlaneGeometry(FOLD.w, FOLD.h).translate(0, FOLD.h / 2, 0);
	const sheet = new Mesh(geo, mat);
	// the pivot is the fold's lower edge: it rises through the slot, then tips forward and falls
	const pivot = new Group();
	pivot.add(sheet);
	const root = new Group();
	root.add(pivot);
	const feed = 3 * JOB.burst + 2 * JOB.gap;
	const end = JOB.warm + feed + JOB.hold + JOB.drop + JOB.rest + JOB.fade;

	/** How far the fold has been fed (0..1): three eased bursts with pauses between. */
	const fed = (t: number): number => {
		const step = JOB.burst + JOB.gap;
		const i = Math.min(2, Math.floor(t / step));
		return (i + ease((t - i * step) / JOB.burst)) / 3;
	};

	const effect: AmbientEffect = {
		object: root,
		kind: 'printer',
		label,
		follow: a.object,
		update: (t, running) => {
			if (!running) return;
			const { index, age } = when(t.time);
			const on = index >= 0 && age < end;
			dim(ready, on && age < JOB.warm + feed ? 0 : 1);
			dim(busy, on && age < JOB.warm + feed ? 1 : 0);
			sheet.visible = on && age > JOB.warm;
			if (!sheet.visible) return;
			const t1 = age - JOB.warm;
			const fall = ease((t1 - feed - JOB.hold) / JOB.drop);
			// rising: the fold slides up out of the slot (the hood hides the part still inside)
			const rise = t1 < feed ? fed(t1) : 1;
			const [sx, sy, sz] = FOLD.slot;
			const [lx, ly, lz] = FOLD.land;
			pivot.position.set(
				sx + (lx - sx) * fall,
				sy - FOLD.h * (1 - rise) + (ly - sy) * fall * fall,
				sz + (lz - sz) * Math.min(1, fall * 2.5)
			);
			pivot.rotation.x = (Math.PI / 2) * fall;
			mat.opacity = 1 - ease((t1 - feed - JOB.hold - JOB.drop - JOB.rest) / JOB.fade);
		},
		dispose: () => {
			geo.dispose();
			mat.dispose();
			map.dispose();
		}
	};
	return [...(ready ? [ready] : []), ...(busy ? [busy] : []), effect];
};

// ---------------------------------------------------------------------------------------------
// The desk fan
// ---------------------------------------------------------------------------------------------

/** The fan's moving head: oscillating ±0.7 rad over 9 s (seeded phase), the blades spinning fast. */
const fan = (a: AnchorInfo): AmbientEffect => {
	const mats: Material[] = [
		occluded({ color: '#d9cdb0', roughness: 0.45 }),
		occluded({ color: '#c9ccd0', metalness: 1, roughness: 0.3 }),
		occluded({ color: '#e6dcc0', roughness: 0.4, transparent: true, opacity: 0.85 })
	];
	const head = fanHead(mats[0], mats[1], mats[2]);
	const blades = head.getObjectByName('blades');
	const root = new Group();
	root.add(head);
	const phase = (a.seed % 1000) / 1000;
	return {
		object: root,
		kind: 'fan',
		label: 'Desk fan',
		follow: a.object,
		update: (t, running) => {
			if (!running) return;
			const s = Math.sin((t.time / 9 + phase) * Math.PI * 2);
			// a slight dwell at each end, like the crank of a real oscillating fan
			head.rotation.y = 0.7 * Math.sign(s) * Math.pow(Math.abs(s), 0.8);
			if (blades) blades.rotation.z -= t.dt * 22;
		},
		dispose: () => mats.forEach((m) => m.dispose())
	};
};

// ---------------------------------------------------------------------------------------------
// The wall clocks
// ---------------------------------------------------------------------------------------------

/** A red second hand (origin at the clock's centre) ticking once a second with a small overshoot. */
const clockHand = (a: AnchorInfo): AmbientEffect => {
	const mat = occluded({ color: '#c4261c', roughness: 0.4 });
	const geo = new PlaneGeometry(0.0035, 0.082).translate(0, 0.026, 0);
	const tail = new PlaneGeometry(0.009, 0.009);
	const hand = new Mesh(geo, mat);
	hand.add(new Mesh(tail, mat));
	const root = new Group();
	root.add(hand);
	// each clock starts at its own second, so two clocks don't tick in lockstep
	const offset = a.seed % 60;
	return {
		object: root,
		kind: 'clock',
		label: 'Wall clocks',
		follow: a.object,
		update: (t, running) => {
			if (!running) return;
			const sec = Math.floor(t.time) + offset;
			const f = t.time - Math.floor(t.time);
			// the hand jumps in the first tenth of a second, overshoots a hair and settles
			const jump =
				f < 0.08 ? f / 0.08 : 1 + 0.06 * Math.exp(-(f - 0.08) * 40) * Math.cos((f - 0.08) * 60);
			hand.rotation.z = -((sec - 1 + Math.min(jump, 1.06)) / 60) * Math.PI * 2;
		},
		dispose: () => {
			geo.dispose();
			tail.dispose();
			mat.dispose();
		}
	};
};

/** The mainframe office's hook: the line printer, the desk fan and the wall clocks. */
export const retroAmbient: AmbientHook = (ctx) => [
	...ctx.anchors('lineprinter').flatMap(printer),
	...ctx.anchors('deskfan').map(fan),
	...ctx.anchors('clockhand').map(clockHand)
];
