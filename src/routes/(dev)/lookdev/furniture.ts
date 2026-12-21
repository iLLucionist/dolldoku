/**
 * SPIKE-002 (throwaway): furniture and props built from the kit. Each builder returns a group whose
 * origin is the floor point under the piece's center, front facing +z.
 */
import { DoubleSide, type Group, type Material, type Texture } from 'three';
import {
	arch,
	block,
	brass,
	ceramic,
	curtain,
	fabric,
	glow,
	group,
	iron,
	lathe,
	leaf,
	leafMat,
	mesh,
	painted,
	puffy,
	rbox,
	slab,
	turnedLeg,
	wood
} from './kit.ts';
import { rng, spine } from './textures.ts';

type V3 = [number, number, number];
const TAU = Math.PI * 2;

let spineTex: Texture | undefined;
const spineMap = (): Texture => (spineTex ??= spine());

/** Four turned legs at (±x, ±z). */
export const legs = (x: number, z: number, h: number, r: number, m: Material): Group =>
	group(
		[-1, 1].flatMap((sx) => [-1, 1].map((sz) => mesh(turnedLeg(h, r), m, [sx * x, 0, sz * z])))
	);

/** A small brass knob on a front face. */
export const knob = (at: V3): Group =>
	group(
		[
			mesh(
				lathe(
					'knob',
					[
						[0, 0],
						[0.018, 0.004],
						[0.012, 0.012],
						[0.02, 0.024],
						[0, 0.03]
					],
					8
				),
				brass(),
				[0, 0, 0]
			)
		],
		at
	).rotateX(Math.PI / 2);

/** A row of books on a shelf from x0 to x1 (books face +z), seeded for widths, heights and colors. */
export const books = (
	x0: number,
	x1: number,
	y: number,
	seed: number,
	maxH: number,
	colors: string[]
): Group => {
	const r = rng(seed);
	const out = [];
	let x = x0;
	while (x < x1 - 0.06) {
		const w = 0.045 + r() * 0.04;
		const h = maxH * (0.72 + r() * 0.26);
		const lean = r() < 0.08 && x + w + 0.05 < x1;
		const m = wood(colors[Math.floor(r() * colors.length)], spineMap(), 0.3);
		const b = mesh(rbox(w - 0.006, h, 0.24, 0.01), m, [x + w / 2, y + h / 2, 0]);
		if (lean) {
			b.rotation.z = -0.32;
			b.position.x += h * 0.15;
			b.position.y -= h * 0.03;
			x += 0.06;
		}
		out.push(b);
		x += w;
		if (r() < 0.06) x += 0.08; // a gap
	}
	return group(out);
};

const bookColors = [
	'#8c2f39',
	'#2f5d8c',
	'#b88a22',
	'#3d7a4a',
	'#6b4c8c',
	'#c4683a',
	'#e3d6bd',
	'#4a3b36'
];

/** A tall bookshelf (width along x) with crown, plinth, four shelves of books and a vase on top. */
export const bookshelf = (w: number, h: number, d: number, seed: number): Group => {
	const m = wood('#7a4a2a');
	const t = 0.04;
	const shelves = [0.12, 0.42, 0.72, 1.0].filter((y) => y < h - 0.15);
	return group([
		block([t, h, d], m, [-w / 2 + t / 2, 0, 0], 0.012),
		block([t, h, d], m, [w / 2 - t / 2, 0, 0], 0.012),
		block([w, 0.02, 0.01], m, [0, 0, -d / 2 + 0.01], 0.004),
		block([w, h, 0.02], painted('#3b2a22'), [0, 0, -d / 2 + 0.02], 0.004),
		block([w + 0.06, 0.06, d + 0.05], m, [0, h, 0.01], 0.02),
		block([w + 0.1, 0.03, d + 0.08], m, [0, h + 0.06, 0.02], 0.012),
		block([w, 0.1, d], m, [0, 0, 0.005], 0.015),
		...shelves.map((y) => block([w - 2 * t, 0.025, d - 0.02], m, [0, y, 0], 0.008)),
		...shelves.map((y, i) =>
			books(
				-w / 2 + t + 0.02,
				w / 2 - t - 0.02,
				y + 0.025,
				seed + i,
				Math.min(0.27, (shelves[i + 1] ?? h) - y - 0.05),
				bookColors
			)
		),
		mesh(
			lathe('vase', [
				[0, 0],
				[0.05, 0],
				[0.07, 0.06],
				[0.05, 0.13],
				[0.025, 0.17],
				[0.035, 0.2],
				[0, 0.2]
			]),
			ceramic('#3c6e8f'),
			[w * 0.25, h + 0.09, 0]
		),
		mesh(
			lathe(
				'globe-stand',
				[
					[0, 0],
					[0.05, 0],
					[0.015, 0.02],
					[0.012, 0.08],
					[0, 0.08]
				],
				8
			),
			brass(),
			[-w * 0.25, h + 0.09, 0]
		),
		mesh(
			lathe(
				'globe',
				Array.from({ length: 13 }, (_, i): [number, number] => [
					Math.sin((i / 12) * Math.PI) * 0.07,
					0.07 - Math.cos((i / 12) * Math.PI) * 0.07
				])
			),
			painted('#5b8fa8'),
			[-w * 0.25, h + 0.17, 0]
		)
	]);
};

