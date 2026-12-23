/**
 * SPIKE-002 (throwaway): Victorian furniture and fittings built from the kit: glazed bookcases,
 * Chesterfield and club chair, pedestal desk, globe, longcase clock, four-poster, washstand,
 * dressing table, cast-iron range, Welsh dresser, Belfast sink, marble fireplace with overmantel,
 * button-back settee, wingback, fringed table, upright piano, aspidistra, birdcage, sash windows
 * with heavy drapes, gilt frames and fringed lamps. Each builder returns a group whose origin is
 * the floor point under the piece's center, front facing +z (wall pieces: back on z = 0).
 * Everything is static; the house merges it into a few meshes per material. Round 5: pieces with
 * motion place ambient anchors (`ambient.ts`): candle flames, the parlour fire with embers and a
 * flickering hearth glow, steam from the kitchen kettle, the canary hopping in its cage. Round 2 of
 * the animations (`victorian-ambient.ts`): the cat on the parlour hearth rug, the moth at the library's
 * standard lamp, and a window's curtains stirring in a draught (`Dressing.draught`).
 */
import type { Group, Material, Mesh, Object3D, Texture } from 'three';
import { books, knob, legs } from './furniture.ts';
import {
	arch,
	ball,
	block,
	brass,
	ceramic,
	copper,
	curtain,
	disc,
	ellipse,
	fabric,
	gilt,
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
	slab,
	turnedLeg,
	wood
} from './kit.ts';
import { dial, glint, globeMap, metro, rng, tiled, willow } from './textures.ts';
import { anchor, tagged } from './ambient.ts';

type V3 = [number, number, number];
type P = [number, number][];
const TAU = Math.PI * 2;

/**
 * Each room's cabinet wood, so the rooms read apart even in their furniture: dark fumed oak in the
 * Gothic library, golden satinwood in the Aesthetic bedroom, Prussian-blue paint over scrubbed pine
 * in the kitchen, red-black rosewood in the parlour. `*2` is the figured face (doors, drawer fronts).
 */
export const WOOD = {
	oak: '#3b2817',
	oak2: '#4d3520',
	satin: '#b97f3c',
	satin2: '#cf9a52',
	rosewood: '#3e140e',
	prussian: '#2c4a7c',
	prussian2: '#3a5d94'
};

/** Lazily drawn shared textures (one canvas each per build). */
const tex = new Map<string, Texture>();
const once = (key: string, make: () => Texture): Texture =>
	tex.get(key) ?? tex.set(key, make()).get(key)!;

/** Forgets the shared textures (the kit disposes materials; textures go with the tree). */
export const resetVictorian = (): void => tex.clear();

/** A rod of radius `r` and length `len` centered on `at`, lying along an axis. */
export const bar = (
	r: number,
	len: number,
	m: Material,
	at: V3,
	axis: 'x' | 'y' | 'z' = 'x',
	segs = 8
): Mesh => {
	const o = mesh(
		lathe(
			`bar${r},${len}`,
			[
				[0, -len / 2],
				[r, -len / 2],
				[r, len / 2],
				[0, len / 2]
			],
			segs
		),
		m,
		at
	);
	if (axis === 'x') o.rotation.z = Math.PI / 2;
	if (axis === 'z') o.rotation.x = Math.PI / 2;
	return o;
};

/** A horizontal ring (torus) of radius `R` and tube `r`, centered on `at`. */
export const ring = (R: number, r: number, m: Material, at: V3, segs = 20): Mesh =>
	mesh(
		lathe(
			`ring${R},${r}`,
			Array.from({ length: 7 }, (_, i): [number, number] => [
				R + Math.cos((i / 6) * TAU) * r,
				Math.sin((i / 6) * TAU) * r
			]),
			segs
		),
		m,
		at
	);

/** A ball of radius `r` at `at`. */
const knop = (r: number, m: Material, at: V3, segs = 8): Mesh => mesh(ball(r, segs), m, at);

/** A flat oval (disc scaled to rx × ry) facing +z at `at`. */
const oval = (rx: number, ry: number, m: Material, at: V3): Mesh => {
	const o = mesh(disc(20), m, at, 0, false);
	o.scale.set(rx, ry, 1);
	return o;
};

/** Upholstery buttons in a half-drop grid over a w × h face at height y0..y0+h, depth z (facing +z). */
const buttons = (
	w: number,
	h: number,
	rows: number,
	cols: number,
	y0: number,
	z: number,
	m: Material
): Mesh[] =>
	Array.from({ length: rows }, (_, i) =>
		Array.from({ length: cols - (i % 2) }, (_, j) =>
			knop(
				0.008,
				m,
				[-w / 2 + ((j + 0.5 + (i % 2) * 0.5) * w) / cols, y0 + ((i + 0.5) * h) / rows, z],
				6
			)
		)
	).flat();

/** A ring of hanging fringe threads (lamp shades, tablecloths) of radius `r` at height `y`. */
const fringe = (r: number, y: number, len: number, n: number, m: Material): Mesh[] =>
	Array.from({ length: n }, (_, i) => {
		const a = (i / n) * TAU;
		return bar(0.0035, len, m, [Math.cos(a) * r, y - len / 2, Math.sin(a) * r], 'y', 4);
	});

/* ---------- fittings ---------- */

/** A gilt frame (outer moulding, dark liner, corner rosettes) around `art`, bottom center at origin, back on z = 0. */
export const giltFrame = (w: number, h: number, art: Texture): Group => {
	const g = gilt();
	const liner = wood('#2a1a12');
	const b = 0.035;
	const d = 0.03;
	return group([
		block([w, b, d], g, [0, 0, d / 2], 0.012),
		block([w, b, d], g, [0, h - b, d / 2], 0.012),
		block([b, h, d], g, [-w / 2 + b / 2, 0, d / 2], 0.012),
		block([b, h, d], g, [w / 2 - b / 2, 0, d / 2], 0.012),
		block([w - 2 * b + 0.01, 0.012, 0.016], liner, [0, b - 0.004, 0.016], 0.004),
		block([w - 2 * b + 0.01, 0.012, 0.016], liner, [0, h - b - 0.008, 0.016], 0.004),
		block([0.012, h - 2 * b, 0.016], liner, [-w / 2 + b + 0.002, b, 0.016], 0.004),
		block([0.012, h - 2 * b, 0.016], liner, [w / 2 - b - 0.002, b, 0.016], 0.004),
		block([w - 2 * b, h - 2 * b, 0.008], painted('#ffffff', art, 0.5), [0, b, 0.008], 0.002),
		...[-1, 1].flatMap((sx) =>
			[0, 1].map((k) => knop(0.016, g, [sx * (w / 2 - b / 2), b / 2 + k * (h - b), d + 0.004], 6))
		),
		// hanging cords up to the picture rail
		...[-1, 1].map((sx) => {
			const c = bar(0.0025, 0.3, brass(), [sx * w * 0.25, h + 0.14, 0.012], 'y', 4);
			c.rotation.z = sx * 0.35;
			return c;
		})
	]);
};

/** An oval gilt frame around `art` (portraits, samplers), centered at height `h`/2, back on z = 0. */
export const ovalFrame = (rx: number, ry: number, art: Texture): Group =>
	group([
		mesh(plate(`ovf${rx},${ry}`, ellipse(rx, ry, ry, 24), 0.02), gilt(), [0, 0, 0.01]),
		oval(rx - 0.02, ry - 0.02, painted('#ffffff', art, 0.5), [0, ry, 0.0215]),
		knop(0.014, gilt(), [0, 2 * ry + 0.01, 0.01], 6)
	]);

/** Options for a sash window's dressing. */
export type Dressing = {
	drape: Material;
	pelmet: Material;
	trim: Material;
	cafe?: Material;
	sill: number;
	/** The curtains stir in a draught now and then (ambient 'Curtains'): the drapes, or the café curtain. */
	draught?: boolean;
};

/**
 * A Victorian two-over-two sash window for a `w` × `h` hole: glass plane at z = 0 (mid-wall), room
 * on +z (face at z = 0.05). Deep sill, architrave, and either full-length drapes with tie-backs and a
 * pelmet, or a café curtain (kitchen). `sill` is the opening's height above the floor. With
 * `draught`, each drape (or the café curtain) gets a `draught` anchor at its foot (`victorian-ambient.ts`
 * stirs it).
 */
