/**
 * SPIKE-002 round 4 (throwaway): the office theme's furniture, wall fittings and story props, as a
 * hand-made architectural model of a mid-century/Scandinavian office: white laminate and oak
 * desks, task chairs in coral, teal and mustard, a walnut executive desk and a cognac lounge chair,
 * a mint kitchenette with a cream fridge, an oak meeting table under an arc lamp, plants, and
 * thin black-framed windows with venetian blinds. Same kit and conventions as `victorian.ts`:
 * origin at the floor point under the piece, front toward +z; wall pieces have their back on z = 0.
 *
 * Prototype versus theme dressing (PBI-059): the story prototypes (`spill`, `lay`, `jitter`) come
 * from story.ts; coffee over documents, a toppled task chair, a jammed shredder, a broken award,
 * a smashed mug, a knocked-over plant and a spilt glass are this theme's dressing of them.
 */
import { type Group, LatheGeometry, type Material, type Object3D, Vector2 } from 'three';
import { limb } from './dolls.ts';
import { books, plant } from './furniture.ts';
import {
	arch,
	ball,
	block,
	ceramic,
	disc,
	fabric,
	gilt,
	glow,
	group,
	lathe,
	leaf,
	leafMat,
	leather,
	mesh,
	painted,
	plate,
	puffy,
	rbox,
	rod,
	slab,
	wood
} from './kit.ts';
import { lay, spill } from './story.ts';
import { corkArt, printArt, screen, steel, whiteboardArt } from './theme-office-tex.ts';
import { marble, rng } from './textures.ts';

type V3 = [number, number, number];
type P = [number, number][];
const TAU = Math.PI * 2;

/** The theme's woods and finishes. */
export const OFFICE = {
	oak: '#c99a62',
	walnut: '#5b3520',
	walnut2: '#714329',
	laminate: '#f2efe8',
	black: '#26282b',
	mint: '#7fb5a2',
	cream: '#efe2bf',
	coral: '#e0674a',
	teal: '#2f8a86',
	mustard: '#d9a23a',
	navy: '#2c3e66',
	cognac: '#9a4f24',
	paper: '#f4f1e8',
	rose: '#d98f86',
	avocado: '#6f7a2e',
	burnt: '#c8642a',
	brown: '#5a3420',
	red: '#c4352a',
	pink: '#ff4f9a',
	amber: '#ffa23a'
};

/** Sticky-note colours. */
export const STICKY = ['#f4e27a', '#f4a6b4', '#9fd0e8', '#b8e0a0', '#f7b267'];

/** Powder-coated black steel (desk frames, chair bases, window frames). */
export const black = (): Material => painted(OFFICE.black, undefined, 0.35);
/** Oiled oak. */
export const oak = (): Material => wood(OFFICE.oak, undefined, 0.5);
/** Lacquered walnut. */
export const walnut = (): Material => wood(OFFICE.walnut);
/** White laminate. */
export const laminate = (): Material => painted(OFFICE.laminate, undefined, 0.35);
/** Copier paper. */
export const paperM = (): Material => painted(OFFICE.paper, undefined, 0.85);

/** Scales a piece uniformly. */
export const sized = (o: Object3D, s: number): Object3D => {
	o.scale.setScalar(s);
	return o;
};

/** A rod between two points, for frames, arcs and lamp arms. */
export const strut = (a: V3, b: V3, r: number, m: Material): Object3D =>
	mesh(limb(a, b, r, r, 8), m);

// ---------------------------------------------------------------------------------------------
// Desk things
// ---------------------------------------------------------------------------------------------

/** A ceramic mug with a handle. */
export const mug = (color: string): Group =>
	group([
		mesh(
			lathe(
				'ofmug',
				[
					[0, 0],
					[0.02, 0],
					[0.022, 0.048],
					[0.019, 0.048],
					[0.017, 0.006],
					[0, 0.006]
				],
				12
			),
			ceramic(color)
		),
		mesh(
			lathe(
				'ofmughandle',
				Array.from({ length: 7 }, (_, i): [number, number] => [
					0.012 + Math.cos((i / 6) * TAU) * 0.0035,
					Math.sin((i / 6) * TAU) * 0.0035
				]),
				10
			),
			ceramic(color),
			[0.024, 0.026, 0]
		).rotateX(Math.PI / 2)
	]);

/** A flat-screen monitor on a stand, screen facing +z. */
export const monitor = (): Group =>
	group([
		mesh(slab(0.1, 0.07, 0.008, 0.02, 0.003), black()),
		block([0.02, 0.1, 0.012], steel(), [0, 0.006, -0.012], 0.004),
		block([0.24, 0.15, 0.014], black(), [0, 0.07, 0], 0.006),
		mesh(rbox(0.226, 0.136, 0.002, 0.001), screen(), [0, 0.145, 0.0075], 0, false)
	]);

/** An open laptop, lid leaning back by `lean`, screen toward +z. */
export const laptop = (lean = 0.3): Group =>
	group([
		block([0.2, 0.01, 0.14], steel(), [0, 0, 0], 0.004),
		block([0.17, 0.002, 0.07], black(), [0, 0.01, 0.012], 0.001),
		group(
			[
				block([0.2, 0.135, 0.008], steel(), [0, 0, 0], 0.004),
				mesh(rbox(0.184, 0.118, 0.002, 0.001), screen(), [0, 0.068, 0.0045], 0, false)
			],
			[0, 0.008, -0.066]
		).rotateX(-lean)
	]);