/** A plush armchair: rolled arms, tufted back, seat cushion, turned feet and a throw pillow. */
export const armchair = (color: string, accent: string): Group => {
	const f = fabric(color);
	return group([
		legs(0.24, 0.22, 0.08, 0.025, wood('#5a3620')),
		mesh(puffy(0.62, 0.16, 0.56, 0.06, 0.2), f, [0, 0.16, 0]),
		mesh(puffy(0.5, 0.12, 0.46, 0.06, 0.5), f, [0, 0.27, 0.03]),
		group([mesh(puffy(0.52, 0.42, 0.14, 0.07, 0.5), f, [0, 0, 0])], [0, 0.48, -0.22]).rotateX(
			-0.12
		),
		...[-1, 1].map((s) => mesh(rbox(0.13, 0.3, 0.58, 0.065), f, [s * 0.29, 0.29, 0])),
		...[-1, 1].map((s) => mesh(rbox(0.16, 0.08, 0.6, 0.04), f, [s * 0.29, 0.44, 0.0])),
		group([mesh(puffy(0.24, 0.07, 0.22, 0.04, 0.9), fabric(accent), [0, 0, 0])], [0.12, 0.45, -0.1])
			.rotateX(1.2)
			.rotateZ(0.4)
	]);
};

/** A sofa `len` wide with three seat cushions. */
export const sofa = (len: number, color: string, accent: string): Group => {
	const f = fabric(color);
	const cw = (len - 0.3) / 3;
	return group([
		legs(len / 2 - 0.08, 0.22, 0.07, 0.025, wood('#5a3620')),
		mesh(puffy(len, 0.16, 0.58, 0.06, 0.15), f, [0, 0.15, 0]),
		...[-1, 0, 1].map((i) =>
			mesh(puffy(cw - 0.01, 0.12, 0.46, 0.06, 0.5), f, [i * cw, 0.26, 0.04])
		),
		...[-1, 0, 1].map((i) =>
			group(
				[mesh(puffy(cw - 0.02, 0.36, 0.13, 0.06, 0.5), f, [0, 0, 0])],
				[i * cw, 0.48, -0.22]
			).rotateX(-0.12)
		),
		...[-1, 1].map((s) => mesh(rbox(0.14, 0.32, 0.6, 0.07), f, [s * (len / 2 - 0.07), 0.29, 0])),
		...[-1, 1].map((s) =>
			group(
				[mesh(puffy(0.22, 0.07, 0.2, 0.04, 0.9), fabric(accent), [0, 0, 0])],
				[s * (len / 2 - 0.27), 0.46, -0.1]
			)
				.rotateX(1.2)
				.rotateZ(-s * 0.35)
		)
	]);
};

/** A round pedestal table with a molded top. */
export const roundTable = (r: number, h: number, m: Material): Group =>
	group([
		mesh(
			lathe(
				`tbltop${r}`,
				[
					[0, h - 0.04],
					[r - 0.02, h - 0.04],
					[r, h - 0.025],
					[r, h - 0.01],
					[r - 0.01, h],
					[0, h]
				],
				14
			),
			m,
			[0, 0, 0]
		),
		mesh(
			lathe(
				`ped${h}`,
				[
					[0, 0],
					[0.16, 0],
					[0.17, 0.02],
					[0.08, 0.06],
					[0.05, 0.12],
					[0.07, h * 0.3],
					[0.035, h * 0.55],
					[0.06, h * 0.8],
					[0.05, h - 0.04],
					[0, h - 0.04]
				],
				14
			),
			m
		)
	]);

