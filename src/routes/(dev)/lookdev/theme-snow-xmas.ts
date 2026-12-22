/**
 * SPIKE-002 round 4 (throwaway): the Christmas lodge's hero pieces, sized and coloured to read at
 * board zoom from the high main view and from straight above: a big tiered tree (a scalloped green
 * star from above) with chunky red, gold and blue baubles, a spiral of fairy-light beads, a gold
 * star and presents on a red skirt; a roaring fieldstone hearth with a fir swag, a row of red-and-
 * white knitted stockings, candles and a wreath; fir swags with bows and lights for the wall tops;
 * wreaths; a nutcracker; candy canes; poinsettias; a rocking horse; a table laid for Christmas
 * dinner (roast goose, a flaming-holly pudding, crackers, a candelabra); a sideboard with mince pies.
 * Story props: a stocking pulled down and its sweets spilt, a broken nutcracker among walnut shells,
 * a glass of wine knocked over on the cloth.
 *
 * Fairy lights are emissive beads (no light each). Every builder returns a group whose origin is
 * the floor point under the piece, front toward +z (wall pieces: back on z = 0). Seeded (`rng`).
 */
import { type BufferGeometry, type Group, type Material, Mesh, type Object3D } from 'three';
import { limb, type V3 } from './dolls.ts';
import { legs } from './furniture.ts';
import {
	ball,
	block,
	brass,
	ceramic,
	fabric,
	gilt,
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
import { anchor, tagged } from './ambient.ts';
import { lay, spill } from './story.ts';
import { rng } from './textures.ts';
import { barkMat, firMat, present } from './theme-snow-kit.ts';
import { knit } from './theme-snow-tex.ts';
import { bar, ring } from './victorian.ts';

type P = [number, number][];
const TAU = Math.PI * 2;

/** Christmas red, holly green, cream, used across the theme. */
export const XRED = '#c81c1c';
export const XGREEN = '#1f5a34';
export const XCREAM = '#f6f2ea';

/** A ball of radius `r` at `at`. */
const knop = (r: number, m: Material, at: V3, segs = 8): Mesh => mesh(ball(r, segs), m, at);

/** A tapered rod from a to b. */
const stick = (a: V3, b: V3, r1: number, r2: number, m: Material, segs = 6): Mesh =>
	mesh(limb(a, b, r1, r2, segs), m);

/** A five-pointed star outline (for `plate`), centred on the origin. */
const starOutline = (R: number, r: number): P =>
	Array.from({ length: 10 }, (_, i): [number, number] => {
		const a = Math.PI / 2 + (i / 10) * TAU;
		const k = i % 2 ? r : R;
		return [Math.cos(a) * k, Math.sin(a) * k];
	});

// ---------------------------------------------------------------------------------------------
// Lights, bows, swags and wreaths
// ---------------------------------------------------------------------------------------------

/** Fairy-light bulb colours: [glass, glow]. */
const BULBS = {
	warm: ['#fff4d0', '#ffc25a'],
	red: ['#ffb0a0', '#ff3020'],
	green: ['#c8ffc0', '#30d050'],
	blue: ['#c0d8ff', '#3a78ff'],
	amber: ['#ffe0a0', '#ff9a1a']
} as const;
export type Bulb = keyof typeof BULBS;

/** The glow colour of a bulb kind (for the ambient layer's breathing lights over the baked beads). */
export const bulbGlow = (k: Bulb): string => BULBS[k][1];

/** A candle flame for the ambient layer just above a wick at `at` (the baked glowing tip stays as its core). */
export const candleFlame = (at: V3, s = 1): Object3D =>
	anchor(
		'flame',
		{ label: 'Candles', width: 0.016 * s, height: 0.036 * s, speed: 0.8, nudge: 0.012 },
		at
	);

/**
 * Breathing fairy lights for the ambient layer over baked beads at `pts`: a soft halo per bulb, in
 * its glow colour, swelling and fading slowly and out of step.
 */
export const breathingLights = (pts: V3[], kinds: Bulb[], size = 0.045): Object3D =>
	anchor('lamps', {
		label: 'Tree lights',
		points: pts,
		colors: pts.map((_, i) => bulbGlow(kinds[i % kinds.length])),
		pattern: 'breathe',
		rate: 0.25,
		size,
		off: 0.15,
		nudge: 0.016
	});

/**
 * Marks a baked piece as the stand-in for a top-layer copy that moves (`theme-snow-ambient.ts`):
 * every mesh under `root` gets a tagged clone of its material (one per material, shared through
 * `memo`) that hides while the ambient effect `label` runs. Returns `root`.
 */
export const standIn = <T extends Object3D>(
	root: T,
	label: string,
	memo = new Map<Material, Material>()
): T => {
	root.traverse((o) => {
		if (!(o instanceof Mesh)) return;
		const m = o.material as Material;
		if (!memo.has(m)) memo.set(m, tagged(m, `snow:${label}`, 'hide', { label }));
		o.material = memo.get(m)!;
	});
	return root;
};

/** A fairy-light bulb's emissive material (bright enough to bloom). */
export const bulb = (k: Bulb): Material => glow(BULBS[k][0], BULBS[k][1], 2.8);

/** A strand of fairy-light beads at the given points, cycling through `kinds`. */
export const beads = (pts: V3[], kinds: Bulb[], r = 0.011): Mesh[] =>
	pts.map((p, i) => mesh(ball(r, 6), bulb(kinds[i % kinds.length]), p, 0, false));

/** A glossy red ribbon bow (two loops, a knot, two tails) at `at`, `s` its size. */
export const bow = (at: V3, s = 1, color = XRED): Group => {
	const m = painted(color, undefined, 0.3);
	const loop = (side: number): Mesh => {
		const b = knop(0.024 * s, m, [side * 0.024 * s, 0, 0], 8);
		b.scale.set(1.3, 0.85, 0.55);
		b.rotation.z = side * 0.35;
		return b;
	};
	const tail = (side: number): Mesh => {
		const t = block([0.014 * s, 0.05 * s, 0.006 * s], m, [side * 0.01 * s, -0.05 * s, 0], 0.002);
		t.rotation.z = side * 0.35;
		return t;
	};
	return group([loop(-1), loop(1), knop(0.012 * s, m, [0, 0, 0.004], 6), tail(-1), tail(1)], at);
};

/**
 * A fir swag `len` long along x hanging in `loops` scallops `sag` deep: bushy fir, red berries, a
 * red bow at every peak and a strand of warm fairy-light beads along it. Back on z = 0, top at y = 0.
 */
export const swag = (
	len: number,
	loops: number,
	sag: number,
	seed: number,
	lights = true
): Group => {
	const r = rng(seed);
	const yAt = (t: number): number => -sag * Math.abs(Math.sin(t * loops * Math.PI));
	const n = Math.round(len / 0.042);
	const fir = firMat('#24583a');
	const berry = ceramic('#d0181c');
	const parts: Object3D[] = [];
	for (let i = 0; i <= n; i++) {
		const t = i / n;
		const x = -len / 2 + t * len;
		const y = yAt(t) - 0.02;
		parts.push(knop(0.028 + r() * 0.01, fir, [x, y, 0.026], 6));
		if (r() < 0.35) parts.push(knop(0.009, berry, [x + 0.01, y - 0.016, 0.05], 6));
	}
	if (lights) {
		const m = Math.round(len / 0.085);
		parts.push(
			...beads(
				Array.from({ length: m }, (_, i): V3 => {
					const t = (i + 0.5) / m;
					return [-len / 2 + t * len, yAt(t) - 0.034, 0.055];
				}),
				['warm', 'warm', 'amber']
			)
		);
	}
	for (let k = 0; k <= loops; k++) parts.push(bow([-len / 2 + (k / loops) * len, -0.02, 0.06], 1));
	return group(parts);
};

/** A chunky fir wreath of radius `R` with gold baubles, red berries, warm beads and a red bow at the bottom. Back on z = 0, bottom near y = 0. */
export const bigWreath = (R: number, seed: number, lights = true): Group => {
	const r = rng(seed);
	const cy = R + 0.05 * (R / 0.12);
	const n = Math.max(10, Math.round((TAU * R) / 0.03));
	const fir = firMat('#24583a');
	const k = R / 0.12;
	const parts: Object3D[] = Array.from({ length: n }, (_, i) => {
		const a = (i / n) * TAU;
		const rr = R + (r() - 0.5) * 0.02 * k;
		return knop(
			(0.036 + r() * 0.01) * k,
			fir,
			[Math.cos(a) * rr, cy + Math.sin(a) * rr, 0.03 * k],
			6
		);
	});
	for (let i = 0; i < 7; i++) {
		const a = (i / 7) * TAU + r() * 0.4;
		parts.push(
			knop(0.014 * k, i % 2 ? brass() : ceramic('#d0181c'), [
				Math.cos(a) * R * 1.05,
				cy + Math.sin(a) * R * 1.05,
				0.065 * k
			])
		);
	}
	if (lights)
		parts.push(
			...beads(
				Array.from({ length: 10 }, (_, i): V3 => {
					const a = (i / 10) * TAU + 0.3;
					return [Math.cos(a) * R * 0.8, cy + Math.sin(a) * R * 0.8, 0.06 * k];
				}),
				['warm']
			)
		);
	parts.push(bow([0, cy - R, 0.07 * k], 1.3 * k));
	return group(parts);
};

// ---------------------------------------------------------------------------------------------
// The tree
// ---------------------------------------------------------------------------------------------

/** Pushes the outer rim of a lathe out in `lobes` scallops (fir branches seen from above), once per memoized geometry. */
const ruffle = (g: BufferGeometry, rim: number, lobes: number, phase: number): BufferGeometry => {
	if (g.userData.ruffled) return g;
	const p = g.attributes.position;
	for (let i = 0; i < p.count; i++) {
		const x = p.getX(i);
		const z = p.getZ(i);
		const rr = Math.hypot(x, z);
		if (rr < rim * 0.3) continue;
		const k = 1 + 0.12 * Math.cos(Math.atan2(z, x) * lobes + phase) * (rr / rim);
		p.setX(i, x * k);
		p.setZ(i, z * k);
	}
	g.computeVertexNormals();
	g.userData.ruffled = true;
	return g;
};

/**
 * The great tree, `h` tall and `R` wide at the bottom: a red velvet skirt with a fur hem, a brass
 * tub, five scalloped tiers of fir, chunky red, gold, blue and silver baubles (on the tier rims for
 * the side view, on the slopes for the view from above), a spiral of multicoloured fairy-light
 * beads, a big gold star, and presents heaped in front (+z, -x).
 */
export const grandTree = (h: number, R: number, seed: number): Group => {
	const r = rng(seed);
	const tiers = 5;
	const tier = (i: number): { y0: number; rb: number; th: number } => {
		const t0 = i / tiers;
		return { y0: 0.2 + t0 * (h - 0.42), rb: R * (1 - t0 * 0.78), th: (h - 0.2) * 0.36 };
	};
	/** The outer surface radius of tier i at height y (0 outside it). */
	const surf = (i: number, y: number): number => {
		const { y0, rb, th } = tier(i);
		const y1 = y0 + th * 0.62;
		if (y < y0 || y > y0 + th) return 0;
		if (y < y0 + 0.07) return rb * 0.95;
		if (y < y1) return rb * 0.93 + ((y - y0 - 0.07) / (y1 - y0 - 0.07)) * (rb * 0.42 - rb * 0.93);
		return rb * 0.42 * (1 - (y - y1) / (y0 + th - y1));
	};
	const env = (y: number): number =>
		Math.max(...Array.from({ length: tiers }, (_, i) => surf(i, y)));
	const fur = fabric(XCREAM);
	const parts: Object3D[] = [
		mesh(
			lathe(
				`xskirt${R}`,
				[
					[0, 0],
					[R * 0.95, 0],
					[R * 0.95, 0.012],
					[R * 0.3, 0.02],
					[0, 0.02]
				],
				28
			),
			fabric('#a81818'),
			[0, 0, 0],
			0,
			false
		),
		ring(R * 0.95, 0.018, fur, [0, 0.014, 0], 28),
		mesh(
			lathe('xtub', [
				[0, 0],
				[0.1, 0],
				[0.125, 0.15],
				[0, 0.15]
			]),
			brass()
		),
		ring(0.123, 0.008, painted(XRED, undefined, 0.3), [0, 0.12, 0], 18),
		mesh(rod(0.03, 0.2, 8), barkMat(), [0, 0.12, 0])
	];
	const shades = ['#1d4f33', '#235c3c'];
	const baubles: Material[] = [
		ceramic('#d0181c'),
		brass(),
		ceramic('#d0181c'),
		ceramic('#1f4fb0'),
		gilt(),
		ceramic('#e8e8f0')
	];
	const br = 0.034 * (R / 0.5);
	for (let i = 0; i < tiers; i++) {
		const { y0, rb, th } = tier(i);
		const g = ruffle(
			lathe(
				`xtier${h},${R},${i}`,
				[
					[0, y0],
					[rb * 0.7, y0],
					[rb, y0 + 0.03],
					[rb * 0.93, y0 + 0.07],
					[rb * 0.42, y0 + th * 0.62],
					[0, y0 + th]
				],
				36
			),
			rb,
			9,
			i * 0.7
		);
		parts.push(mesh(g, firMat(shades[i % 2])));
		const n = Math.max(3, Math.round(10 - i * 1.6));
		for (let k = 0; k < n; k++) {
			const a = (k / n) * TAU + r() * 0.4 + i * 0.7;
			const m = baubles[(k + i) % baubles.length];
			// one on the rim, hanging, for the side view
			parts.push(knop(br, m, [Math.cos(a) * rb, y0 - br * 0.3, Math.sin(a) * rb], 10));
			// one on the slope for the view from above
			const t = 0.45;
			const rr = rb * 0.93 + t * (rb * 0.42 - rb * 0.93) + br * 0.7;
			const y = y0 + 0.07 + t * (th * 0.62 - 0.07);
			const a2 = a + Math.PI / n;
			if (i < tiers - 1)
				parts.push(
					knop(
						br * 0.85,
						baubles[(k + i + 3) % baubles.length],
						[Math.cos(a2) * rr, y, Math.sin(a2) * rr],
						10
					)
				);
		}
	}
	// the fairy lights: a spiral from the bottom tier to the top
	const N = Math.round(90 * (h / 1.4));
	const turns = 6;
	const lightPts = Array.from({ length: N }, (_, i): V3 => {
		const s = i / (N - 1);
		const y = 0.24 + s * (h - 0.46);
		const a = s * turns * TAU;
		const rr = env(y) + 0.012;
		return [Math.cos(a) * rr, y, Math.sin(a) * rr];
	});
	const lightKinds: Bulb[] = ['warm', 'red', 'warm', 'green', 'warm', 'blue', 'warm', 'amber'];
	parts.push(...beads(lightPts, lightKinds, 0.013), breathingLights(lightPts, lightKinds));
	// the star: two crossed gold plates, so it reads from any side
	const star = glow('#ffe08a', '#ffb830', 2.4);
	const sy = h + 0.06;
	parts.push(
		knop(0.025, brass(), [0, h - 0.02, 0], 8),
		mesh(plate('xstar', starOutline(0.11, 0.046), 0.026), star, [0, sy, 0], 0, false),
		mesh(plate('xstar', starOutline(0.11, 0.046), 0.026), star, [0, sy, 0], Math.PI / 2, false),
		// the star twinkles (ambient layer)
		anchor(
			'lamps',
			{
				label: 'Tree lights',
				points: [[0, 0, 0]],
				colors: ['#fff0b8'],
				pattern: 'twinkle',
				rate: 0.6,
				size: 0.14,
				off: 0.25,
				nudge: 0.03
			},
			[0, sy, 0]
		)
	);
	// presents heaped in front
	const gifts: [number, number, number, number, number, string, string, number][] = [
		[-0.42, 0.28, 0.2, 0.16, 0.18, XRED, '#e8c060', 0.3],
		[-0.05, 0.46, 0.24, 0.12, 0.16, '#e8c060', XRED, -0.2],
		[0.3, 0.36, 0.16, 0.2, 0.16, '#1f4fb0', XCREAM, 0.5],
		[-0.6, -0.05, 0.16, 0.12, 0.2, XGREEN, XRED, -0.4],
		[-0.25, 0.55, 0.14, 0.09, 0.12, XCREAM, XRED, 0.9],
		[0.08, 0.32, 0.12, 0.1, 0.12, XRED, XCREAM, 0.1]
	];
	for (const [x, z, w, hh, d, paper, ribbon, rot] of gifts)
		parts.push(
			group(
				[present(w * (R / 0.5), hh, d * (R / 0.5), paper, ribbon)],
				[x * (R / 0.5), 0.02, z * (R / 0.5)],
				rot
			)
		);
	return group(parts);
};

// ---------------------------------------------------------------------------------------------
// The hearth
// ---------------------------------------------------------------------------------------------

/** A knitted stocking in `body` with `stripe` bands, heel and toe, a white fur cuff and a brass loop; hangs from y = 0 down, back on z = 0, toe toward +x. */
export const stocking = (body: string, stripe: string): Group => {
	const m = fabric('#ffffff', knit(body, stripe));
	const trim = fabric(stripe);
	return group([
		block([0.08, 0.17, 0.042], m, [0, -0.215, 0.021], 0.016),
		block([0.12, 0.062, 0.042], m, [0.022, -0.235, 0.021], 0.022),
		knop(0.03, trim, [0.075, -0.205, 0.021], 8),
		knop(0.028, trim, [-0.028, -0.21, 0.021], 8),
		mesh(puffy(0.1, 0.05, 0.05, 0.016, 0.4), fabric(XCREAM), [0, -0.05, 0.024]),
		ring(0.012, 0.003, brass(), [0, -0.012, 0.03], 8).rotateX(Math.PI / 2)
	]);
};

/** Red-and-white stocking colourings: [body, stripe]. */
const STOCKINGS: [string, string][] = [
	[XRED, XCREAM],
	[XCREAM, XRED],
	[XRED, XCREAM],
	[XCREAM, XRED],
	[XRED, XCREAM]
];

/** A tall candle in a brass stick with a glowing flame. */
const candle = (at: V3, wax = XRED, tall = 0.12): Group =>
	group(
		[
			mesh(
				lathe('xstick', [
					[0, 0],
					[0.03, 0],
					[0.03, 0.01],
					[0.01, 0.02],
					[0.012, 0.05],
					[0.022, 0.055],
					[0, 0.056]
				]),
				brass()
			),
			mesh(rod(0.014, tall, 8), painted(wax, undefined, 0.5), [0, 0.055, 0]),
			knop(0.011, glow('#fff0b0', '#ffb040', 3.2), [0, 0.055 + tall + 0.014, 0], 6),
			candleFlame([0, 0.055 + tall + 0.012, 0])
		],
		at
	);

/**
 * The great hall's roaring hearth: a fieldstone chimney breast to the ceiling with a lit wreath on
 * it; a wide firebox surround with an arched opening glowing orange; a hearthstone with andirons,
 * crossed logs, embers and a tall fire (orange flames round yellow cores); a beam mantel with a lit
 * fir swag, red candles in brass sticks, and five brass hooks with red-and-white knitted stockings
 * (`missing` leaves one hook empty). Back at z = -0.13; the fire at about (0, 0.2, 0.32).
 */
export const grandHearth = (stone: Material, seed: number, missing = -1): Group => {
	const beam = wood('#4a2c16', undefined, 0.5);
	const dark = painted('#160a04', undefined, 0.95);
	// the baked flames step aside while the ambient layer's live fire burns in their place
	const flame = tagged(glow('#ffb35c', '#ff7a1a', 3.4), 'snow:hearthFlame', 'hide', {
		label: 'Hearth fire',
		for: 'flame'
	});
	const core = tagged(glow('#fff2b0', '#ffd060', 4), 'snow:hearthCore', 'hide', {
		label: 'Hearth fire',
		for: 'flame'
	});
	const ember = glow('#5a1a0a', '#ff4a10', 2.6);
	const r = rng(seed);
	const socks = new Map<Material, Material>();
	const flameG = (k: string, w: number, ht: number): BufferGeometry =>
		lathe(`xflame${k}`, [
			[0, 0],
			[w, ht * 0.18],
			[w * 0.6, ht * 0.6],
			[0, ht]
		]);
	return group([
		block([1.0, 1.45, 0.26], stone, [0, 0, 0], 0.02),
		block([1.24, 0.66, 0.4], stone, [0, 0, 0.04], 0.02),
		mesh(
			plate(
				'xfirebox',
				[
					[-0.31, 0],
					[0.31, 0],
					...Array.from({ length: 11 }, (_, i): [number, number] => {
						const a = (i / 10) * Math.PI;
						return [Math.cos(a) * 0.31, 0.24 + Math.sin(a) * 0.28];
					})
				],
				0.02
			),
			dark,
			[0, 0.05, 0.245]
		),
		// the back of the firebox glowing
		mesh(
			plate(
				'xfireglow',
				[
					[-0.22, 0],
					[0.22, 0],
					[0.16, 0.26],
					[0, 0.34],
					[-0.16, 0.26]
				],
				0.01
			),
			glow('#6a2008', '#ff5a10', 1.4),
			[0, 0.06, 0.252],
			0,
			false
		),
		mesh(slab(1.42, 0.42, 0.05, 0.02), painted('#5e5852', undefined, 0.7), [0, 0, 0.42]),
		...[-1, 1].map((s) => block([0.024, 0.1, 0.16], iron(), [s * 0.2, 0.05, 0.34], 0.004)),
		...[-0.28, 0.28, 0].map((a, i) => {
			const l = bar(
				0.034,
				0.38,
				barkMat(),
				[0, 0.09 + i * 0.04, 0.33 + (i === 2 ? 0.02 : 0)],
				'x',
				8
			);
			l.rotation.y = a;
			return l;
		}),
		...Array.from({ length: 6 }, () =>
			knop(0.03, ember, [(r() - 0.5) * 0.3, 0.075, 0.3 + r() * 0.08], 6)
		),
		...[-0.13, -0.06, 0.0, 0.07, 0.14].map((x, i) =>
			mesh(flameG('o', 0.05, 0.22 + (i % 2 ? 0.05 : 0.1)), flame, [x, 0.12, 0.33], i, false)
		),
		...[-0.07, 0.0, 0.08].map((x, i) =>
			mesh(flameG('c', 0.03, 0.15 + (i % 2) * 0.03), core, [x, 0.12, 0.35], i, false)
		),
		// the live fire (ambient layer): tall orange tongues, bright cores in front, sparks up the
		// flue, firelight flickering on the back of the firebox and out over the hearthstone and rug
		anchor(
			'flame',
			{
				label: 'Hearth fire',
				tongues: 6,
				spread: 0.26,
				width: 0.08,
				height: 0.27,
				depth: 0.04,
				colors: ['#ffd27a', '#ff8a24', '#d8400c'],
				opacity: 0.75
			},
			[0, 0.11, 0.33]
		),
		anchor(
			'flame',
			{
				label: 'Hearth fire',
				tongues: 3,
				spread: 0.13,
				width: 0.055,
				height: 0.17,
				colors: ['#fff0b0', '#ffc040', '#ff7a10'],
				opacity: 0.65,
				speed: 1.3
			},
			[0, 0.11, 0.36]
		),
		anchor(
			'embers',
			{
				label: 'Hearth fire',
				count: 14,
				life: 1.6,
				rise: 0.4,
				spread: 0.12,
				drift: 0.05,
				size: [0.012, 0.004],
				color: '#ff8a2a'
			},
			[0, 0.16, 0.31]
		),
		anchor(
			'glow',
			{ label: 'Hearth fire', radius: [0.26, 0.24], color: '#ff6a18', strength: 0.28, wall: true },
			[0, 0.24, 0.256]
		),
		anchor(
			'glow',
			{ label: 'Hearth fire', radius: [0.62, 0.2], color: '#ff7a24', strength: 0.22 },
			[0, 0.05, 0.44]
		),
		anchor(
			'glow',
			{ label: 'Hearth fire', radius: [0.6, 0.4], color: '#ff7a24', strength: 0.1, lift: 0.02 },
			[0, 0, 0.9]
		),
		// the mantel: a thick beam, a lit swag, candles
		block([1.38, 0.09, 0.22], beam, [0, 0.66, 0.2], 0.014),
		group([swag(1.36, 3, 0.05, seed + 1)], [0, 0.76, 0.27]),
		candle([-0.6, 0.75, 0.16]),
		candle([0.6, 0.75, 0.16]),
		candle([-0.44, 0.75, 0.13], XCREAM, 0.07),
		candle([0.44, 0.75, 0.13], XCREAM, 0.07),
		// five hooks with stockings; they sway in the fire's draught (ambient layer: a top-layer copy
		// swings from each hook while the baked one steps aside)
		...[-0.5, -0.25, 0, 0.25, 0.5].flatMap((x, i) => [
			mesh(rod(0.006, 0.03, 6), brass(), [x, 0.67, 0.31]).rotateX(Math.PI / 2),
			...(i === missing
				? []
				: [
						group(
							[
								standIn(stocking(...STOCKINGS[i]), 'Stockings', socks),
								anchor('swing', { label: 'Stockings', piece: 'stocking', colors: STOCKINGS[i] })
							],
							[x, 0.672, 0.312],
							(i - 2) * 0.05
						)
					])
		]),
		// the wreath on the chimney breast
		group([bigWreath(0.16, seed + 2)], [0, 0.86, 0.13])
	]);
};

/** Story: a stocking pulled off its hook, lying on the hearthstone, its clementines, walnuts, gold coins and a candy cane spilt. */
export const fallenStocking = (seed: number): Group => {
	const r = rng(seed);
	const orange = ceramic('#f08a1a');
	const nut = painted('#8a5a2a', undefined, 0.7);
	return group([
		lay(stocking(XRED, XCREAM), -Math.PI / 2, 0, 0.5),
		...Array.from({ length: 3 }, () =>
			knop(0.024, orange, [0.12 + r() * 0.18, 0.022, (r() - 0.5) * 0.2], 8)
		),
		...Array.from({ length: 4 }, () => {
			const k = knop(0.014, nut, [0.08 + r() * 0.2, 0.012, (r() - 0.2) * 0.24], 6);
			k.scale.set(1, 0.8, 1.2);
			return k;
		}),
		...Array.from({ length: 4 }, () =>
			mesh(rod(0.014, 0.004, 10), brass(), [0.05 + r() * 0.22, 0, (r() - 0.5) * 0.22], 0, false)
		),
		group([lay(candyCane(0.12), 0, Math.PI / 2, 0.6)], [0.18, 0, 0.12])
	]);
};

// ---------------------------------------------------------------------------------------------
// Toys and decorations
// ---------------------------------------------------------------------------------------------

/** A red-and-white striped candy cane `len` tall with its hook toward -x (standing on y = 0). */
export const candyCane = (len: number, r = 0.008): Group => {
	const hr = len * 0.2;
	const pts: V3[] = [
		...Array.from({ length: 6 }, (_, i): V3 => [0, (i / 6) * len, 0]),
		...Array.from({ length: 7 }, (_, i): V3 => {
			const a = (i / 6) * Math.PI;
			return [-hr + Math.cos(a) * hr, len + Math.sin(a) * hr, 0];
		})
	];
	const red = painted(XRED, undefined, 0.25);
	const white = painted(XCREAM, undefined, 0.25);
	return group(pts.slice(1).map((p, i) => stick(pts[i], p, r, r, i % 2 ? white : red, 8)));
};

/** A white jar of candy canes. */
export const caneJar = (): Group =>
	group([
		mesh(
			lathe('xjar', [
				[0, 0],
				[0.04, 0],
				[0.045, 0.07],
				[0.035, 0.08],
				[0, 0.08]
			]),
			ceramic(XCREAM)
		),
		ring(0.044, 0.005, ceramic(XRED), [0, 0.04, 0], 14),
		...[-0.4, 0.1, 0.5, 1.3].map((a, i) => {
			const c = candyCane(0.1 + (i % 2) * 0.02, 0.006);
			c.position.set(Math.cos(a) * 0.015, 0.02, Math.sin(a) * 0.015);
			c.rotation.set((i - 1.5) * 0.12, a * 2, (i % 2 ? 1 : -1) * 0.12);
			return c;
		})
	]);

/** A poinsettia in a gold pot: green leaves under two rings of scarlet bracts and yellow buds. */
export const poinsettia = (seed: number): Group => {
	const r = rng(seed);
	const green = leafMat('#1f5a30');
	const red = leafMat('#d4141c');
	return group([
		mesh(
			lathe('xpot', [
				[0, 0],
				[0.06, 0],
				[0.085, 0.12],
				[0.09, 0.13],
				[0, 0.13]
			]),
			gilt()
		),
		group([bow([0, 0, 0], 0.9)], [0, 0.08, 0.075]),
		...Array.from({ length: 7 }, (_, i) =>
			mesh(leaf(0.13, 0.04, 0.35), green, [0, 0.15, 0], (i / 7) * TAU + r() * 0.3, false)
		),
		...Array.from({ length: 8 }, (_, i) =>
			mesh(leaf(0.12, 0.04, 0.25), red, [0, 0.18, 0], (i / 8) * TAU + 0.2 + r() * 0.2, false)
		),
		...Array.from({ length: 5 }, (_, i) =>
			mesh(leaf(0.08, 0.03, 0.15), red, [0, 0.2, 0], (i / 5) * TAU + r() * 0.3, false)
		),
		...Array.from({ length: 5 }, () =>
			knop(0.008, ceramic('#e8c020'), [(r() - 0.5) * 0.03, 0.205, (r() - 0.5) * 0.03], 6)
		)
	]);
};

/**
 * A wooden nutcracker soldier, `h` tall: green plinth, black boots, white breeches, a red tunic with
 * a gold belt, buttons and epaulettes, white gloves, a white beard and moustache, a tall black shako
 * with a gold band and a red plume. Front +z.
 */
export const nutcracker = (h = 0.6): Group => {
	const red = wood(XRED, undefined, 1.2);
	const black = wood('#141418', undefined, 1.2);
	const white = wood(XCREAM, undefined, 1.2);
	const skin = wood('#f1c7a5', undefined, 1.2);
	const g = group([
		mesh(
			lathe('xnutbase', [
				[0, 0],
				[0.09, 0],
				[0.09, 0.03],
				[0.075, 0.04],
				[0, 0.04]
			]),
			wood(XGREEN, undefined, 1.2)
		),
		...[-1, 1].flatMap((s) => [
			mesh(rod(0.028, 0.08, 10), black, [s * 0.032, 0.04, 0.005]),
			mesh(rod(0.03, 0.1, 10), white, [s * 0.032, 0.12, 0])
		]),
		mesh(
			lathe(
				'xnutcoat',
				[
					[0, 0.2],
					[0.072, 0.2],
					[0.066, 0.26],
					[0.07, 0.33],
					[0.05, 0.365],
					[0, 0.365]
				],
				16
			),
			red
		),
		ring(0.069, 0.009, brass(), [0, 0.235, 0], 16),
		...[0.27, 0.3, 0.33].map((y) => knop(0.007, brass(), [0, y, 0.068], 6)),
		...[-1, 1].flatMap((s) => [
			stick([s * 0.07, 0.345, 0], [s * 0.085, 0.25, 0.025], 0.024, 0.02, red),
			knop(0.022, white, [s * 0.086, 0.24, 0.03], 8),
			(() => {
				const e = knop(0.022, brass(), [s * 0.066, 0.36, 0], 8);
				e.scale.set(1.2, 0.5, 1);
				return e;
			})()
		]),
		knop(0.058, skin, [0, 0.415, 0], 12),
		...[-1, 1].map((s) => knop(0.008, black, [s * 0.022, 0.43, 0.052], 6)),
		...[-1, 1].map((s) => knop(0.01, ceramic('#e0505a'), [s * 0.036, 0.41, 0.046], 6)),
		knop(0.012, skin, [0, 0.415, 0.06], 6),
		mesh(puffy(0.08, 0.06, 0.04, 0.014, 0.3), white, [0, 0.365, 0.04]),
		...[-1, 1].map((s) => {
			const m = knop(0.016, white, [s * 0.018, 0.398, 0.058], 6);
			m.scale.set(1.5, 0.6, 0.7);
			return m;
		}),
		mesh(
			lathe(
				'xshako',
				[
					[0, 0.44],
					[0.06, 0.44],
					[0.064, 0.55],
					[0, 0.56]
				],
				16
			),
			black
		),
		ring(0.062, 0.008, brass(), [0, 0.455, 0], 16),
		mesh(plate('xbadge', starOutline(0.022, 0.01), 0.008), brass(), [0, 0.51, 0.062]),
		knop(0.022, red, [0, 0.58, 0], 8)
	]);
	g.scale.setScalar(h / 0.6);
	return group([g]);
};

/** Story: a nutcracker broken and dropped, lying on its back, its plume knocked off, cracked walnut shells around it. */
export const brokenNutcracker = (seed: number): Group => {
	const r = rng(seed);
	const shell = painted('#8a5a2a', undefined, 0.7);
	const half = lathe('xwalnut', [
		[0, -0.014],
		[0.01, -0.012],
		[0.016, -0.004],
		[0.017, 0.003],
		[0, 0.002]
	]);
	return group([
		lay(nutcracker(0.36), -Math.PI / 2 + 0.05, 0.2, 0.4),
		knop(0.014, wood(XRED, undefined, 1.2), [0.2, 0.014, 0.1], 8),
		...Array.from({ length: 6 }, () => {
			const m = mesh(half, shell, [(r() - 0.5) * 0.4, 0.014, 0.06 + r() * 0.2], r() * TAU);
			m.rotation.x = r() < 0.5 ? Math.PI : 0;
			return m;
		})
	]);
};

/** A white rocking horse with red rockers, saddle and bridle, dappled grey mane; faces +x (the model the ambient copy rocks). */
export const rockingHorseModel = (): Group => {
	const white = wood('#f4efe6', undefined, 1.1);
	const red = wood(XRED, undefined, 1.1);
	const mane = wood('#6a6a72', undefined, 0.8);
	const rocker = (s: number): Mesh[] => {
		const pts = Array.from({ length: 9 }, (_, i): V3 => {
			const x = -0.27 + (i / 8) * 0.54;
			return [x, 0.012 + (x / 0.27) ** 2 * 0.06, s * 0.075];
		});
		return pts.slice(1).map((p, i) => stick(pts[i], p, 0.013, 0.013, red, 6));
	};
	const body = knop(0.1, white, [0, 0.27, 0], 12);
	body.scale.set(1.55, 0.72, 0.72);
	const head = knop(0.06, white, [0.23, 0.41, 0], 10);
	head.scale.set(1.5, 0.8, 0.7);
	head.rotation.z = -0.5;
	return group([
		...rocker(-1),
		...rocker(1),
		bar(0.01, 0.15, red, [-0.16, 0.06, 0], 'z', 6),
		bar(0.01, 0.15, red, [0.16, 0.06, 0], 'z', 6),
		...[-1, 1].flatMap((sx) =>
			[-1, 1].map((sz) =>
				stick([sx * 0.1, 0.25, sz * 0.04], [sx * 0.17, 0.06, sz * 0.07], 0.018, 0.014, white)
			)
		),
		body,
		stick([0.11, 0.29, 0], [0.19, 0.4, 0], 0.045, 0.036, white),
		head,
		...[0, 1, 2, 3].map((i) => knop(0.02, mane, [0.1 + i * 0.035, 0.33 + i * 0.03, 0], 6)),
		stick([-0.14, 0.29, 0], [-0.2, 0.2, 0], 0.016, 0.008, mane),
		block([0.1, 0.02, 0.15], red, [0, 0.33, 0], 0.006),
		ring(0.04, 0.005, red, [0.25, 0.4, 0], 10).rotateZ(Math.PI / 2 - 0.5),
		...[-1, 1].map((s) =>
			knop(0.007, painted('#141010', undefined, 0.2), [0.24, 0.43, s * 0.036], 6)
		)
	]);
};

/**
 * The nursery rocking horse: the baked model, standing in for a top-layer copy that rocks now and
 * then (`theme-snow-ambient.ts`, label 'Rocking horse'); faces +x.
 */
export const rockingHorse = (): Group =>
	group([
		standIn(rockingHorseModel(), 'Rocking horse'),
		anchor('swing', { label: 'Rocking horse', piece: 'horse' })
	]);

// ---------------------------------------------------------------------------------------------
// Christmas dinner
// ---------------------------------------------------------------------------------------------

/** A Christmas cracker lying along x: crimped ends, gold rings. */
const cracker = (color: string): Group => {
	const m = painted(color, undefined, 0.3);
	return group([
		bar(0.014, 0.09, m, [0, 0.014, 0], 'x', 10),
		...[-1, 1].flatMap((s) => [
			bar(0.011, 0.035, m, [s * 0.065, 0.014, 0], 'x', 10),
			ring(0.013, 0.003, gilt(), [s * 0.046, 0.014, 0], 10).rotateZ(Math.PI / 2)
		])
	]);
};

/** A wine glass with red wine (origin under its foot). */
export const wineGlass = (): Group =>
	group([
		mesh(
			lathe(
				'xglass',
				[
					[0, 0],
					[0.024, 0],
					[0.004, 0.006],
					[0.004, 0.05],
					[0.022, 0.065],
					[0.024, 0.095],
					[0, 0.09]
				],
				12
			),
			glass('#dfe8ee')
		),
		mesh(
			lathe(
				'xwine',
				[
					[0, 0.056],
					[0.02, 0.066],
					[0.021, 0.078],
					[0, 0.078]
				],
				12
			),
			ceramic('#6a0c14'),
			[0, 0, 0],
			0,
			false
		)
	]);

/** Story: a glass of red wine knocked over on the tablecloth, the wine spreading in a stain. Lies on y = 0 (the cloth). */
export const spiltWine = (seed: number): Group =>
	group([
		lay(wineGlass(), Math.PI / 2 - 0.1, 0, 1.1),
		spill(0.07, seed, ceramic('#7a0c18'), [0.07, 0.001, 0.03])
	]);

/** A place setting: gold charger, white plate with a red rim, a cracker beside it, a glass behind; front toward +z. */
const setting = (color: string): Group =>
	group([
		mesh(
			lathe(
				'xcharger',
				[
					[0, 0],
					[0.07, 0],
					[0.075, 0.006],
					[0, 0.004]
				],
				18
			),
			gilt()
		),
		mesh(
			lathe(
				'xplate',
				[
					[0, 0.004],
					[0.04, 0.004],
					[0.058, 0.012],
					[0, 0.009]
				],
				18
			),
			ceramic(XCREAM)
		),
		ring(0.052, 0.003, ceramic(XRED), [0, 0.011, 0], 18),
		group([cracker(color)], [0.0, 0, 0.09]),
		group([wineGlass()], [0.06, 0, -0.08])
	]);

/**
 * The Christmas dinner table, `w` × `d` along x, legs in dark mahogany: a white damask cloth with
 * a skirt, a red runner, six place settings with crackers; down the middle a roast goose on a silver
 * platter, a brass candelabra with three red candles (light at about (0, 0.62, 0)), a holly ring and
 * a Christmas pudding with holly and white custard. Top of the cloth at y = 0.386.
 */
export const christmasTable = (w: number, d: number, seed: number): Group => {
	const r = rng(seed);
	const mahog = wood('#4a1c10', undefined, 1);
	const cloth = fabric('#f8f5ee');
	const T = 0.386;
	const holly = leafMat('#1a5a2e');
	const berry = ceramic('#d0181c');
	const sprig = (at: V3, n: number, s = 1): Object3D[] => [
		...Array.from({ length: n }, (_, i) =>
			mesh(leaf(0.04 * s, 0.014 * s, 0.2), holly, at, (i / n) * TAU + r() * 0.5, false)
		),
		...[0, 1, 2].map((i) =>
			knop(
				0.008 * s,
				berry,
				[at[0] + (i - 1) * 0.008 * s, at[1] + 0.006, at[2] + (i % 2) * 0.006],
				6
			)
		)
	];
	const sideX = [-w / 4, w / 4];
	const colors = [XRED, XGREEN, '#d4a74e', '#1f4fb0', XRED, XGREEN];
	const places: [number, number, number][] = [
		...sideX.map((x): [number, number, number] => [x, -d / 2 + 0.1, Math.PI]),
		...sideX.map((x): [number, number, number] => [x, d / 2 - 0.1, 0]),
		[-w / 2 + 0.1, 0, -Math.PI / 2],
		[w / 2 - 0.1, 0, Math.PI / 2]
	];
	const goose = knop(0.075, ceramic('#9a4a16'), [-w * 0.22, T + 0.06, 0], 12);
	goose.scale.set(1.45, 0.7, 0.95);
	return group([
		legs(w / 2 - 0.05, d / 2 - 0.05, 0.34, 0.024, mahog),
		mesh(slab(w, d, 0.03, 0.01), mahog, [0, 0.35, 0]),
		mesh(slab(w + 0.06, d + 0.06, 0.006, 0.012, 0.002), cloth, [0, 0.38, 0], 0, false),
		...[-1, 1].flatMap((s) => [
			block([w + 0.06, 0.1, 0.006], cloth, [0, 0.285, s * (d / 2 + 0.03)], 0.002),
			block([0.006, 0.1, d + 0.06], cloth, [s * (w / 2 + 0.03), 0.285, 0], 0.002)
		]),
		mesh(rbox(w * 0.88, 0.003, 0.17, 0.001), fabric('#a81818'), [0, T + 0.0015, 0], 0, false),
		mesh(rbox(w * 0.88, 0.0035, 0.012, 0.001), gilt(), [0, T + 0.002, 0.08], 0, false),
		mesh(rbox(w * 0.88, 0.0035, 0.012, 0.001), gilt(), [0, T + 0.002, -0.08], 0, false),
		...places.map(([x, z, rot], i) => group([setting(colors[i])], [x, T + 0.002, z], rot)),
		// the goose on its platter, drumsticks with paper frills, sprouts and orange slices
		(() => {
			const p = mesh(
				lathe(
					'xplatter',
					[
						[0, 0],
						[0.1, 0],
						[0.13, 0.012],
						[0, 0.008]
					],
					20
				),
				glass('#d9dde2'),
				[-w * 0.22, T + 0.003, 0]
			);
			p.scale.set(1.2, 1, 0.8);
			return p;
		})(),
		goose,
		...[-1, 1].flatMap((s) => [
			stick(
				[-w * 0.22 + 0.06, T + 0.05, s * 0.04],
				[-w * 0.22 + 0.11, T + 0.07, s * 0.06],
				0.02,
				0.012,
				ceramic('#8a3e10')
			),
			knop(0.01, painted('#fbf8f2', undefined, 0.6), [-w * 0.22 + 0.12, T + 0.072, s * 0.062], 6)
		]),
		...Array.from({ length: 7 }, (_, i) => {
			const a = (i / 7) * TAU;
			return knop(
				0.012,
				i % 2 ? ceramic('#4a8a2a') : ceramic('#f08a1a'),
				[-w * 0.22 + Math.cos(a) * 0.12, T + 0.014, Math.sin(a) * 0.08],
				6
			);
		}),
		// the candelabra, ringed with holly
		mesh(
			lathe(
				'xcandelabra',
				[
					[0, 0],
					[0.05, 0],
					[0.05, 0.012],
					[0.018, 0.03],
					[0.012, 0.18],
					[0, 0.18]
				],
				14
			),
			brass(),
			[0, T, 0]
		),
		bar(0.008, 0.2, brass(), [0, T + 0.17, 0], 'x', 8),
		...[-0.1, 0, 0.1].flatMap((x) => [
			mesh(rod(0.016, 0.012, 10), brass(), [x, T + 0.175 + (x === 0 ? 0.03 : 0), 0]),
			mesh(rod(0.011, 0.1, 8), painted(XRED, undefined, 0.5), [
				x,
				T + 0.185 + (x === 0 ? 0.03 : 0),
				0
			]),
			knop(0.011, glow('#fff0b0', '#ffb040', 3.2), [x, T + 0.3 + (x === 0 ? 0.03 : 0), 0], 6),
			candleFlame([x, T + 0.298 + (x === 0 ? 0.03 : 0), 0])
		]),
		// candlelight wavering on the cloth (ambient layer)
		anchor(
			'glow',
			{ label: 'Candles', radius: 0.32, color: '#ffb050', strength: 0.14, mode: 'flicker' },
			[0, T, 0]
		),
		...Array.from({ length: 6 }, (_, i) => {
			const a = (i / 6) * TAU;
			return group(sprig([Math.cos(a) * 0.07, T + 0.006, Math.sin(a) * 0.07], 2, 1.2));
		}),
		// the pudding: a dark dome under white custard, holly and berries on top
		mesh(
			lathe(
				'xpudplate',
				[
					[0, 0],
					[0.07, 0],
					[0.085, 0.01],
					[0, 0.007]
				],
				18
			),
			ceramic(XCREAM),
			[w * 0.22, T, 0]
		),
		mesh(
			lathe(
				'xpudding',
				[
					[0, 0],
					[0.06, 0],
					[0.062, 0.03],
					[0.045, 0.065],
					[0, 0.075]
				],
				16
			),
			ceramic('#3a1a0c'),
			[w * 0.22, T + 0.008, 0]
		),
		mesh(
			lathe(
				'xcustard',
				[
					[0.05, 0.04],
					[0.048, 0.055],
					[0.03, 0.072],
					[0, 0.08]
				],
				16
			),
			ceramic('#fbf4dc'),
			[w * 0.22, T + 0.008, 0]
		),
		...sprig([w * 0.22, T + 0.088, 0], 3, 1.4)
	]);
};

/** A plate of mince pies dusted with sugar. */
export const mincePies = (): Group =>
	group([
		mesh(
			lathe(
				'xpieplate',
				[
					[0, 0],
					[0.07, 0],
					[0.085, 0.01],
					[0, 0.007]
				],
				18
			),
			ceramic(XCREAM)
		),
		...Array.from({ length: 5 }, (_, i) => {
			const a = (i / 5) * TAU;
			return group(
				[
					mesh(
						lathe(
							'xpie',
							[
								[0, 0],
								[0.022, 0],
								[0.024, 0.012],
								[0.014, 0.018],
								[0, 0.019]
							],
							12
						),
						painted('#d8a050', undefined, 0.6)
					),
					knop(0.006, painted('#fbf8f2', undefined, 0.9), [0, 0.018, 0], 6)
				],
				[Math.cos(a) * 0.045, 0.008, Math.sin(a) * 0.045]
			);
		})
	]);

/** A mahogany sideboard `w` wide with two panelled doors; two small nutcrackers, mince pies, a candy-cane jar and candles on top (top at y = 0.42). */
export const sideboard = (w: number): Group => {
	const mahog = wood('#4a1c10', undefined, 1);
	const d = 0.3;
	return group([
		...[-1, 1].flatMap((sx) =>
			[-1, 1].map((sz) =>
				block([0.04, 0.06, 0.04], mahog, [sx * (w / 2 - 0.04), 0, sz * (d / 2 - 0.04)], 0.01)
			)
		),
		block([w, 0.34, d], mahog, [0, 0.06, 0], 0.012),
		...[-1, 1].flatMap((s) => [
			block(
				[w / 2 - 0.06, 0.26, 0.012],
				wood('#5a2414', undefined, 1.2),
				[s * (w / 4), 0.1, d / 2],
				0.006
			),
			knop(0.01, brass(), [s * 0.04, 0.24, d / 2 + 0.01], 6)
		]),
		mesh(slab(w + 0.04, d + 0.03, 0.025, 0.01), mahog, [0, 0.395, 0]),
		group([nutcracker(0.28)], [-w / 2 + 0.1, 0.42, 0]),
		group([nutcracker(0.28)], [w / 2 - 0.1, 0.42, 0]),
		group([mincePies()], [-0.1, 0.42, 0.02]),
		group([caneJar()], [0.12, 0.42, -0.02]),
		candle([0.24, 0.42, -0.06], XCREAM, 0.08)
	]);
};
