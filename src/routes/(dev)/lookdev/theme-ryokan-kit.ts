/**
 * SPIKE-010 (throwaway): the ryokan's furniture and props, on the shared kit (lacquered wood,
 * fabric, ceramic; `block`, `lathe`, `mesh`). Origins on the floor, fronts toward +z.
 * - Guest room: the tokonoma alcove (a raised polished board, a natural-log post, a lintel, the
 *   hanging scroll and a maple arrangement), staggered shelves, a black lacquer table with a tea
 *   set, zabuton, a futon laid out, an andon floor lamp, a low writing desk.
 * - Onsen: a rock-lined bath with hot water, a bamboo spout, cedar stools and buckets, a bench.
 * - Dining room: low tables with lacquer trays, a hibachi with an iron kettle, a bonbori lamp.
 * - Engawa: a pair of rattan chairs at a little table by the glass, a fūrin on a bamboo stand.
 * - Windows and walls: shoji windows (faintly lit from inside), a noren, a tiled eave, sliding
 *   glass doors for the engawa.
 * - Story props: a teacup knocked over, the maple vase fallen, a bucket overturned, a towel
 *   dropped, a sake flask spilt, a bowl broken, a tea tray upset, a geta kicked over.
 * Pieces that animate (the fūrin, the shishi-odoshi) bake a stand-in tagged `hide` plus an anchor;
 * the ambient layer draws the moving copy (`theme-ryokan-ambient.ts`).
 */
import { type Group, type Material, Mesh, type Object3D, TorusGeometry, Vector3 } from 'three';
import { anchor, tagged } from './ambient.ts';
import {
	ball,
	block,
	ceramic,
	ellipse,
	fabric,
	glass,
	glow,
	group,
	iron,
	lathe,
	leaf,
	leafMat,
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
import { rng, tiled } from './textures.ts';
import { felt, inkLandscape } from './theme-ryokan-tex.ts';

type V3 = [number, number, number];
const pi = Math.PI;
const TAU = pi * 2;

// ---------------------------------------------------------------------------------------------
// Materials
// ---------------------------------------------------------------------------------------------

/** Black urushi lacquer, deep and glossy. */
export const urushi = (): Material => wood('#17100d', undefined, 1.3);
/** Vermilion lacquer (shu-urushi). */
export const shu = (): Material => wood('#a3261b', undefined, 1.2);
/** Pale hinoki, unfinished and soft. */
export const hinokiWood = (): Material => wood('#dcc193', undefined, 0.35);
/** Aged dark timber (posts, frames, the shelf). */
export const darkWood = (): Material => wood('#4a2e1d', undefined, 0.8);
/** Cedar, warm brown. */
export const cedar = (): Material => wood('#8a5a34', undefined, 0.5);
/** Garden stone, granite grey. */
export const stone = (tone = '#8c887e'): Material => painted(tone, undefined, 0.92);
/** Washi paper lit from within (shoji, andon): white by day, a warm glow at night. */
export const washiLit = (): Material => glow('#f3ead6', '#ffc27a', 0.55);
/** Hot spring water: a dark, glossy teal. */
export const hotWater = (): Material => painted('#2f6a66', undefined, 0.18);
/** Maple foliage colours, crimson to amber. */
export const MAPLE = ['#b3241a', '#c9381c', '#d8571e', '#e07f26', '#a01c18'];

/** A ball of radius `r` at `at`. */
const knob = (r: number, m: Material, at: V3, segs = 8): Mesh => mesh(ball(r, segs), m, at);

/** A rod of radius `r` from `a` to `b` (any direction). */
export const pole = (r: number, a: V3, b: V3, m: Material, segs = 8): Mesh => {
	const d: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
	const L = Math.hypot(...d);
	const o = mesh(rod(r, L, segs), m, a);
	o.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), new Vector3(d[0] / L, d[1] / L, d[2] / L));
	return o;
};

/**
 * Marks a baked piece as the static stand-in of an ambient copy: every material becomes a tagged
 * `hide` clone, so the piece steps aside while its animation (same label) runs.
 */
export const standIn = <T extends Object3D>(root: T, label: string): T => {
	const memo = new Map<Material, Material>();
	root.traverse((o) => {
		if (!(o instanceof Mesh)) return;
		const m = o.material as Material;
		if (!memo.has(m)) memo.set(m, tagged(m, `ryokan:${label}`, 'hide', { label }));
		o.material = memo.get(m)!;
	});
	return root;
};

// ---------------------------------------------------------------------------------------------
// Guest room
// ---------------------------------------------------------------------------------------------