/** A dining chair: turned legs, seat with a cushion, arched back with three spindles. */
export const chair = (m: Material, cushion: string): Group =>
	group([
		legs(0.13, 0.13, 0.26, 0.022, m),
		mesh(slab(0.34, 0.34, 0.03, 0.04), m, [0, 0.26, 0]),
		mesh(puffy(0.3, 0.05, 0.28, 0.03, 0.8), fabric(cushion), [0, 0.31, 0.01]),
		...[-1, 1].map((s) => mesh(turnedLeg(0.34, 0.018), m, [s * 0.14, 0.28, -0.15])),
		...[-1, 0, 1].map((s) => mesh(rbox(0.025, 0.22, 0.02, 0.01), m, [s * 0.065, 0.42, -0.15])),
		mesh(arch(0.34, 0.12, 0.035), m, [0, 0.53, -0.15])
	]);

/** A floor lamp: weighted base, brass stem, glowing pleated shade. Light sits at y ≈ 0.95. */
export const floorLamp = (shade: string): Group =>
	group([
		mesh(
			lathe('lampbase', [
				[0, 0],
				[0.13, 0],
				[0.13, 0.02],
				[0.06, 0.05],
				[0.02, 0.06],
				[0, 0.06]
			]),
			iron()
		),
		mesh(
			lathe(
				'stem',
				[
					[0, 0],
					[0.012, 0],
					[0.012, 0.8],
					[0.02, 0.82],
					[0.02, 0.85],
					[0, 0.85]
				],
				8
			),
			brass()
		),
		lampShade(0.16, 0.1, 0.22, shade, [0, 0.8, 0])
	]);

/** A conical shade, open at both ends, glowing from inside. */
export const lampShade = (rb: number, rt: number, h: number, color: string, at: V3): Group => {
	const pts: [number, number][] = Array.from({ length: 9 }, (_, i) => [
		rb + (rt - rb) * (i / 8) + (i % 2) * 0.004,
		(h * i) / 8
	]);
	return group(
		[
			mesh(
				lathe(`shade${rb},${rt},${h}`, pts, 16),
				glow(color, '#ffc27a', 1.6),
				[0, 0, 0],
				0,
				false
			)
		],
		at
	);
};

/** A table lamp: ceramic ginger-jar base and a glowing shade. Light sits at y ≈ 0.3. */
export const tableLamp = (base: string): Group =>
	group([
		mesh(
			lathe('tlbase', [
				[0, 0],
				[0.05, 0],
				[0.065, 0.04],
				[0.07, 0.1],
				[0.04, 0.16],
				[0.015, 0.18],
				[0, 0.18]
			]),
			ceramic(base)
		),
		lampShade(0.1, 0.06, 0.13, '#f6e6c8', [0, 0.17, 0])
	]);

/** A potted plant with a rosette of seeded, bent leaves. */
export const plant = (seed: number, scale = 1, potColor = '#b4643f'): Group => {
	const r = rng(seed);
	const greens = ['#4f8a4a', '#3f7a43', '#5f9a52', '#6aa35a'];
	const leaves = Array.from({ length: 16 }, (_, i) => {
		const a = i * 2.399 + r() * 0.3;
		const y = 0.2 + r() * 0.15 + (i / 16) * 0.08;
		const l = 0.18 + r() * 0.12;
		const lf = mesh(
			leaf(l, 0.055, 0.35 + r() * 0.3),
			leafMat(greens[i % greens.length]),
			[0, y, 0],
			a
		);
		lf.rotateZ(0.5 + r() * 0.5);
		return lf;
	});
	const g = group([
		mesh(
			lathe(
				'pot',
				[
					[0, 0],
					[0.11, 0],
					[0.13, 0.15],
					[0.15, 0.16],
					[0.15, 0.2],
					[0.135, 0.2],
					[0.13, 0.18],
					[0, 0.18]
				],
				14
			),
			ceramic(potColor)
		),
		mesh(
			lathe(
				'soil',
				[
					[0, 0],
					[0.128, 0],
					[0, 0.005]
				],
				8
			),
			painted('#3b2618'),
			[0, 0.18, 0]
		),
		...leaves
	]);
	g.scale.setScalar(scale);
	return g;
};