/** A few sheets of paper, fanned (seeded). */
export const papers = (seed: number, n = 3): Group => {
	const r = rng(seed);
	return group(
		Array.from({ length: n }, (_, i) =>
			mesh(
				rbox(0.075, 0.002, 0.1, 0.001),
				paperM(),
				[(r() - 0.5) * 0.04, 0.001 + i * 0.0015, (r() - 0.5) * 0.04],
				(r() - 0.5) * 0.6,
				false
			)
		)
	);
};

/** A small potted succulent for a desk. */
export const succulent = (seed: number, pot: string): Group => {
	const r = rng(seed);
	return group([
		mesh(
			lathe(
				'ofsucc',
				[
					[0, 0],
					[0.025, 0],
					[0.03, 0.045],
					[0, 0.045]
				],
				10
			),
			ceramic(pot)
		),
		...Array.from({ length: 7 }, (_, i) => {
			const lf = mesh(
				leaf(0.04 + r() * 0.02, 0.016, 0.1),
				leafMat('#5f9a6a'),
				[0, 0.045, 0],
				i * 2.4
			);
			lf.rotateZ(0.6 + r() * 0.4);
			return lf;
		})
	]);
};

/**
 * A white laminate desk with an oak edge on a black loop-leg frame, a monitor at the back; the
 * sitter is on +z. `seed` picks the clutter: a mug, papers, a succulent.
 */
export const desk = (w: number, d: number, seed: number): Group => {
	const r = rng(seed);
	const top = 0.35;
	const mugs = [OFFICE.coral, OFFICE.mustard, '#f3efe6', OFFICE.teal];
	return group([
		mesh(slab(w, d, 0.025, 0.012), laminate(), [0, top, 0]),
		block([w + 0.004, 0.008, 0.012], oak(), [0, top + 0.008, d / 2 - 0.004], 0.003),
		...[-1, 1].flatMap((s) => [
			block([0.02, top, 0.02], black(), [s * (w / 2 - 0.05), 0, d / 2 - 0.05], 0.005),
			block([0.02, top, 0.02], black(), [s * (w / 2 - 0.05), 0, -d / 2 + 0.05], 0.005),
			block([0.02, 0.014, d - 0.08], black(), [s * (w / 2 - 0.05), 0, 0], 0.005)
		]),
		block([w - 0.12, 0.14, 0.012], black(), [0, top - 0.16, -d / 2 + 0.06], 0.004),
		at3(monitor(), [0, top + 0.025, -d / 2 + 0.1]),
		at3(mug(mugs[Math.floor(r() * mugs.length)]), [w * 0.32, top + 0.025, 0.05], r() * TAU),
		...(r() < 0.6 ? [at3(papers(seed + 1), [-w * 0.22, top + 0.025, 0.06])] : []),
		...(r() < 0.5 ? [at3(succulent(seed + 2, '#e9e3d6'), [-w * 0.38, top + 0.025, -0.1])] : [])
	]);
};

/** Places a piece at a local point with a y turn (for building groups). */
export const at3 = (o: Object3D, p: V3, rotY = 0): Object3D => {
	o.position.set(...p);
	o.rotation.y = rotY;
	return o;
};

/** A swivel task chair in a coloured fabric on a black five-star base; front toward +z. */
export const taskChair = (color: string): Group => {
	const b = black();
	const f = fabric(color);
	return group([
		...Array.from({ length: 5 }, (_, i) => {
			const a = (i / 5) * TAU;
			return block(
				[0.022, 0.018, 0.15],
				b,
				[Math.sin(a) * 0.07, 0.016, Math.cos(a) * 0.07],
				0.006,
				a
			);
		}),
		...Array.from({ length: 5 }, (_, i) => {
			const a = (i / 5) * TAU;
			return mesh(ball(0.014, 6), b, [Math.sin(a) * 0.14, 0.014, Math.cos(a) * 0.14]);
		}),
		mesh(rod(0.014, 0.2), steel(), [0, 0.03, 0]),
		mesh(puffy(0.27, 0.05, 0.26, 0.025, 0.5), f, [0, 0.245, 0.01]),
		block([0.04, 0.2, 0.02], b, [0, 0.22, -0.135], 0.006),
		mesh(rbox(0.25, 0.22, 0.045, 0.03), f, [0, 0.46, -0.15]).rotateX(-0.12),
		...[-1, 1].flatMap((s) => [
			block([0.022, 0.1, 0.022], b, [s * 0.145, 0.25, -0.01], 0.006),
			block([0.035, 0.016, 0.15], b, [s * 0.145, 0.35, 0.0], 0.007)
		])
	]);
};