export const sashWindow = (w: number, h: number, o: Dressing): Group => {
	const frameM = painted('#f2ebdc');
	const b = 0.035;
	const face = 0.05;
	const parts: Object3D[] = [
		mesh(rbox(w, h, 0.01, 0.002), glow('#dfeaf2', '#fff1d6', 1.25), [0, h / 2, -0.02], 0, false),
		// sash frames and glazing bars
		block([w, b, 0.05], frameM, [0, 0, 0], 0.006),
		block([w, b, 0.05], frameM, [0, h - b, 0], 0.006),
		block([b, h, 0.05], frameM, [-w / 2 + b / 2, 0, 0], 0.006),
		block([b, h, 0.05], frameM, [w / 2 - b / 2, 0, 0], 0.006),
		block([w, 0.03, 0.06], frameM, [0, h / 2 - 0.015, 0.005], 0.006),
		block([0.014, h, 0.03], frameM, [0, 0, 0], 0.003),
		// architrave on the room face
		block([0.05, h + 0.05, 0.016], o.trim, [-w / 2 - 0.025, 0, face + 0.008], 0.005),
		block([0.05, h + 0.05, 0.016], o.trim, [w / 2 + 0.025, 0, face + 0.008], 0.005),
		block([w + 0.14, 0.05, 0.02], o.trim, [0, h, face + 0.01], 0.006),
		// deep sill with an apron
		block([w + 0.14, 0.03, 0.17], o.trim, [0, -0.03, 0.05], 0.008),
		block([w + 0.06, 0.06, 0.016], o.trim, [0, -0.09, face + 0.008], 0.005)
	];
	if (o.cafe) {
		parts.push(
			bar(0.006, w + 0.06, brass(), [0, h * 0.5, face + 0.05], 'x'),
			mesh(curtain(w + 0.04, h * 0.5 - 0.02, 5), o.cafe, [0, 0.0, face + 0.05], 0, false),
			...(o.draught
				? [
						anchor(
							'draught',
							{ label: 'Curtains', w: w + 0.04, len: h * 0.5 - 0.02, folds: 5, swing: 0.35 },
							[0, 0, face + 0.05]
						)
					]
				: [])
		);
	} else {
		const dw = 0.26;
		const len = o.sill + h + 0.12;
		parts.push(
			block([w + 0.62, 0.11, 0.07], o.pelmet, [0, h + 0.06, face + 0.07], 0.02),
			block([w + 0.64, 0.018, 0.075], o.trim, [0, h + 0.06, face + 0.075], 0.006),
			block([w + 0.66, 0.02, 0.09], o.trim, [0, h + 0.17, face + 0.06], 0.006),
			...[-1, 1].flatMap((s) => [
				mesh(
					curtain(dw, len, 3, 0.42, (s * dw) / 2),
					o.drape,
					[s * (w / 2 + dw / 2 - 0.02), -o.sill + 0.01, face + 0.06],
					0,
					false
				),
				...(o.draught
					? [
							anchor(
								'draught',
								{ label: 'Curtains', w: dw, len, pinch: 0.42, toward: (s * dw) / 2, side: s },
								[s * (w / 2 + dw / 2 - 0.02), -o.sill + 0.01, face + 0.06]
							)
						]
					: []),
				// tie-back: a gilt rosette with a tassel
				knop(0.016, gilt(), [s * (w / 2 + dw - 0.03), -o.sill + len * 0.4, face + 0.08], 6),
				bar(
					0.008,
					0.05,
					o.trim,
					[s * (w / 2 + dw - 0.03), -o.sill + len * 0.4 - 0.04, face + 0.08],
					'y',
					6
				)
			])
		);
	}
	return group(parts);
};

/** A fringed lamp shade glowing from inside, bottom radius `rb`, top `rt`, height `h`, at `at`. */
export const fringedShade = (
	rb: number,
	rt: number,
	h: number,
	color: string,
	fringeC: string,
	at: V3
): Group =>
	group(
		[
			mesh(
				lathe(
					`fshade${rb},${rt},${h}`,
					[
						[rb, 0],
						[rb * 0.98, h * 0.15],
						[(rb + rt) / 2 + 0.008, h * 0.55],
						[rt, h * 0.9],
						[rt * 0.8, h]
					],
					14
				),
				glow(color, '#ffbf73', 1.5),
				[0, 0, 0],
				0,
				false
			),
			...fringe(rb + 0.002, 0.004, 0.035, 22, fabric(fringeC))
		],
		at
	);

/** A standard (floor) reading lamp: turned brass column, weighted foot, fringed silk shade. Light at y ≈ 0.88. */
export const standardLamp = (shade: string, fringeC: string): Group =>
	group([
		mesh(
			lathe('stdfoot', [
				[0, 0],
				[0.12, 0],
				[0.12, 0.018],
				[0.07, 0.04],
				[0.03, 0.07],
				[0, 0.07]
			]),
			wood('#3a1c12')
		),
		mesh(turnedLeg(0.76, 0.02), brass(), [0, 0.06, 0]),
		fringedShade(0.15, 0.08, 0.17, shade, fringeC, [0, 0.78, 0]),
		// ambient: a moth circling the shade at night (victorian-ambient.ts)
		anchor('moth', { label: 'Moth' }, [0, 0.86, 0])
	]);

/** A bedside lamp: a bulbous ceramic base and a small fringed shade. Light at y ≈ 0.25. */
export const fringedTableLamp = (base: string, shade: string, fringeC: string): Group =>
	group([
		mesh(
			lathe('ftlbase', [
				[0, 0],
				[0.045, 0],
				[0.06, 0.04],
				[0.055, 0.09],
				[0.02, 0.13],
				[0.012, 0.17],
				[0, 0.17]
			]),
			ceramic(base)
		),
		fringedShade(0.09, 0.05, 0.11, shade, fringeC, [0, 0.16, 0])
	]);

/** A paraffin lamp: brass foot, tinted glass font, chimney and a frosted glowing globe. Light at y ≈ 0.22. */
export const oilLamp = (font: string): Group =>
	group([
		mesh(
			lathe('oilfoot', [
				[0, 0],
				[0.05, 0],
				[0.035, 0.02],
				[0.015, 0.06],
				[0.025, 0.08],
				[0, 0.08]
			]),
			brass()
		),
		mesh(
			lathe('oilfont', [
				[0, 0],
				[0.045, 0.02],
				[0.05, 0.05],
				[0.02, 0.08],
				[0, 0.08]
			]),
			ceramic(font),
			[0, 0.07, 0]
		),
		mesh(
			lathe('oilglobe', [
				[0.02, 0],
				[0.06, 0.04],
				[0.065, 0.08],
				[0.04, 0.12],
				[0.025, 0.13]
			]),
			glow('#fff3dc', '#ffc27a', 2.2),
			[0, 0.15, 0],
			0,
			false
		)
	]);

/** A candle's flame for the ambient layer, standing on the wick at `at`. */
const candleFlame = (at: V3): Object3D =>
	anchor('flame', { label: 'Candles', width: 0.014, height: 0.038, nudge: 0.012, speed: 0.8 }, at);

/** A pair of brass candlesticks with candles at ±x (mantels, pianos). */
const candlesticks = (x: number, y: number, z: number): Object3D[] =>
	[-1, 1].flatMap((s) => [
		mesh(
			lathe('vcandlestick', [
				[0, 0],
				[0.028, 0],
				[0.012, 0.02],
				[0.008, 0.07],
				[0.018, 0.08],
				[0, 0.08]
			]),
			brass(),
			[s * x, y, z]
		),
		bar(0.007, 0.06, painted('#fbf3e0'), [s * x, y + 0.11, z], 'y', 6),
		knop(0.006, glow('#ffd27a', '#ffb347', 3), [s * x, y + 0.147, z], 6),
		candleFlame([s * x, y + 0.143, z])
	]);

/* ---------- library ---------- */

const libraryBooks = [
	'#6b1f1f',
	'#1f3d2b',
	'#24324f',
	'#7a5a2a',
	'#2a1d18',
	'#8c6a2a',
	'#4a1c2c',
	'#5c3a1e'
];