/** A four-poster-ish bed `w` wide, `l` long, head at -z: turned posts, arched headboard, puffy mattress, patchwork quilt and pillows. */
export const bed = (
	w: number,
	l: number,
	frame: string,
	quiltMap: Texture,
	pillow: string
): Group => {
	const m = wood(frame);
	return group([
		...[-1, 1].flatMap((sx) => [
			mesh(turnedLeg(0.68, 0.035), m, [sx * (w / 2 - 0.03), 0, -l / 2 + 0.04]),
			mesh(turnedLeg(0.42, 0.035), m, [sx * (w / 2 - 0.03), 0, l / 2 - 0.04])
		]),
		mesh(arch(w - 0.1, 0.55, 0.05), m, [0, 0.12, -l / 2 + 0.04]),
		mesh(arch(w - 0.1, 0.3, 0.04), m, [0, 0.1, l / 2 - 0.04]),
		block([w - 0.06, 0.1, l - 0.1], m, [0, 0.1, 0], 0.02),
		mesh(puffy(w - 0.1, 0.12, l - 0.14, 0.05, 0.2), fabric('#f5f0e6'), [0, 0.26, 0]),
		mesh(puffy(w - 0.02, 0.07, l * 0.66, 0.035, 0.6), fabric('#ffffff', quiltMap), [
			0,
			0.33,
			l * 0.15
		]),
		...[-1, 1].map((s) =>
			group(
				[mesh(puffy(w * 0.42, 0.09, 0.24, 0.045, 1.0), fabric(pillow), [0, 0, 0])],
				[s * w * 0.22, 0.38, -l / 2 + 0.22]
			).rotateX(-0.45)
		),
		mesh(puffy(w - 0.04, 0.05, 0.18, 0.025, 0.4), fabric('#c56a5a'), [0, 0.37, l / 2 - 0.2])
	]);
};

/** A chest of drawers `w` × `h` × `d` with brass knobs. */
export const drawers = (w: number, h: number, d: number, color: string, rows: number): Group => {
	const m = wood(color);
	const dh = (h - 0.12) / rows;
	return group([
		legs(w / 2 - 0.04, d / 2 - 0.04, 0.06, 0.02, m),
		block([w, h - 0.06, d], m, [0, 0.06, 0], 0.02),
		mesh(slab(w + 0.04, d + 0.03, 0.03, 0.02), m, [0, h, 0]),
		...Array.from({ length: rows }, (_, i) =>
			block(
				[w - 0.06, dh - 0.03, 0.02],
				wood(color, undefined, 1.3),
				[0, 0.1 + i * dh, d / 2],
				0.008
			)
		),
		...Array.from({ length: rows }, (_, i) => knob([0, 0.1 + i * dh + dh / 2 - 0.02, d / 2 + 0.01]))
	]);
};

/** A small vase with a few round flowers. */
export const flowers = (seed: number, vase: string): Group => {
	const r = rng(seed);
	const petals = ['#f4a6b8', '#f7d36b', '#ffffff', '#e07a5f'];
	return group([
		mesh(
			lathe(
				'fvase',
				[
					[0, 0],
					[0.035, 0],
					[0.045, 0.05],
					[0.02, 0.1],
					[0.028, 0.12],
					[0, 0.12]
				],
				14
			),
			ceramic(vase)
		),
		...Array.from({ length: 5 }, (_, i) => {
			const a = (i / 5) * TAU + r();
			return mesh(
				rbox(0.045, 0.03, 0.045, 0.02),
				painted(petals[i % petals.length], undefined, 0.7),
				[Math.cos(a) * 0.04, 0.15 + r() * 0.05, Math.sin(a) * 0.04]
			);
		}),
		...Array.from({ length: 4 }, (_, i) =>
			mesh(leaf(0.07, 0.02, 0.3), leafMat('#5f9a52'), [0, 0.12, 0], i * 1.7)
		)
	]);
};