/** A desk lamp after the Anglepoise: weighted base, two arms, a coloured shade glowing below. Light at about (0.1, 0.22, 0.06). */
export const deskLamp = (color: string): Group => {
	const m = painted(color, undefined, 0.3);
	const j1: V3 = [0, 0.17, -0.05];
	const j2: V3 = [0.1, 0.25, 0.04];
	return group([
		mesh(
			lathe(
				'ofdlbase',
				[
					[0, 0],
					[0.045, 0],
					[0.045, 0.014],
					[0.02, 0.022],
					[0, 0.022]
				],
				14
			),
			m
		),
		strut([0, 0.02, 0], j1, 0.005, steel()),
		strut(j1, j2, 0.005, steel()),
		mesh(ball(0.01, 6), m, j1),
		group(
			[
				mesh(
					lathe(
						'ofdlshade',
						[
							[0.014, 0],
							[0.022, 0.012],
							[0.048, 0.06],
							[0.046, 0.062],
							[0.02, 0.014],
							[0.012, 0.002]
						],
						14
					),
					m
				),
				sized(
					mesh(disc(12), glow('#fff6e2', '#ffd9a0', 1.8), [0, 0.056, 0], 0, false).rotateX(
						Math.PI / 2
					),
					0.045
				)
			],
			j2
		).rotateX(Math.PI - 0.35)
	]);
};

// ---------------------------------------------------------------------------------------------
// Plants
// ---------------------------------------------------------------------------------------------

/** A fiddle-leaf fig: a tall slim trunk with big glossy leaves up it, in a white ceramic pot. */
export const fiddleLeaf = (seed: number, pot = '#ece6da'): Group => {
	const r = rng(seed);
	const greens = ['#3d6e3a', '#4c7f42', '#2f5f34'];
	return group([
		mesh(
			lathe(
				'offigpot',
				[
					[0, 0],
					[0.09, 0],
					[0.11, 0.2],
					[0.1, 0.2],
					[0, 0.19]
				],
				14
			),
			ceramic(pot)
		),
		mesh(rod(0.01, 0.55), wood('#6a4a30'), [0, 0.19, 0]),
		...Array.from({ length: 14 }, (_, i) => {
			const lf = mesh(
				leaf(0.13 + r() * 0.05, 0.065, 0.15),
				leafMat(greens[i % 3]),
				[0, 0.34 + (i / 14) * 0.42, 0],
				i * 2.4 + r() * 0.4
			);
			lf.rotateZ(0.25 + r() * 0.5);
			return lf;
		})
	]);
};

// ---------------------------------------------------------------------------------------------
// Open plan
// ---------------------------------------------------------------------------------------------

/** A low white storage credenza with an oak top and trailing plants on it, `w` long. */
export const credenza = (w: number, seed: number): Group => {
	const n = Math.round(w / 0.25);
	return group([
		block([w, 0.27, 0.3], laminate(), [0, 0.03, 0], 0.01),
		block([w - 0.04, 0.03, 0.26], black(), [0, 0, 0], 0.004),
		mesh(slab(w + 0.02, 0.32, 0.025, 0.01), oak(), [0, 0.3, 0]),
		...Array.from({ length: n }, (_, i) =>
			block(
				[w / n - 0.012, 0.24, 0.01],
				painted(i % 2 ? OFFICE.mustard : OFFICE.teal, undefined, 0.4),
				[-w / 2 + (i + 0.5) * (w / n), 0.045, 0.15],
				0.004
			)
		),
		at3(plant(seed, 0.5, '#e9e3d6'), [-w * 0.3, 0.325, 0]),
		at3(plant(seed + 1, 0.42, OFFICE.coral), [w * 0.25, 0.325, 0.02]),
		at3(books(-0.06, 0.12, 0.325, seed + 2, 0.12, ['#2c3e66', '#d9a23a', '#e0674a']), [0, 0, 0])
	]);
};

/** A cluster of hexagonal felt acoustic panels on a wall (back on z = 0). */
export const feltHexes = (colors: string[], seed: number): Group => {
	const r = rng(seed);
	const R = 0.075;
	const hex: P = Array.from({ length: 6 }, (_, i) => [
		Math.cos((i / 6) * TAU + Math.PI / 6) * R,
		Math.sin((i / 6) * TAU + Math.PI / 6) * R
	]);
	const cells: [number, number][] = [
		[0, 0],
		[1, 0],
		[2, 0],
		[0.5, 1],
		[1.5, 1],
		[-0.5, 1],
		[1, 2]
	];
	return group(
		cells.map(([c, row]) =>
			mesh(plate('ofhex', hex, 0.02), fabric(colors[Math.floor(r() * colors.length)]), [
				c * R * 1.75 - R * 1.75,
				R + row * R * 1.52,
				0.01
			])
		)
	);
};

// ---------------------------------------------------------------------------------------------
// Corner office
// ---------------------------------------------------------------------------------------------