/** A tall glazed bookcase: panelled cupboard below, three shelves of books behind glazing bars above, cornice and pediment. */
export const glazedBookcase = (w: number, h: number, d: number, seed: number): Group => {
	const m = wood(WOOD.oak);
	const m2 = wood(WOOD.oak2, undefined, 1.3);
	const lowH = 0.38;
	const du = d - 0.1;
	const zc = -0.05;
	const doors = w > 1.2 ? 3 : 2;
	const dw = w / doors;
	const top = h - 0.075;
	const shelfY = [0, 1, 2].map((k) => lowH + 0.025 + k * ((top - lowH - 0.025) / 3));
	const glazeZ = zc + du / 2 + 0.008;
	return group([
		block([w + 0.04, 0.06, d + 0.02], m, [0, 0, 0.01], 0.01),
		block([w, lowH - 0.06, d], m, [0, 0.06, 0], 0.01),
		...Array.from({ length: doors }, (_, i) => {
			const x = -w / 2 + dw * (i + 0.5);
			return [
				block([dw - 0.03, lowH - 0.13, 0.012], m2, [x, 0.09, d / 2], 0.004),
				block([dw - 0.1, lowH - 0.2, 0.014], m2, [x, 0.125, d / 2 + 0.006], 0.006),
				knob([x + (i % 2 ? -1 : 1) * (dw / 2 - 0.05), 0.24, d / 2 + 0.01])
			];
		}).flat(),
		block([w + 0.04, 0.025, d + 0.03], m, [0, lowH, 0.01], 0.008),
		block([0.035, top - lowH, du], m, [-w / 2 + 0.0175, lowH + 0.025, zc], 0.006),
		block([0.035, top - lowH, du], m, [w / 2 - 0.0175, lowH + 0.025, zc], 0.006),
		block(
			[w - 0.07, top - lowH, 0.01],
			painted('#1e120c'),
			[0, lowH + 0.025, zc - du / 2 + 0.005],
			0.002
		),
		...shelfY
			.slice(1)
			.map((y) => block([w - 0.07, 0.018, du - 0.01], m, [0, y - 0.018, zc], 0.004)),
		...shelfY.map((y, i) =>
			group(
				[
					books(
						-w / 2 + 0.05,
						w / 2 - 0.05,
						y,
						seed + i,
						Math.min(0.22, (shelfY[i + 1] ?? top) - y - 0.04),
						libraryBooks
					)
				],
				[0, 0, zc + 0.005]
			)
		),
		block([w, 0.035, du], m, [0, top, zc], 0.008),
		block([w + 0.06, 0.04, du + 0.05], m, [0, top + 0.035, zc + 0.01], 0.012),
		block([w + 0.1, 0.022, du + 0.08], m, [0, top + 0.075, zc + 0.02], 0.008),
		mesh(
			plate(
				`bcped${w}`,
				[
					[-0.32, 0],
					[-0.05, 0.11],
					[-0.05, 0.08],
					[-0.26, 0],
					[0.26, 0],
					[0.05, 0.08],
					[0.05, 0.11],
					[0.32, 0]
				],
				0.03
			),
			m,
			[0, top + 0.097, zc + 0.03]
		),
		mesh(
			lathe('urn', [
				[0, 0],
				[0.025, 0],
				[0.012, 0.015],
				[0.03, 0.04],
				[0.012, 0.07],
				[0, 0.08]
			]),
			gilt(),
			[0, top + 0.1, zc + 0.03]
		),
		// glazed doors: stiles, rails and two glazing bars each
		...Array.from({ length: doors }, (_, i) => {
			const x = -w / 2 + dw * (i + 0.5);
			const hh = top - lowH - 0.03;
			return [
				block([0.025, hh, 0.014], m2, [x - dw / 2 + 0.0125, lowH + 0.03, glazeZ], 0.003),
				block([0.025, hh, 0.014], m2, [x + dw / 2 - 0.0125, lowH + 0.03, glazeZ], 0.003),
				block([dw, 0.025, 0.014], m2, [x, lowH + 0.03, glazeZ], 0.003),
				block([dw, 0.025, 0.014], m2, [x, top - 0.025, glazeZ], 0.003),
				block([0.008, hh, 0.008], m2, [x, lowH + 0.03, glazeZ], 0.002),
				block([dw, 0.008, 0.008], m2, [x, lowH + 0.03 + hh / 3, glazeZ], 0.002),
				block([dw, 0.008, 0.008], m2, [x, lowH + 0.03 + (2 * hh) / 3, glazeZ], 0.002)
			];
		}).flat()
	]);
};

/** A longcase (grandfather) clock: plinth, trunk with a door, hood with a painted dial, arched top and finials. */
export const longcaseClock = (): Group => {
	const m = wood(WOOD.oak);
	const m2 = wood(WOOD.oak2, undefined, 1.3);
	return group([
		block([0.3, 0.05, 0.2], m, [0, 0, 0], 0.01),
		block([0.27, 0.26, 0.18], m, [0, 0.05, 0], 0.01),
		block([0.2, 0.5, 0.15], m, [0, 0.31, -0.01], 0.01),
		block([0.14, 0.38, 0.01], m2, [0, 0.36, 0.068], 0.004),
		knop(0.02, brass(), [0, 0.45, 0.075], 8),
		block([0.27, 0.03, 0.19], m, [0, 0.81, 0], 0.008),
		block([0.25, 0.25, 0.17], m, [0, 0.84, 0], 0.01),
		oval(0.085, 0.085, painted('#ffffff', once('dial', dial), 0.4), [0, 0.965, 0.0865]),
		...[-1, 1].map((s) => bar(0.012, 0.25, gilt(), [s * 0.11, 0.965, 0.08], 'y', 8)),
		mesh(arch(0.26, 0.12, 0.17), m, [0, 1.09, 0]),
		...[-0.11, 0, 0.11].map((x, i) =>
			knop(i === 1 ? 0.022 : 0.016, gilt(), [x, i === 1 ? 1.23 : 1.12, 0], 8)
		)
	]);
};

/** A Chesterfield (or club chair when short): leather base, rolled back and arms at one height, deep-buttoned back, bun feet. */
export const chesterfield = (len: number, color: string, backH = 0.46): Group => {
	const lm = leather(color);
	const bm = leather('#2a140a');
	const ax = len / 2 - 0.07;
	return group([
		...[-1, 1].flatMap((sx) =>
			[-1, 1].map((sz) => knop(0.03, wood('#2a160c'), [sx * (len / 2 - 0.07), 0.03, sz * 0.22], 8))
		),
		block([len, 0.14, 0.56], lm, [0, 0.05, 0], 0.03),
		mesh(puffy(len - 0.28, 0.08, 0.42, 0.03, 0.4), lm, [0, 0.23, 0.05]),
		block([len - 0.02, backH - 0.21, 0.14], lm, [0, 0.19, -0.21], 0.035),
		bar(0.06, len - 0.04, lm, [0, backH, -0.2], 'x', 12),
		...[-1, 1].flatMap((s) => [
			block([0.14, backH - 0.24, 0.56], lm, [s * ax, 0.19, 0], 0.035),
			bar(0.065, 0.58, lm, [s * (ax + 0.012), backH - 0.04, 0.0], 'z', 12),
			...buttons(0.42, backH - 0.3, 2, 4, 0.22, 0, bm).map((b) => {
				// buttons on the inner arm faces
				const [z, y] = [b.position.x, b.position.y];
				b.position.set(s * (ax - 0.072), y, z);
				return b;
			})
		]),
		...buttons(len - 0.3, backH - 0.28, 3, Math.round((len - 0.3) / 0.09), 0.28, -0.138, bm),
		bar(0.012, len - 0.04, bm, [0, 0.19, 0.282], 'x', 6)
	]);
};

/** A pedestal desk with a tooled leather top, drawers with brass knobs, a green banker's lamp, inkwell and papers. */
export const pedestalDesk = (): Group => {
	const w = 0.86;
	const d = 0.46;
	const m = wood(WOOD.oak);
	const m2 = wood(WOOD.oak2, undefined, 1.3);
	return group([
		...[-1, 1].flatMap((s) => [
			block([0.26, 0.36, d - 0.02], m, [s * (w / 2 - 0.13), 0, 0], 0.01),
			...[0, 1, 2].flatMap((i) => [
				block([0.22, 0.1, 0.012], m2, [s * (w / 2 - 0.13), 0.03 + i * 0.11, d / 2 - 0.01], 0.004),
				knob([s * (w / 2 - 0.13), 0.08 + i * 0.11, d / 2])
			])
		]),
		block([w - 0.5, 0.24, 0.015], m, [0, 0.12, -d / 2 + 0.03], 0.004),
		// SPIKE-004: the centre drawer is a live object (search-props.ts), so its front is left out of the merge
		Object.assign(block([w - 0.54, 0.05, 0.012], m2, [0, 0.3, d / 2 - 0.01], 0.004), {
			visible: false
		}),
		mesh(slab(w + 0.02, d + 0.02, 0.03, 0.01), m, [0, 0.36, 0]),
		block([w - 0.1, 0.004, d - 0.1], leather('#24452e'), [0, 0.39, 0], 0.001),
		// banker's lamp
		mesh(
			lathe('bankbase', [
				[0, 0],
				[0.05, 0],
				[0.05, 0.01],
				[0.02, 0.02],
				[0, 0.02]
			]),
			brass(),
			[0.26, 0.394, -0.12]
		),
		bar(0.006, 0.13, brass(), [0.26, 0.46, -0.12], 'y', 6),
		mesh(
			rbox(0.15, 0.04, 0.07, 0.02),
			glow('#1f6a3c', '#7ad89a', 0.7, 0),
			[0.26, 0.535, -0.11],
			0,
			true
		),
		// inkwell, papers and a stack of books
		mesh(
			lathe('inkwell', [
				[0, 0],
				[0.025, 0],
				[0.025, 0.03],
				[0.01, 0.04],
				[0, 0.045]
			]),
			glass('#2a3440'),
			[-0.05, 0.394, -0.12]
		),
		// (SPIKE-004: the desk's loose paper and book stack are left out: paper means a clue)
		...[
			block(
				[0.17, 0.004, 0.12],
				painted('#f4ecd8', undefined, 0.8),
				[-0.08, 0.394, 0.03],
				0.001,
				0.2
			),
			block([0.14, 0.025, 0.1], leather('#6b1f1f'), [-0.3, 0.394, -0.1], 0.006, -0.1),
			block([0.13, 0.022, 0.095], leather('#1f3d2b'), [-0.3, 0.419, -0.1], 0.006, 0.08)
		].map((m) => Object.assign(m, { visible: false }))
	]);
};