/** A maple sprig: a bare twig with a few clusters of red leaves, `h` tall, standing on its origin. */
export const mapleSprig = (h: number, seed: number): Group => {
	const r = rng(seed);
	const twig = darkWood();
	const parts: Object3D[] = [pole(0.004, [0, 0, 0], [0.02, h, 0.01], twig, 5)];
	for (let i = 0; i < 4; i++) {
		const y = h * (0.45 + i * 0.16);
		const a = r() * TAU;
		const tip: V3 = [Math.cos(a) * 0.07, y + 0.03, Math.sin(a) * 0.05];
		parts.push(pole(0.0025, [0.01, y - 0.02, 0.005], tip, twig, 4));
		for (let k = 0; k < 5; k++) {
			const l = mesh(leaf(0.03, 0.022, 0.1), leafMat(MAPLE[Math.floor(r() * MAPLE.length)]), [
				tip[0] + (r() - 0.5) * 0.03,
				tip[1] + (r() - 0.5) * 0.02,
				tip[2] + (r() - 0.5) * 0.03
			]);
			l.rotation.set((r() - 0.5) * 0.8, r() * TAU, (r() - 0.5) * 0.8);
			parts.push(l);
		}
	}
	return group(parts);
};

/** A tall celadon vase for ikebana. */
const vase = (h: number): Mesh =>
	mesh(
		lathe(
			`rk-vase${h}`,
			[
				[0, 0],
				[0.03, 0],
				[0.036, h * 0.3],
				[0.026, h * 0.75],
				[0.018, h * 0.9],
				[0.024, h],
				[0, h]
			],
			16
		),
		ceramic('#8fae9a')
	);

/**
 * The tokonoma: a shallow alcove against the back wall, `w` wide. A raised board of polished keyaki
 * on a black lacquer edge, a natural-log toko-bashira post on one side, a plaster side panel on the
 * other, a lintel (otoshigake) across the top; in it a maple arrangement and an incense burner. The
 * scroll hangs on the wall behind (`scroll`).
 */
export const tokonoma = (w: number): Group => {
	const d = 0.34;
	const H = 0.95;
	const post = wood('#7a5534', undefined, 0.6);
	const plaster = painted('#c9b48c', undefined, 0.9);
	return group([
		block([w, 0.05, d], wood('#8a4e26', undefined, 1.2), [0, 0, 0], 0.006),
		block([w + 0.02, 0.014, 0.03], urushi(), [0, 0.04, d / 2 - 0.004], 0.004),
		// the toko-bashira: a log with its bark peeled, a little crooked
		mesh(
			lathe(
				'rk-tokobashira',
				[
					[0, 0],
					[0.03, 0],
					[0.027, H * 0.3],
					[0.031, H * 0.6],
					[0.026, H],
					[0, H]
				],
				10
			),
			post,
			[w / 2 + 0.03, 0, d / 2 - 0.03]
		),
		block([0.04, H, d], plaster, [-w / 2 - 0.02, 0, 0], 0.004),
		block([w + 0.1, 0.06, 0.045], darkWood(), [0, H - 0.2, d / 2 - 0.02], 0.004),
		block([w + 0.1, 0.2 - 0.02, 0.02], plaster, [0, H - 0.18, d / 2 - 0.04], 0.004),
		// an incense burner (the maple vase that stood beside it lies fallen on the mats)
		mesh(
			lathe(
				'rk-koro',
				[
					[0, 0],
					[0.02, 0],
					[0.03, 0.02],
					[0.028, 0.035],
					[0, 0.035]
				],
				12
			),
			iron(),
			[-w * 0.25, 0.05, 0.04]
		),
		anchor(
			'smoke',
			{
				label: 'Incense',
				count: 14,
				life: 3.2,
				rise: 0.22,
				spread: 0.002,
				drift: 0.02,
				size: [0.006, 0.03],
				color: '#d8d4cc',
				opacity: 0.28
			},
			[-w * 0.25, 0.09, 0.04]
		)
	]);
};

/** The hanging scroll: brocade mounting, the painted silk, a wooden roller with knobs. */
export const scroll = (w: number, h: number): Group => {
	const pic = painted('#ffffff', inkLandscape(23), 0.85);
	return group([
		mesh(rbox(w, h, 0.006, 0.002), fabric('#6a5a3a'), [0, -h / 2, 0.003]),
		mesh(rbox(w * 0.72, h * 0.66, 0.004, 0.001), pic, [0, -h * 0.47, 0.008]),
		mesh(rod(0.007, w + 0.06, 8), darkWood(), [-w / 2 - 0.03, -h, 0.01]).rotateZ(-pi / 2),
		mesh(rod(0.004, w, 6), darkWood(), [-w / 2, 0, 0.006]).rotateZ(-pi / 2)
	]);
};

/** Chigaidana: two staggered shelves on a small cupboard, a lacquer box on one. */
export const chigaidana = (): Group =>
	group([
		block([0.5, 0.16, 0.2], darkWood(), [0, 0, 0], 0.008),
		block([0.24, 0.02, 0.18], darkWood(), [-0.12, 0.42, 0], 0.004),
		block([0.24, 0.02, 0.18], darkWood(), [0.12, 0.5, 0], 0.004),
		block([0.02, 0.1, 0.02], darkWood(), [0, 0.42, 0], 0.003),
		block([0.1, 0.05, 0.08], urushi(), [-0.12, 0.44, 0], 0.01),
		block([0.09, 0.012, 0.07], shu(), [-0.12, 0.49, 0], 0.004),
		block([0.48, 0.016, 0.18], darkWood(), [0, 0.7, 0], 0.004)
	]);