/** A walnut executive desk: a drawer pedestal, tapered legs, a leather pad, a lamp, a nameplate and a photo. Visitor side +z. */
export const bossDesk = (lampColor: string): Group => {
	const w = 1.0;
	const d = 0.5;
	const top = 0.35;
	const w2 = wood(OFFICE.walnut2, undefined, 1.2);
	const taper = lathe(
		'oftaper',
		[
			[0, 0],
			[0.012, 0],
			[0.02, top],
			[0, top]
		],
		8
	);
	return group([
		mesh(slab(w + 0.02, d + 0.02, 0.03, 0.02), walnut(), [0, top, 0]),
		block([0.3, top, d - 0.04], walnut(), [-w / 2 + 0.17, 0, 0], 0.01),
		...[0, 1, 2].flatMap((i) => [
			block([0.26, 0.1, 0.012], w2, [-w / 2 + 0.17, 0.02 + i * 0.11, -d / 2 + 0.018], 0.004),
			block([0.08, 0.008, 0.01], gilt(), [-w / 2 + 0.17, 0.09 + i * 0.11, -d / 2 + 0.01], 0.002)
		]),
		block([w - 0.36, 0.2, 0.014], w2, [0.15, top - 0.22, d / 2 - 0.05], 0.004),
		...[-1, 1].map((s) => mesh(taper, walnut(), [w / 2 - 0.06, 0, s * (d / 2 - 0.06)])),
		block([0.42, 0.004, 0.26], leather('#2a2420'), [0.05, top + 0.03, -0.03], 0.001),
		at3(deskLamp(lampColor), [-0.35, top + 0.03, -0.12], 0.5),
		at3(laptop(0.25), [0.1, top + 0.034, -0.06]),
		block([0.14, 0.035, 0.03], gilt(), [0.3, top + 0.03, 0.17], 0.006),
		block([0.12, 0.022, 0.024], walnut(), [0.3, top + 0.03, 0.17], 0.006),
		group(
			[
				block([0.08, 0.1, 0.008], black(), [0, 0, 0], 0.003),
				block(
					[0.064, 0.084, 0.002],
					painted('#ffffff', printArt(91, ['#e0674a', '#2f8a86', '#d9a23a']), 0.4),
					[0, 0.008, 0.005],
					0.001
				)
			],
			[0.38, top + 0.03, -0.17],
			-0.4
		).rotateX(-0.15),
		at3(mug('#f3efe6'), [-0.18, top + 0.03, 0.12])
	]);
};

/** A lounge chair after the Eames: walnut shells with buttoned cognac leather cushions on a black star base; front +z. */
export const loungeChair = (color: string): Group => {
	const l = leather(color);
	const b = black();
	return group([
		...Array.from({ length: 4 }, (_, i) => {
			const a = (i / 4) * TAU + Math.PI / 4;
			return block([0.025, 0.02, 0.2], b, [Math.sin(a) * 0.09, 0.0, Math.cos(a) * 0.09], 0.006, a);
		}),
		mesh(rod(0.02, 0.1), b, [0, 0.02, 0]),
		block([0.4, 0.03, 0.38], walnut(), [0, 0.11, 0], 0.02),
		mesh(puffy(0.38, 0.07, 0.36, 0.03, 0.4), l, [0, 0.175, 0.01]),
		group(
			[
				block([0.4, 0.4, 0.03], walnut(), [0, 0, 0], 0.02),
				mesh(rbox(0.36, 0.36, 0.07, 0.03), l, [0, 0.2, 0.045])
			],
			[0, 0.15, -0.19]
		).rotateX(-0.28),
		...[-1, 1].flatMap((s) => [
			block([0.05, 0.05, 0.3], l, [s * 0.21, 0.24, -0.02], 0.02),
			block([0.02, 0.1, 0.02], b, [s * 0.21, 0.14, -0.02], 0.005)
		])
	]);
};

/** The lounge chair's ottoman. */
export const ottoman = (color: string): Group =>
	group([
		...Array.from({ length: 4 }, (_, i) => {
			const a = (i / 4) * TAU + Math.PI / 4;
			return block(
				[0.02, 0.016, 0.14],
				black(),
				[Math.sin(a) * 0.06, 0, Math.cos(a) * 0.06],
				0.005,
				a
			);
		}),
		mesh(rod(0.016, 0.07), black(), [0, 0.016, 0]),
		block([0.3, 0.025, 0.26], walnut(), [0, 0.08, 0], 0.015),
		mesh(puffy(0.28, 0.06, 0.24, 0.03, 0.4), leather(color), [0, 0.13, 0])
	]);

/** A gilt award cup on a black plinth. */
export const trophy = (): Group =>
	group([
		block([0.07, 0.04, 0.07], black(), [0, 0, 0], 0.005),
		mesh(
			lathe(
				'oftrophy',
				[
					[0, 0],
					[0.022, 0],
					[0.008, 0.018],
					[0.006, 0.05],
					[0.03, 0.068],
					[0.04, 0.11],
					[0.036, 0.112],
					[0, 0.08]
				],
				14
			),
			gilt(),
			[0, 0.04, 0]
		)
	]);

/** An open walnut bookshelf `w` wide (along x) and `h` high: books, an award, a plant, a vase. */
export const openShelf = (w: number, h: number, seed: number): Group => {
	const d = 0.26;
	const t = 0.025;
	const ys = [0.04, 0.3, 0.56, 0.82].filter((y) => y < h - 0.05);
	const colors = ['#2c3e66', '#d9a23a', '#e0674a', '#f1e8d6', '#2f8a86', '#4a3b36', '#9a4f24'];
	return group([
		...[-1, 1].map((s) => block([t, h, d], walnut(), [s * (w / 2 - t / 2), 0, 0], 0.006)),
		...ys.map((y) => block([w - 2 * t, t, d - 0.01], walnut(), [0, y, 0], 0.005)),
		block([w, t, d], walnut(), [0, h - t, 0], 0.006),
		books(-w / 2 + t, w * 0.15, ys[0] + t, seed, 0.2, colors),
		at3(trophy(), [w * 0.3, ys[0] + t, 0]),
		books(-w * 0.05, w / 2 - t, ys[1] + t, seed + 1, 0.19, colors),
		at3(plant(seed + 2, 0.45, OFFICE.cream), [-w * 0.28, ys[1] + t, 0]),
		books(-w / 2 + t, w * 0.05, ys[2] + t, seed + 3, 0.18, colors),
		at3(
			mesh(
				lathe(
					'ofvase',
					[
						[0, 0],
						[0.03, 0],
						[0.045, 0.06],
						[0.02, 0.14],
						[0.026, 0.16],
						[0, 0.155]
					],
					12
				),
				ceramic(OFFICE.coral)
			),
			[w * 0.28, ys[2] + t, 0]
		)
	]);
};