/** A library globe on a turned stand: horizon ring, brass meridian, parchment globe tilted on its axis. */
export const globe = (): Group => {
	const g = group(
		[
			mesh(
				lathe(
					'globeball',
					Array.from({ length: 11 }, (_, i): [number, number] => [
						Math.sin((i / 10) * Math.PI) * 0.12,
						-Math.cos((i / 10) * Math.PI) * 0.12
					]),
					18
				),
				painted('#ffffff', once('globe', globeMap), 0.5)
			),
			(() => {
				const r = ring(0.132, 0.005, brass(), [0, 0, 0], 24);
				r.rotation.x = Math.PI / 2;
				return r;
			})()
		],
		[0, 0.5, 0]
	);
	g.rotation.z = 0.4;
	return group([
		mesh(
			lathe('globestand', [
				[0, 0],
				[0.13, 0],
				[0.13, 0.02],
				[0.05, 0.04],
				[0.03, 0.12],
				[0.045, 0.2],
				[0.02, 0.3],
				[0.03, 0.36],
				[0, 0.37]
			]),
			wood(WOOD.oak)
		),
		...[0, 1, 2].map((i) => {
			const a = (i / 3) * TAU;
			const s = bar(
				0.01,
				0.16,
				wood(WOOD.oak),
				[Math.cos(a) * 0.1, 0.42, Math.sin(a) * 0.1],
				'y',
				6
			);
			s.rotation.set(Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5);
			return s;
		}),
		ring(0.15, 0.012, wood(WOOD.oak2), [0, 0.5, 0], 24),
		g
	]);
};

/* ---------- bedroom ---------- */

/** A four-poster bed `w` wide and `l` long (head at -z): turned posts with finials, an open tester with a valance, tied drapes at the foot, quilted coverlet, pillows and bolster. */
export const fourPoster = (
	w: number,
	l: number,
	drape: Material,
	coverlet: Material,
	sheet: Material
): Group => {
	const m = wood(WOOD.satin);
	const ph = 1.1;
	const px = w / 2 - 0.03;
	const pz = l / 2 - 0.03;
	const post = lathe('bedpost', [
		[0, 0],
		[0.035, 0],
		[0.035, 0.32],
		[0.025, 0.36],
		[0.032, 0.42],
		[0.02, 0.5],
		[0.026, 0.75],
		[0.018, 0.95],
		[0.026, 1.0],
		[0.022, ph],
		[0, ph]
	]);
	const valance = (len: number, at: V3, rotY: number): Mesh =>
		mesh(curtain(len, 0.13, Math.round(len / 0.12)), drape, at, rotY, false);
	return group([
		...[-1, 1].flatMap((sx) =>
			[-1, 1].flatMap((sz) => [
				mesh(post, m, [sx * px, 0, sz * pz]),
				knop(0.03, m, [sx * px, ph + 0.025, sz * pz], 8)
			])
		),
		...[-1, 1].map((s) => block([w, 0.04, 0.03], m, [0, ph - 0.05, s * pz], 0.008)),
		...[-1, 1].map((s) => block([0.03, 0.04, l], m, [s * px, ph - 0.05, 0], 0.008)),
		valance(w + 0.02, [0, ph - 0.17, pz + 0.02], 0),
		valance(l + 0.02, [px + 0.02, ph - 0.17, 0], Math.PI / 2),
		valance(l + 0.02, [-px - 0.02, ph - 0.17, 0], Math.PI / 2),
		mesh(curtain(w - 0.06, ph - 0.12, 6), drape, [0, 0.08, -pz - 0.005], 0, false),
		...[-1, 1].map((s) =>
			mesh(
				curtain(0.22, ph - 0.12, 3, 0.45, -0.11),
				drape,
				[s * (px + 0.03), 0.04, pz - 0.12],
				Math.PI / 2,
				false
			)
		),
		mesh(arch(w - 0.06, 0.55, 0.04), m, [0, 0.12, -pz]),
		mesh(arch(w - 0.2, 0.36, 0.02), fabric('#d9785e'), [0, 0.22, -pz + 0.025]),
		block([w - 0.06, 0.24, 0.03], m, [0, 0.08, pz], 0.008),
		...[-1, 1].map((s) => block([0.03, 0.1, l - 0.06], m, [s * px, 0.1, 0], 0.008)),
		mesh(puffy(w - 0.08, 0.12, l - 0.08, 0.04, 0.15), sheet, [0, 0.27, 0]),
		mesh(puffy(w + 0.02, 0.05, l * 0.68, 0.02, 0.45), coverlet, [0, 0.345, l * 0.14]),
		...[-1, 1].map((s) =>
			block([0.012, 0.15, l * 0.68], coverlet, [s * (w / 2 + 0.008), 0.18, l * 0.14], 0.004)
		),
		block([w + 0.02, 0.15, 0.012], coverlet, [0, 0.18, l * 0.14 + l * 0.34], 0.004),
		block([w - 0.04, 0.014, 0.09], sheet, [0, 0.36, -l / 2 + 0.38], 0.005),
		...[-1, 1].map((s) =>
			group(
				[mesh(puffy(w * 0.4, 0.08, 0.2, 0.04, 1.0), sheet, [0, 0, 0])],
				[s * w * 0.21, 0.4, -l / 2 + 0.2]
			).rotateX(-0.5)
		),
		bar(0.04, w - 0.14, sheet, [0, 0.37, -l / 2 + 0.1], 'x', 10)
	]);
};

/** A marble-topped washstand with a splashback, lower shelf, towel rails, jug and basin. */
export const washstand = (marbleM: Material): Group => {
	const m = wood(WOOD.satin);
	const w = 0.5;
	const d = 0.26;
	const china = ceramic('#ffffff', once('willow', willow));
	return group([
		legs(w / 2 - 0.03, d / 2 - 0.03, 0.36, 0.016, m),
		block([w - 0.02, 0.06, d - 0.02], m, [0, 0.3, 0], 0.006),
		block([w - 0.06, 0.014, d - 0.06], m, [0, 0.07, 0], 0.004),
		mesh(slab(w + 0.02, d + 0.02, 0.025, 0.01), marbleM, [0, 0.36, 0]),
		block([w, 0.12, 0.02], marbleM, [0, 0.385, -d / 2 + 0.01], 0.006),
		block([w + 0.02, 0.015, 0.05], marbleM, [0, 0.505, -d / 2 + 0.02], 0.004),
		mesh(
			lathe(
				'basin',
				[
					[0, 0],
					[0.05, 0],
					[0.1, 0.04],
					[0.11, 0.05],
					[0.095, 0.045],
					[0, 0.02]
				],
				18
			),
			china,
			[0, 0.385, 0.01]
		),
		mesh(
			lathe(
				'ewer',
				[
					[0, 0],
					[0.04, 0],
					[0.055, 0.05],
					[0.04, 0.11],
					[0.03, 0.14],
					[0.045, 0.17],
					[0, 0.16]
				],
				14
			),
			china,
			[0.02, 0.43, 0.01]
		),
		...[-1, 1].map((s) => bar(0.006, d - 0.04, brass(), [s * (w / 2 + 0.02), 0.3, 0], 'z', 6)),
		block([0.01, 0.17, 0.15], fabric('#f4efe4'), [w / 2 + 0.02, 0.15, 0], 0.003)
	]);
};