/** A square zabuton cushion in `color`. */
export const zabuton = (color: string): Mesh =>
	mesh(puffy(0.17, 0.03, 0.17, 0.02, 0.5), fabric(color), [0, 0.015, 0]);

/** A low lacquer table (zataku), `w` × `d`, black with a vermilion edge. */
export const zataku = (w: number, d: number): Group =>
	group([
		block([w, 0.022, d], urushi(), [0, 0.11, 0], 0.012),
		block([w + 0.006, 0.006, d + 0.006], shu(), [0, 0.106, 0], 0.003),
		...[-1, 1].flatMap((sx) =>
			[-1, 1].map((sz) =>
				block([0.04, 0.11, 0.04], urushi(), [sx * (w / 2 - 0.05), 0, sz * (d / 2 - 0.05)], 0.008)
			)
		)
	]);

/** A side-handled teapot (kyūsu) in brown clay, on its origin. */
export const kyusu = (): Group =>
	group([
		mesh(
			lathe(
				'rk-kyusu',
				[
					[0, 0],
					[0.018, 0],
					[0.024, 0.014],
					[0.02, 0.028],
					[0.008, 0.032],
					[0, 0.034]
				],
				12
			),
			ceramic('#7a4a2e')
		),
		pole(0.004, [0.018, 0.015, 0], [0.04, 0.022, 0.012], ceramic('#7a4a2e'), 5),
		pole(0.003, [-0.02, 0.016, 0], [-0.032, 0.028, 0], ceramic('#7a4a2e'), 5)
	]);

/** A small teacup (yunomi) in a pale glaze. */
export const yunomi = (glaze = '#d9d2bc'): Mesh =>
	mesh(
		lathe(
			`rk-yunomi${glaze}`,
			[
				[0, 0],
				[0.01, 0],
				[0.012, 0.022],
				[0.011, 0.024],
				[0, 0.02]
			],
			10
		),
		ceramic(glaze)
	);

/** A futon laid out: a mattress, a quilt folded back at the head, a buckwheat pillow. */
export const futon = (quilt: string, under = '#efe8d8'): Group =>
	group([
		mesh(puffy(0.4, 0.035, 0.78, 0.02, 0.3), fabric(under), [0, 0.018, 0]),
		mesh(puffy(0.42, 0.04, 0.5, 0.025, 0.4), fabric(quilt), [0, 0.05, 0.12]),
		mesh(puffy(0.42, 0.03, 0.12, 0.02, 0.4), fabric(quilt), [0, 0.06, -0.18]),
		mesh(puffy(0.14, 0.035, 0.07, 0.02, 0.6), fabric('#e9dcc0'), [0, 0.055, -0.31])
	]);

/** An andon: a square paper lantern on a wooden stand, `h` tall; the flame burns inside. */
export const andon = (h: number): Group => {
	const t = 0.012;
	const s = 0.13;
	const frame = darkWood();
	return group([
		block([s + 0.04, 0.02, s + 0.04], frame, [0, 0, 0], 0.004),
		...[-1, 1].flatMap((sx) =>
			[-1, 1].map((sz) => block([t, h, t], frame, [sx * s * 0.5, 0, sz * s * 0.5], 0.002))
		),
		block([s - 0.004, h * 0.62, s - 0.004], washiLit(), [0, h * 0.22, 0], 0.003),
		block([s + 0.02, 0.012, s + 0.02], frame, [0, h * 0.84, 0], 0.003),
		pole(0.006, [0, h, 0], [0, h + 0.06, 0], frame, 6),
		anchor(
			'glow',
			{
				label: 'Lamplight',
				radius: 0.45,
				color: '#ffbf6a',
				strength: 0.28,
				mode: 'flicker',
				speed: 0.6
			},
			[0, 0.005, 0]
		)
	]);
};

/** A low writing desk (bundai) with an inkstone and a brush. */
export const bundai = (): Group =>
	group([
		block([0.42, 0.02, 0.22], darkWood(), [0, 0.13, 0], 0.006),
		...[-1, 1].map((sx) => block([0.03, 0.13, 0.2], darkWood(), [sx * 0.18, 0, 0], 0.004)),
		block([0.06, 0.012, 0.09], stone('#2a2a2c'), [0.13, 0.15, 0.02], 0.004),
		pole(0.003, [-0.14, 0.152, 0.06], [-0.04, 0.152, 0.07], cedar(), 5)
	]);

/** The teacup knocked over on the tatami and its tea spilt. */
export const spiltTeacup = (seed: number): Group =>
	group([
		spill(0.07, seed, ceramic('#8a7a3a'), [0.02, 0.0015, 0.01]),
		lay(yunomi(), pi / 2 - 0.1, 0, 0.6)
	]);