// ---------------------------------------------------------------------------------------------
// Break room
// ---------------------------------------------------------------------------------------------

/** An espresso machine with a ready light, a cup under the spout. */
export const coffeeMachine = (): Group =>
	group([
		block([0.12, 0.2, 0.14], painted('#2a2c2f', undefined, 0.3), [0, 0, 0], 0.014),
		block([0.1, 0.012, 0.07], steel(), [0, 0, 0.06], 0.003),
		block([0.06, 0.03, 0.045], steel(), [0, 0.12, 0.06], 0.006),
		mesh(ball(0.008, 6), glow('#ff9a4a', '#ff7a2a', 2.2), [0.035, 0.175, 0.071], 0, false),
		sized(at3(mug('#f3efe6'), [0, 0.012, 0.065]), 0.8),
		mesh(
			lathe(
				'ofhopper',
				[
					[0, 0],
					[0.03, 0],
					[0.04, 0.06],
					[0, 0.06]
				],
				12
			),
			ceramic('#4a2a18'),
			[0.0, 0.2, -0.02]
		)
	]);

/**
 * A kitchenette run `len` long (along x, back at -z): white carcass with mint doors and steel
 * bar handles, an oak worktop, a steel sink and tap at `sinkX`, an upper cupboard at `upX`, the
 * coffee machine at `coffeeX` and a kettle at `kettleX`.
 */
export const kitchenette = (
	len: number,
	sinkX: number,
	upX: number,
	coffeeX: number,
	kettleX: number
): Group => {
	const d = 0.3;
	const n = Math.round(len / 0.26);
	const dw = len / n;
	const mint = painted(OFFICE.mint, undefined, 0.35);
	return group([
		block([len, 0.3, d - 0.02], laminate(), [0, 0.03, -0.01], 0.01),
		block([len - 0.02, 0.03, d - 0.06], black(), [0, 0, -0.02], 0.004),
		...Array.from({ length: n }, (_, i) => {
			const x = -len / 2 + (i + 0.5) * dw;
			return group([
				block([dw - 0.012, 0.27, 0.012], mint, [x, 0.04, d / 2 - 0.012], 0.004),
				block([dw * 0.5, 0.008, 0.012], steel(), [x, 0.28, d / 2], 0.003)
			]);
		}),
		block([len + 0.02, 0.025, d + 0.01], oak(), [0, 0.33, -0.005], 0.004),
		block([0.24, 0.006, 0.17], steel(), [sinkX, 0.353, 0.0], 0.003),
		block([0.2, 0.004, 0.13], painted('#8a9096', undefined, 0.3), [sinkX, 0.358, 0.0], 0.002),
		mesh(rod(0.008, 0.12), steel(), [sinkX, 0.355, -0.11]),
		strut([sinkX, 0.475, -0.11], [sinkX, 0.475, -0.04], 0.007, steel()),
		group(
			[
				block([0.5, 0.26, 0.16], laminate(), [0, 0, 0], 0.008),
				...[-1, 1].map((s) => block([0.24, 0.25, 0.01], mint, [s * 0.125, 0.005, 0.08], 0.004)),
				...[-1, 1].map((s) => block([0.008, 0.08, 0.01], steel(), [s * 0.02, 0.02, 0.088], 0.003))
			],
			[upX, 0.62, -d / 2 + 0.08]
		),
		at3(coffeeMachine(), [coffeeX, 0.355, -0.04]),
		at3(
			mesh(
				lathe(
					'ofkettle',
					[
						[0, 0],
						[0.05, 0],
						[0.055, 0.03],
						[0.045, 0.1],
						[0.02, 0.12],
						[0, 0.12]
					],
					14
				),
				ceramic('#f3efe6')
			),
			[kettleX, 0.355, -0.04]
		),
		at3(mug(OFFICE.coral), [kettleX + 0.1, 0.355, 0.04]),
		at3(mug(OFFICE.mustard), [kettleX + 0.15, 0.355, -0.02], 1.2)
	]);
};

/** A retro cream fridge: rounded enamel, a split door, a chrome handle, a few magnets. */
export const fridge = (): Group => {
	const r = rng(55);
	return group([
		block([0.32, 0.62, 0.3], ceramic(OFFICE.cream), [0, 0, 0], 0.05),
		block([0.31, 0.006, 0.01], painted('#8a7a5a', undefined, 0.6), [0, 0.42, 0.15], 0.002),
		block([0.016, 0.14, 0.02], steel(), [0.12, 0.24, 0.16], 0.006),
		block([0.016, 0.08, 0.02], steel(), [0.12, 0.47, 0.16], 0.006),
		...Array.from({ length: 4 }, (_, i) =>
			block(
				[0.04, 0.05, 0.004],
				painted([OFFICE.coral, OFFICE.teal, OFFICE.paper, OFFICE.mustard][i], undefined, 0.5),
				[-0.08 + r() * 0.1, 0.2 + r() * 0.15, 0.151],
				0.002,
				0
			)
		)
	]);
};