/** A dressing table: kneehole with drawers, a swing oval mirror, scent bottles, a hairbrush and a doily. */
export const dressingTable = (): Group => {
	const m = wood(WOOD.satin);
	const m2 = wood(WOOD.satin2, undefined, 1.3);
	const w = 0.62;
	const d = 0.3;
	return group([
		legs(w / 2 - 0.03, d / 2 - 0.03, 0.28, 0.016, m),
		block([w, 0.08, d], m, [0, 0.28, 0], 0.008),
		...[-1, 1].flatMap((s) => [
			block([0.24, 0.06, 0.012], m2, [s * 0.16, 0.29, d / 2], 0.003),
			knob([s * 0.16, 0.31, d / 2 + 0.006])
		]),
		mesh(slab(w + 0.02, d + 0.02, 0.025, 0.01), m, [0, 0.36, 0]),
		mesh(
			lathe(
				'doily',
				[
					[0, 0],
					[0.11, 0],
					[0.115, 0.002],
					[0, 0.003]
				],
				14
			),
			fabric('#fbf7ee'),
			[0, 0.386, 0.02]
		),
		...[-1, 1].map((s) => mesh(turnedLeg(0.34, 0.014), m, [s * 0.2, 0.385, -0.08])),
		group(
			[
				mesh(plate('dtmirror', ellipse(0.16, 0.2, 0, 24), 0.02), m, [0, 0, 0]),
				oval(0.14, 0.18, painted('#ffffff', once('glint', glint), 0.15), [0, 0, 0.011])
			],
			[0, 0.6, -0.08]
		).rotateX(-0.08),
		...[
			['#7a4a8c', -0.18],
			['#d98aa0', -0.12],
			['#6aa08a', 0.15]
		].map(([c, x], i) =>
			mesh(
				lathe(`scent${i}`, [
					[0, 0],
					[0.02, 0],
					[0.022, 0.03 + i * 0.01],
					[0.006, 0.045 + i * 0.01],
					[0.01, 0.06 + i * 0.01],
					[0, 0.065 + i * 0.01]
				]),
				glass(c as string),
				[x as number, 0.386, 0.04]
			)
		),
		block([0.05, 0.015, 0.12], wood('#c9a26a'), [0.05, 0.386, 0.06], 0.006, 0.4)
	]);
};

/** A padded stool on turned legs. */
export const stool = (cover: Material): Group =>
	group([
		legs(0.1, 0.08, 0.2, 0.014, wood(WOOD.satin)),
		mesh(puffy(0.26, 0.06, 0.2, 0.025, 0.6), cover, [0, 0.23, 0])
	]);

/** A small bedside cabinet with a drawer. */
export const nightstand = (): Group => {
	const m = wood(WOOD.satin);
	return group([
		legs(0.11, 0.11, 0.1, 0.014, m),
		block([0.26, 0.26, 0.26], m, [0, 0.08, 0], 0.008),
		block([0.22, 0.06, 0.01], wood(WOOD.satin2, undefined, 1.3), [0, 0.26, 0.13], 0.003),
		knob([0, 0.29, 0.135]),
		mesh(slab(0.29, 0.29, 0.02, 0.01), m, [0, 0.34, 0])
	]);
};

/* ---------- kitchen ---------- */

/** A cast-iron range against a tiled splashback: oven doors, glowing firebox, brass rail, hob with a copper kettle, mantel shelf with hanging copper pans and a flue. */
export const range = (): Group => {
	const w = 0.72;
	const d = 0.4;
	const im = iron();
	const tiles = painted(
		'#ffffff',
		tiled(
			once('metroWhite', () => metro('#f1ece0', '#c9c0ae')),
			3,
			1
		),
		0.25
	);
	const shelf = wood('#6e4428');
	const panAt = (x: number, r: number, i: number): Object3D[] => {
		const pan = mesh(
			lathe(
				`pan${r}`,
				[
					[0, 0],
					[r, 0],
					[r + 0.006, 0.03],
					[r - 0.004, 0.03],
					[r - 0.008, 0.006],
					[0, 0.006]
				],
				14
			),
			copper(),
			[x, 0.56 - i * 0.02, -d / 2 + 0.035]
		);
		pan.rotation.x = Math.PI / 2;
		return [
			pan,
			bar(0.006, 0.09, copper(), [x, 0.56 - i * 0.02 + r + 0.04, -d / 2 + 0.05], 'y', 6)
		];
	};
	return group([
		block([w + 0.24, 0.3, 0.012], tiles, [0, 0.42, -d / 2 + 0.006], 0.003),
		block([w, 0.4, d - 0.04], im, [0, 0.02, 0.02], 0.02),
		block([w + 0.04, 0.03, d], im, [0, 0.42, 0], 0.008),
		block([w + 0.06, 0.02, d + 0.02], im, [0, 0, 0], 0.006),
		...[-1, 1].flatMap((s) => [
			block([0.2, 0.22, 0.014], im, [s * 0.22, 0.12, d / 2], 0.006),
			bar(0.007, 0.12, brass(), [s * 0.22, 0.3, d / 2 + 0.02], 'x', 6),
			ring(0.06, 0.008, im, [s * 0.18, 0.455, 0], 14)
		]),
		block([0.18, 0.13, 0.012], glow('#4a1a08', '#ff6a1a', 1.8), [0, 0.13, d / 2 + 0.002], 0.003),
		...[-0.06, -0.02, 0.02, 0.06].map((x) =>
			bar(0.005, 0.13, im, [x, 0.195, d / 2 + 0.012], 'y', 4)
		),
		bar(0.008, w + 0.06, brass(), [0, 0.36, d / 2 + 0.05], 'x', 8),
		...[-1, 1].map((s) =>
			block([0.012, 0.012, 0.05], brass(), [s * (w / 2 + 0.02), 0.354, d / 2 + 0.025], 0.003)
		),
		bar(0.035, 0.36, im, [0.24, 0.62, -d / 2 + 0.05], 'y', 10),
		// copper kettle on the hob
		mesh(
			lathe('kettle2', [
				[0, 0],
				[0.06, 0],
				[0.075, 0.035],
				[0.065, 0.08],
				[0.03, 0.1],
				[0.012, 0.12],
				[0, 0.12]
			]),
			copper(),
			[-0.18, 0.45, 0]
		),
		(() => {
			const h = ring(0.045, 0.006, brass(), [-0.18, 0.57, 0], 12);
			h.rotation.x = Math.PI / 2;
			return h;
		})(),
		(() => {
			const s = bar(0.01, 0.08, copper(), [-0.11, 0.53, 0], 'y', 6);
			s.rotation.z = -0.9;
			return s;
		})(),
		// mantel shelf on brackets, canisters and a pan rail
		block([w + 0.28, 0.025, 0.13], shelf, [0, 0.74, -d / 2 + 0.065], 0.006),
		...[-1, 1].map((s) =>
			block([0.02, 0.06, 0.1], shelf, [s * (w / 2 + 0.06), 0.68, -d / 2 + 0.05], 0.004)
		),
		...[
			['#f1ece0', -0.3],
			['#9fb08a', -0.18],
			['#f1ece0', -0.06]
		].map(([c, x], i) =>
			mesh(
				lathe(`canister${i % 2}`, [
					[0, 0],
					[0.035, 0],
					[0.035, 0.08 + (i % 2) * 0.02],
					[0.02, 0.09 + (i % 2) * 0.02],
					[0, 0.1 + (i % 2) * 0.02]
				]),
				ceramic(c as string),
				[x as number, 0.765, -d / 2 + 0.06]
			)
		),
		...candlesticks(0.4, 0.765, -d / 2 + 0.06).slice(4),
		// ambient: steam curling from the kettle's spout, the firebox's glow flickering on the floor
		anchor('steam', { label: 'Kettle', wind: [0.05, 0, 0] }, [-0.075, 0.56, 0]),
		anchor(
			'glow',
			{ label: 'Range glow', radius: [0.22, 0.16], strength: 0.22, color: '#ff7a2a' },
			[0, 0, d / 2 + 0.16]
		),
		bar(0.006, w + 0.1, brass(), [0, 0.715, -d / 2 + 0.05], 'x', 6),
		...panAt(-0.24, 0.07, 0),
		...panAt(-0.06, 0.055, 1),
		...panAt(0.1, 0.045, 2)
	]);
};

