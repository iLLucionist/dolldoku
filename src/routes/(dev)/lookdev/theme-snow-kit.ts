/**
 * SPIKE-002 round 4 (throwaway): the snow theme's furniture, fittings and story props, built from
 * the shared kit (kit.ts) like victorian.ts: a fieldstone hearth with a fire, stockings and
 * antlers, a decorated tree, a polar-bear rug, log furniture, bunks with patchwork quilts, a
 * wood-burning cookstove, a gingerbread house, skis, poles, coats on pegs, boots, a sled, a
 * woodpile, lodge windows with snow on the sills, and snowy firs for the table outside. Each
 * builder returns a group whose origin is the floor point under the piece, front facing +z (wall
 * pieces: back on z = 0). Story props follow story.ts: spilt cocoa, a smashed bauble, a present
 * torn open, a burst pillow, a caved-in gingerbread house, dropped cookies, a snapped ski pole, and
 * meltwater with boot prints.
 *
 * Prototype versus theme dressing (PBI-059): the spill, the fallen thing (`lay`) and the seeded
 * scatter are story.ts prototypes; cocoa, baubles, feathers, cookies and meltwater are this theme's
 * dressing.
 */
import { type Group, LatheGeometry, type Material, type Mesh, type Object3D, Vector2 } from 'three';
import { limb, type V3 } from './dolls.ts';
import { legs } from './furniture.ts';
import {
	ball,
	block,
	brass,
	ceramic,
	copper,
	curtain,
	ellipse,
	fabric,
	glass,
	glow,
	group,
	iron,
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
import { anchor } from './ambient.ts';
import { blob, lay, spill } from './story.ts';
import { quilt, rng, tiled } from './textures.ts';
import { endGrain, pointBlanket } from './theme-snow-tex.ts';
import { bar, ring } from './victorian.ts';

type P = [number, number][];
const TAU = Math.PI * 2;

/** Snow: cotton wool, matte with a soft sheen. */
export const snowMat = (): Material => fabric('#f3f6fa');
/** Bark for logs and log furniture. */
export const barkMat = (): Material => wood('#4e3220', undefined, 0.3);
/** Fresh fir: sisal bottle-brush green, soft. */
export const firMat = (shade = '#24503a'): Material => fabric(shade);

/** A mesh of a dolls.ts limb (a tapered rod from a to b), for antlers, poles and tines. */
const stick = (a: V3, b: V3, r1: number, r2: number, m: Material, segs = 6): Mesh =>
	mesh(limb(a, b, r1, r2, segs), m);

/** A ball of radius `r` at `at`. */
const knop = (r: number, m: Material, at: V3, segs = 8): Mesh => mesh(ball(r, segs), m, at);

/** An arch outline (for `plate`): flat bottom `w` wide, round head, `h` high. */
const archOutline = (w: number, h: number, n = 10): P => [
	[-w / 2, 0],
	[w / 2, 0],
	...Array.from({ length: n + 1 }, (_, i): [number, number] => {
		const a = (i / n) * Math.PI;
		return [Math.cos(a) * (w / 2), h - w / 2 + Math.sin(a) * (w / 2)];
	})
];

/** A five-pointed star outline (for `plate`), centered on the origin. */
const starOutline = (R: number, r: number): P =>
	Array.from({ length: 10 }, (_, i): [number, number] => {
		const a = Math.PI / 2 + (i / 10) * TAU;
		const k = i % 2 ? r : R;
		return [Math.cos(a) * k, Math.sin(a) * k];
	});

// ---------------------------------------------------------------------------------------------
// Small things
// ---------------------------------------------------------------------------------------------

/** A cocoa mug: glazed body, handle, cocoa and a marshmallow on top (origin under it). */
export const mug = (color: string): Group =>
	group([
		mesh(
			lathe('snowmug', [
				[0, 0],
				[0.022, 0],
				[0.024, 0.045],
				[0.021, 0.045],
				[0.02, 0.006],
				[0, 0.006]
			]),
			ceramic(color)
		),
		mesh(rod(0.0205, 0.038, 12), painted('#4a2410', undefined, 0.25), [0, 0.002, 0], 0, false),
		knop(0.008, painted('#f6f0e6', undefined, 0.9), [0.005, 0.041, 0.004], 6),
		ring(0.012, 0.004, ceramic(color), [0.028, 0.024, 0], 10).rotateX(Math.PI / 2)
	]);

/** A wrapped present: paper box, crossed ribbon and a bow. */
export const present = (w: number, h: number, d: number, paper: string, ribbon: string): Group => {
	const rm = painted(ribbon, undefined, 0.35);
	return group([
		block([w, h, d], painted(paper, undefined, 0.45), [0, 0, 0], 0.004),
		block([w + 0.004, h + 0.003, 0.014], rm, [0, 0, 0], 0.002),
		block([0.014, h + 0.003, d + 0.004], rm, [0, 0, 0], 0.002),
		...[-1, 1].map((s) => {
			const b = knop(0.014, rm, [s * 0.012, h + 0.008, 0], 6);
			b.scale.set(1.2, 0.6, 0.8);
			return b;
		})
	]);
};

/** A hurricane lantern: tin foot, glowing glass globe, wire guards, cap and bail. Light at y ≈ 0.1. */
export const lantern = (): Group => {
	const tin = painted('#b8322a', undefined, 0.4);
	return group([
		mesh(
			lathe('lanternfoot', [
				[0, 0],
				[0.05, 0],
				[0.05, 0.03],
				[0.03, 0.04],
				[0, 0.04]
			]),
			tin
		),
		mesh(
			lathe('lanternglobe', [
				[0.022, 0.04],
				[0.04, 0.07],
				[0.042, 0.1],
				[0.03, 0.14],
				[0.02, 0.15]
			]),
			glow('#fff1c8', '#ffb050', 2.2),
			[0, 0, 0],
			0,
			false
		),
		...[-1, 1].map((s) => bar(0.003, 0.12, iron(), [s * 0.045, 0.1, 0], 'y', 4)),
		mesh(
			lathe('lanterncap', [
				[0, 0.15],
				[0.045, 0.15],
				[0.03, 0.18],
				[0, 0.19]
			]),
			tin
		),
		ring(0.04, 0.003, iron(), [0, 0.19, 0], 12).rotateX(Math.PI / 2),
		// a wick flame inside the globe and its light wavering around the foot (ambient layer)
		anchor(
			'flame',
			{ label: 'Lanterns', width: 0.016, height: 0.04, speed: 0.7, nudge: 0.045 },
			[0, 0.07, 0]
		),
		anchor(
			'glow',
			{ label: 'Lanterns', radius: 0.12, color: '#ffb050', strength: 0.2, lift: 0.002 },
			[0, 0, 0]
		)
	]);
};

// ---------------------------------------------------------------------------------------------
// Great hall
// ---------------------------------------------------------------------------------------------

/** One antler: a beam curving up and out with three tines (`s` = side). */
const antler = (s: number, m: Material): Mesh[] => {
	const p0: V3 = [s * 0.03, 0, 0.02];
	const p1: V3 = [s * 0.12, 0.08, 0.05];
	const p2: V3 = [s * 0.17, 0.2, 0.04];
	const p3: V3 = [s * 0.14, 0.3, 0.02];
	return [
		stick(p0, p1, 0.013, 0.011, m),
		stick(p1, p2, 0.011, 0.009, m),
		stick(p2, p3, 0.009, 0.005, m),
		stick(p1, [s * 0.09, 0.16, 0.08], 0.008, 0.004, m),
		stick([s * 0.155, 0.17, 0.045], [s * 0.1, 0.26, 0.06], 0.007, 0.003, m),
		stick(p2, [s * 0.23, 0.26, 0.05], 0.007, 0.003, m)
	];
};

/** A sock-shaped stocking with a white cuff, hanging from y = 0 down (back on z = 0). */
const stocking = (color: string): Group => {
	const m = fabric(color);
	return group([
		block([0.06, 0.13, 0.03], m, [0, -0.15, 0.015], 0.012),
		block([0.09, 0.045, 0.03], m, [0.018, -0.16, 0.015], 0.015),
		block([0.07, 0.035, 0.036], fabric('#f6f2ea'), [0, -0.035, 0.016], 0.012)
	]);
};

/** A swag of fir along x with red berries (mantels, door heads), `len` long, `sag` deep. */
export const garland = (len: number, sag: number, seed: number): Group => {
	const r = rng(seed);
	const n = Math.round(len / 0.04);
	return group(
		Array.from({ length: n + 1 }, (_, i) => {
			const t = i / n;
			const x = -len / 2 + t * len;
			const y = -sag * Math.sin(t * Math.PI);
			const o: Object3D[] = [knop(0.026 + r() * 0.008, firMat('#2a5a3e'), [x, y, 0.02], 6)];
			if (r() < 0.45) o.push(knop(0.008, ceramic('#c4201c'), [x + 0.01, y - 0.015, 0.045], 6));
			return group(o);
		})
	);
};

/**
 * The great hall's fieldstone hearth: a chimney breast to the ceiling, an arched firebox with a log
 * fire on a hearthstone, a thick beam mantel with a fir garland and candles, three stockings, and a
 * set of antlers on a plaque. Back on z = -0.13 (its depth); the fire sits at about (0, 0.15, 0.3).
 */
export const stoneHearth = (stone: Material): Group => {
	const beam = wood('#5a3a20', undefined, 0.4);
	const dark = painted('#120a06', undefined, 0.95);
	const bone = painted('#e8dcc0', undefined, 0.5);
	return group([
		block([0.9, 1.45, 0.26], stone, [0, 0, 0], 0.02),
		block([1.04, 0.62, 0.36], stone, [0, 0, 0.03], 0.02),
		mesh(plate('snowfirebox', archOutline(0.5, 0.42), 0.02), dark, [0, 0.07, 0.215]),
		// the hearthstone, andirons, crossed logs, embers and flames
		mesh(slab(1.2, 0.32, 0.06, 0.02), painted('#6a645c', undefined, 0.7), [0, 0, 0.36]),
		...[-1, 1].map((s) => block([0.02, 0.07, 0.14], iron(), [s * 0.16, 0.06, 0.3], 0.004)),
		...[-0.25, 0.25].map((a, i) => {
			const l = bar(0.03, 0.34, barkMat(), [0, 0.1 + i * 0.03, 0.3], 'x', 8);
			l.rotation.y = a;
			return l;
		}),
		...[
			[-0.08, 0.09, 0.27],
			[0.0, 0.1, 0.31],
			[0.07, 0.09, 0.26]
		].map((p) => knop(0.03, glow('#5a1a0a', '#ff5a1a', 2.4), p as V3, 6)),
		...[-0.06, 0.0, 0.07].map((x, i) =>
			mesh(
				lathe('snowflame', [
					[0, 0],
					[0.04, 0.03],
					[0.022, 0.11],
					[0, 0.17]
				]),
				glow('#ffb35c', '#ff8a2a', 3.2),
				[x, 0.11, 0.29],
				i,
				false
			)
		),
		// the beam mantel, garland and two candles
		block([1.16, 0.08, 0.17], beam, [0, 0.62, 0.17], 0.012),
		group([garland(1.1, 0.04, 5)], [0, 0.71, 0.18]),
		...[-0.4, 0.4].flatMap((x) => [
			mesh(rod(0.014, 0.09, 8), painted('#f6f0e2', undefined, 0.6), [x, 0.7, 0.14]),
			knop(0.01, glow('#ffe0a0', '#ffb050', 3), [x, 0.8, 0.14], 6)
		]),
		...['#b8322a', '#f2ede2', '#2f6a3a'].map((c, i) =>
			group([stocking(c)], [-0.3 + i * 0.3, 0.63, 0.255], (i - 1) * 0.06)
		),
		// antlers on a shield-shaped plaque
		mesh(plate('snowplaque', ellipse(0.07, 0.09, 0, 16), 0.025), beam, [0, 1.02, 0.14]),
		group([...antler(-1, bone), ...antler(1, bone)], [0, 1.05, 0.14])
	]);
};

/** A decorated tree, about `h` tall: a red bucket, four tiers of fir, baubles, warm lights and a star. */
export const christmasTree = (h: number, seed: number): Group => {
	const r = rng(seed);
	const tiers = 4;
	const parts: Object3D[] = [
		mesh(
			lathe('snowbucket', [
				[0, 0],
				[0.1, 0],
				[0.12, 0.14],
				[0, 0.14]
			]),
			painted('#9a2a22', undefined, 0.4)
		),
		ring(0.115, 0.006, brass(), [0, 0.1, 0], 16),
		mesh(rod(0.025, 0.25, 8), barkMat(), [0, 0.12, 0])
	];
	const baubles = ['#c4201c', '#d4a74e', '#2e6aa8', '#c4201c', '#e8e4dc'];
	for (let i = 0; i < tiers; i++) {
		const t0 = i / tiers;
		const rb = 0.36 * (1 - t0 * 0.72);
		const y0 = 0.2 + t0 * (h - 0.35);
		const th = (h - 0.2) * 0.42;
		parts.push(
			mesh(
				lathe(`snowtier${i}${h}`, [
					[0, y0],
					[rb, y0 + 0.02],
					[rb * 0.55, y0 + th * 0.45],
					[0, y0 + th]
				]),
				firMat(),
				[0, 0, 0]
			)
		);
		const n = 6 - i;
		for (let k = 0; k < n; k++) {
			const a = (k / n) * TAU + r() * 0.6 + i;
			const tt = 0.15 + r() * 0.3;
			const rr = rb * (1 - tt * 0.9) + 0.012;
			const y = y0 + 0.02 + tt * th * 0.45;
			parts.push(
				knop(
					0.022,
					ceramic(baubles[Math.floor(r() * baubles.length)]),
					[Math.cos(a) * rr, y - 0.02, Math.sin(a) * rr],
					8
				),
				knop(
					0.009,
					glow('#fff0c0', '#ffc860', 2.6),
					[Math.cos(a + 0.5) * rr, y + 0.02, Math.sin(a + 0.5) * rr],
					6
				)
			);
		}
	}
	parts.push(
		mesh(plate('snowstar', starOutline(0.06, 0.026), 0.016), glow('#ffe9a0', '#ffc840', 2.2), [
			0,
			h + 0.02,
			0
		])
	);
	return group(parts);
};

/** A polar-bear rug: a lobed pelt (four paws, tail) with a head, ears and a black nose; head toward +z. */
export const bearRug = (seed: number): Group => {
	const r = rng(seed);
	const pelt: P = Array.from({ length: 40 }, (_, i): [number, number] => {
		const a = (i / 40) * TAU;
		// four paw lobes at the diagonals, a little ragged
		const paws = Math.max(0, Math.cos(2 * (a - Math.PI / 4))) ** 6 * 0.45;
		const k = 1 + paws + (r() - 0.5) * 0.06;
		return [Math.cos(a) * 0.3 * k, Math.sin(a) * 0.2 * k];
	});
	const fur = fabric('#f1ebdd');
	const o = mesh(plate(`snowpelt${seed}`, pelt, 0.014), fur, [0, 0.007, 0], 0, false);
	o.rotation.x = -Math.PI / 2;
	o.rotation.z = Math.PI / 2;
	const head = knop(0.07, fur, [0, 0.04, 0.27], 10);
	head.scale.set(1, 0.6, 1.1);
	return group([
		o,
		head,
		knop(0.035, fur, [0, 0.035, 0.34], 8),
		knop(0.012, painted('#141010', undefined, 0.2), [0, 0.045, 0.37], 6),
		...[-1, 1].map((s) => knop(0.02, fur, [s * 0.05, 0.07, 0.24], 6))
	]);
};

/** A log basket with split logs (by the hearth). */
export const logBasket = (seed: number): Group => {
	const r = rng(seed);
	const wicker = painted('#8a6a3a', undefined, 0.8);
	return group([
		mesh(
			lathe('snowbasket', [
				[0, 0],
				[0.16, 0],
				[0.18, 0.16],
				[0.17, 0.16],
				[0.15, 0.01],
				[0, 0.01]
			]),
			wicker
		),
		...Array.from({ length: 5 }, (_, i) => {
			const l = bar(
				0.028,
				0.3,
				barkMat(),
				[(r() - 0.5) * 0.14, 0.12 + (i % 2) * 0.04, (r() - 0.5) * 0.12],
				'x',
				7
			);
			l.rotation.y = (r() - 0.5) * 0.8;
			return l;
		})
	]);
};

/** A tree-trunk side table: bark sides, a sanded end-grain top. */
export const stumpTable = (): Group => {
	const top = painted('#ffffff', endGrain(), 0.5);
	return group([
		mesh(rod(0.14, 0.26, 12), barkMat()),
		mesh(slab(0.29, 0.29, 0.02, 0.145, 0.004), top, [0, 0.26, 0])
	]);
};

/** Story: a cocoa mug knocked over, cocoa run out across the rug, a marshmallow rolled away. */
export const spiltCocoa = (seed: number, color = '#f2ede2'): Group =>
	group([
		lay(mug(color), 0, Math.PI / 2 - 0.12, 0.8),
		spill(0.08, seed, painted('#4a2410', undefined, 0.08), [-0.08, 0.002, 0.03]),
		knop(0.009, painted('#f6f0e6', undefined, 0.9), [-0.16, 0.009, 0.07], 6)
	]);

/** Story: a glass bauble dropped and smashed: two curved halves, shards, the brass cap and hook. */
export const smashedBauble = (seed: number, color = '#c4201c'): Group => {
	const r = rng(seed);
	const m = ceramic(color);
	const shell = [0, 1, 2, 3, 4, 5, 6].map((i) => {
		const a = (i / 6) * Math.PI;
		return new Vector2(Math.sin(a) * 0.026 + 0.0005, -Math.cos(a) * 0.026);
	});
	const half = (start: number, len: number): Mesh =>
		mesh(new LatheGeometry(shell, 10, start, len), m);
	return group([
		group([lay(half(0, Math.PI * 1.1), 0.3, Math.PI / 2, 0.4)], [0, 0, 0]),
		group([lay(half(Math.PI * 1.2, Math.PI * 0.7), Math.PI / 2, 0.3, 1.9)], [0.06, 0, -0.04]),
		...Array.from({ length: 6 }, () =>
			mesh(
				rbox(0.012, 0.002, 0.008, 0.001),
				m,
				[(r() - 0.5) * 0.14, 0.001, (r() - 0.5) * 0.1],
				r() * TAU,
				false
			)
		),
		mesh(rod(0.008, 0.01, 8), brass(), [-0.05, 0, 0.04]).rotateZ(Math.PI / 2)
	]);
};

/** Story: a present torn open: the box with its lid flung off, ribbon loose, shreds of paper, empty. */
export const tornPresent = (seed: number): Group => {
	const r = rng(seed);
	const paper = painted('#2f6a3a', undefined, 0.45);
	const inside = painted('#e9dcc0', undefined, 0.8);
	return group([
		block([0.16, 0.1, 0.12], paper, [0, 0, 0], 0.004),
		block([0.145, 0.004, 0.105], inside, [0, 0.097, 0], 0.001),
		group(
			[
				block([0.17, 0.03, 0.13], paper, [0, 0, 0], 0.004),
				block([0.172, 0.032, 0.014], painted('#c9a24a'), [0, 0, 0], 0.002)
			],
			[0.2, 0, 0.08],
			0.7
		),
		...Array.from({ length: 6 }, () =>
			mesh(
				rbox(0.03 + r() * 0.03, 0.002, 0.02 + r() * 0.02, 0.001),
				paper,
				[(r() - 0.3) * 0.3, 0.001, 0.08 + r() * 0.12],
				r() * TAU,
				false
			)
		),
		...Array.from({ length: 3 }, (_, i) =>
			mesh(
				rbox(0.12, 0.002, 0.012, 0.001),
				painted('#c9a24a'),
				[-0.08 + i * 0.05, 0.001, 0.13 + i * 0.03],
				0.6 + i,
				false
			)
		)
	]);
};

// ---------------------------------------------------------------------------------------------
// Bunkroom
// ---------------------------------------------------------------------------------------------

/** A patchwork quilt material in a palette. */
export const patchwork = (colors: string[]): Material =>
	fabric('#ffffff', tiled(quilt(colors), 1, 1));

/** A mattress with a quilt, a pillow and the quilt's fold, `len` along x, `d` deep, top at y. */
const bunkBedding = (len: number, d: number, y: number, q: Material): Object3D[] => [
	mesh(puffy(len - 0.04, 0.07, d - 0.04, 0.02, 0.3), fabric('#efe8da'), [0, y, 0]),
	mesh(puffy(len * 0.72, 0.03, d - 0.02, 0.012, 0.4), q, [len * 0.13, y + 0.045, 0]),
	mesh(puffy(0.16, 0.05, d - 0.12, 0.02, 0.6), fabric('#f6f2ea'), [-len / 2 + 0.12, y + 0.06, 0])
];

/** A two-tier log bunk bed `len` long (along x), patchwork quilts, a ladder at the +x end. */
export const bunkBed = (len: number, quilts: [Material, Material]): Group => {
	const d = 0.46;
	const pine = wood('#a87a48', undefined, 0.4);
	const posts = [-1, 1].flatMap((sx) =>
		[-1, 1].map((sz) =>
			mesh(rod(0.03, 0.98, 10), pine, [sx * (len / 2 - 0.03), 0, sz * (d / 2 - 0.03)])
		)
	);
	const rails = [0.12, 0.56].flatMap((y) => [
		bar(0.022, len, pine, [0, y, d / 2 - 0.03], 'x', 8),
		bar(0.022, len, pine, [0, y, -d / 2 + 0.03], 'x', 8),
		block([len - 0.06, 0.03, d - 0.06], pine, [0, y - 0.03, 0], 0.006)
	]);
	return group([
		...posts,
		...rails,
		bar(0.02, len, pine, [0, 0.85, -d / 2 + 0.03], 'x', 8),
		bar(0.02, len, pine, [0, 0.78, d / 2 - 0.03], 'x', 8),
		...bunkBedding(len, d, 0.13, quilts[0]),
		...bunkBedding(len, d, 0.57, quilts[1]),
		// the ladder
		...[-1, 1].map((s) =>
			bar(0.012, 0.7, pine, [len / 2 - 0.12 + s * 0.08, 0.35, d / 2 + 0.03], 'y', 6)
		),
		...[0.2, 0.35, 0.5].map((y) => bar(0.01, 0.16, pine, [len / 2 - 0.12, y, d / 2 + 0.03], 'x', 6))
	]);
};

/** A low single log cot along z (head at -z), patchwork quilt, a folded wool blanket at its foot. */
export const cot = (len: number, q: Material): Group => {
	const w = 0.42;
	const pine = wood('#9a6a3a', undefined, 0.4);
	const blanket = fabric('#ffffff', pointBlanket());
	return group([
		...[-1, 1].flatMap((sz) =>
			[-1, 1].map((sx) =>
				mesh(rod(0.03, sz < 0 ? 0.4 : 0.26, 10), pine, [
					sx * (w / 2 - 0.03),
					0,
					sz * (len / 2 - 0.03)
				])
			)
		),
		block([w - 0.04, 0.04, len - 0.04], pine, [0, 0.1, 0], 0.008),
		block([w - 0.06, 0.16, 0.03], pine, [0, 0.2, -len / 2 + 0.03], 0.008),
		mesh(puffy(w - 0.06, 0.07, len - 0.08, 0.02, 0.3), fabric('#efe8da'), [0, 0.15, 0]),
		mesh(puffy(w - 0.04, 0.03, len * 0.7, 0.012, 0.4), q, [0, 0.2, len * 0.12]),
		mesh(puffy(w - 0.12, 0.05, 0.14, 0.02, 0.6), fabric('#f6f2ea'), [0, 0.21, -len / 2 + 0.12]),
		block([w - 0.08, 0.05, 0.16], blanket, [0, 0.22, len / 2 - 0.12], 0.012)
	]);
};

/** A steamer trunk: domed lid, iron straps, a brass lock, a folded point blanket on top. */
export const trunk = (): Group => {
	const body = painted('#3a5a7a', undefined, 0.5);
	const w = 0.44;
	const d = 0.26;
	return group([
		block([w, 0.2, d], body, [0, 0, 0], 0.01),
		bar(d / 2, w, body, [0, 0.2, 0], 'x', 12),
		...[-0.14, 0.14].map((x) => block([0.03, 0.2, d + 0.01], iron(), [x, 0, 0], 0.004)),
		block([0.04, 0.05, 0.01], brass(), [0, 0.14, d / 2 + 0.004], 0.004),
		block([0.3, 0.06, 0.2], fabric('#ffffff', pointBlanket()), [0.02, 0.27, 0], 0.015)
	]);
};

/** A plank crate on end (bedside table). */
export const crate = (): Group => {
	const pine = wood('#b88a54', undefined, 0.3);
	return group([
		block([0.26, 0.28, 0.24], pine, [0, 0, 0], 0.006),
		...[0.07, 0.15, 0.23].map((y) =>
			block([0.27, 0.012, 0.25], wood('#9a7040', undefined, 0.3), [0, y, 0], 0.003)
		)
	]);
};

/** A three-legged milking stool. */
export const milkStool = (): Group => {
	const m = wood('#8a5a30', undefined, 0.4);
	return group([
		mesh(slab(0.2, 0.2, 0.03, 0.1, 0.006), m, [0, 0.18, 0]),
		...[0, 1, 2].map((i) => {
			const a = (i / 3) * TAU;
			return stick(
				[Math.cos(a) * 0.06, 0.19, Math.sin(a) * 0.06],
				[Math.cos(a) * 0.1, 0, Math.sin(a) * 0.1],
				0.012,
				0.01,
				m
			);
		})
	]);
};

/** Story: a pillow burst at the seam, feathers scattered across the floor (seeded). */
export const burstPillow = (seed: number): Group => {
	const r = rng(seed);
	const feather = leafMat('#f6f2ea');
	return group([
		group([mesh(puffy(0.2, 0.05, 0.13, 0.02, 0.6), fabric('#f6f2ea'), [0, 0, 0])], [0, 0, 0], 0.5),
		...Array.from({ length: 22 }, () => {
			const a = r() * TAU;
			const d = 0.08 + r() * 0.3;
			const f = mesh(
				leaf(0.03, 0.009, 0.4),
				feather,
				[Math.cos(a) * d, 0.004 + r() * 0.01, Math.sin(a) * d],
				r() * TAU,
				false
			);
			f.rotation.z = (r() - 0.5) * 0.6;
			return f;
		})
	]);
};

// ---------------------------------------------------------------------------------------------
// Kitchen
// ---------------------------------------------------------------------------------------------

/**
 * A black wood-burning cookstove on cabriole feet: oven door, a firebox door glowing through its
 * grille, a nickel rail, a hob with a copper kettle and a pot of glühwein, a warming shelf with pans,
 * and a stovepipe up the wall. Ambient: the wine steams, the kettle puffs now and then, the firebox
 * light flickers on the grille and the floor. Front +z; light at about (0.12, 0.2, 0.2).
 */
export const cookstove = (): Group => {
	const im = iron();
	const nickel = glass('#c9ccd0');
	const w = 0.56;
	const d = 0.36;
	return group([
		...[-1, 1].flatMap((sx) =>
			[-1, 1].map((sz) =>
				block([0.04, 0.07, 0.04], im, [sx * (w / 2 - 0.04), 0, sz * (d / 2 - 0.04)], 0.01)
			)
		),
		block([w, 0.34, d], im, [0, 0.06, 0], 0.015),
		block([w + 0.04, 0.025, d + 0.03], im, [0, 0.4, 0], 0.006),
		block([0.24, 0.22, 0.012], im, [-0.13, 0.1, d / 2], 0.006),
		block([0.18, 0.14, 0.012], glow('#4a1a08', '#ff6a1a', 1.8), [0.13, 0.15, d / 2 + 0.002], 0.004),
		...[-0.04, 0, 0.04].map((x) => bar(0.005, 0.13, im, [0.13 + x, 0.22, d / 2 + 0.012], 'y', 4)),
		bar(0.007, w + 0.04, nickel, [0, 0.36, d / 2 + 0.04], 'x', 8),
		...[-1, 1].map((s) =>
			block([0.01, 0.01, 0.04], nickel, [s * (w / 2 + 0.01), 0.355, d / 2 + 0.02], 0.003)
		),
		...[-0.13, 0.13].map((x) => ring(0.06, 0.008, im, [x, 0.43, 0.02], 14)),
		mesh(
			lathe('snowkettle', [
				[0, 0],
				[0.06, 0],
				[0.07, 0.04],
				[0.06, 0.08],
				[0.025, 0.1],
				[0, 0.11]
			]),
			copper(),
			[-0.13, 0.425, 0.02]
		),
		ring(0.04, 0.006, brass(), [-0.13, 0.55, 0.02], 12).rotateX(Math.PI / 2),
		// a pot of glühwein on the other hob: oxblood enamel, dark wine, orange slices, a ladle
		mesh(
			lathe('snowpot', [
				[0, 0],
				[0.048, 0],
				[0.052, 0.012],
				[0.052, 0.06],
				[0.056, 0.066],
				[0.05, 0.066],
				[0.047, 0.012],
				[0, 0.012]
			]),
			ceramic('#7a1418'),
			[0.13, 0.425, 0.02]
		),
		mesh(rod(0.048, 0.004, 16), painted('#3a0610', undefined, 0.12), [0.13, 0.477, 0.02], 0, false),
		mesh(rod(0.013, 0.003, 10), ceramic('#f08a1a'), [0.11, 0.479, 0.028], 0, false),
		bar(0.004, 0.05, wood('#7a4020', undefined, 0.3), [0.145, 0.482, 0.0], 'x', 6),
		...[-1, 1].map((s) => knop(0.009, iron(), [0.13 + s * 0.058, 0.475, 0.02], 6)),
		stick([0.14, 0.47, 0.03], [0.17, 0.56, 0.09], 0.004, 0.004, iron(), 4),
		// steam curling off the wine, now and then a puff from the kettle (ambient layer)
		anchor(
			'steam',
			{
				label: 'Glühwein',
				count: 12,
				life: 2.6,
				rise: 0.3,
				spread: 0.03,
				drift: 0.04,
				size: [0.035, 0.095],
				color: '#f4efe8',
				opacity: 0.45
			},
			[0.13, 0.485, 0.02]
		),
		anchor(
			'steam',
			{
				label: 'Cookstove',
				count: 6,
				life: 1.6,
				rise: 0.18,
				spread: 0.012,
				drift: 0.03,
				size: [0.02, 0.06],
				color: '#f6f3ee',
				opacity: 0.35,
				burst: [6, 14]
			},
			[-0.13, 0.55, 0.02]
		),
		// the firebox glowing through its grille, its light flickering on the flagstones in front
		anchor(
			'glow',
			{ label: 'Cookstove', radius: [0.12, 0.1], color: '#ff6a1a', strength: 0.45, wall: true },
			[0.13, 0.22, d / 2 + 0.008]
		),
		anchor(
			'glow',
			{ label: 'Cookstove', radius: [0.24, 0.18], color: '#ff8030', strength: 0.2, lift: 0.014 },
			[0.13, 0, d / 2 + 0.2]
		),
		// warming shelf and pans
		block([w, 0.02, 0.1], im, [0, 0.68, -d / 2 + 0.05], 0.004),
		...[-1, 1].map((s) =>
			block([0.02, 0.26, 0.02], im, [s * (w / 2 - 0.02), 0.42, -d / 2 + 0.03], 0.004)
		),
		...[-0.16, 0.02].map((x, i) =>
			mesh(
				lathe(`snowpan${i}`, [
					[0, 0],
					[0.05 - i * 0.01, 0],
					[0.055 - i * 0.01, 0.04],
					[0, 0.04]
				]),
				copper(),
				[x, 0.7, -d / 2 + 0.05]
			)
		),
		// the stovepipe up the wall
		mesh(rod(0.045, 0.9, 12), im, [0.16, 0.42, -d / 2 + 0.05]),
		ring(0.048, 0.008, brass(), [0.16, 0.95, -d / 2 + 0.05], 14)
	]);
};

/** A pine dry sink: cupboard, a white enamel basin, a jug, a dish towel over the rail. */
export const drySink = (): Group => {
	const pine = wood('#c49a64', undefined, 0.35);
	const w = 0.5;
	const d = 0.28;
	return group([
		block([w, 0.36, d], pine, [0, 0, 0], 0.008),
		...[-1, 1].map((s) =>
			block([0.2, 0.26, 0.012], wood('#b08450', undefined, 0.5), [s * 0.11, 0.05, d / 2], 0.004)
		),
		block([w + 0.02, 0.06, 0.02], pine, [0, 0.36, d / 2 - 0.01], 0.004),
		mesh(
			lathe('snowbasin', [
				[0, 0],
				[0.08, 0],
				[0.12, 0.05],
				[0.115, 0.05],
				[0.075, 0.008],
				[0, 0.008]
			]),
			ceramic('#f2f0ea'),
			[-0.06, 0.36, 0]
		),
		mesh(
			lathe('snowjug', [
				[0, 0],
				[0.035, 0],
				[0.045, 0.05],
				[0.03, 0.1],
				[0.038, 0.12],
				[0, 0.115]
			]),
			ceramic('#2e5a8a'),
			[0.15, 0.36, -0.02]
		),
		block(
			[0.1, 0.12, 0.01],
			fabric('#ffffff', tiled(quilt(['#b8322a', '#f2ede2']), 1, 1)),
			[-0.12, 0.25, d / 2 + 0.014],
			0.003
		)
	]);
};

/** A scrubbed pine table on legs with a red gingham runner (props go on top at y ≈ 0.38). */
export const harvestTable = (w: number, d: number, runner: Material): Group => {
	const pine = wood('#d2b07e', undefined, 0.3);
	return group([
		legs(w / 2 - 0.04, d / 2 - 0.04, 0.34, 0.024, pine),
		block([w - 0.04, 0.05, d - 0.04], pine, [0, 0.3, 0], 0.006),
		mesh(slab(w, d, 0.03, 0.01), pine, [0, 0.35, 0]),
		mesh(rbox(w * 0.35, 0.003, d + 0.04, 0.001), runner, [0, 0.382, 0], 0, false)
	]);
};

/**
 * Story: a gingerbread house with its roof caved in: one roof slab still on, the other slid off
 * onto the plate, gumdrops scattered, icing on the eaves. Origin under the plate.
 */
export const gingerbreadHouse = (seed: number): Group => {
	const r = rng(seed);
	const ginger = painted('#9a5a2a', undefined, 0.55);
	const icing = painted('#fbf8f2', undefined, 0.35);
	const gums = ['#c4201c', '#2f8a3a', '#e0b030', '#f2f0ea'];
	const wh = 0.08;
	const roof = (side: number): Mesh => {
		const s = block([0.15, 0.008, 0.08], ginger, [0, 0, 0], 0.003);
		s.position.set(0, wh + 0.035, side * 0.035);
		s.rotation.x = side * 0.75;
		return s;
	};
	const fallen = block([0.15, 0.008, 0.08], ginger, [0, 0, 0], 0.003);
	fallen.position.set(0.02, 0.014, 0.12);
	fallen.rotation.set(0.15, 0.35, 0.1);
	return group([
		mesh(
			lathe('snowplate', [
				[0, 0],
				[0.1, 0],
				[0.14, 0.012],
				[0, 0.008]
			]),
			ceramic('#f2f0ea')
		),
		block([0.13, wh, 0.1], ginger, [0, 0.008, 0], 0.004),
		mesh(
			plate(
				'snowgable',
				[
					[-0.05, 0],
					[0.05, 0],
					[0, 0.05]
				],
				0.13
			),
			ginger,
			[0, wh + 0.008, 0]
		).rotateY(Math.PI / 2),
		roof(-1),
		fallen,
		bar(0.004, 0.16, icing, [0, wh + 0.008, 0.052], 'x', 5),
		bar(0.004, 0.16, icing, [0, wh + 0.008, -0.052], 'x', 5),
		block([0.03, 0.045, 0.004], painted('#f6d070', undefined, 0.4), [0, 0.01, 0.051], 0.002),
		...Array.from({ length: 7 }, () =>
			knop(
				0.008,
				ceramic(gums[Math.floor(r() * gums.length)]),
				[(r() - 0.5) * 0.22, 0.016, (r() - 0.2) * 0.2],
				6
			)
		)
	]);
};

/** A gingerbread man outline (for `plate`), about 0.09 tall, feet at y = 0. */
const gingerMan: P = [
	[-0.012, 0],
	[-0.03, 0],
	[-0.02, 0.035],
	[-0.04, 0.04],
	[-0.035, 0.052],
	[-0.012, 0.05],
	[-0.018, 0.07],
	[-0.01, 0.088],
	[0.01, 0.088],
	[0.018, 0.07],
	[0.012, 0.05],
	[0.035, 0.052],
	[0.04, 0.04],
	[0.02, 0.035],
	[0.03, 0],
	[0.012, 0],
	[0, 0.02]
];

/** Story: a plate of biscuits dropped: the plate in two pieces, round biscuits and a gingerbread man scattered. */
export const droppedCookies = (seed: number): Group => {
	const r = rng(seed);
	const china = ceramic('#f2f0ea');
	const ginger = painted('#a8642e', undefined, 0.6);
	const profile = [
		[0, 0],
		[0.07, 0],
		[0.1, 0.01],
		[0.1, 0.012],
		[0, 0.008]
	].map(([x, y]) => new Vector2(x, y));
	const half = (start: number, len: number): Mesh =>
		mesh(new LatheGeometry(profile, 14, start, len), china);
	const man = (at: V3, rot: number): Mesh => {
		const m = mesh(plate('snowgingerman', gingerMan, 0.008), ginger, at, 0, false);
		m.rotation.set(-Math.PI / 2, 0, rot);
		return m;
	};
	return group([
		half(0, Math.PI * 1.15),
		group([half(Math.PI * 1.2, Math.PI * 0.75)], [0.05, 0, 0.04], 0.3),
		man([0.15, 0.004, 0.05], 0.7),
		...Array.from({ length: 6 }, () =>
			mesh(rod(0.022, 0.008, 12), ginger, [-0.1 + r() * 0.32, 0, -0.08 + r() * 0.22], 0, false)
		)
	]);
};

// ---------------------------------------------------------------------------------------------
// Ski room
// ---------------------------------------------------------------------------------------------

/** A pair of wooden skis on end, leaning back (top toward -z) against a wall, tips curled. */
export const skiPair = (color: string, len = 0.8, lean = 0.18): Group => {
	const m = wood(color, undefined, 0.9);
	const one = (x: number): Group =>
		group(
			[
				block([0.045, len, 0.01], m, [0, 0, 0], 0.004),
				group([block([0.045, 0.06, 0.01], m, [0, 0, 0], 0.004)], [0, len - 0.006, 0.0], 0).rotateX(
					0.7
				),
				block(
					[0.05, 0.035, 0.03],
					painted('#1a1614', undefined, 0.4),
					[0, len * 0.42, 0.015],
					0.006
				)
			],
			[x, 0, 0]
		);
	const g = group([one(-0.03), one(0.03)]);
	g.rotation.x = -lean;
	return group([g]);
};

/** A ski pole leaning back: bamboo shaft, a leather grip, a basket near the tip. */
export const skiPole = (len = 0.78, lean = 0.14): Group => {
	const g = group([
		mesh(rod(0.007, len, 6), wood('#c8a868', undefined, 0.6)),
		mesh(rod(0.011, 0.09, 8), leather('#3a2418'), [0, len - 0.09, 0]),
		ring(0.03, 0.004, leather('#3a2418'), [0, 0.07, 0], 12),
		...[0, 1, 2].map((i) => {
			const s = bar(0.002, 0.06, leather('#3a2418'), [0, 0.07, 0], 'x', 4);
			s.rotation.y = (i / 3) * Math.PI;
			return s;
		})
	]);
	g.rotation.x = -lean;
	return group([g]);
};

/** Story: a ski pole snapped in two, the halves lying apart, the basket rolled off. */
export const snappedPole = (): Group => {
	const shaft = wood('#c8a868', undefined, 0.6);
	const grip = leather('#3a2418');
	return group([
		group(
			[
				bar(0.007, 0.42, shaft, [0, 0.007, 0], 'x', 6),
				bar(0.011, 0.09, grip, [-0.25, 0.011, 0], 'x', 8)
			],
			[0, 0, 0],
			0.2
		),
		group(
			[
				bar(0.007, 0.34, shaft, [0, 0.007, 0], 'x', 6),
				bar(0.002, 0.04, shaft, [0.19, 0.012, 0.004], 'x', 4)
			],
			[0.36, 0, 0.12],
			-0.5
		),
		ring(0.03, 0.004, grip, [0.58, 0.004, -0.05], 12)
	]);
};

/** A parka hanging from a peg: body, hood, sleeves (back on z = 0, peg at the origin). */
const coat = (color: string, trim: string): Group => {
	const m = fabric(color);
	return group([
		mesh(puffy(0.2, 0.32, 0.07, 0.035, 0.1), m, [0, -0.2, 0.04]),
		knop(0.05, m, [0, -0.025, 0.035], 8),
		...[-1, 1].map((s) => {
			const sl = block([0.05, 0.24, 0.05], m, [s * 0.11, -0.33, 0.045], 0.022);
			sl.rotation.z = s * 0.1;
			return sl;
		}),
		block([0.2, 0.03, 0.08], fabric(trim), [0, -0.37, 0.04], 0.012)
	]);
};

/** A peg rail `len` long with parkas, a scarf and a bobble hat hanging from it (back on z = 0). */
export const coatPegs = (len: number, coats: [string, string][]): Group => {
	const pine = wood('#6a4428', undefined, 0.5);
	const step = len / (coats.length + 1);
	return group([
		block([len, 0.06, 0.02], pine, [0, -0.03, 0.01], 0.006),
		...coats.flatMap(([c, t], i) => {
			const x = -len / 2 + step * (i + 1);
			return [
				bar(0.01, 0.05, pine, [x, 0, 0.04], 'z', 6),
				group([coat(c, t)], [x, 0, 0], (i - 1) * 0.08)
			];
		}),
		// a striped scarf over the last peg
		...[0, 1, 2, 3, 4].map((i) =>
			block(
				[0.04, 0.05, 0.012],
				fabric(i % 2 ? '#f2ede2' : '#b8322a'),
				[len / 2 - 0.05, -0.06 - i * 0.05, 0.07],
				0.005
			)
		)
	]);
};

/** A plank bench on two slab ends. */
export const bench = (len: number): Group => {
	const pine = wood('#8a5a30', undefined, 0.4);
	return group([
		mesh(slab(len, 0.24, 0.035, 0.02), pine, [0, 0.22, 0]),
		...[-1, 1].map((s) => block([0.04, 0.22, 0.2], pine, [s * (len / 2 - 0.08), 0, 0], 0.008))
	]);
};

/** A pair of laced snow boots (toes toward +z). */
export const boots = (color: string): Group => {
	const m = leather(color);
	const sole = painted('#1a1614', undefined, 0.6);
	return group(
		[-1, 1].flatMap((s) => [
			block([0.05, 0.02, 0.11], sole, [s * 0.035, 0, 0.015], 0.008),
			mesh(puffy(0.048, 0.04, 0.1, 0.02, 0.4), m, [s * 0.035, 0.035, 0.015]),
			block([0.05, 0.09, 0.05], m, [s * 0.035, 0.03, -0.015], 0.018),
			block([0.056, 0.02, 0.056], fabric('#efe6d2'), [s * 0.035, 0.11, -0.015], 0.01)
		])
	);
};

/** A wooden toboggan: slats on two runners, the front curled up, a rope. Front toward +z. */
export const sled = (): Group => {
	const pine = wood('#c49a5c', undefined, 0.7);
	const red = painted('#b8322a', undefined, 0.4);
	return group([
		...[-1, 1].map((s) => block([0.02, 0.05, 0.6], red, [s * 0.1, 0, 0], 0.008)),
		...[-1, 1].map((s) => ring(0.04, 0.01, red, [s * 0.1, 0.04, 0.3], 10).rotateZ(Math.PI / 2)),
		...[-0.08, 0, 0.08].map((x) => block([0.06, 0.012, 0.62], pine, [x, 0.05, -0.02], 0.004)),
		...[-0.2, 0, 0.2].map((z) => block([0.26, 0.015, 0.03], pine, [0, 0.04, z], 0.004)),
		bar(0.005, 0.28, painted('#d9c8a0', undefined, 0.9), [0, 0.07, 0.36], 'x', 4)
	]);
};

/** A woodpile: split logs stacked in a pyramid along x, end grain toward ±x (seeded). */
export const woodpile = (seed: number): Group => {
	const r = rng(seed);
	const ends = painted('#ffffff', endGrain(), 0.6);
	const logs: Object3D[] = [];
	for (const [row, n] of [4, 3, 2].entries())
		for (let i = 0; i < n; i++) {
			const z = (i - (n - 1) / 2) * 0.085;
			const y = 0.04 + row * 0.072;
			const l = 0.34 + r() * 0.06;
			logs.push(
				bar(0.04, l, barkMat(), [0, y, z], 'x', 8),
				...[-1, 1].map((s) => {
					const e = mesh(
						slab(0.075, 0.075, 0.004, 0.0375, 0.001),
						ends,
						[s * (l / 2 + 0.001), y, z],
						0,
						false
					);
					e.rotation.z = (s * Math.PI) / 2;
					return e;
				})
			);
		}
	return group(logs);
};

/** Story: meltwater pooled on the slate, wet boot prints leading away along -x (seeded). */
export const meltwater = (seed: number, steps = 6): Group => {
	const wet = painted('#6a7f92', undefined, 0.05);
	const print = painted('#2c3238', undefined, 0.15);
	return group([
		spill(0.12, seed, wet, [0, 0.001, 0]),
		...Array.from({ length: steps }, (_, i) => {
			const p = mesh(
				plate(`snowprint`, blob(0.022, 3, 10), 0.002),
				print,
				[-0.14 - i * 0.12, 0.001, (i % 2 ? 1 : -1) * 0.04],
				0,
				false
			);
			p.rotation.x = -Math.PI / 2;
			p.scale.set(1, 1.6, 1);
			return p;
		})
	]);
};

// ---------------------------------------------------------------------------------------------
// Walls and outside
// ---------------------------------------------------------------------------------------------

/** Options for a lodge window. */
export type LodgeDressing = {
	frame: Material;
	trim: Material;
	curtain: Material;
	cafe?: boolean;
	sill: number;
};

/**
 * A four-pane casement for a `w` × `h` hole: a cold glowing pane at z = -0.02 (mid-wall), a
 * painted frame and glazing bars, frost in the pane corners, a deep inner sill with a candle, side
 * curtains (or a café curtain), and snow heaped on the outer sill. Room on +z.
 */
export const lodgeWindow = (w: number, h: number, o: LodgeDressing): Group => {
	const b = 0.035;
	const face = 0.05;
	const snow = snowMat();
	const frost = painted('#f4f8fc', undefined, 0.9);
	const corner = (x: number, y: number, sx: number, sy: number): Mesh => {
		const m = mesh(
			plate(
				'snowfrost',
				[
					[0, 0],
					[0.07, 0],
					[0, 0.07]
				],
				0.002
			),
			frost,
			[x, y, -0.012],
			0,
			false
		);
		m.scale.set(sx, sy, 1);
		return m;
	};
	const parts: Object3D[] = [
		mesh(rbox(w, h, 0.01, 0.002), glow('#e4eef8', '#cfe2ff', 1.1), [0, h / 2, -0.02], 0, false),
		block([w, b, 0.05], o.frame, [0, 0, 0], 0.006),
		block([w, b, 0.05], o.frame, [0, h - b, 0], 0.006),
		block([b, h, 0.05], o.frame, [-w / 2 + b / 2, 0, 0], 0.006),
		block([b, h, 0.05], o.frame, [w / 2 - b / 2, 0, 0], 0.006),
		block([w, 0.02, 0.03], o.frame, [0, h / 2 - 0.01, 0], 0.004),
		block([0.02, h, 0.03], o.frame, [0, 0, 0], 0.004),
		...[-1, 1].flatMap((sx) => [
			corner(sx * (w / 2 - b), b, -sx, 1),
			corner(sx * (w / 2 - b), h / 2 + 0.01, -sx, 1)
		]),
		// architrave and the deep inner sill with a candle
		block([0.05, h + 0.05, 0.016], o.trim, [-w / 2 - 0.025, 0, face + 0.008], 0.005),
		block([0.05, h + 0.05, 0.016], o.trim, [w / 2 + 0.025, 0, face + 0.008], 0.005),
		block([w + 0.14, 0.05, 0.02], o.trim, [0, h, face + 0.01], 0.006),
		block([w + 0.14, 0.03, 0.15], o.trim, [0, -0.03, 0.06], 0.008),
		mesh(rod(0.012, 0.07, 8), painted('#f6f0e2', undefined, 0.6), [w / 2 - 0.08, 0, 0.08]),
		knop(0.009, glow('#ffe0a0', '#ffb050', 3), [w / 2 - 0.08, 0.08, 0.08], 6),
		anchor('flame', { label: 'Candles', width: 0.014, height: 0.03, speed: 0.8, nudge: 0.012 }, [
			w / 2 - 0.08,
			0.078,
			0.08
		]),
		// the outer sill under a drift of snow
		block([w + 0.08, 0.025, 0.08], o.trim, [0, -0.025, -0.08], 0.006),
		mesh(puffy(w + 0.06, 0.04, 0.08, 0.02, 0.8), snow, [0, 0.012, -0.08])
	];
	if (o.cafe)
		parts.push(
			bar(0.006, w + 0.06, brass(), [0, h * 0.5, face + 0.04], 'x'),
			mesh(curtain(w + 0.04, h * 0.5 - 0.02, 5), o.curtain, [0, 0, face + 0.04], 0, false)
		);
	else {
		const dw = 0.16;
		parts.push(
			bar(0.008, w + 0.4, wood('#4a2e18'), [0, h + 0.08, face + 0.05], 'x', 8),
			...[-1, 1].flatMap((s) => [
				knop(0.016, wood('#4a2e18'), [s * (w / 2 + 0.2), h + 0.08, face + 0.05], 6),
				mesh(
					curtain(dw, h + 0.12, 3, 0.35, (s * dw) / 2),
					o.curtain,
					[s * (w / 2 + dw / 2 - 0.01), -0.04, face + 0.05],
					0,
					false
				)
			])
		);
	}
	return group(parts);
};

/** A plain wooden frame around a picture, bottom center at the origin, back on z = 0. */
export const rusticFrame = (w: number, h: number, art: Material): Group => {
	const m = wood('#5a3a20', undefined, 0.4);
	const b = 0.03;
	return group([
		block([w, b, 0.025], m, [0, 0, 0.0125], 0.006),
		block([w, b, 0.025], m, [0, h - b, 0.0125], 0.006),
		block([b, h, 0.025], m, [-w / 2 + b / 2, 0, 0.0125], 0.006),
		block([b, h, 0.025], m, [w / 2 - b / 2, 0, 0.0125], 0.006),
		block([w - 2 * b, h - 2 * b, 0.008], art, [0, b, 0.008], 0.002)
	]);
};

/** Crossed snowshoes on the wall: bentwood frames with rawhide webbing (bottom center at the origin, back on z = 0). */
export const snowshoes = (): Group => {
	const frame = wood('#a87a48', undefined, 0.6);
	const web = fabric('#e6d8b8');
	const shoe = (rot: number): Group => {
		const g = group([
			mesh(plate('snowshoeweb', ellipse(0.09, 0.2, 0.2, 18), 0.006), web, [0, 0, 0.012]),
			mesh(plate('snowshoerim', ellipse(0.1, 0.21, 0.2, 18), 0.012), frame, [0, 0, 0.006]),
			block([0.1, 0.012, 0.01], leather('#3a2418'), [0, 0.2, 0.02], 0.003)
		]);
		g.rotation.z = rot;
		return g;
	};
	return group([group([shoe(0.35)], [-0.06, 0, 0]), group([shoe(-0.35)], [0.06, 0, 0.012])]);
};

/** A fir wreath with a red bow (centered at height 0.15, back on z = 0). */
export const wreath = (seed: number): Group => {
	const r = rng(seed);
	const n = 14;
	return group([
		...Array.from({ length: n }, (_, i) => {
			const a = (i / n) * TAU;
			return knop(
				0.04 + r() * 0.01,
				firMat('#2a5a3e'),
				[Math.cos(a) * 0.11, 0.15 + Math.sin(a) * 0.11, 0.03],
				6
			);
		}),
		...Array.from({ length: 6 }, () => {
			const a = r() * TAU;
			return knop(
				0.01,
				ceramic('#c4201c'),
				[Math.cos(a) * 0.12, 0.15 + Math.sin(a) * 0.12, 0.07],
				6
			);
		}),
		...[-1, 1].map((s) => {
			const b = knop(0.03, painted('#b8322a', undefined, 0.4), [s * 0.03, 0.04, 0.07], 8);
			b.scale.set(1.2, 0.8, 0.6);
			return b;
		})
	]);
};

/** A snowy fir for the table outside, about `h` tall: tiers of green, each with a cap of snow. */
export const snowyFir = (h: number): Group => {
	const parts: Object3D[] = [mesh(rod(0.03, 0.12, 6), barkMat())];
	for (let i = 0; i < 3; i++) {
		const t = i / 3;
		const rb = h * 0.34 * (1 - t * 0.55);
		const y0 = 0.08 + t * h * 0.55;
		const th = h * 0.45;
		const key = `snowfir${h}${i}`;
		parts.push(
			mesh(
				lathe(
					key,
					[
						[0, y0],
						[rb, y0 + 0.01],
						[0, y0 + th]
					],
					10
				),
				firMat('#1f4632')
			),
			mesh(
				lathe(
					`${key}cap`,
					[
						[0, y0 + th * 0.35],
						[rb * 0.68, y0 + th * 0.36],
						[rb * 0.5, y0 + th * 0.48],
						[0, y0 + th + 0.006]
					],
					10
				),
				snowMat()
			)
		);
	}
	return group(parts);
};

/** A drift of snow `len` long along x: a few overlapping soft mounds (seeded). */
export const drift = (len: number, seed: number): Group => {
	const r = rng(seed);
	const n = Math.max(2, Math.round(len / 0.3));
	return group(
		Array.from({ length: n }, (_, i) =>
			mesh(
				puffy(0.34 + r() * 0.12, 0.05 + r() * 0.04, 0.22 + r() * 0.1, 0.04, 0.9),
				snowMat(),
				[-len / 2 + ((i + 0.5) * len) / n, 0.02, (r() - 0.5) * 0.06],
				(r() - 0.5) * 0.4
			)
		)
	);
};