/** The maple vase fallen out of the tokonoma: lying on its side, water spilt, leaves scattered. */
export const fallenVase = (seed: number): Group => {
	const r = rng(seed);
	const leaves = Array.from({ length: 7 }, () => {
		const l = mesh(leaf(0.03, 0.022, 0.05), leafMat(MAPLE[Math.floor(r() * MAPLE.length)]), [
			(r() - 0.5) * 0.25,
			0.004,
			(r() - 0.5) * 0.18
		]);
		l.rotation.y = r() * TAU;
		return l;
	});
	return group([
		spill(0.09, seed, ceramic('#7c8a84'), [0.05, 0.0015, 0]),
		lay(group([vase(0.12)]), 0, pi / 2 - 0.05, 0.4),
		lay(mapleSprig(0.2, seed + 1), 0, -pi / 2 + 0.2, -0.3),
		...leaves
	]);
};

// ---------------------------------------------------------------------------------------------
// Onsen
// ---------------------------------------------------------------------------------------------

/**
 * The rock bath: an oval of hot water `rx` × `rz` sunk into the floor and ringed with rounded
 * rocks, steam rising from it in three places.
 */
export const rockBath = (rx: number, rz: number, seed: number): Group => {
	const r = rng(seed);
	const water = mesh(
		plate(`rk-bath${rx},${rz}`, ellipse(rx, rz, 0, 28), 0.01),
		hotWater(),
		[0, 0.03, 0],
		0,
		false
	);
	water.rotation.x = -pi / 2;
	const rocks: Object3D[] = [];
	const n = 18;
	for (let i = 0; i < n; i++) {
		const a = (i / n) * TAU + r() * 0.1;
		const s = 0.085 + r() * 0.05;
		const rock = mesh(ball(s, 10), stone(['#77736a', '#8a857a', '#6a665e'][i % 3]), [
			Math.cos(a) * (rx + 0.03),
			s * 0.35,
			Math.sin(a) * (rz + 0.03)
		]);
		rock.scale.set(1.2, 0.6 + r() * 0.3, 1);
		rock.rotation.y = r() * TAU;
		rocks.push(rock);
	}
	// a bigger rock at the back, where the spout pours in
	const big = mesh(ball(0.16, 12), stone('#6e6a62'), [rx * 0.55, 0.06, -rz - 0.05]);
	big.scale.set(1.3, 0.9, 0.8);
	return group([
		mesh(slab(rx * 2 + 0.1, rz * 2 + 0.1, 0.03, rz), stone('#4a4842'), [0, 0, 0], 0, false),
		water,
		...rocks,
		big,
		...(
			[
				[-rx * 0.4, 0, 0.1],
				[rx * 0.25, 0, -rz * 0.2],
				[rx * 0.1, 0, rz * 0.45]
			] as V3[]
		).map(([x, , z], i) =>
			anchor(
				'steam',
				{
					label: 'Onsen steam',
					count: 26,
					life: 3.6,
					rise: 0.36,
					spread: rx * 0.35,
					drift: 0.06,
					size: [0.06, 0.2],
					color: '#f6f4f0',
					opacity: 0.32,
					wind: [0.02, 0, 0.01 * i]
				},
				[x, 0.045, z]
			)
		)
	]);
};

/** The kakehi: a bamboo pipe from the wall pouring a thin stream into the bath. */
export const kakehi = (len: number, drop: number): Group => {
	const bamboo = painted('#9aa04a', undefined, 0.5);
	return group([
		pole(0.014, [0, drop, 0], [0, drop, len], bamboo, 8),
		pole(0.006, [0, drop - 0.005, len], [0, 0.03, len + 0.02], glass('#cfe6ea'), 6),
		block([0.05, 0.05, 0.03], darkWood(), [0, drop - 0.03, 0.0], 0.006)
	]);
};

/** A cedar wash bucket (oke) with copper hoops. */
export const oke = (): Group =>
	group([
		mesh(
			lathe(
				'rk-oke',
				[
					[0, 0],
					[0.04, 0],
					[0.044, 0.05],
					[0.04, 0.05],
					[0.036, 0.008],
					[0, 0.008]
				],
				14
			),
			hinokiWood()
		),
		...[0.012, 0.038].map((y) =>
			mesh(
				lathe(
					`rk-hoop${y}`,
					[
						[0.0395 + y * 0.09, y],
						[0.0415 + y * 0.09, y],
						[0.0415 + y * 0.09, y + 0.005],
						[0.0395 + y * 0.09, y + 0.005]
					],
					14
				),
				painted('#b36a3a', undefined, 0.4)
			)
		)
	]);

/** A low cedar bath stool. */
export const bathStool = (): Group =>
	group([
		block([0.1, 0.015, 0.07], hinokiWood(), [0, 0.05, 0], 0.005),
		...[-1, 1].map((s) => block([0.012, 0.05, 0.06], hinokiWood(), [s * 0.04, 0, 0], 0.003))
	]);

