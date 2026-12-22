/**
 * SPIKE-002 round 5 (throwaway): the steampunk office model's backdrop, a director's partners' desk.
 * The house stands on a tooled green-leather desk pad (a gilt fillet and Greek key round it) on a
 * dark mahogany desk, among the owner's things at real scale (so they read giant beside the model):
 * in front and to the right, low things only: a brass rule, a fountain pen, a smartphone, a pocket
 * watch on its chain, loose cogs, a tea ring; to the right a brass magnifying glass; behind the back
 * edges (x or z below -3.2, out of the main view) a bone-china teacup, an inkwell with a quill, a
 * rolled blueprint and a stack of leather books. Everything lies on the desk top at y = -0.3.
 * Perf: the desk and the pad fill most of the screen, so they are plain MeshStandard (no clearcoat,
 * no sheen).
 */
import {
	CylinderGeometry,
	type Material,
	MeshStandardMaterial,
	type Object3D,
	TorusGeometry
} from 'three';
import { at } from './house.ts';
import { block, brass, ceramic, gilt, group, lathe, leather, mesh, painted, slab } from './kit.ts';
import { planks, tiled } from './textures.ts';
import { cog } from './theme-office-sp-props.ts';
import { at3, noShadow, OFFICE } from './theme-office-sp-kit.ts';
import { blueprint, clearGlass, deskPad, oldBrass, steel, tech } from './theme-office-sp-tex.ts';

const PI = Math.PI;
/** The desk top. */
const Y = -0.3;

/** Lays a piece built in the xy plane flat on the desk (in a group, so `at` can still turn it). */
const flat = (o: Object3D): Object3D => group([o.rotateX(-PI / 2)]);

/** The desk itself: dark mahogany boards, satin, MeshStandard (it fills the screen). */
export const benchTop = (): Material => {
	const { map } = planks(47, 12, 22, 8);
	return new MeshStandardMaterial({ color: '#c08870', map: tiled(map, 30, 15), roughness: 0.55 });
};

/** A cylinder of radius `r` and length `l` lying along x, resting on y = 0. */
const lying = (r: number, l: number, m: Material, segs = 12): Object3D =>
	mesh(new CylinderGeometry(r, r, l, segs), m, [0, r, 0]).rotateZ(PI / 2);

/** A fountain pen `l` long lying along x: black lacquer barrel and cap, gilt bands and clip, a gold nib. */
const fountainPen = (l: number): Object3D => {
	const r = 0.09;
	const lac = painted('#121014', undefined, 0.15);
	return group([
		lying(r, l * 0.55, lac, 16),
		at3(lying(r * 1.05, l * 0.38, lac, 16), [-l * 0.45, 0, 0]),
		...[-0.27, -0.64].map((x) => at3(lying(r * 1.08, l * 0.03, gilt(), 16), [x * l, 0, 0])),
		block([l * 0.25, 0.02, 0.03], gilt(), [-l * 0.5, r * 2.05, 0], 0.008),
		mesh(new CylinderGeometry(0.01, r * 0.8, l * 0.12, 12), gilt(), [l * 0.33, r, 0]).rotateZ(
			-PI / 2
		)
	]);
};

/** A smartphone face up: black glass, a thin aluminium edge, the camera bump underneath. */
const phone = (): Object3D =>
	group([
		block([1.45, 0.07, 3.0], steel(), [0, 0, 0], 0.18),
		block([1.38, 0.008, 2.92], tech(), [0, 0.07, 0], 0.004)
	]);

/** A gilt pocket watch face up, its chain trailing in links. */
const watch = (): Object3D =>
	group([
		mesh(
			lathe(
				'ofbigwatch',
				[
					[0, 0],
					[0.5, 0],
					[0.55, 0.06],
					[0.5, 0.13],
					[0, 0.13]
				],
				28
			),
			gilt()
		),
		mesh(
			lathe(
				'ofbigwatchface',
				[
					[0, 0.131],
					[0.44, 0.131],
					[0, 0.132]
				],
				24
			),
			painted('#f4ecd6', undefined, 0.3)
		),
		...Array.from({ length: 9 }, (_, i) =>
			mesh(
				new TorusGeometry(0.07, 0.02, 4, 10),
				gilt(),
				[0.6 + i * 0.12, 0.02, Math.sin(i * 0.7) * 0.25],
				0,
				false
			).rotateX(i % 2 ? PI / 2 : 0)
		)
	]);

/** A brass magnifying glass lying flat: a rim, the lens, a turned ebony handle. */
const magnifier = (): Object3D =>
	group([
		mesh(new TorusGeometry(0.55, 0.06, 8, 36), brass(), [0, 0.06, 0], 0, false).rotateX(PI / 2),
		mesh(
			lathe(
				'oflens',
				[
					[0, 0.02],
					[0.52, 0.02],
					[0.52, 0.06],
					[0, 0.09]
				],
				28
			),
			clearGlass()
		),
		at3(lying(0.06, 0.25, oldBrass(), 12), [0.73, 0, 0]),
		at3(lying(0.08, 1.0, painted('#1a120e', undefined, 0.25), 12), [1.35, 0, 0])
	]);

