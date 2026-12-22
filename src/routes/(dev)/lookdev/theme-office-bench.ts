/**
 * SPIKE-002 round 4b (throwaway): the office model's backdrop, an architect's desk. The house
 * stands on a green self-healing cutting mat on a pale maple desk, among the model-maker's things
 * at real scale (so they read giant beside the model): a steel rule, yellow pencils and shavings,
 * a pink eraser, a craft knife, a coffee ring; and behind the back edges (x or z below -3.2, out of
 * the main view), a big mug, a pen pot, a roll of trace, masking tape, a paint-chip fan and foam
 * board offcuts. Everything lies on the desk top at y = -0.3.
 */
import { CylinderGeometry, type Material, type Object3D, TorusGeometry } from 'three';
import { at } from './house.ts';
import { block, ceramic, group, lathe, mesh, painted, slab, wood } from './kit.ts';
import { planks, rng, tiled } from './textures.ts';
import { lying } from './theme-office-props.ts';
import { at3, black, OFFICE } from './theme-office-kit.ts';
import { CHIPS, cuttingMat, rulerArt, steel } from './theme-office-tex.ts';

const PI = Math.PI;
/** The desk top. */
const Y = -0.3;

/** The desk itself: pale maple boards, satin. */
export const benchTop = (): Material => {
	const { map } = planks(47, 34, 70, 8);
	return wood('#ffffff', tiled(map, 30, 15), 0.4);
};

/** A hexagonal pencil `l` long lying along x: painted body, steel ferrule, pink eraser, a sharpened tip. */
const pencil = (l: number, color: string): Object3D => {
	const r = 0.07;
	return group([
		lying(r, l * 0.86, painted(color, undefined, 0.35), 6),
		at3(lying(r * 1.02, l * 0.05, steel(), 12), [-l * 0.455, 0, 0]),
		at3(lying(r * 0.98, l * 0.05, painted('#e98aa0', undefined, 0.7), 12), [-l * 0.505, 0, 0]),
		mesh(new CylinderGeometry(0.004, r, l * 0.08, 12), wood('#e0c08a', undefined, 0.2), [
			l * 0.47,
			r,
			0
		]).rotateZ(-PI / 2),
		mesh(new CylinderGeometry(0.003, 0.018, l * 0.025, 8), black(), [l * 0.52, r, 0]).rotateZ(
			-PI / 2
		)
	]);
};

/** A few pencil shavings: frilled rings, paint on the edge. */
const shavings = (seed: number): Object3D => {
	const r = rng(seed);
	return group(
		Array.from({ length: 4 }, () =>
			mesh(
				new TorusGeometry(0.07, 0.018, 4, 10, PI * 1.4),
				wood('#e0c08a', undefined, 0.2),
				[r() * 0.5, 0.02, r() * 0.4],
				r() * 6
			).rotateX(-PI / 2 + 0.3)
		)
	);
};

/** A coffee ring stain: a flat torus, a second partial one beside it. */
const coffeeRing = (): Object3D => {
	const m = painted('#6a3a1c', undefined, 0.3);
	const ring = (rr: number, arc: number, x: number, z: number): Object3D => {
		const o = mesh(new TorusGeometry(rr, 0.04, 4, 40, arc), m, [x, 0.002, z], 0, false);
		o.rotation.x = -PI / 2;
		o.scale.z = 0.05;
		return o;
	};
	return group([ring(0.5, PI * 2, 0, 0), ring(0.48, PI * 1.25, 0.32, 0.22)]);
};

/** A craft knife lying along x: knurled aluminium handle, black collet, a blade. */
const craftKnife = (): Object3D =>
	group([
		lying(0.05, 1.3, steel(), 12),
		at3(lying(0.056, 0.16, black(), 12), [0.72, 0, 0]),
		block([0.16, 0.006, 0.05], steel(), [0.86, 0.05, 0], 0.002)
	]);

/** A big ceramic mug with a handle and coffee in it. */
const bigMug = (color: string): Object3D =>
	group([
		mesh(
			lathe(
				'ofbigmug',
				[
					[0, 0],
					[0.62, 0],
					[0.66, 1.5],
					[0.6, 1.5],
					[0.56, 0.1],
					[0, 0.1]
				],
				28
			),
			ceramic(color)
		),
		mesh(
			lathe(
				'ofcoffee',
				[
					[0, 0],
					[0.6, 0],
					[0, 0.001]
				],
				24
			),
			painted('#3a1e0e', undefined, 0.1),
			[0, 1.3, 0]
		),
		mesh(new TorusGeometry(0.35, 0.08, 8, 20, PI * 1.2), ceramic(color), [0.62, 0.78, 0]).rotateZ(
			-PI * 0.6
		)
	]);