/** A tulip table: a white flared pedestal under a round marble top. */
export const tulipTable = (rTop: number, h: number): Group =>
	group([
		mesh(
			lathe(
				'oftulip',
				[
					[0, 0],
					[0.14, 0],
					[0.13, 0.015],
					[0.05, 0.06],
					[0.03, 0.2],
					[0.06, h - 0.03],
					[0, h - 0.03]
				],
				16
			),
			ceramic('#f4f1ea')
		),
		mesh(
			lathe(
				`oftop${rTop}`,
				[
					[0, h - 0.03],
					[rTop, h - 0.03],
					[rTop, h],
					[0, h]
				],
				24
			),
			ceramic('#ffffff', marble('#f2eee6', '#8a8078', 5))
		)
	]);

/** A moulded shell chair in a colour on splayed oak dowel legs; front +z. */
export const shellChair = (color: string): Group => {
	const shell = painted(color, undefined, 0.3);
	return group([
		...[-1, 1].flatMap((sx) =>
			[-1, 1].map((sz) =>
				strut([sx * 0.11, 0, sz * 0.1], [sx * 0.07, 0.22, sz * 0.07], 0.009, oak())
			)
		),
		mesh(puffy(0.28, 0.035, 0.26, 0.03, 0.25), shell, [0, 0.24, 0.0]),
		mesh(arch(0.3, 0.2, 0.022), shell, [0, 0.24, -0.13]).rotateX(-0.2)
	]);
};

/** A water cooler: a white cabinet with two taps under a pale blue bottle. */
export const waterCooler = (): Group =>
	group([
		block([0.16, 0.3, 0.16], laminate(), [0, 0, 0], 0.01),
		block([0.1, 0.006, 0.05], black(), [0, 0.12, 0.08], 0.002),
		mesh(ball(0.008, 6), painted('#2a6ad0', undefined, 0.3), [-0.025, 0.2, 0.085]),
		mesh(ball(0.008, 6), painted('#d03a2a', undefined, 0.3), [0.025, 0.2, 0.085]),
		mesh(
			lathe(
				'ofbottle',
				[
					[0, 0],
					[0.025, 0],
					[0.025, 0.02],
					[0.07, 0.05],
					[0.07, 0.2],
					[0.06, 0.23],
					[0, 0.23]
				],
				16
			),
			ceramic('#9cc8e6'),
			[0, 0.3, 0]
		)
	]);

// ---------------------------------------------------------------------------------------------
// Meeting room
// ---------------------------------------------------------------------------------------------

/** A long oak meeting table `w` × `d` on black sled legs, a cable box in the middle. */
export const meetingTable = (w: number, d: number): Group =>
	group([
		mesh(slab(w, d, 0.028, 0.03), oak(), [0, 0.34, 0]),
		...[-1, 1].flatMap((s) => [
			block([0.022, 0.34, 0.022], black(), [s * (w / 2 - 0.12), 0, d / 2 - 0.08], 0.005),
			block([0.022, 0.34, 0.022], black(), [s * (w / 2 - 0.12), 0, -d / 2 + 0.08], 0.005),
			block([0.022, 0.014, d - 0.14], black(), [s * (w / 2 - 0.12), 0, 0], 0.005),
			block([0.022, 0.02, d - 0.14], black(), [s * (w / 2 - 0.12), 0.31, 0], 0.005)
		]),
		block([0.16, 0.01, 0.06], black(), [0, 0.368, 0], 0.003)
	]);

/**
 * An arc floor lamp: a marble block, a steel arc rising and reaching `reach` toward +z, a steel
 * dome glowing below. Light at about (0, `h` - 0.24, `reach`).
 */
export const arcLamp = (reach: number, h: number): Group => {
	const p0: V3 = [0, 0.08, 0];
	const p1: V3 = [0, h * 1.25, reach * 0.15];
	const p2: V3 = [0, h - 0.18, reach];
	const bez = (t: number): V3 =>
		[0, 1, 2].map((k) => (1 - t) ** 2 * p0[k] + 2 * (1 - t) * t * p1[k] + t * t * p2[k]) as V3;
	const pts = Array.from({ length: 9 }, (_, i) => bez(i / 8));
	return group([
		block([0.14, 0.08, 0.1], ceramic('#ffffff', marble('#f2eee6', '#8a8078', 9)), [0, 0, 0], 0.01),
		...pts.slice(1).map((p, i) => strut(pts[i], p, 0.007, steel())),
		mesh(
			lathe(
				'ofdome',
				Array.from({ length: 7 }, (_, i): [number, number] => [
					Math.sin((i / 6) * (Math.PI / 2)) * 0.12,
					Math.cos((i / 6) * (Math.PI / 2)) * 0.07
				]),
				18
			),
			steel(),
			[p2[0], p2[1] - 0.05, p2[2]]
		),
		sized(
			mesh(
				disc(16),
				glow('#fff4dc', '#ffd9a0', 1.6),
				[p2[0], p2[1] - 0.048, p2[2]],
				0,
				false
			).rotateX(Math.PI / 2),
			0.11
		)
	]);
};