/** A cedar bench with folded towels. */
export const towelBench = (): Group =>
	group([
		block([0.18, 0.02, 0.55], cedar(), [0, 0.12, 0], 0.006),
		...[-1, 1].map((s) => block([0.16, 0.12, 0.02], cedar(), [0, 0, s * 0.24], 0.004)),
		...[0, 1, 2].map((i) =>
			mesh(puffy(0.12, 0.016, 0.08, 0.01, 0.4), fabric(i === 1 ? '#2e4a7a' : '#efe9dc'), [
				0,
				0.15 + i * 0.016,
				-0.1
			])
		),
		oke()
	]);

/** The bucket knocked over, its water across the stones. */
export const tippedBucket = (seed: number): Group =>
	group([
		spill(0.11, seed, ceramic('#6a7c80'), [0.06, 0.0015, 0.02]),
		lay(oke(), pi / 2 - 0.15, 0, 0.9)
	]);

/** A tenugui towel dropped, crumpled, indigo with white dots. */
export const droppedTowel = (): Group =>
	group([
		mesh(puffy(0.14, 0.012, 0.05, 0.006, 0.8), fabric('#2e4a7a'), [0, 0.006, 0], 0.4),
		mesh(puffy(0.06, 0.014, 0.05, 0.006, 0.8), fabric('#2e4a7a'), [0.05, 0.012, 0.02], -0.6)
	]);

// ---------------------------------------------------------------------------------------------
// Dining room
// ---------------------------------------------------------------------------------------------

/** The mōsen: a red felt runner on the tatami. */
export const mosenMap = () => tiled(felt('#b0221c', 61), 2, 1);

/** A meal laid on a lacquer tray (zen): rice and soup bowls, a dish, chopsticks on a rest. */
export const zenTray = (): Group =>
	group([
		block([0.15, 0.012, 0.11], urushi(), [0, 0, 0], 0.004),
		block([0.152, 0.004, 0.112], shu(), [0, 0.011, 0], 0.002),
		mesh(
			lathe(
				'rk-wan',
				[
					[0, 0],
					[0.012, 0],
					[0.02, 0.018],
					[0.018, 0.02],
					[0, 0.012]
				],
				12
			),
			shu(),
			[-0.04, 0.014, 0.02]
		),
		mesh(
			lathe(
				'rk-gohan',
				[
					[0, 0],
					[0.011, 0],
					[0.018, 0.016],
					[0, 0.016]
				],
				12
			),
			ceramic('#e8e2d4'),
			[0.03, 0.014, 0.025]
		),
		knob(0.012, ceramic('#f6f2ea'), [0.03, 0.028, 0.025], 8),
		block([0.06, 0.008, 0.035], ceramic('#3e5a6a'), [0.0, 0.014, -0.03], 0.004),
		block([0.03, 0.01, 0.014], ceramic('#c9572a'), [0.0, 0.022, -0.03], 0.004),
		pole(0.0016, [-0.06, 0.02, -0.045], [0.06, 0.02, -0.045], cedar(), 4),
		pole(0.0016, [-0.06, 0.02, -0.04], [0.06, 0.02, -0.04], cedar(), 4)
	]);

/** A hibachi: a round glazed brazier with glowing charcoal and an iron kettle (tetsubin) steaming on a trivet. */
export const hibachi = (): Group =>
	group([
		mesh(
			lathe(
				'rk-hibachi',
				[
					[0, 0],
					[0.1, 0],
					[0.12, 0.06],
					[0.11, 0.14],
					[0.095, 0.15],
					[0, 0.15]
				],
				20
			),
			ceramic('#3e4c5a')
		),
		mesh(
			slab(0.18, 0.18, 0.01, 0.09),
			painted('#b8b0a2', undefined, 0.95),
			[0, 0.145, 0],
			0,
			false
		),
		...[0, 1, 2, 3].map((i) =>
			knob(
				0.016,
				glow('#3a1a10', '#ff5a1a', 1.6),
				[Math.cos(i * 1.7) * 0.03, 0.158, Math.sin(i * 1.7) * 0.03],
				6
			)
		),
		mesh(
			lathe(
				'rk-tetsubin',
				[
					[0, 0],
					[0.04, 0],
					[0.06, 0.03],
					[0.055, 0.06],
					[0.025, 0.075],
					[0.012, 0.085],
					[0, 0.085]
				],
				16
			),
			iron(),
			[0, 0.17, 0]
		),
		pole(0.006, [0.05, 0.2, 0], [0.085, 0.235, 0], iron(), 5),
		// the bail: a half ring arching over the lid
		mesh(new TorusGeometry(0.045, 0.004, 5, 14, pi), iron(), [0, 0.245, 0]),
		anchor(
			'steam',
			{
				label: 'Kettle',
				count: 18,
				life: 2.2,
				rise: 0.2,
				spread: 0.004,
				drift: 0.03,
				size: [0.012, 0.05],
				opacity: 0.32
			},
			[0.088, 0.24, 0]
		),
		anchor(
			'glow',
			{
				label: 'Kettle',
				radius: 0.3,
				color: '#ff7a2a',
				strength: 0.22,
				mode: 'flicker',
				speed: 0.8
			},
			[0, 0.005, 0]
		)
	]);