/** A framed picture in the xy plane facing +z (bottom center at origin). */
export const frame = (w: number, h: number, art: Texture, gold = true): Group => {
	const m = gold ? brass() : wood('#5a3620');
	const b = 0.035;
	return group([
		block([w, b, 0.03], m, [0, 0, 0], 0.012),
		block([w, b, 0.03], m, [0, h - b, 0], 0.012),
		block([b, h, 0.03], m, [-w / 2 + b / 2, 0, 0], 0.012),
		block([b, h, 0.03], m, [w / 2 - b / 2, 0, 0], 0.012),
		block([w - b, h - b, 0.01], painted('#ffffff', art, 0.45), [0, b / 2, -0.005], 0.002)
	]);
};

/** A window opening `w` × `h` (bottom at origin, glass at z = 0, room on +z): frame, mullions, glowing pane, sill, rod and curtains. */
export const windowSet = (
	w: number,
	h: number,
	curtainColor: string,
	curtainMap?: Texture
): Group => {
	const m = painted('#f4ece0');
	const b = 0.04;
	const cm = fabric(curtainColor, curtainMap);
	(cm as { side?: number }).side = DoubleSide;
	return group([
		mesh(rbox(w, h, 0.01, 0.002), glow('#dfeaf2', '#fff1d6', 1.25), [0, h / 2, -0.02], 0, false),
		block([w + 0.06, b, 0.08], m, [0, -b, 0], 0.012),
		block([w + 0.12, 0.03, 0.14], m, [0, -0.01, 0.04], 0.012),
		block([w + 0.06, b, 0.08], m, [0, h, 0], 0.012),
		block([b, h, 0.08], m, [-w / 2 - b / 2 + 0.02, 0, 0], 0.012),
		block([b, h, 0.08], m, [w / 2 + b / 2 - 0.02, 0, 0], 0.012),
		block([0.025, h, 0.04], m, [0, 0, 0], 0.008),
		block([w, 0.025, 0.04], m, [0, h / 2, 0], 0.008),
		mesh(rbox(w + 0.5, 0.025, 0.025, 0.012), brass(), [0, h + 0.12, 0.1]),
		...[-1, 1].map((s) => mesh(curtain(0.3, h + 0.2, 3), cm, [s * (w / 2 + 0.1), -0.1, 0.1]))
	]);
};

/** A kitchen run `len` long (along x): base cupboards with doors, worktop, a cast-iron stove with a kettle, a wall shelf with jars. */
export const kitchen = (len: number): Group => {
	const m = painted('#9cb8a4');
	const doors = Math.floor((len - 0.5) / 0.32);
	return group([
		block([len, 0.48, 0.42], m, [0, 0, 0], 0.02),
		block([len - 0.06, 0.05, 0.38], painted('#3b2a22'), [0, 0, 0.01], 0.01),
		mesh(slab(len + 0.04, 0.46, 0.04, 0.02), wood('#c9a17a'), [0, 0.48, 0.01]),
		...Array.from({ length: doors }, (_, i) =>
			block([0.28, 0.34, 0.02], painted('#a9c4b0'), [-len / 2 + 0.2 + i * 0.32, 0.08, 0.215], 0.01)
		),
		...Array.from({ length: doors }, (_, i) => knob([-len / 2 + 0.3 + i * 0.32, 0.38, 0.225])),
		// stove at the far end
		block([0.46, 0.5, 0.44], iron(), [len / 2 - 0.25, 0, 0.01], 0.03),
		mesh(
			rbox(0.28, 0.18, 0.02, 0.01),
			glow('#3a1d10', '#ff7a2e', 0.9),
			[len / 2 - 0.25, 0.2, 0.235],
			0,
			false
		),
		...[-1, 1].map((s) =>
			mesh(
				lathe(
					'burner',
					[
						[0, 0],
						[0.07, 0],
						[0.07, 0.01],
						[0, 0.012]
					],
					14
				),
				iron(),
				[len / 2 - 0.25 + s * 0.1, 0.5, 0.01]
			)
		),
		mesh(
			lathe('kettle', [
				[0, 0],
				[0.07, 0],
				[0.085, 0.04],
				[0.075, 0.09],
				[0.035, 0.12],
				[0.02, 0.14],
				[0, 0.14]
			]),
			ceramic('#c8473a'),
			[len / 2 - 0.35, 0.51, 0.01]
		),
		// wall shelf with jars and plates
		block([len * 0.6, 0.03, 0.16], wood('#c9a17a'), [-len * 0.15, 0.9, -0.12], 0.01),
		...Array.from({ length: 4 }, (_, i) =>
			mesh(
				lathe(
					`jar${i % 2}`,
					[
						[0, 0],
						[0.04, 0],
						[0.042, 0.1 + (i % 2) * 0.03],
						[0.03, 0.12 + (i % 2) * 0.03],
						[0, 0.12 + (i % 2) * 0.03]
					],
					8
				),
				ceramic(['#e9d8a6', '#d98e73', '#9cc0d6', '#f1e9dc'][i]),
				[-len * 0.15 - 0.3 + i * 0.13, 0.93, -0.12]
			)
		),
		...Array.from({ length: 3 }, (_, i) =>
			group(
				[
					mesh(
						lathe(
							'plate',
							[
								[0, 0],
								[0.07, 0],
								[0.09, 0.012],
								[0.09, 0.016],
								[0, 0.006]
							],
							8
						),
						ceramic('#f6f1e7')
					)
				],
				[len * 0.2 + i * 0.1 - 0.1, 0.92 + 0.09, -0.17]
			).rotateX(Math.PI / 2 - 0.25)
		)
	]);
};