/** A Welsh dresser: painted base with drawers and panelled doors, scrubbed top, plate rack with blue-and-white china and hanging jugs. */
export const dresser = (w: number): Group => {
	const sage = painted(WOOD.prussian, undefined, 0.55);
	const sage2 = painted(WOOD.prussian2, undefined, 0.55);
	const pine = wood('#d2b07e', undefined, 0.4);
	const back = painted('#f0dfa6');
	const d = 0.3;
	const china = ceramic('#ffffff', once('willow', willow));
	const plateG = (r: number): ReturnType<typeof lathe> =>
		lathe(
			`vplate${r}`,
			[
				[0, 0],
				[r * 0.6, 0],
				[r, r * 0.16],
				[r * 1.02, r * 0.2],
				[r * 0.65, r * 0.09],
				[0, r * 0.09]
			],
			16
		);
	const platesOn = (y: number, r: number, n: number): Mesh[] =>
		Array.from({ length: n }, (_, i) => {
			const p = mesh(plateG(r), china, [
				-w / 2 + 0.06 + ((i + 0.5) * (w - 0.12)) / n,
				y + r + 0.005,
				-d / 2 + 0.06
			]);
			p.rotation.x = Math.PI / 2 - 0.25;
			return p;
		});
	const dw = (w - 0.06) / 3;
	return group([
		block([w, 0.04, d], sage, [0, 0, 0], 0.008),
		block([w, 0.36, d], sage, [0, 0.04, 0], 0.01),
		...[0, 1, 2].flatMap((i) => [
			block([dw - 0.02, 0.07, 0.012], sage2, [-w / 2 + 0.03 + dw * (i + 0.5), 0.3, d / 2], 0.004),
			knob([-w / 2 + 0.03 + dw * (i + 0.5), 0.335, d / 2 + 0.006])
		]),
		...[-1, 1].flatMap((s) => [
			block([w / 2 - 0.06, 0.2, 0.012], sage2, [s * (w / 4 - 0.005), 0.07, d / 2], 0.004),
			block([w / 2 - 0.12, 0.14, 0.012], sage, [s * (w / 4 - 0.005), 0.1, d / 2 + 0.006], 0.004),
			knob([s * 0.04, 0.17, d / 2 + 0.008])
		]),
		mesh(slab(w + 0.04, d + 0.03, 0.025, 0.01), pine, [0, 0.4, 0.01]),
		...[-1, 1].map((s) =>
			block([0.025, 0.5, 0.16], sage, [s * (w / 2 - 0.0125), 0.425, -d / 2 + 0.08], 0.004)
		),
		block([w - 0.05, 0.5, 0.01], back, [0, 0.425, -d / 2 + 0.005], 0.002),
		...[0.58, 0.74].map((y) => block([w - 0.05, 0.016, 0.14], sage, [0, y, -d / 2 + 0.075], 0.004)),
		...[0.58, 0.74].map((y) =>
			block([w - 0.05, 0.008, 0.008], pine, [0, y + 0.03, -d / 2 + 0.11], 0.002)
		),
		block([w + 0.05, 0.04, 0.2], sage, [0, 0.925, -d / 2 + 0.09], 0.008),
		block([w + 0.08, 0.02, 0.22], sage2, [0, 0.965, -d / 2 + 0.1], 0.006),
		...platesOn(0.425, 0.07, 3),
		...platesOn(0.596, 0.055, 4),
		...platesOn(0.756, 0.05, 5),
		...[-0.25, 0, 0.25].map((x) =>
			mesh(
				lathe('jug', [
					[0, 0],
					[0.025, 0],
					[0.035, 0.03],
					[0.025, 0.06],
					[0.03, 0.07],
					[0, 0.065]
				]),
				china,
				[x, 0.5, -d / 2 + 0.12]
			)
		)
	]);
};

/** A scrubbed pine kitchen table `w` × `d` on turned legs, with a loaf, a bowl and a jug. */
export const pineTable = (w: number, d: number): Group => {
	const pine = wood('#dcc29a', undefined, 0.25);
	return group([
		legs(w / 2 - 0.04, d / 2 - 0.04, 0.36, 0.024, pine),
		block([w - 0.04, 0.05, d - 0.04], pine, [0, 0.3, 0], 0.006),
		mesh(slab(w, d, 0.03, 0.01), pine, [0, 0.35, 0]),
		mesh(
			puffy(0.14, 0.05, 0.08, 0.025, 1.2),
			painted('#b8743a', undefined, 0.8),
			[-0.12, 0.405, 0.02]
		),
		mesh(
			lathe('mixbowl', [
				[0, 0],
				[0.04, 0],
				[0.075, 0.04],
				[0.08, 0.05],
				[0.07, 0.046],
				[0, 0.012]
			]),
			ceramic('#e9dcbc'),
			[0.12, 0.38, -0.03]
		),
		mesh(
			lathe('kjug', [
				[0, 0],
				[0.03, 0],
				[0.04, 0.04],
				[0.028, 0.08],
				[0.034, 0.1],
				[0, 0.095]
			]),
			ceramic('#9fb08a'),
			[0.02, 0.38, 0.1]
		)
	]);
};

/** A ladder-back kitchen chair (pine, rush seat). */
export const kitchenChair = (): Group => {
	const pine = wood('#c9a77a', undefined, 0.25);
	return group([
		legs(0.13, 0.12, 0.24, 0.018, pine),
		mesh(slab(0.32, 0.3, 0.03, 0.03), painted('#c8a85a', undefined, 0.9), [0, 0.24, 0]),
		...[-1, 1].map((s) => bar(0.016, 0.36, pine, [s * 0.14, 0.42, -0.13], 'y', 8)),
		...[0, 1, 2].map((i) => block([0.27, 0.035, 0.015], pine, [0, 0.36 + i * 0.075, -0.13], 0.006))
	]);
};

/** A Belfast sink on a pine stand with brass taps, a draining board, a gingham skirt and a zinc bucket. */
export const sink = (skirt: Material): Group => {
	const w = 0.44;
	const d = 0.3;
	const stone = ceramic('#efe9dc');
	const pine = wood('#d2b07e', undefined, 0.4);
	return group([
		...[-1, 1].map((s) => block([0.04, 0.3, d - 0.02], pine, [s * (w / 2 - 0.03), 0, 0], 0.006)),
		mesh(curtain(w - 0.04, 0.28, 5), skirt, [0, 0.0, d / 2 - 0.02], 0, false),
		mesh(
			lathe('bucket', [
				[0, 0],
				[0.06, 0],
				[0.075, 0.12],
				[0.07, 0.12],
				[0, 0.01]
			]),
			painted('#9aa2a6', undefined, 0.35),
			[0.04, 0, -0.04]
		),
		block([w, 0.03, d], stone, [0, 0.3, 0], 0.01),
		block([w, 0.12, 0.03], stone, [0, 0.3, d / 2 - 0.015], 0.01),
		block([w, 0.12, 0.03], stone, [0, 0.3, -d / 2 + 0.015], 0.01),
		...[-1, 1].map((s) => block([0.03, 0.12, d], stone, [s * (w / 2 - 0.015), 0.3, 0], 0.01)),
		mesh(slab(0.26, d, 0.02, 0.01), pine, [w / 2 + 0.13, 0.4, 0]),
		block([0.02, 0.1, d - 0.04], pine, [w / 2 + 0.25, 0.3, 0], 0.004),
		...[-1, 1].flatMap((s) => [
			bar(0.008, 0.1, brass(), [s * 0.07, 0.47, -d / 2 + 0.02], 'y', 6),
			bar(0.007, 0.06, brass(), [s * 0.07, 0.51, -d / 2 + 0.05], 'z', 6),
			knop(0.012, brass(), [s * 0.07, 0.53, -d / 2 + 0.02], 6)
		])
	]);
};

/** A wall rack of drying herbs (attach to a wall: x along it, back on z = 0): a pole on two pegs with seeded bundles. */
export const herbRack = (len: number): Group => {
	const r = rng(13);
	const pole = wood('#8a5a32');
	const greens = ['#6f8a4a', '#8a9a5a', '#7a6a9a', '#a08a4a', '#5f7a42'];
	return group([
		bar(0.012, len, pole, [0, 0, 0.05], 'x', 8),
		...[-1, 1].map((s) => bar(0.008, 0.05, pole, [s * (len / 2 - 0.04), 0, 0.025], 'z', 6)),
		...Array.from({ length: 6 }, (_, i) => {
			const x = -len / 2 + 0.06 + (i * (len - 0.12)) / 5;
			const l = 0.1 + r() * 0.06;
			return [
				bar(0.002, 0.03, painted('#d8c8a0'), [x, -0.02, 0.05], 'y', 3),
				mesh(
					lathe(
						`herb${i % 3}`,
						[
							[0.004, 0],
							[0.03, -0.03],
							[0.035, -l * 0.7],
							[0, -l]
						],
						7
					),
					leafMat(greens[i % greens.length]),
					[x, -0.035, 0.05]
				)
			];
		}).flat()
	]);
};