/** A bonbori: a silk-shaded lamp on a turned lacquer stand. */
export const bonbori = (h: number): Group =>
	group([
		mesh(
			lathe(
				'rk-bonbori',
				[
					[0, 0],
					[0.06, 0],
					[0.05, 0.02],
					[0.012, 0.03],
					[0.01, h * 0.7],
					[0, h * 0.7]
				],
				14
			),
			shu()
		),
		mesh(
			lathe(
				'rk-bonbori-shade',
				[
					[0.03, 0],
					[0.065, 0.03],
					[0.068, 0.11],
					[0.05, 0.15],
					[0.03, 0.15]
				],
				16
			),
			washiLit(),
			[0, h * 0.7, 0]
		),
		anchor(
			'flame',
			{ label: 'Lamplight', width: 0.012, height: 0.025, speed: 0.7, nudge: 0.07, opacity: 0.6 },
			[0, h * 0.7 + 0.06, 0]
		)
	]);

/** The sake flask (tokkuri) knocked over, sake spilt across the runner, a cup rolled away. */
export const spiltSake = (seed: number): Group => {
	const tokkuri = mesh(
		lathe(
			'rk-tokkuri',
			[
				[0, 0],
				[0.025, 0],
				[0.03, 0.04],
				[0.012, 0.075],
				[0.014, 0.09],
				[0, 0.09]
			],
			12
		),
		ceramic('#e6dcc4')
	);
	return group([
		spill(0.08, seed, ceramic('#e8e4d2'), [0.06, 0.0015, 0]),
		lay(group([tokkuri]), 0, pi / 2 - 0.05, 0.2),
		group([lay(yunomi('#f2efe6'), pi / 2, 0, 1.2)], [0.16, 0, 0.07])
	]);
};

/** A rice bowl broken in three on the floor. */
export const brokenBowl = (seed: number): Group => {
	const r = rng(seed);
	return group(
		[0, 1, 2].map((i) => {
			const shard = mesh(
				lathe(
					`rk-shard${i}`,
					[
						[0, 0],
						[0.012, 0],
						[0.02, 0.018],
						[0.018, 0.02],
						[0, 0.012]
					],
					4
				),
				shu(),
				[(r() - 0.5) * 0.1, 0.004, (r() - 0.5) * 0.08]
			);
			shard.rotation.set(1.2 + r(), r() * TAU, 0.3);
			shard.scale.set(1, 1, 0.5);
			return shard;
		})
	);
};

// ---------------------------------------------------------------------------------------------
// Engawa
// ---------------------------------------------------------------------------------------------

/** A rattan easy chair, the ryokan's window-nook chair, facing +z. */
export const rattanChair = (): Group => {
	const cane = wood('#b88a52', undefined, 0.4);
	return group([
		block([0.2, 0.05, 0.19], cane, [0, 0.08, 0], 0.02),
		mesh(puffy(0.18, 0.03, 0.17, 0.02, 0.5), fabric('#e9e0cc'), [0, 0.145, 0.01]),
		block([0.2, 0.2, 0.04], cane, [0, 0.1, -0.1], 0.02),
		...[-1, 1].map((s) => block([0.03, 0.1, 0.19], cane, [s * 0.11, 0.1, 0], 0.012)),
		...[-1, 1].flatMap((sx) =>
			[-1, 1].map((sz) => block([0.02, 0.08, 0.02], cane, [sx * 0.08, 0, sz * 0.07], 0.006))
		)
	]);
};

/** A little round table between the chairs, with a teapot and two cups. */
export const nookTable = (): Group =>
	group([
		mesh(slab(0.18, 0.18, 0.016, 0.09), cedar(), [0, 0.16, 0]),
		mesh(rod(0.012, 0.16, 8), cedar()),
		mesh(slab(0.1, 0.1, 0.01, 0.05), cedar()),
		group([kyusu()], [0, 0.176, 0]),
		group([yunomi()], [0.05, 0.176, 0.04]),
		group([yunomi()], [-0.05, 0.176, -0.03])
	]);

/** The fūrin itself: a small glass bell with a clapper and a paper strip, hanging from its origin. */
export const furinModel = (): Group =>
	group([
		pole(0.0012, [0, 0, 0], [0, -0.05, 0], painted('#e8e0cc'), 3),
		mesh(
			lathe(
				'rk-furin',
				[
					[0, 0.028],
					[0.012, 0.026],
					[0.02, 0.012],
					[0.022, 0],
					[0.02, 0]
				],
				14
			),
			glow('#cfe6f0', '#7ab8e0', 0.25),
			[0, -0.078, 0]
		),
		pole(0.001, [0, -0.06, 0], [0, -0.1, 0], painted('#e8e0cc'), 3),
		block([0.024, 0.06, 0.002], painted('#e8483a', undefined, 0.8), [0, -0.16, 0], 0.001)
	]);