/** A bone-china teacup on its saucer, gilt rims, tea in it. */
const teacup = (): Object3D =>
	group([
		mesh(
			lathe(
				'ofsaucer',
				[
					[0, 0],
					[0.5, 0],
					[0.95, 0.12],
					[0.9, 0.14],
					[0, 0.06]
				],
				28
			),
			ceramic('#f6f1e6')
		),
		mesh(
			lathe(
				'ofbigcup',
				[
					[0, 0.06],
					[0.32, 0.06],
					[0.66, 0.6],
					[0.62, 0.6],
					[0.3, 0.12],
					[0, 0.12]
				],
				28
			),
			ceramic('#f6f1e6')
		),
		mesh(new TorusGeometry(0.645, 0.02, 4, 32), gilt(), [0, 0.6, 0], 0, false).rotateX(PI / 2),
		mesh(
			lathe(
				'oftea',
				[
					[0, 0.5],
					[0.58, 0.5],
					[0, 0.501]
				],
				24
			),
			painted('#6a2e10', undefined, 0.1)
		),
		mesh(new TorusGeometry(0.2, 0.05, 8, 16, PI * 1.3), ceramic('#f6f1e6'), [0.7, 0.36, 0]).rotateZ(
			-PI * 0.65
		)
	]);

/** A cut-glass inkwell with a brass hinged lid and a quill standing in it. */
const inkwell = (): Object3D =>
	group([
		block([0.9, 0.7, 0.9], clearGlass(), [0, 0, 0], 0.08),
		block([0.7, 0.5, 0.7], painted('#0a0a1a', undefined, 0.1), [0, 0.05, 0], 0.06),
		mesh(
			lathe(
				'ofinklid',
				[
					[0, 0],
					[0.32, 0],
					[0.3, 0.12],
					[0.1, 0.2],
					[0, 0.22]
				],
				18
			),
			brass(),
			[0, 0.7, 0]
		),
		mesh(
			new CylinderGeometry(0.02, 0.05, 3.2, 8),
			painted('#efe6d0', undefined, 0.6),
			[0.3, 2.1, 0.1]
		).rotateZ(-0.25)
	]);

/** A stack of leather-bound books, gilt bands on the spines. */
const books = (): Object3D =>
	group(
		[OFFICE.oxblood, OFFICE.green, '#2a3450', OFFICE.cognac].map((c, i) =>
			group(
				[
					block([2.2, 0.32, 1.5], leather(c), [0, 0, 0], 0.05),
					block([2.1, 0.3, 1.46], painted('#efe4c8', undefined, 0.8), [0.06, 0.01, 0], 0.02),
					block([0.04, 0.03, 1.52], gilt(), [-1.09, 0.08, 0], 0.01),
					block([0.04, 0.03, 1.52], gilt(), [-1.09, 0.22, 0], 0.01)
				],
				[0, i * 0.33, 0],
				(i - 1.5) * 0.12
			)
		)
	);

/** A rolled blueprint lying along x, its end showing the blue. */
const rolledPrint = (): Object3D =>
	group([
		lying(0.32, 4.4, painted('#f2ecd8', undefined, 0.8), 20),
		block(
			[4.0, 0.004, 0.9],
			new MeshStandardMaterial({ map: blueprint(4), roughness: 0.8 }),
			[0.2, 0, 0.95],
			0.001
		)
	]);

/** The desk props, placed on the desk top round the model. */
export const bench = (): Object3D[] => [
	at(
		mesh(
			slab(9.6, 9.0, 0.03, 0.25, 0.01),
			new MeshStandardMaterial({ map: deskPad(), roughness: 0.62 }),
			[0, 0, 0],
			0,
			false
		),
		-0.5,
		-0.45,
		0.0,
		Y
	),
	// front and right: low things only
	at(block([4.2, 0.03, 0.32], brass(), [0, 0, 0], 0.006), 0.9, 3.95, -0.06, Y + 0.03),
	at(fountainPen(2.6), 3.75, 1.2, 1.25, Y + 0.03),
	at(phone(), -1.6, 4.1, 0.35, Y + 0.03),
	at(watch(), 2.5, 4.4, 0.4, Y + 0.03),
	at(flat(cog(0.35, 12, 0.08)), -0.2, 4.3, 0.3, Y + 0.07),
	at(flat(cog(0.22, 9, 0.08, oldBrass())), 0.45, 4.5, 0.8, Y + 0.07),
	at(magnifier(), 4.1, -1.3, 2.0, Y + 0.03),
	// behind the back edges: tall things allowed
	at(noShadow(teacup()), 2.4, -4.75, 0.4, Y),
	at(noShadow(inkwell()), -3.9, -4.4, 0.3, Y),
	at(noShadow(rolledPrint()), -1.3, -4.6, 0.03, Y),
	at(noShadow(books()), -4.65, -4.65, 0.2, Y),
	at(flat(cog(0.5, 14, 0.1, oldBrass())), -4.0, 2.4, 0.2, Y + 0.1)
];