/** A wall-hung whiteboard `w` × `h` with an aluminium frame and a marker tray. */
export const whiteboard = (w: number, h: number): Group =>
	group([
		block([w, h, 0.012], painted('#ffffff', whiteboardArt(), 0.2), [0, 0, 0.006], 0.003),
		block([w + 0.02, 0.016, 0.02], steel(), [0, h - 0.004, 0.01], 0.004),
		block([w + 0.02, 0.016, 0.02], steel(), [0, -0.012, 0.01], 0.004),
		...[-1, 1].map((s) =>
			block([0.016, h + 0.02, 0.02], steel(), [s * (w / 2 + 0.004), -0.01, 0.01], 0.004)
		),
		block([w * 0.5, 0.012, 0.05], steel(), [0, -0.03, 0.03], 0.004),
		...[0, 1].map((i) =>
			mesh(rbox(0.06, 0.012, 0.012, 0.005), painted(i ? '#d03a2a' : '#2a4ea0', undefined, 0.3), [
				-0.05 + i * 0.09,
				-0.012,
				0.035
			])
		)
	]);

/** A wall-mounted screen `w` × `h`, lit. */
export const wallScreen = (w: number, h: number): Group =>
	group([
		block([w, h, 0.025], black(), [0, 0, 0.0125], 0.006),
		mesh(rbox(w - 0.03, h - 0.03, 0.002, 0.001), screen(), [0, h / 2, 0.026], 0, false)
	]);

/** A picture frame in thin oak with an abstract print (back on z = 0, bottom centre at the origin). */
export const printFrame = (w: number, h: number, seed: number, colors: string[]): Group =>
	group([
		block([w, h, 0.02], oak(), [0, 0, 0.01], 0.004),
		block(
			[w - 0.03, h - 0.03, 0.004],
			painted('#ffffff', printArt(seed, colors), 0.5),
			[0, 0.015, 0.021],
			0.001
		)
	]);

/** A cork notice board in an oak frame. */
export const corkBoard = (w: number, h: number): Group =>
	group([
		block([w, h, 0.02], oak(), [0, 0, 0.01], 0.004),
		block([w - 0.03, h - 0.03, 0.004], fabric('#ffffff', corkArt()), [0, 0.015, 0.021], 0.001)
	]);

/**
 * A modern window for a `w` × `h` hole: daylight glass at z = 0 (mid-wall), a thin black frame
 * with one mullion, a white sill, and venetian blinds half down (room on +z, face at z = 0.05).
 */
export const modernWindow = (w: number, h: number, blinds = 0.4): Group => {
	const f = black();
	const b = 0.018;
	const face = 0.05;
	const slatM = painted('#f4f1ea', undefined, 0.4);
	const n = Math.round((h * blinds) / 0.022);
	return group([
		mesh(rbox(w, h, 0.01, 0.002), glow('#e4eef6', '#f4f8ff', 1.2), [0, h / 2, -0.02], 0, false),
		block([w, b, 0.04], f, [0, 0, 0], 0.004),
		block([w, b, 0.04], f, [0, h - b, 0], 0.004),
		block([b, h, 0.04], f, [-w / 2 + b / 2, 0, 0], 0.004),
		block([b, h, 0.04], f, [w / 2 - b / 2, 0, 0], 0.004),
		block([0.012, h, 0.03], f, [0, 0, 0], 0.003),
		block([w + 0.06, 0.02, 0.1], laminate(), [0, -0.02, 0.04], 0.005),
		block([w - 0.02, 0.02, 0.03], slatM, [0, h - 0.03, face - 0.01], 0.004),
		...Array.from({ length: n }, (_, i) =>
			mesh(
				rbox(w - 0.04, 0.003, 0.028, 0.001),
				slatM,
				[0, h - 0.04 - i * 0.022, face - 0.01],
				0,
				false
			).rotateX(0.5)
		),
		block([w - 0.03, 0.012, 0.03], slatM, [0, h - 0.05 - n * 0.022, face - 0.01], 0.004),
		...[-0.3, 0.3].map((s) =>
			mesh(
				rod(0.0015, n * 0.022 + 0.04),
				painted('#e9e4da'),
				[s * w, h - 0.06 - n * 0.022, face - 0.01],
				0,
				false
			)
		)
	]);
};

// ---------------------------------------------------------------------------------------------
// Story props
// ---------------------------------------------------------------------------------------------

/** A mug knocked over on a spread of documents, coffee run across them and onto the floor. */
export const coffeeOverDocuments = (seed: number): Group =>
	group([
		at3(papers(seed, 5), [0, 0, 0]),
		at3(papers(seed + 3, 3), [0.09, 0, 0.05], 0.7),
		at3(lay(mug(OFFICE.mustard), 0, Math.PI / 2 - 0.1, 0.8), [-0.05, 0.006, -0.03]),
		spill(0.09, seed, painted('#3a1e0e', undefined, 0.05), [0.03, 0.0065, 0.02]),
		spill(0.05, seed + 5, painted('#3a1e0e', undefined, 0.05), [0.11, 0.001, 0.1]),
		strut([-0.12, 0.004, 0.06], [-0.04, 0.004, 0.11], 0.0035, painted(OFFICE.navy, undefined, 0.3))
	]);