/* ---------- parlour ---------- */

/** A white-marble chimneypiece: pilasters and corbels, a cast-iron arched insert with a fire, a tiled hearth with a brass fender, a gilt overmantel mirror, mantel clock and candlesticks. */
export const marbleFireplace = (marbleM: Material, hearth: Material, over?: Object3D): Group => {
	const w = 0.8;
	const d = 0.2;
	const im = iron();
	const g = gilt();
	// the baked flames hide while the animated fire runs
	const bakedFire = tagged(glow('#ffb35c', '#ff8a2a', 3.2), 'victorian:fire', 'hide', {
		for: 'flame',
		label: 'Fireplace'
	});
	const archTop = (wd: number, hh: number, n = 10): P => [
		[-wd / 2, 0],
		[wd / 2, 0],
		...Array.from({ length: n + 1 }, (_, i): [number, number] => {
			const a = (i / n) * Math.PI;
			return [Math.cos(a) * (wd / 2), hh - wd / 2 + Math.sin(a) * (wd / 2)];
		})
	];
	return group([
		...[-1, 1].flatMap((s) => [
			block([0.13, 0.5, d], marbleM, [s * (w / 2 - 0.065), 0, 0], 0.01),
			block([0.15, 0.06, d + 0.03], marbleM, [s * (w / 2 - 0.065), 0.47, 0.015], 0.01)
		]),
		block([w, 0.1, d - 0.02], marbleM, [0, 0.5, -0.01], 0.01),
		mesh(slab(w + 0.1, d + 0.08, 0.03, 0.015), marbleM, [0, 0.6, 0.03]),
		block([w - 0.26, 0.5, 0.04], im, [0, 0, -d / 2 + 0.04], 0.006),
		mesh(plate('fparch-b', archTop(0.4, 0.4), 0.012), brass(), [0, 0.02, -d / 2 + 0.066]),
		mesh(plate('fparch', archTop(0.36, 0.37), 0.014), painted('#120c0a', undefined, 0.9), [
			0,
			0.02,
			-d / 2 + 0.072
		]),
		// grate basket with glowing coals and flames
		block([0.26, 0.012, 0.08], im, [0, 0.06, -0.01], 0.003),
		...[-0.1, -0.05, 0, 0.05, 0.1].map((x) => bar(0.004, 0.06, im, [x, 0.09, 0.03], 'y', 4)),
		...[
			[-0.07, 0.085, -0.01],
			[-0.02, 0.09, 0.0],
			[0.04, 0.085, -0.02],
			[0.08, 0.08, 0.01],
			[0.0, 0.11, -0.02]
		].map((p) => knop(0.028, glow('#5a1a0a', '#ff5a1a', 2.4), p as V3, 6)),
		...[-0.05, 0.02, 0.07].map((x, i) =>
			mesh(
				lathe(
					'vflame',
					[
						[0, 0],
						[0.035, 0.025],
						[0.02, 0.09],
						[0, 0.14 - i * 0.015]
					],
					8
				),
				bakedFire,
				[x, 0.1, -0.01],
				0,
				false
			)
		),
		// ambient: the fire licking up, embers rising up the flue, its light flickering on the hearth
		// and the back of the grate
		anchor(
			'flame',
			{
				label: 'Fireplace',
				tongues: 8,
				width: 0.075,
				height: 0.2,
				spread: 0.16,
				depth: 0.05,
				nudge: 0.02,
				opacity: 0.65,
				colors: ['#ffd77a', '#ff8a24', '#c4320a']
			},
			[0, 0.085, -0.005]
		),
		anchor(
			'embers',
			{ label: 'Fireplace', spread: 0.07, rise: 0.3, nudge: 0.01 },
			[0, 0.12, -0.02]
		),
		anchor('glow', { label: 'Fireplace', radius: [0.55, 0.38], strength: 0.22 }, [0, 0, 0.3]),
		anchor(
			'glow',
			{ label: 'Fireplace', radius: [0.2, 0.18], strength: 0.25, wall: true },
			[0, 0.16, -0.058]
		),
		// ambient: the cat loafing on the hearth rug (victorian-ambient.ts; it is the only copy)
		anchor('cat', { label: 'Cat', gaze: -0.6 }, [-0.55, 0, 0.37], (Math.PI * 3) / 4),
		mesh(slab(w + 0.16, 0.26, 0.02, 0.01), hearth, [0, 0, 0.12]),
		bar(0.008, w - 0.04, brass(), [0, 0.05, 0.22], 'x', 6),
		...[-1, 1].map((s) => bar(0.008, 0.14, brass(), [s * (w / 2 - 0.02), 0.05, 0.15], 'z', 6)),
		...[-1, 1].map((s) => knop(0.014, brass(), [s * (w / 2 - 0.02), 0.05, 0.22], 6)),
		// overmantel mirror in a gilt arched frame, or a picture hung in its place
		...(over
			? [over.translateY(0.63).translateZ(-d / 2 + 0.02)]
			: [
					mesh(plate('overmantel', archTop(0.5, 0.32, 12), 0.025), g, [0, 0.63, -d / 2 + 0.02]),
					mesh(
						plate('overglass', archTop(0.43, 0.28, 12), 0.006),
						painted('#ffffff', once('glint', glint), 0.12),
						[0, 0.655, -d / 2 + 0.035]
					),
					knop(0.02, g, [0, 0.96, -d / 2 + 0.03], 6)
				]),
		// mantel clock: black marble case, gilt dial, arched top
		block([0.16, 0.12, 0.07], ceramic('#1e1a1c'), [0, 0.63, 0.03], 0.008),
		mesh(arch(0.12, 0.06, 0.06), ceramic('#1e1a1c'), [0, 0.75, 0.03]),
		oval(0.035, 0.035, painted('#ffffff', once('dial', dial), 0.4), [0, 0.71, 0.0655]),
		ring(0.036, 0.005, g, [0, 0.71, 0.066], 14).rotateX(Math.PI / 2),
		...candlesticks(0.33, 0.63, 0.03),
		...[-0.2, 0.2].map((x) =>
			mesh(
				lathe('mvase', [
					[0, 0],
					[0.02, 0],
					[0.035, 0.04],
					[0.015, 0.08],
					[0.025, 0.1],
					[0, 0.1]
				]),
				ceramic('#2f4f8c'),
				[x, 0.63, 0.04]
			)
		)
	]);
};

/** A button-back settee: show-wood camel back, deep-buttoned velvet, scroll arms, turned legs. */
export const settee = (len: number, velvet: Material, frameM: Material): Group => {
	const bm = fabric('#3a1430');
	return group([
		legs(len / 2 - 0.06, 0.2, 0.12, 0.02, frameM),
		block([len, 0.06, 0.48], frameM, [0, 0.1, 0], 0.012),
		mesh(puffy(len - 0.08, 0.1, 0.44, 0.04, 0.3), velvet, [0, 0.21, 0.02]),
		mesh(arch(len + 0.02, 0.34, 0.03), frameM, [0, 0.2, -0.235]),
		mesh(arch(len - 0.06, 0.3, 0.06), velvet, [0, 0.21, -0.2]),
		...buttons(len - 0.3, 0.2, 3, Math.round((len - 0.3) / 0.09), 0.26, -0.168, bm),
		...[-1, 1].flatMap((s) => [
			block([0.07, 0.16, 0.44], velvet, [s * (len / 2 - 0.04), 0.22, 0], 0.03),
			bar(0.03, 0.46, frameM, [s * (len / 2 - 0.04), 0.39, 0], 'z', 10),
			knop(0.034, frameM, [s * (len / 2 - 0.04), 0.39, 0.23], 8)
		]),
		bar(0.008, len - 0.08, fabric('#c9a24a'), [0, 0.165, 0.245], 'x', 6)
	]);
};