/** A fūrin hanging from a bamboo stand by the engawa's glass; the ambient layer sways it in the breeze. */
export const furinStand = (): Group => {
	const bamboo = painted('#a8a058', undefined, 0.5);
	const H = 0.5;
	return group([
		block([0.12, 0.02, 0.12], darkWood(), [0, 0, 0], 0.004),
		pole(0.008, [0, 0, 0], [0, H, 0], bamboo, 8),
		pole(0.006, [0, H - 0.01, 0], [0, H - 0.01, 0.12], bamboo, 6),
		group([standIn(furinModel(), 'Wind chime')], [0, H - 0.015, 0.11]),
		anchor('furin', { label: 'Wind chime' }, [0, H - 0.015, 0.11])
	]);
};

/** The tea tray upset on the engawa boards: the tray on edge, a cup rolled, tea spilt. */
export const upsetTray = (seed: number): Group =>
	group([
		spill(0.09, seed, ceramic('#8a7a3a'), [0, 0.0015, 0.03]),
		lay(group([block([0.16, 0.01, 0.16], urushi(), [0, 0, 0], 0.03)]), pi / 2 - 0.25, 0, 0.3),
		group([lay(yunomi(), pi / 2, 0, 2)], [0.1, 0, 0.08])
	]);

/** One geta sandal kicked over, its thong uppermost. */
export const kickedGeta = (): Group => {
	const g = group([
		block([0.05, 0.008, 0.11], hinokiWood(), [0, 0.02, 0], 0.004),
		...[-1, 1].map((s) => block([0.045, 0.02, 0.012], hinokiWood(), [0, 0, s * 0.03], 0.002)),
		pole(0.003, [0, 0.03, 0.04], [0.018, 0.03, -0.02], fabric('#2a2a4a'), 4),
		pole(0.003, [0, 0.03, 0.04], [-0.018, 0.03, -0.02], fabric('#2a2a4a'), 4)
	]);
	return lay(g, pi - 0.3, 0.2, 0.5);
};

// ---------------------------------------------------------------------------------------------
// Walls and windows
// ---------------------------------------------------------------------------------------------

/** A shoji window `w` × `h` (origin at the sill's middle): lit paper behind a kumiko lattice. */
export const shojiWindow = (w: number, h: number, frame: Material): Group => {
	const b = 0.03;
	const parts: Object3D[] = [
		mesh(rbox(w, h, 0.008, 0.002), washiLit(), [0, h / 2, -0.02], 0, false),
		block([w, b, 0.05], frame, [0, 0, 0], 0.004),
		block([w, b, 0.05], frame, [0, h - b, 0], 0.004),
		block([b, h, 0.05], frame, [-w / 2 + b / 2, 0, 0], 0.004),
		block([b, h, 0.05], frame, [w / 2 - b / 2, 0, 0], 0.004),
		// the sill inside and the lintel's rail (kamoi)
		block([w + 0.1, 0.025, 0.1], frame, [0, -0.025, 0.04], 0.005),
		block([w + 0.1, 0.035, 0.03], frame, [0, h, 0.04], 0.005)
	];
	const cols = Math.max(2, Math.round(w / 0.1));
	for (let i = 1; i < cols; i++)
		parts.push(block([0.008, h - b * 2, 0.012], frame, [-w / 2 + (i * w) / cols, b, -0.01], 0.002));
	for (let j = 1; j < 5; j++)
		parts.push(block([w - b * 2, 0.008, 0.012], frame, [0, (j * h) / 5 - 0.004, -0.01], 0.002));
	return group(parts);
};

/** A noren: an indigo split curtain hanging in a doorway, `w` wide, a white wave along its hem. */
export const noren = (w: number, h: number): Group => {
	const panels = 3;
	const pw = w / panels - 0.006;
	return group([
		pole(0.006, [-w / 2 - 0.03, 0, 0.012], [w / 2 + 0.03, 0, 0.012], darkWood(), 6),
		...Array.from({ length: panels }, (_, i) => {
			const x = -w / 2 + (i + 0.5) * (w / panels);
			return group([
				mesh(rbox(pw, h, 0.004, 0.001), fabric('#24345a', undefined, true), [x, -h / 2, 0.012]),
				mesh(rbox(pw, 0.02, 0.005, 0.001), fabric('#efe9dc', undefined, true), [
					x,
					-h + 0.04,
					0.012
				])
			]);
		})
	]);
};