/** A teacup on a saucer. */
export const teacup = (color: string): Group =>
	group([
		mesh(
			lathe(
				'saucer',
				[
					[0, 0],
					[0.045, 0],
					[0.055, 0.008],
					[0, 0.004]
				],
				14
			),
			ceramic('#f8f3ea')
		),
		mesh(
			lathe(
				'cup',
				[
					[0, 0.004],
					[0.022, 0.004],
					[0.03, 0.025],
					[0.034, 0.045],
					[0.031, 0.045],
					[0, 0.03]
				],
				14
			),
			ceramic(color)
		)
	]);

/** A teapot. */
export const teapot = (color: string): Group =>
	group([
		mesh(
			lathe('teapot', [
				[0, 0],
				[0.055, 0],
				[0.075, 0.04],
				[0.07, 0.08],
				[0.04, 0.105],
				[0.025, 0.11],
				[0.012, 0.13],
				[0, 0.135]
			]),
			ceramic(color)
		),
		group([mesh(rbox(0.07, 0.018, 0.018, 0.008), ceramic(color))], [0.08, 0.07, 0]).rotateZ(0.7)
	]);

/** A fireplace against a wall (back at -z): painted surround, mantel, glowing fire and logs, candlesticks. */
export const fireplace = (): Group =>
	group([
		block([0.9, 0.75, 0.22], painted('#e8dccb'), [0, 0, 0], 0.03),
		block([0.5, 0.45, 0.05], painted('#2b211d'), [0, 0.02, 0.1], 0.02),
		mesh(slab(1.0, 0.3, 0.05, 0.03), wood('#6e4428'), [0, 0.75, 0.02]),
		block([1.0, 0.03, 0.34], painted('#c9b9a4'), [0, 0, 0.1], 0.01),
		...[-0.07, 0.07].map((x, i) =>
			group([mesh(rbox(0.3, 0.06, 0.06, 0.03), wood('#5a3620'))], [x * 0.2, 0.06, 0.1], 0.5 - i)
		),
		...[-0.08, 0, 0.08].map((x, i) =>
			mesh(
				lathe(
					'flame',
					[
						[0, 0],
						[0.05, 0.03],
						[0.03, 0.12],
						[0, 0.18 - i * 0.02]
					],
					8
				),
				glow('#ffb35c', '#ff8a2a', 3.2),
				[x, 0.1, 0.1],
				0,
				false
			)
		),
		...[-0.38, 0.38].map((x) =>
			mesh(
				lathe(
					'candlestick',
					[
						[0, 0],
						[0.03, 0],
						[0.012, 0.03],
						[0.01, 0.1],
						[0.022, 0.11],
						[0, 0.11]
					],
					8
				),
				brass(),
				[x, 0.8, 0.05]
			)
		),
		...[-0.38, 0.38].map((x) =>
			mesh(rbox(0.016, 0.08, 0.016, 0.006), painted('#fff8ea'), [x, 0.95, 0.05])
		),
		mesh(
			lathe(
				'clock',
				[
					[0, 0],
					[0.06, 0],
					[0.06, 0.02],
					[0, 0.02]
				],
				8
			),
			brass(),
			[0, 0.88, 0.05]
		).rotateX(Math.PI / 2)
	]);