/** A wingback armchair: tall back, wings, rolled arms, cushion, turned front legs. */
export const wingback = (f: Material, frameM: Material): Group =>
	group([
		legs(0.22, 0.2, 0.1, 0.02, frameM),
		block([0.56, 0.12, 0.52], f, [0, 0.08, 0], 0.03),
		mesh(puffy(0.42, 0.08, 0.42, 0.03, 0.45), f, [0, 0.24, 0.04]),
		block([0.52, 0.52, 0.11], f, [0, 0.16, -0.21], 0.05),
		...[-1, 1].flatMap((s) => [
			group([block([0.07, 0.26, 0.24], f, [0, 0, 0], 0.035)], [s * 0.25, 0.42, -0.12], s * 0.25),
			block([0.08, 0.14, 0.46], f, [s * 0.25, 0.18, 0.02], 0.03),
			bar(0.045, 0.48, f, [s * 0.255, 0.33, 0.02], 'z', 10)
		])
	]);

/** A round table under a floor-length cloth with a fringed hem and a lace doily. */
export const clothTable = (r: number, h: number, cloth: Material, fringeM: Material): Group =>
	group([
		mesh(
			lathe(
				`tcloth${r},${h}`,
				[
					[0, h + 0.006],
					[r, h + 0.006],
					[r + 0.02, h - 0.02],
					[r + 0.03, h * 0.5],
					[r + 0.06, 0.01],
					[r + 0.055, 0],
					[0, 0]
				],
				24
			),
			cloth
		),
		...fringe(r + 0.062, 0.035, 0.035, 34, fringeM),
		mesh(
			lathe(
				'tdoily',
				[
					[0, 0],
					[r * 0.6, 0],
					[r * 0.62, 0.002],
					[0, 0.003]
				],
				18
			),
			fabric('#fbf7ee'),
			[0, h + 0.006, 0]
		)
	]);

/** An upright piano: rosewood case, keyboard with black keys, fretwork silk panel, candle sconces, music and a round stool. */
export const piano = (): Group => {
	const w = 0.72;
	const m = wood(WOOD.rosewood, undefined, 1.4);
	const ebony = ceramic('#141010');
	const black = [0, 1, 3, 4, 5]
		.flatMap((k) => [0, 1, 2].map((o) => o * 7 + k))
		.filter((k) => k < 20);
	const kw = (w - 0.12) / 21;
	return group([
		block([w, 0.62, 0.18], m, [0, 0, -0.04], 0.01),
		block([w - 0.04, 0.24, 0.012], wood('#4a2418', undefined, 1.4), [0, 0.03, 0.055], 0.004),
		...[-1, 1].flatMap((s) => [
			block([0.05, 0.1, 0.15], m, [s * (w / 2 - 0.025), 0.28, 0.06], 0.006),
			mesh(turnedLeg(0.28, 0.02), m, [s * (w / 2 - 0.05), 0, 0.11])
		]),
		block([w - 0.1, 0.05, 0.12], m, [0, 0.28, 0.07], 0.006),
		block([w - 0.12, 0.012, 0.08], ceramic('#f4efe2'), [0, 0.33, 0.08], 0.002),
		...black.map((k) =>
			block([kw * 0.55, 0.01, 0.045], ebony, [-w / 2 + 0.06 + (k + 1) * kw, 0.342, 0.06], 0.002)
		),
		block([w - 0.1, 0.06, 0.015], m, [0, 0.35, 0.035], 0.004),
		block([w - 0.14, 0.19, 0.008], fabric('#9a6a3a'), [0, 0.41, 0.05], 0.002),
		...[0, 1, 2, 3].map((i) =>
			block([0.012, 0.19, 0.012], m, [-0.21 + i * 0.14, 0.41, 0.054], 0.003)
		),
		block([w + 0.02, 0.02, 0.2], m, [0, 0.62, -0.04], 0.006),
		block([0.22, 0.12, 0.004], painted('#f4ecd8', undefined, 0.8), [0, 0.38, 0.068], 0.001),
		...[-1, 1].flatMap((s) => [
			bar(0.005, 0.06, brass(), [s * (w / 2 - 0.09), 0.48, 0.08], 'z', 4),
			bar(0.006, 0.05, painted('#fbf3e0'), [s * (w / 2 - 0.09), 0.515, 0.105], 'y', 6),
			knop(0.005, glow('#ffd27a', '#ffb347', 3), [s * (w / 2 - 0.09), 0.545, 0.105], 6),
			candleFlame([s * (w / 2 - 0.09), 0.541, 0.105])
		]),
		mesh(
			lathe('pvase', [
				[0, 0],
				[0.03, 0],
				[0.045, 0.05],
				[0.02, 0.11],
				[0.03, 0.13],
				[0, 0.13]
			]),
			ceramic('#c9a24a'),
			[0.22, 0.64, -0.04]
		),
		group(
			[mesh(rbox(0.12, 0.09, 0.012, 0.004), gilt(), [0, 0.045, 0])],
			[-0.2, 0.64, -0.06]
		).rotateX(-0.2),
		// stool
		mesh(
			lathe('pstool', [
				[0, 0],
				[0.09, 0],
				[0.03, 0.04],
				[0.025, 0.2],
				[0.11, 0.21],
				[0.11, 0.24],
				[0, 0.26]
			]),
			m,
			[0, 0, 0.32]
		),
		mesh(puffy(0.2, 0.04, 0.2, 0.03, 0.5), fabric('#5a2448'), [0, 0.26, 0.32])
	]);
};

/** An aspidistra in a majolica cachepot on a tall turned plant stand. */
export const aspidistra = (seed: number, pot: string): Group => {
	const r = rng(seed);
	const greens = ['#2f5a34', '#3a6a3a', '#2a4f30'];
	return group([
		mesh(
			lathe('pstand', [
				[0, 0],
				[0.12, 0],
				[0.12, 0.02],
				[0.04, 0.05],
				[0.03, 0.2],
				[0.045, 0.3],
				[0.025, 0.38],
				[0.1, 0.4],
				[0.1, 0.42],
				[0, 0.42]
			]),
			wood('#3a1c12')
		),
		mesh(
			lathe('cachepot', [
				[0, 0],
				[0.06, 0],
				[0.085, 0.05],
				[0.09, 0.11],
				[0.1, 0.13],
				[0.085, 0.13],
				[0, 0.11]
			]),
			ceramic(pot),
			[0, 0.42, 0]
		),
		...Array.from({ length: 13 }, (_, i) => {
			const lf = mesh(
				leaf(0.24 + r() * 0.1, 0.035, 0.4),
				leafMat(greens[i % 3]),
				[0, 0.54, 0],
				i * 2.4 + r() * 0.3
			);
			lf.rotateZ(0.9 + r() * 0.45);
			return lf;
		})
	]);
};

/**
 * A brass birdcage on a stand: domed bars, two rings, a perch and a canary. The canary lives in the
 * ambient layer (a `mover` anchor): it hops between the perch and the cage floor.
 */
export const birdcage = (): Group => {
	const b = brass();
	const y0 = 0.58;
	const ch = 0.2;
	const rr = 0.09;
	return group([
		mesh(
			lathe('cagestand', [
				[0, 0],
				[0.1, 0],
				[0.1, 0.015],
				[0.03, 0.04],
				[0.012, 0.1],
				[0.016, 0.4],
				[0.01, y0 - 0.02],
				[0.06, y0],
				[0, y0]
			]),
			b
		),
		mesh(
			lathe(
				'cagebase',
				[
					[0, 0],
					[rr + 0.01, 0],
					[rr + 0.01, 0.025],
					[0, 0.025]
				],
				18
			),
			b,
			[0, y0, 0]
		),
		...Array.from({ length: 14 }, (_, i) => {
			const a = (i / 14) * TAU;
			return bar(0.0022, ch, b, [Math.cos(a) * rr, y0 + 0.025 + ch / 2, Math.sin(a) * rr], 'y', 3);
		}),
		ring(rr, 0.004, b, [0, y0 + 0.11, 0], 18),
		ring(rr, 0.004, b, [0, y0 + 0.025 + ch, 0], 18),
		...[0, 1, 2].map((i) => {
			const m = ring(rr, 0.003, b, [0, y0 + 0.025 + ch, 0], 18);
			m.rotation.set(Math.PI / 2, (i / 3) * Math.PI, 0, 'YXZ');
			return m;
		}),
		ring(0.015, 0.003, b, [0, y0 + ch + 0.13, 0], 8).rotateX(Math.PI / 2),
		bar(0.003, rr * 1.6, wood('#8a5a32'), [0, y0 + 0.09, 0], 'x', 4),
		anchor('mover', {
			label: 'Canary',
			model: 'canary',
			mode: 'perch',
			points: [
				[-0.042, y0 + 0.093, 0],
				[0.038, y0 + 0.093, 0],
				[0.01, y0 + 0.027, 0.04],
				[-0.03, y0 + 0.027, -0.035]
			],
			pause: [1.8, 4.5],
			hop: 0.035
		})
	]);
};
