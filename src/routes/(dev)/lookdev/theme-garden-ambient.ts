/**
 * SPIKE-002 round 5 (throwaway): the Christmas garden's ambient pieces (see `ambient.ts`): a toy
 * mallard (registered as the `duck` model for movers), a small patch of open water kept free of ice
 * for it to paddle round (not the story's broken-ice hole: smooth, round, with a soft snowy lip),
 * and the frosty-breath hook that puffs a little white cloud from every doll on the board now and
 * then, each on its own seeded beat.
 */
import { type Material, type Mesh, Object3D, Vector3 } from 'three';
import {
	type AmbientEffect,
	type AmbientHook,
	anchor,
	registerModel,
	schedule
} from './ambient.ts';
import { ball, block, ceramic, ellipse, group, mesh, painted, plate } from './kit.ts';
import { rng } from './textures.ts';
import { snowMat } from './theme-garden-tex.ts';
import { ring } from './victorian.ts';

const TAU = Math.PI * 2;

/**
 * A toy mallard drake about 0.08 long, lacquered like the dolls: grey body, darker wings, a brown
 * breast, a white collar, a glossy green head and a yellow bill. Faces +z; origin at the waterline
 * (the lower body sits under it). The head hangs from a child named `head` at the neck pivot, so a
 * mover can tip it forward to dabble.
 */
export const duck = (): Object3D => {
	const grey = ceramic('#a9a8a0');
	const body = mesh(ball(0.024, 12), grey, [0, 0.004, -0.004]);
	body.scale.set(0.95, 0.62, 1.55);
	const wings = mesh(ball(0.021, 10), ceramic('#77736a'), [0, 0.011, -0.009]);
	wings.scale.set(1.04, 0.5, 1.3);
	const breast = mesh(ball(0.017, 10), ceramic('#6e3420'), [0, 0.008, 0.02]);
	breast.scale.set(1, 0.95, 0.85);
	const tail = mesh(ball(0.008, 8), ceramic('#26262a'), [0, 0.014, -0.04]);
	tail.scale.set(0.8, 0.6, 1.4);
	const eye = painted('#0a0a0a', undefined, 0.2);
	const head = group(
		[
			ring(0.0085, 0.0024, ceramic('#f4f2ec'), [0, 0.001, 0], 12),
			mesh(ball(0.009, 8), ceramic('#1d6a3c'), [0, 0.007, 0.001]),
			mesh(ball(0.0135, 10), ceramic('#1d6a3c'), [0, 0.02, 0.004]),
			block([0.011, 0.004, 0.017], ceramic('#e8b424'), [0, 0.014, 0.021], 0.002),
			...[-1, 1].map((s) => mesh(ball(0.0022, 6), eye, [s * 0.0112, 0.024, 0.008]))
		],
		[0, 0.016, 0.026]
	);
	head.name = 'head';
	const g = group([body, wings, breast, tail, head]);
	g.name = 'duck';
	// own copies of the kit's shared materials: the mover dims its model at night in place, which
	// would otherwise tint every house prop of the same colour
	const copies = new Map<Material, Material>();
	g.traverse((o) => {
		const m = o as Mesh;
		if (!m.isMesh || Array.isArray(m.material)) return;
		const own = copies.get(m.material) ?? m.material.clone();
		copies.set(m.material, own);
		m.material = own;
	});
	return g;
};

registerModel('duck', duck);

/**
 * A small patch of open water in the frozen pond, `rx` × `rz`, with the duck paddling slow loops
 * round it (a `mover` anchor with ripple rings; the duck at 1.25 scale so it reads at board
 * zoom). Dark green-teal water under a smooth round edge and a soft lip of snow, so it never reads
 * as the story's broken hole. Origin on the ice.
 */
export const duckPond = (rx: number, rz: number, seed: number): Object3D => {
	const r = rng(seed);
	const water = mesh(
		plate(`gdopen${rx},${rz}`, ellipse(rx, rz, 0, 28), 0.003),
		painted('#14343c', undefined, 0.04),
		[0, 0.0015, 0],
		0,
		false
	);
	water.rotation.x = -Math.PI / 2;
	// a smooth, soft lip of snow all round (a flattened torus), nothing like the story hole's slabs
	const lip = ring(rx + 0.006, 0.014, snowMat(), [0, 0.002, 0], 32);
	lip.scale.set(1, 0.55, rz / rx);
	// the duck's loop: an oval inside the water, a little off round
	const loop = Array.from({ length: 6 }, (_, i): [number, number, number] => {
		const a = (i / 6) * TAU;
		const k = 0.92 + r() * 0.12;
		return [Math.cos(a) * (rx - 0.07) * k, 0, Math.sin(a) * (rz - 0.06) * k];
	});
	return group([
		water,
		lip,
		anchor(
			'mover',
			{
				label: 'Duck',
				model: 'duck',
				mode: 'loop',
				points: loop,
				speed: 0.035,
				scale: 1.25,
				wake: true,
				dip: [5, 11]
			},
			[0, 0.004, 0]
		)
	]);
};

/** A small string hash (seeds per doll id). */
const hashId = (s: string): number => {
	let h = 0x811c9dc5;
	for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193);
	return h >>> 0;
};

/**
 * Frosty breath: every few seconds each doll on the board puffs a small white cloud from its face,
 * on its own seeded beat so they never puff together. CPU work is a timetable check per doll a frame.
 */
export const frostyBreath: AmbientHook = (ctx): AmbientEffect => {
	const beats = new Map<string, ReturnType<typeof schedule>>();
	const fired = new Map<string, number>();
	const at = new Vector3();
	return {
		object: new Object3D(),
		kind: 'custom',
		label: 'Frosty breath',
		update: (t, running) => {
			if (!running) return;
			for (const d of ctx.dolls()) {
				let beat = beats.get(d.id);
				if (!beat) {
					beat = schedule((ctx.seed ^ hashId(d.id)) >>> 0, 3.2, 6.5);
					beats.set(d.id, beat);
				}
				const e = beat(t.time);
				// a slow frame still puffs; a long stall doesn't catch up
				if (e.index < 0 || e.index === fired.get(d.id) || e.age > 1.5) continue;
				fired.set(d.id, e.index);
				at.copy(d.at);
				// about mouth height (`height` is the top of the head, or of a hat)
				at.y += d.height * 0.8;
				ctx.burst(at, {
					count: 7,
					color: '#f4f8ff',
					opacity: 0.42,
					size: [0.022, 0.07],
					life: 1.4,
					velocity: [0.012, 0.05, 0.016],
					spread: 0.016
				});
			}
		},
		dispose: () => {}
	};
};