/** A pen pot of pencils, brushes and a steel rule standing up. */
const penPot = (seed: number): Object3D => {
	const r = rng(seed);
	const tones = ['#e8b81c', '#2f8a86', OFFICE.red, '#f4f1e8', '#26282b'];
	return group([
		mesh(
			lathe(
				'ofpenpot',
				[
					[0, 0],
					[0.42, 0],
					[0.42, 1.1],
					[0.38, 1.1],
					[0.38, 0.08],
					[0, 0.08]
				],
				24
			),
			painted('#2a2c30', undefined, 0.4)
		),
		...tones.map((c, i) => {
			const a = (i / tones.length) * PI * 2 + r();
			const o = mesh(new CylinderGeometry(0.06, 0.06, 2.4, 6), painted(c, undefined, 0.4), [
				Math.cos(a) * 0.18,
				1.2,
				Math.sin(a) * 0.18
			]);
			o.rotation.set((r() - 0.5) * 0.35, 0, (r() - 0.5) * 0.35);
			return o;
		}),
		block([0.3, 2.6, 0.02], steel(), [-0.1, 0.1, 0.05], 0.004)
	]);
};

/** A fan of paint chips pinned at one end. */
const chipFan = (): Object3D =>
	group([
		...CHIPS.map((c, i) => {
			const o = block([1.1, 0.012, 0.26], painted(c, undefined, 0.6), [0, i * 0.012, 0], 0.004);
			o.geometry = o.geometry.clone().translate(0.5, 0, 0);
			o.rotation.y = -0.35 + i * 0.12;
			return o;
		}),
		mesh(new CylinderGeometry(0.04, 0.04, 0.12, 10), steel(), [0, 0.06, 0])
	]);

/** Foam-board offcuts and balsa strips, seeded. */
const offcuts = (seed: number): Object3D => {
	const r = rng(seed);
	return group([
		block([0.9, 0.06, 0.5], painted('#f6f4ee', undefined, 0.9), [0, 0, 0], 0.004, 0.3),
		block([0.6, 0.06, 0.35], painted('#f6f4ee', undefined, 0.9), [0.5, 0.06, 0.4], 0.004, -0.4),
		...Array.from({ length: 4 }, (_, i) =>
			block(
				[1.4, 0.04, 0.06],
				wood('#e8d2a4', undefined, 0.1),
				[-0.3 + r() * 0.4, 0.002 + i * 0.002, 0.8 + i * 0.12],
				0.004,
				(r() - 0.5) * 0.5
			)
		)
	]);
};

/** The architect's desk props, placed on the desk top round the model. */
export const bench = (): Object3D[] => [
	at(
		mesh(
			slab(9.6, 9.0, 0.012, 0.2, 0.004),
			painted('#ffffff', tiled(cuttingMat(), 2.4, 2.25), 0.85),
			[0, 0, 0],
			0,
			false
		),
		-0.5,
		-0.45,
		0.03,
		Y
	),
	// front and right: low things only
	at(
		block([4.2, 0.03, 0.32], painted('#ffffff', rulerArt(), 0.35), [0, 0, 0], 0.006),
		0.9,
		3.95,
		-0.06,
		Y + 0.012
	),
	at(pencil(2.6, '#e8b81c'), 3.75, 1.2, 1.25, Y + 0.012),
	at(pencil(2.3, '#2f8a86'), -1.7, 4.0, 0.22, Y),
	at(shavings(5), -0.3, 4.2, 0, Y),
	at(
		block([0.55, 0.16, 0.26], painted('#e98aa0', undefined, 0.8), [0, 0, 0], 0.04),
		2.5,
		4.4,
		0.4,
		Y
	),
	at(coffeeRing(), 3.6, 3.2, 0, Y + 0.012),
	at(craftKnife(), 4.0, -1.4, 1.75, Y + 0.012),
	// behind the back edges: tall things allowed
	at(bigMug(OFFICE.coral), 2.4, -4.4, 0.4, Y),
	at(penPot(8), -4.3, -3.9, 0, Y),
	at(lying(0.32, 4.6, painted('#f2ecd8', undefined, 0.8), 20), -1.3, -4.5, 0.03, Y),
	at(
		block([4.2, 0.004, 0.9], painted('#f2ecd8', undefined, 0.8), [0, 0, 0], 0.001),
		-1.3,
		-3.9,
		0.03,
		Y
	),
	at(
		mesh(
			new TorusGeometry(0.3, 0.12, 8, 24),
			painted('#efe2bf', undefined, 0.7),
			[0, 0.12, 0]
		).rotateX(PI / 2),
		-3.85,
		-2.3,
		0,
		Y
	),
	at(chipFan(), -4.1, 0.2, 0.3, Y),
	at(offcuts(12), -4.0, 2.4, 0.2, Y)
];