/** The award knocked off its plinth: the cup on its side, the plinth turned over, gilt chips. */
export const brokenAward = (seed: number): Group => {
	const r = rng(seed);
	const t = trophy();
	const cup = t.children[1];
	t.remove(cup);
	return group([
		lay(group([cup]), 0.2, Math.PI / 2 - 0.25, 0.9),
		at3(lay(block([0.07, 0.04, 0.07], black(), [0, 0, 0], 0.005), 0.3, 0.9), [0.12, 0, 0.06], 0.4),
		...Array.from({ length: 4 }, () =>
			mesh(
				rbox(0.012, 0.004, 0.009, 0.001),
				gilt(),
				[0.03 + r() * 0.12, 0.002, -0.04 + r() * 0.1],
				r() * TAU,
				false
			)
		)
	]);
};

/** A jammed shredder: a letter stuck half-fed in the slot, a red jam light, strips spilt round it. */
export const jammedShredder = (seed: number): Group => {
	const r = rng(seed);
	return group([
		block([0.18, 0.22, 0.12], painted('#3a3d42', undefined, 0.4), [0, 0, 0], 0.01),
		block([0.19, 0.05, 0.13], black(), [0, 0.22, 0], 0.008),
		block([0.13, 0.07, 0.002], paperM(), [0, 0.265, 0.004], 0.001, 0).rotateX(-0.15),
		...Array.from({ length: 6 }, (_, i) =>
			mesh(rbox(0.006, 0.035, 0.002, 0.0005), paperM(), [-0.06 + i * 0.022, 0.255, 0.008], 0, false)
		),
		mesh(ball(0.007, 6), glow('#ff4030', '#ff2a1a', 2.4), [0.07, 0.25, 0.066], 0, false),
		...Array.from({ length: 16 }, () =>
			mesh(
				rbox(0.006, 0.002, 0.08 + r() * 0.04, 0.0008),
				paperM(),
				[-0.12 + r() * 0.24, 0.001 + r() * 0.004, 0.08 + r() * 0.12],
				r() * TAU,
				false
			)
		)
	]);
};

/** A smashed mug: two halves, a few shards, coffee pooled round them. */
export const smashedMug = (seed: number): Group => {
	const r = rng(seed);
	const china = ceramic(OFFICE.teal);
	const profile = [
		[0.02, 0],
		[0.022, 0.048],
		[0.019, 0.048],
		[0.017, 0.006],
		[0, 0.006]
	].map(([x, y]) => new Vector2(x, y));
	const half = (start: number, len: number): Object3D =>
		mesh(new LatheGeometry(profile, 10, start, len), china);
	return group([
		spill(0.08, seed, painted('#3a1e0e', undefined, 0.05), [0, 0.001, 0]),
		lay(group([half(0, Math.PI * 1.1)]), 0.1, Math.PI / 2, 0.4),
		at3(lay(group([half(Math.PI * 1.2, Math.PI * 0.7)]), Math.PI / 2, 0.3, 1.8), [0.07, 0, -0.04]),
		...Array.from({ length: 5 }, () =>
			mesh(
				rbox(0.012, 0.003, 0.009, 0.001),
				china,
				[-0.05 + r() * 0.14, 0.002, -0.05 + r() * 0.1],
				r() * TAU,
				false
			)
		)
	]);
};

/** A potted plant knocked over: pot on its side, soil spilt, a couple of loose leaves. */
export const knockedPlant = (seed: number): Group => {
	const r = rng(seed);
	const soil = painted('#3b2618', undefined, 0.95);
	return group([
		lay(plant(seed, 0.55, OFFICE.coral), 0, Math.PI / 2 - 0.08, -0.5),
		spill(0.1, seed, soil, [0.08, 0.001, 0.06]),
		...Array.from({ length: 6 }, () =>
			mesh(
				ball(0.008 + r() * 0.008, 6),
				soil,
				[0.03 + r() * 0.16, 0.004, 0.0 + r() * 0.14],
				0,
				false
			)
		),
		...[0, 1].map((i) => {
			const lf = mesh(
				leaf(0.09, 0.03, 0.05),
				leafMat('#4f8a4a'),
				[0.18 + i * 0.05, 0.004, 0.1 - i * 0.08],
				r() * TAU,
				false
			);
			return lf;
		})
	]);
};

/** A tumbler knocked over on the table by an open laptop, water spread across the oak. */
export const spiltGlass = (seed: number): Group =>
	group([
		at3(laptop(0.35), [0, 0, 0], 0.35),
		lay(
			group([
				mesh(
					lathe(
						'oftumbler',
						[
							[0, 0],
							[0.022, 0],
							[0.026, 0.07],
							[0.023, 0.07],
							[0.019, 0.005],
							[0, 0.005]
						],
						14
					),
					ceramic('#cfe0e6')
				)
			]),
			0,
			Math.PI / 2,
			-0.6
		).translateX(0.16),
		spill(0.07, seed, ceramic('#b8d2dc'), [0.2, 0.0015, 0.05])
	]);