/** A framed calligraphy board (gaku): dark wood frame, white ground, a few brush marks. */
export const gaku = (w: number, h: number): Group => {
	const strokes = [0.25, 0.5, 0.75].map((t, i) =>
		block(
			[h * 0.32, h * 0.12 + i * 0.01, 0.002],
			painted('#1a1612', undefined, 0.7),
			[-w / 2 + w * t, -h * 0.5, 0.012],
			0.001
		)
	);
	return group([
		mesh(rbox(w, h, 0.018, 0.004), darkWood(), [0, -h / 2, 0.006]),
		mesh(rbox(w - 0.03, h - 0.03, 0.004, 0.001), painted('#efe7d4', undefined, 0.85), [
			0,
			-h / 2,
			0.016
		]),
		...strokes
	]);
};

/** A hanging bamboo vase with a maple sprig, for a pillar or a wall. */
export const hangingVase = (): Group =>
	group([
		mesh(rod(0.022, 0.16, 10), painted('#a8a058', undefined, 0.5), [0, -0.2, 0.025]),
		group([mapleSprig(0.14, 9)], [0, -0.06, 0.025])
	]);

/** A tiled eave along the top of an outer wall's outside: grey kawara over a dark fascia. */
export const eave = (len: number): Group => {
	const tile = painted('#4a4c52', undefined, 0.55);
	const n = Math.round(len / 0.09);
	const parts: Object3D[] = [
		block([len, 0.05, 0.03], darkWood(), [0, -0.05, 0.015], 0.004),
		mesh(rbox(len, 0.02, 0.2, 0.004), tile, [0, 0.0, 0.1]).rotateX(0.32)
	];
	for (let i = 0; i < n; i++) {
		const ridge = mesh(rod(0.012, 0.21, 6), tile, [-len / 2 + (i + 0.5) * (len / n), 0.012, 0.0]);
		ridge.rotation.x = pi / 2 + 0.32;
		parts.push(ridge);
	}
	return group(parts);
};

/** Sliding glass doors (garasu-do) slid open in a wide opening: thin frames, a little glass. */
export const glassDoors = (w: number, h: number, frame: Material): Group => {
	const panes = Math.max(2, Math.round(w / 0.5));
	const pw = w / panes;
	const parts: Object3D[] = [
		block([w + 0.06, 0.03, 0.09], frame, [0, -0.03, 0.02], 0.004),
		block([w + 0.06, 0.04, 0.06], frame, [0, h, 0.02], 0.004)
	];
	// two doors slid together at each end; the middle stands open onto the garden
	for (const i of [0, panes - 1]) {
		const x = -w / 2 + (i + 0.5) * pw;
		const z = i === 0 ? 0.0 : 0.03;
		parts.push(
			block([pw, 0.03, 0.02], frame, [x, 0, z], 0.003),
			block([pw, 0.03, 0.02], frame, [x, h - 0.03, z], 0.003),
			block([0.03, h, 0.02], frame, [x - pw / 2 + 0.015, 0, z], 0.003),
			block([0.03, h, 0.02], frame, [x + pw / 2 - 0.015, 0, z], 0.003),
			block([pw - 0.04, 0.012, 0.02], frame, [x, h * 0.3, z], 0.002),
			mesh(rbox(pw - 0.05, h - 0.06, 0.004, 0.001), glass('#a8bcc0'), [x, h / 2, z], 0, false)
		);
	}
	return group(parts);
};

/** A go board (goban) on its four carved feet, a game left half played, two stone pots. */
export const goban = (seed: number): Group => {
	const r = rng(seed);
	const stones = Array.from({ length: 14 }, (_, i) =>
		mesh(ball(0.007, 6), ceramic(i % 2 ? '#f4f2ec' : '#1a1a1c'), [
			(Math.floor(r() * 9) - 4) * 0.017,
			0.142,
			(Math.floor(r() * 9) - 4) * 0.017
		])
	);
	for (const s of stones) s.scale.y = 0.45;
	return group([
		block([0.17, 0.09, 0.17], wood('#d8b070', undefined, 0.6), [0, 0.05, 0], 0.006),
		...[-1, 1].flatMap((sx) =>
			[-1, 1].map((sz) =>
				block([0.03, 0.05, 0.03], wood('#c8a060', undefined, 0.6), [sx * 0.06, 0, sz * 0.06], 0.01)
			)
		),
		...Array.from({ length: 9 }, (_, i) =>
			block([0.14, 0.001, 0.0015], painted('#2a2016'), [0, 0.14, -0.068 + i * 0.017], 0.0005)
		),
		...Array.from({ length: 9 }, (_, i) =>
			block([0.0015, 0.001, 0.14], painted('#2a2016'), [-0.068 + i * 0.017, 0.14, 0], 0.0005)
		),
		...stones,
		...[-1, 1].map((s) =>
			mesh(
				lathe(
					'rk-gokei',
					[
						[0, 0],
						[0.025, 0],
						[0.03, 0.025],
						[0.02, 0.04],
						[0, 0.04]
					],
					12
				),
				wood('#6a3a1e', undefined, 1),
				[s * 0.14, 0, 0.04]
			)
		)
	]);
};
