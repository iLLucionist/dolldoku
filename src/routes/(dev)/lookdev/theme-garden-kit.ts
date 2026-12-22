/**
 * SPIKE-002 round 4 (throwaway): the Christmas garden's pieces, on the same kit and conventions as
 * `victorian.ts` (origin at the floor point under the piece, front toward +z, memoized geometry
 * under `gd…` keys): the big decorated tree and snowy firs, a snowman, a lean-to glasshouse with
 * poinsettias, terracotta pots, a potting bench, a garden bench with skates, frozen reeds, lantern
 * poles, strings of warm lights, wreaths, gateposts, a bird table with a robin, holly bushes, a
 * wheelbarrow of presents, a sled, and the corner of the house beyond the garden. Ambient anchors
 * (round 5, `ambient.ts`): the tree's and the strings' lights breathe, the star twinkles, lantern
 * flames waver and their light flickers on the snow and tiles.
 *
 * Story props (Nutshell Studies; all seeded, never `Math.random`): a hole broken in the pond ice
 * with a lost glove; a skate left on the ice; the snowman lawn's beheaded snowman; a trail of
 * footprints that stops at a dropped scarf; a smashed bauble under the tree; a dropped lantern in
 * spilt oil; a smashed pot with its poinsettia; a brick through the glasshouse in a scatter of glass.
 */
import {
	type Group,
	LatheGeometry,
	type Material,
	type Mesh,
	type Object3D,
	SphereGeometry,
	Vector2
} from 'three';
import { limb, type V3 } from './dolls.ts';
import {
	ball,
	block,
	brass,
	ceramic,
	fabric,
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
	wood
} from './kit.ts';
import { anchor } from './ambient.ts';
import { blob, lay, spill } from './story.ts';
import { rng } from './textures.ts';
import { hollowMat, iceMat, paneMat, snowMat, waterMat } from './theme-garden-tex.ts';
import { bar, ring } from './victorian.ts';

type P = [number, number][];
const TAU = Math.PI * 2;

/** The garden's paint box: evergreens, bark, terracotta, white glazing bars, the bench's iron green. */
export const GARDEN = {
	fir: '#2a6a40',
	firDark: '#163824',
	holly: '#1f4a2e',
	bark: '#4a3020',
	terracotta: '#b85a34',
	frame: '#f2efe6',
	ironGreen: '#1f3a2c',
	stone: '#a9a49a',
	brick: '#8a3c2a',
	berry: '#c41e24',
	gold: '#d4a64a'
};

/** The glow colours of `beads()`, in the same order (for the ambient layer's breathing halos). */
const BEAD_GLOW = ['#ffcf7a', '#ffa040', '#ffcf7a', '#ff4a30'];

/**
 * Breathing halos over baked light beads at `pts` (bead `i` in colour `which[i]` of `beads()`), slow
 * and out of step; `label` is the switch they obey ('Tree lights', 'Hedge lights').
 */
const breathing = (
	pts: V3[],
	which: number[],
	size: number,
	nudge: number,
	label: string
): Object3D =>
	anchor('lamps', {
		label,
		points: pts,
		colors: which.map((k) => BEAD_GLOW[k]),
		pattern: 'breathe',
		rate: 0.25,
		size,
		off: 0.15,
		nudge
	});

/** Warm string-light colours: mostly warm white and amber, a few red. */
const beads = (): Material[] => [
	glow('#fff3d0', '#ffcf7a', 3),
	glow('#ffe0a0', '#ffa040', 3),
	glow('#fff3d0', '#ffcf7a', 3),
	glow('#ffb0a0', '#ff4a30', 2.6)
];

/** A tapered stick from a to b (arms, stems, rafters, handles). */
const stick = (a: V3, b: V3, r1: number, r2: number, m: Material, segs = 6): Mesh =>
	mesh(limb(a, b, r1, r2, segs), m);

/** A ball of radius `r` at `at`. */
const knop = (r: number, m: Material, at: V3, segs = 8): Mesh => mesh(ball(r, segs), m, at);

/** A five-pointed star outline (for `plate`), centered on the origin. */
const starOutline = (R: number, r: number): P =>
	Array.from({ length: 10 }, (_, i): [number, number] => {
		const a = Math.PI / 2 + (i / 10) * TAU;
		const k = i % 2 ? r : R;
		return [Math.cos(a) * k, Math.sin(a) * k];
	});

/** A soft cap of snow `w` × `d` lying at `at` (on roofs, seats, posts, branches). */
export const snowCap = (w: number, d: number, at: V3, h = 0.03): Mesh =>
	mesh(puffy(w, h, d, Math.min(w, d) * 0.4, 0.9), snowMat(), at, 0, false);

/** A drift of snow `len` long along x: a few overlapping soft mounds (seeded). */
export const drift = (len: number, seed: number): Group => {
	const r = rng(seed);
	const n = Math.max(2, Math.round(len / 0.3));
	return group(
		Array.from({ length: n }, (_, i) =>
			mesh(
				puffy(0.3 + r() * 0.12, 0.04 + r() * 0.04, 0.2 + r() * 0.1, 0.04, 0.9),
				snowMat(),
				[-len / 2 + ((i + 0.5) * len) / n, 0.01, (r() - 0.5) * 0.06],
				(r() - 0.5) * 0.4,
				false
			)
		)
	);
};

// ---------------------------------------------------------------------------------------------
// Evergreens
// ---------------------------------------------------------------------------------------------

/** One tier of a fir: a cone of radius `rb` from y0, `th` high, with a cap of snow on its shoulders. */
const tier = (key: string, rb: number, y0: number, th: number, m: Material): Mesh[] => [
	mesh(
		lathe(
			`gd${key}`,
			[
				[0, y0],
				[rb, y0 + 0.01],
				[0, y0 + th]
			],
			12
		),
		m
	),
	mesh(
		lathe(
			`gd${key}cap`,
			[
				[0, y0 + th * 0.35],
				[rb * 0.68, y0 + th * 0.36],
				[rb * 0.5, y0 + th * 0.5],
				[0, y0 + th + 0.006]
			],
			12
		),
		snowMat(),
		[0, 0, 0],
		0,
		false
	)
];

/** A snowy fir `h` high: three cone tiers on a short trunk. */
export const snowyFir = (h: number): Group =>
	group([
		mesh(rod(0.03, 0.12, 6), wood(GARDEN.bark)),
		...[0, 1, 2].flatMap((i) => {
			const t = i / 3;
			return tier(
				`fir${h}/${i}`,
				h * 0.34 * (1 - t * 0.55),
				0.08 + t * h * 0.55,
				h * 0.45,
				fabric(GARDEN.firDark)
			);
		})
	]);

/**
 * The big outdoor Christmas tree, `h` high: four snowy tiers, a spiral of warm lights, red, gold
 * and silver baubles, a glowing star; a mound of snow round its foot.
 */
export const christmasTree = (h: number, seed: number): Group => {
	const r = rng(seed);
	const tiers = [0, 1, 2, 3].map((i) => {
		const t = i / 4;
		return { rb: h * 0.38 * (1 - t * 0.62), y0: 0.1 + t * h * 0.55, th: h * 0.4 };
	});
	/** The tree's outer radius at height y (the widest tier there). */
	const radius = (y: number): number =>
		Math.max(
			0,
			...tiers.map(({ rb, y0, th }) => (y >= y0 && y <= y0 + th ? rb * (1 - (y - y0) / th) : 0))
		);
	const top = tiers[3].y0 + tiers[3].th;
	const onTree = (y: number, a: number, k: number): V3 => {
		const rr = radius(y) * k;
		return [Math.cos(a) * rr, y, Math.sin(a) * rr];
	};
	const baubles = [ceramic('#b8141c'), ceramic(GARDEN.gold), ceramic('#d9dde2')];
	const n = 110;
	const lights = beads();
	const lightPts = Array.from({ length: n }, (_, i) => {
		const f = i / n;
		return onTree(0.16 + f * (top - 0.26), f * TAU * 7, 0.97);
	});
	return group([
		mesh(rod(0.05, 0.16, 8), wood(GARDEN.bark)),
		...tiers.flatMap(({ rb, y0, th }, i) => tier(`xtree${h}/${i}`, rb, y0, th, fabric(GARDEN.fir))),
		// the spiral of lights, seven turns from the foot to the top
		...lightPts.map((p, i) => knop(0.022, lights[i % lights.length], p, 6)),
		breathing(
			lightPts,
			lightPts.map((_, i) => i % lights.length),
			0.07,
			0.026,
			'Tree lights'
		),
		...Array.from({ length: 34 }, () => {
			const y = 0.18 + r() * (top - 0.36);
			return knop(0.036, baubles[Math.floor(r() * 3)], onTree(y, r() * TAU, 0.92), 10);
		}),
		mesh(plate(`gdstar${h}`, starOutline(0.09, 0.04), 0.02), glow('#ffe7a0', '#ffb020', 2.6), [
			0,
			top + 0.06,
			0
		]),
		// the star twinkles (ambient layer)
		anchor(
			'lamps',
			{
				label: 'Tree lights',
				points: [[0, 0, 0]],
				colors: ['#fff0b8'],
				pattern: 'twinkle',
				rate: 0.6,
				size: 0.13,
				off: 0.25,
				nudge: 0.025
			},
			[0, top + 0.06, 0]
		),
		mesh(puffy(h * 0.7, 0.05, h * 0.7, 0.1, 1), snowMat(), [0, 0.0, 0], 0, false)
	]);
};

/** A holly bush: clustered dark evergreen domes, red berries, snow on top (seeded). */
export const hollyBush = (seed: number, s = 1): Group => {
	const r = rng(seed);
	const leaves = leafMat(GARDEN.holly);
	const domes = Array.from({ length: 6 }, (_, i) => {
		const a = (i / 6) * TAU + r();
		const d = i ? 0.07 * s : 0;
		return {
			at: [Math.cos(a) * d, (0.07 + r() * 0.05) * s, Math.sin(a) * d] as V3,
			rr: (0.07 + r() * 0.04) * s
		};
	});
	return group([
		...domes.map(({ at, rr }) => knop(rr, leaves, at, 10)),
		...Array.from({ length: 18 }, () => {
			const dome = domes[Math.floor(r() * domes.length)];
			const a = r() * TAU;
			const up = r() * 0.8;
			return knop(
				0.008 * s,
				ceramic(GARDEN.berry),
				[
					dome.at[0] + Math.cos(a) * dome.rr * (1 - up * 0.5),
					dome.at[1] + dome.rr * up * 0.6,
					dome.at[2] + Math.sin(a) * dome.rr * (1 - up * 0.5)
				],
				6
			);
		}),
		...domes
			.slice(0, 3)
			.map(({ at, rr }) => snowCap(rr * 1.3, rr * 1.2, [at[0], at[1] + rr * 0.7, at[2]], 0.025))
	]);
};

/** Frozen bulrushes at the pond's edge: brown stems with cattail heads and tufts of snow (seeded). */
export const reeds = (seed: number): Group => {
	const r = rng(seed);
	const stem = painted('#8a7440', undefined, 0.8);
	const head = painted('#4a2c18', undefined, 0.9);
	return group([
		mesh(puffy(0.22, 0.04, 0.18, 0.05, 1), snowMat(), [0, 0, 0], 0, false),
		...Array.from({ length: 9 }).flatMap(() => {
			const [x, z] = [(r() - 0.5) * 0.16, (r() - 0.5) * 0.12];
			const h = 0.16 + r() * 0.16;
			const lean: V3 = [x + (r() - 0.5) * 0.05, h, z + (r() - 0.5) * 0.05];
			return [
				stick([x, 0, z], lean, 0.004, 0.003, stem, 4),
				...(r() < 0.6 ? [stick([lean[0], h - 0.07, lean[2]], lean, 0.011, 0.011, head, 6)] : [])
			];
		})
	]);
};

// ---------------------------------------------------------------------------------------------
// Snowmen
// ---------------------------------------------------------------------------------------------

/** A top hat with a red band, brim at y = 0. */
const topHat = (): Group =>
	group([
		mesh(
			lathe('gdhat', [
				[0, 0],
				[0.07, 0],
				[0.07, 0.008],
				[0.046, 0.008],
				[0.048, 0.09],
				[0, 0.09]
			]),
			painted('#141216', undefined, 0.5)
		),
		ring(0.048, 0.006, painted('#b8141c', undefined, 0.5), [0, 0.02, 0], 16),
		mesh(leaf(0.035, 0.012, 0.1), leafMat(GARDEN.holly), [0.03, 0.03, 0.03], 0.6),
		knop(0.007, ceramic(GARDEN.berry), [0.045, 0.032, 0.035], 6)
	]);

/** A carrot nose pointing +z. */
const carrot = (): Mesh =>
	mesh(
		lathe('gdcarrot', [
			[0, 0],
			[0.012, 0],
			[0, 0.07]
		]),
		painted('#e0762a', undefined, 0.45)
	).rotateX(Math.PI / 2);

/** A face of coal: two eyes and a smile of pebbles on a head of radius `hr` centered at `c`. */
const coalFace = (hr: number, c: V3): Mesh[] => {
	const coal = painted('#151417', undefined, 0.3);
	const on = (ax: number, ay: number): V3 => [
		c[0] + Math.sin(ax) * hr,
		c[1] + Math.sin(ay) * hr,
		c[2] + Math.cos(ax) * Math.cos(ay) * hr
	];
	return [
		...[-0.35, 0.35].map((a) => knop(0.009, coal, on(a, 0.25), 6)),
		...[-0.4, -0.2, 0, 0.2, 0.4].map((a) =>
			knop(0.006, coal, on(a, -0.3 - Math.cos(a * 3) * 0.06), 6)
		)
	];
};

/** A snowman about 0.52 high: three balls, coal eyes and buttons, carrot nose, stick arms, scarf and top hat. */
export const snowman = (): Group => {
	const snow = snowMat();
	const coal = painted('#151417', undefined, 0.3);
	const bark = wood(GARDEN.bark);
	const scarf = fabric('#b8141c');
	return group([
		mesh(puffy(0.36, 0.04, 0.36, 0.08, 1), snow, [0, 0, 0], 0, false),
		knop(0.13, snow, [0, 0.11, 0], 18),
		knop(0.095, snow, [0, 0.29, 0], 16),
		knop(0.07, snow, [0, 0.43, 0], 16),
		...[0.25, 0.3, 0.35].map((y) =>
			knop(0.01, coal, [0, y, 0.095 * Math.cos(Math.asin((y - 0.29) / 0.095))], 6)
		),
		...coalFace(0.07, [0, 0.43, 0]),
		group([carrot()], [0, 0.425, 0.065]),
		// stick arms, one waving
		stick([-0.085, 0.31, 0], [-0.22, 0.4, 0.02], 0.007, 0.004, bark),
		stick([-0.2, 0.385, 0.02], [-0.24, 0.44, 0.02], 0.004, 0.003, bark),
		stick([0.085, 0.31, 0], [0.21, 0.26, 0.04], 0.007, 0.004, bark),
		ring(0.06, 0.016, scarf, [0, 0.37, 0], 18),
		block([0.03, 0.12, 0.014], scarf, [0.03, 0.26, 0.085], 0.006, 0.2),
		group([topHat()], [0, 0.485, 0]).rotateZ(-0.15)
	]);
};

/** Story: a snowman knocked over: its body still standing, its head rolled away face-up, the hat beside it. */
export const beheadedSnowman = (seed: number): Group => {
	const r = rng(seed);
	const snow = snowMat();
	const head = group([
		knop(0.07, snow, [0, 0, 0], 16),
		...coalFace(0.07, [0, 0, 0]),
		group([carrot()], [0, 0, 0.065])
	]);
	head.rotation.set(-1.2, 0, 0.4);
	return group([
		mesh(puffy(0.34, 0.04, 0.34, 0.08, 1), snow, [0, 0, 0], 0, false),
		knop(0.12, snow, [0, 0.1, 0], 18),
		knop(0.09, snow, [0, 0.27, 0], 16),
		// a bite out of the neck where the head was knocked off, snow spattered round
		group([head], [0.24, 0.065, 0.16]),
		lay(topHat(), 0, Math.PI / 2 - 0.2, 2.3)
			.translateX(-0.2)
			.translateZ(0.12),
		spill(0.12, seed, hollowMat(), [0.14, 0.001, 0.1]),
		...Array.from({ length: 6 }, () =>
			knop(0.012 + r() * 0.012, snow, [0.05 + r() * 0.25, 0.008, -0.05 + r() * 0.25], 6)
		)
	]);
};

// ---------------------------------------------------------------------------------------------
// Lights and decorations
// ---------------------------------------------------------------------------------------------

/** A hurricane lantern (tin foot, glowing globe, guards, cap, bail); `lit` false for a dropped, cold one. */
export const lantern = (lit = true): Group => {
	const tin = painted('#1f3a2c', undefined, 0.35);
	return group([
		mesh(
			lathe('gdlanternfoot', [
				[0, 0],
				[0.04, 0],
				[0.04, 0.025],
				[0.025, 0.032],
				[0, 0.032]
			]),
			tin
		),
		mesh(
			lathe('gdlanternglobe', [
				[0.018, 0.032],
				[0.032, 0.056],
				[0.034, 0.08],
				[0.024, 0.112],
				[0.016, 0.12]
			]),
			lit ? glow('#fff1c8', '#ffb050', 2.4) : paneMat(),
			[0, 0, 0],
			0,
			false
		),
		...[-1, 1].map((s) => bar(0.0025, 0.1, iron(), [s * 0.036, 0.078, 0], 'y', 4)),
		mesh(
			lathe('gdlanterncap', [
				[0, 0.12],
				[0.036, 0.12],
				[0.024, 0.145],
				[0, 0.152]
			]),
			tin
		),
		ring(0.03, 0.0025, iron(), [0, 0.16, 0], 10).rotateX(Math.PI / 2),
		// a wick flame wavering inside the globe (ambient layer)
		...(lit
			? [
					anchor(
						'flame',
						{ label: 'Lanterns', width: 0.014, height: 0.034, speed: 0.7, nudge: 0.04 },
						[0, 0.05, 0]
					)
				]
			: [])
	]);
};

/** A lantern hung from a crook on an iron pole `h` high; the light sits at about y = h - 0.12. */
export const lanternPole = (h: number): Group =>
	group([
		mesh(puffy(0.12, 0.03, 0.12, 0.04, 1), snowMat(), [0, 0, 0], 0, false),
		mesh(rod(0.008, h, 6), iron()),
		bar(0.005, 0.1, iron(), [0.05, h - 0.005, 0], 'x', 4),
		knop(0.012, iron(), [0, h, 0], 6),
		bar(0.002, 0.03, iron(), [0.09, h - 0.02, 0], 'y', 4),
		group([lantern()], [0.09, h - 0.2, 0]),
		snowCap(0.05, 0.03, [0.05, h + 0.002, 0], 0.012),
		// its light wavering on the snow below (ambient layer)
		anchor(
			'glow',
			{ label: 'Lanterns', radius: 0.22, color: '#ffb050', strength: 0.18, lift: 0.006 },
			[0.07, 0, 0]
		)
	]);

/** Story: a lantern dropped on its side, its globe cracked, lamp oil spread in a dark glossy pool. */
export const droppedLantern = (seed: number): Group => {
	const r = rng(seed);
	return group([
		spill(0.1, seed, painted('#2a2210', undefined, 0.04), [0.05, 0.001, 0.02]),
		lay(lantern(false), 0, Math.PI / 2 - 0.1, 0.7),
		...Array.from({ length: 6 }, () =>
			mesh(
				rbox(0.014, 0.002, 0.01, 0.0005),
				paneMat(),
				[-0.05 + r() * 0.14, 0.003, -0.06 + r() * 0.12],
				r() * TAU,
				false
			)
		)
	]);
};

/**
 * A string of warm lights for hanging on a wall face (local x along the wall, +z out of it):
 * `len` long, sagging in `swags` loops by `sag`, about 18 beads a unit (seeded colours).
 */
export const stringLights = (len: number, swags: number, sag: number, seed: number): Group => {
	const r = rng(seed);
	const wire = painted('#1a2a1e', undefined, 0.5);
	const n = Math.max(8, Math.round(len * 18));
	const lights = beads();
	const which = Array.from({ length: n }, () => Math.floor(r() * lights.length));
	const pt = (f: number): V3 => [
		-len / 2 + f * len,
		-sag * Math.sin(Math.PI * ((f * swags) % 1)),
		0.012
	];
	return group([
		...Array.from({ length: n }, (_, i) =>
			stick(pt(i / n), pt((i + 1) / n), 0.0018, 0.0018, wire, 3)
		),
		...Array.from({ length: n }, (_, i) => {
			const [x, y, z] = pt((i + 0.5) / n);
			return knop(0.01, lights[which[i]], [x, y - 0.012, z + 0.004], 6);
		}),
		breathing(
			Array.from({ length: n }, (_, i): V3 => {
				const [x, y, z] = pt((i + 0.5) / n);
				return [x, y - 0.012, z + 0.004];
			}),
			which,
			0.035,
			0.012,
			'Hedge lights'
		)
	]);
};

/** A holly wreath `R` across in the xy plane (facing +z, centered on the origin) with berries and a red bow. */
export const wreath = (R: number, seed: number): Group => {
	const r = rng(seed);
	const greens = [leafMat(GARDEN.holly), leafMat('#2e6a3e'), leafMat(GARDEN.firDark)];
	const red = fabric('#b8141c');
	return group([
		ring(R, R * 0.28, greens[2], [0, 0, 0], 16).rotateX(Math.PI / 2),
		...Array.from({ length: 16 }, (_, i) => {
			const a = (i / 16) * TAU;
			return knop(R * 0.22, greens[i % 2], [Math.cos(a) * R, Math.sin(a) * R, R * 0.1], 6);
		}),
		...Array.from({ length: 10 }, () => {
			const a = r() * TAU;
			return knop(R * 0.07, ceramic(GARDEN.berry), [Math.cos(a) * R, Math.sin(a) * R, R * 0.28], 6);
		}),
		// the bow at the bottom: two loops and two tails
		...[-1, 1].flatMap((s) => [
			mesh(
				puffy(R * 0.5, R * 0.3, R * 0.12, R * 0.1, 0.6),
				red,
				[s * R * 0.25, -R, R * 0.25],
				s * 0.3
			),
			block([R * 0.12, R * 0.6, R * 0.04], red, [s * R * 0.12, -R * 1.6, R * 0.25], R * 0.02)
		]),
		knop(R * 0.12, red, [0, -R, R * 0.3], 8)
	]);
};

/** A brick gatepost `h` high: a stone cap, a stone ball, snow on top; optional wreath on its front. */
export const gatepost = (h: number, wreathed = false): Group =>
	group([
		block([0.11, h, 0.11], painted(GARDEN.brick, undefined, 0.85), [0, 0, 0], 0.006),
		block([0.14, 0.025, 0.14], painted(GARDEN.stone, undefined, 0.85), [0, h, 0], 0.006),
		knop(0.035, painted(GARDEN.stone, undefined, 0.85), [0, h + 0.06, 0], 12),
		snowCap(0.13, 0.13, [0, h + 0.025, 0], 0.025),
		snowCap(0.05, 0.05, [0, h + 0.09, 0], 0.02),
		...(wreathed ? [group([wreath(0.04, 3)], [0, h * 0.62, 0.065])] : [])
	]);

// ---------------------------------------------------------------------------------------------
// Garden furniture
// ---------------------------------------------------------------------------------------------

/** A robin: round brown body, an orange-red breast, a cocked tail, a pin of a beak; facing +z. */
export const robin = (): Group =>
	group([
		mesh(ball(0.022, 10), painted('#6a4a2e', undefined, 0.5), [0, 0.022, 0]),
		knop(0.017, painted('#d8542a', undefined, 0.5), [0, 0.02, 0.012]),
		knop(0.015, painted('#6a4a2e', undefined, 0.5), [0, 0.046, 0.014]),
		mesh(
			lathe(
				'gdbeak',
				[
					[0, 0],
					[0.004, 0],
					[0, 0.012]
				],
				6
			),
			painted('#1a1410', undefined, 0.4),
			[0, 0.046, 0.027]
		).rotateX(Math.PI / 2),
		block(
			[0.014, 0.004, 0.03],
			painted('#4a3020', undefined, 0.5),
			[0, 0.028, -0.03],
			0.002
		).rotateX(-0.5),
		...[-1, 1].map((s) =>
			knop(0.003, painted('#0a0a0a', undefined, 0.2), [s * 0.011, 0.05, 0.024], 4)
		)
	]);

/** A bird table: a post, a tray with crumbs and a robin, a little pitched roof under snow. */
export const birdTable = (seed: number): Group => {
	const r = rng(seed);
	const timber = wood('#6a4a2e', undefined, 0.4);
	const tray = 0.4;
	return group([
		mesh(puffy(0.16, 0.03, 0.16, 0.05, 1), snowMat(), [0, 0, 0], 0, false),
		block([0.024, tray, 0.024], timber, [0, 0, 0], 0.004),
		block([0.2, 0.014, 0.2], timber, [0, tray, 0], 0.004),
		...[-1, 1].flatMap((sx) =>
			[-1, 1].map((sz) =>
				block([0.01, 0.13, 0.01], timber, [sx * 0.085, tray + 0.014, sz * 0.085], 0.002)
			)
		),
		...[-1, 1].map((s) => {
			const o = block([0.24, 0.01, 0.14], painted('#2c4a3a', undefined, 0.5), [0, 0, 0], 0.003);
			o.position.set(0, tray + 0.165, s * 0.05);
			o.rotation.x = s * 0.6;
			return o;
		}),
		...[-1, 1].map((s) => {
			const o = snowCap(0.24, 0.11, [0, 0, 0], 0.022);
			o.position.set(0, tray + 0.18, s * 0.055);
			o.rotation.x = s * 0.6;
			return o;
		}),
		...Array.from({ length: 10 }, () =>
			knop(
				0.004,
				painted('#c8a060', undefined, 0.8),
				[(r() - 0.5) * 0.15, tray + 0.017, (r() - 0.5) * 0.15],
				4
			)
		),
		group([robin()], [0.03, tray + 0.014, 0.02], 0.8)
	]);
};

/** A garden bench `len` long: green cast-iron ends, slatted seat and back, snow on the seat and back rail. */
export const gardenBench = (len: number): Group => {
	const ironM = painted(GARDEN.ironGreen, undefined, 0.35);
	const slat = wood('#7a5a3a', undefined, 0.5);
	const end: P = [
		[-0.08, 0],
		[-0.06, 0],
		[-0.05, 0.15],
		[0.06, 0.15],
		[0.07, 0],
		[0.09, 0],
		[0.07, 0.17],
		[-0.06, 0.17],
		[-0.1, 0.34],
		[-0.115, 0.34]
	];
	return group([
		...[-1, 1].map((s) =>
			mesh(plate('gdbenchend', end, 0.014), ironM, [s * (len / 2 - 0.02), 0, 0]).rotateY(
				-Math.PI / 2
			)
		),
		...[0, 1, 2, 3].map((i) =>
			block([len, 0.012, 0.032], slat, [0, 0.168, -0.055 + i * 0.038], 0.004)
		),
		...[0, 1, 2].map((i) => {
			const o = block([len, 0.03, 0.01], slat, [0, 0, 0], 0.003);
			o.position.set(0, 0.2 + i * 0.045, -0.072 - i * 0.012);
			o.rotation.x = -0.25;
			return o;
		}),
		snowCap(len * 0.9, 0.12, [0, 0.18, 0.0], 0.03),
		snowCap(len * 0.95, 0.04, [0, 0.3, -0.1], 0.02)
	]);
};

/** One ice skate, upright, toe toward +z: a laced brown leather boot on a steel blade. */
export const skate = (): Group =>
	group([
		block([0.006, 0.016, 0.1], iron(), [0, 0, 0.005], 0.002),
		...[-0.03, 0.035].map((z) => block([0.006, 0.014, 0.008], iron(), [0, 0.012, z], 0.002)),
		block([0.034, 0.025, 0.085], painted('#5a3420', undefined, 0.45), [0, 0.024, 0.005], 0.01),
		block([0.032, 0.05, 0.035], painted('#5a3420', undefined, 0.45), [0, 0.045, -0.018], 0.01),
		block([0.026, 0.006, 0.05], painted('#f2efe6', undefined, 0.6), [0, 0.05, 0.02], 0.002)
	]);

/** A pair of skates tied together by their laces, lying on a bench seat. */
export const skatePair = (): Group =>
	group([
		lay(skate(), 0, Math.PI / 2, 0.3),
		group([lay(skate(), 0, -Math.PI / 2, -0.2)], [0.06, 0, 0.02]),
		stick([0.0, 0.03, -0.02], [0.06, 0.03, 0.0], 0.002, 0.002, painted('#f2efe6'), 3)
	]);

/** A sled: two red-painted runners curling up at the front, three slats, a rope. */
export const sled = (): Group => {
	const red = painted('#a8241c', undefined, 0.4);
	const slat = wood('#a07a4a', undefined, 0.6);
	return group([
		...[-1, 1].flatMap((s) => [
			block([0.012, 0.016, 0.34], red, [s * 0.075, 0, -0.02], 0.004),
			mesh(lathe('gdsledcurl', ring2(0.035, 0.006), 8), red, [s * 0.075, 0.035, 0.15]).rotateZ(
				Math.PI / 2
			),
			...[-0.12, 0.0, 0.1].map((z) => block([0.01, 0.04, 0.01], red, [s * 0.075, 0.016, z], 0.003))
		]),
		...[-0.12, -0.04, 0.04, 0.12].map((z) => block([0.19, 0.01, 0.06], slat, [0, 0.056, z], 0.003)),
		stick([-0.075, 0.06, 0.17], [0.03, 0.004, 0.3], 0.002, 0.002, painted('#d8c8a0'), 3),
		stick([0.075, 0.06, 0.17], [0.03, 0.004, 0.3], 0.002, 0.002, painted('#d8c8a0'), 3)
	]);
};

/** A ring profile (for `lathe`): a circle of radius `r` centered at (R, 0), as a closed outline. */
const ring2 = (R: number, r: number): P =>
	Array.from({ length: 9 }, (_, i): [number, number] => [
		R + Math.cos((i / 8) * TAU) * r,
		Math.sin((i / 8) * TAU) * r
	]);

/** A present `w` × `h` × `d` wrapped in `paper`, tied with a gold ribbon and a bow. */
const present = (w: number, h: number, d: number, paper: string, at: V3, rotY = 0): Group => {
	const ribbon = painted(GARDEN.gold, undefined, 0.3);
	return group(
		[
			block([w, h, d], painted(paper, undefined, 0.45), [0, 0, 0], 0.004),
			block([w + 0.004, h + 0.004, 0.012], ribbon, [0, -0.002, 0], 0.002),
			block([0.012, h + 0.004, d + 0.004], ribbon, [0, -0.002, 0], 0.002),
			...[-1, 1].map((s) => knop(0.012, ribbon, [s * 0.01, h + 0.008, 0], 6))
		],
		at,
		rotY
	);
};

/** A green wheelbarrow, wheel toward +z, heaped with wrapped presents under a dusting of snow (seeded). */
export const wheelbarrow = (seed: number): Group => {
	const r = rng(seed);
	const green = painted('#2c5a3a', undefined, 0.4);
	const timber = wood('#6a4a2e', undefined, 0.5);
	const papers = ['#b8141c', '#1f6a3a', '#f2efe6', '#2a4ea0', '#b8141c'];
	return group([
		// the wheel
		ring(0.045, 0.012, painted('#222', undefined, 0.6), [0, 0.057, 0.2], 14).rotateZ(Math.PI / 2),
		knop(0.014, green, [0, 0.057, 0.2], 6),
		// handles and legs
		...[-1, 1].flatMap((s) => [
			stick([s * 0.03, 0.057, 0.2], [s * 0.1, 0.13, -0.28], 0.008, 0.008, timber),
			block([0.012, 0.08, 0.012], timber, [s * 0.08, 0, -0.12], 0.003)
		]),
		// the tray: a tapered tub
		mesh(
			lathe(
				'gdbarrow',
				[
					[0.06, 0],
					[0.13, 0.1],
					[0.125, 0.1],
					[0.055, 0.006],
					[0, 0.006]
				],
				4
			),
			green,
			[0, 0.07, 0]
		).rotateY(Math.PI / 4),
		...Array.from({ length: 5 }, (_, i) => {
			const [w, h, d] = [0.06 + r() * 0.05, 0.04 + r() * 0.04, 0.06 + r() * 0.05];
			return present(
				w,
				h,
				d,
				papers[i],
				[(r() - 0.5) * 0.1, 0.12 + (i > 2 ? 0.06 : 0), (r() - 0.5) * 0.1],
				r() * TAU
			);
		}),
		snowCap(0.14, 0.12, [0, 0.24, 0], 0.02)
	]);
};

/** A terracotta pot `r` across at the rim and `h` high, with a rolled rim. */
export const pot = (r: number, h: number): Mesh =>
	mesh(
		lathe(`gdpot${r},${h}`, [
			[0, 0],
			[r * 0.65, 0],
			[r * 0.9, h * 0.82],
			[r, h * 0.84],
			[r, h],
			[r * 0.88, h],
			[r * 0.8, h * 0.88],
			[0, h * 0.88]
		]),
		painted(GARDEN.terracotta, undefined, 0.8)
	);

/** A poinsettia in a terracotta pot: red bracts in two whorls over green leaves, yellow buds (seeded). */
export const poinsettia = (seed: number, s = 1): Group => {
	const r = rng(seed);
	const red = leafMat('#c0141c');
	const green = leafMat('#245a32');
	const top = 0.07 * s;
	const whorl = (n: number, l: number, y: number, m: Material, tilt: number): Mesh[] =>
		Array.from({ length: n }, (_, i) => {
			const o = mesh(
				leaf(l * s, l * s * 0.35, 0.2),
				m,
				[0, y, 0],
				(i / n) * TAU + r() * 0.4,
				false
			);
			o.rotation.z = tilt;
			return o;
		});
	return group([
		pot(0.045 * s, 0.07 * s),
		...whorl(5, 0.07, top + 0.02 * s, green, 0.2),
		...whorl(7, 0.065, top + 0.04 * s, red, 0.35),
		...whorl(5, 0.045, top + 0.055 * s, red, 0.55),
		...[0, 1, 2].map((i) =>
			knop(0.005 * s, painted('#e0c030', undefined, 0.5), [(i - 1) * 0.006, top + 0.06 * s, 0], 4)
		)
	]);
};

/** A stack of upturned pots, leaning a little (seeded). */
export const potStack = (seed: number): Group => {
	const r = rng(seed);
	return group(
		Array.from({ length: 4 }, (_, i) => {
			const p = pot(0.045, 0.07);
			p.rotation.set(Math.PI + (r() - 0.5) * 0.15, 0, (r() - 0.5) * 0.15);
			p.position.set((r() - 0.5) * 0.01, 0.07 + i * 0.02, (r() - 0.5) * 0.01);
			return p;
		})
	);
};

/** A galvanised watering can, spout toward +x. */
export const wateringCan = (): Group => {
	const zinc = painted('#9aa4a8', undefined, 0.35);
	return group([
		mesh(rod(0.04, 0.08, 14), zinc),
		stick([0.03, 0.02, 0], [0.11, 0.1, 0], 0.008, 0.005, zinc),
		knop(0.012, zinc, [0.112, 0.102, 0], 6),
		ring(0.03, 0.004, zinc, [-0.01, 0.1, 0], 10).rotateX(Math.PI / 2)
	]);
};

/** A potting bench `len` long, back toward -z: a slatted top with pots and a trowel, a shelf of pots below. */
export const pottingBench = (len: number, seed: number): Group => {
	const timber = wood('#7a5a3a', undefined, 0.5);
	const top = 0.26;
	return group([
		...[-1, 1].flatMap((s) =>
			[-1, 1].map((z) =>
				block([0.02, top, 0.02], timber, [s * (len / 2 - 0.02), 0, z * 0.08], 0.003)
			)
		),
		block([len, 0.016, 0.2], timber, [0, top, 0], 0.004),
		block([len - 0.04, 0.012, 0.18], timber, [0, 0.07, 0], 0.004),
		block([len, 0.12, 0.012], timber, [0, top + 0.016, -0.094], 0.003),
		group([potStack(seed)], [-len / 2 + 0.07, top + 0.016, 0]),
		group([poinsettia(seed + 1, 0.9)], [0.02, top + 0.016, 0.01]),
		group([pot(0.04, 0.06)], [len / 2 - 0.1, top + 0.016, 0.03]),
		...[-0.12, 0, 0.12].map((x) => group([pot(0.035, 0.05)], [x, 0.082, 0])),
		block([0.02, 0.004, 0.07], iron(), [0.16, top + 0.016, 0.05], 0.002, 0.4),
		snowCap(len * 0.9, 0.06, [0, top + 0.016, 0.075], 0.012)
	]);
};

/**
 * A lean-to glasshouse against a wall (its back on z = 0, front toward +z): a low brick base, white
 * glazing bars, glass on the front, sides and sloping roof, snow lying along the roof's foot and
 * ridge, staging inside crowded with poinsettias, and a lantern hung from the roof over them.
 */
export const glasshouse = (w: number, d: number, hb: number, hf: number, seed: number): Group => {
	const frame = painted(GARDEN.frame, undefined, 0.4);
	const brick = painted(GARDEN.brick, undefined, 0.85);
	const glassM = paneMat();
	const base = 0.1;
	const slope = Math.atan2(hb - hf, d);
	const L = Math.hypot(d, hb - hf);
	const bays = Math.max(2, Math.round(w / 0.22));
	const xs = Array.from({ length: bays + 1 }, (_, i) => -w / 2 + (i * w) / bays);
	/** Children laid in the roof's plane (local z down the slope, centered on the roof). */
	const roof = (children: Object3D[]): Group => {
		const g = group(children, [0, (hb + hf) / 2, d / 2]);
		g.rotation.x = slope;
		return g;
	};
	const side: P = [
		[0, base],
		[d, base],
		[d, hf],
		[0, hb]
	];
	return group([
		// the dwarf wall and its stone sill
		block([w, base, 0.04], brick, [0, 0, d - 0.02], 0.004),
		...[-1, 1].map((s) => block([0.04, base, d], brick, [s * (w / 2 - 0.02), 0, d / 2], 0.004)),
		block(
			[w + 0.02, 0.012, 0.06],
			painted(GARDEN.stone, undefined, 0.8),
			[0, base, d - 0.02],
			0.003
		),
		// glass: front, two sides, roof
		block([w - 0.01, hf - base - 0.012, 0.004], glassM, [0, base + 0.012, d - 0.02], 0.001),
		...[-1, 1].map((s) =>
			mesh(plate(`gdghside${d},${hb},${hf}`, side, 0.004), glassM, [
				s * (w / 2 - 0.02),
				0,
				0
			]).rotateY(-Math.PI / 2)
		),
		roof([mesh(rbox(w, 0.004, L, 0.001), glassM, [0, 0, 0], 0, false)]),
		// glazing bars: mullions, rafters, the eaves and the ridge
		...xs.flatMap((x) => [
			block([0.014, hf - base, 0.014], frame, [x, base, d - 0.02], 0.003),
			stick([x, hf, d - 0.02], [x, hb, 0.01], 0.006, 0.006, frame, 4)
		]),
		...[-1, 1].map((s) =>
			stick(
				[s * (w / 2 - 0.02), hb, 0.01],
				[s * (w / 2 - 0.02), base, 0.01],
				0.007,
				0.007,
				frame,
				4
			)
		),
		block([w + 0.02, 0.018, 0.02], frame, [0, hf - 0.01, d - 0.02], 0.004),
		block([w + 0.02, 0.022, 0.03], frame, [0, hb - 0.01, 0.015], 0.004),
		block([w, 0.012, 0.012], frame, [0, base + (hf - base) * 0.55, d - 0.02], 0.003),
		// snow along the gutter and the ridge, and in drifts against the dwarf wall
		snowCap(w + 0.02, 0.06, [0, hf + 0.006, d - 0.01], 0.025),
		snowCap(w + 0.02, 0.05, [0, hb + 0.012, 0.02], 0.025),
		roof([
			mesh(puffy(w * 0.96, 0.014, L * 0.35, 0.03, 0.6), snowMat(), [0, 0.01, L * 0.3], 0, false)
		]),
		group([drift(w, seed)], [0, 0, d + 0.06]),
		// staging inside, crowded with poinsettias
		block([w - 0.12, 0.012, 0.18], wood('#7a5a3a', undefined, 0.5), [0, 0.24, d * 0.42], 0.003),
		...[-1, 1].flatMap((s) =>
			[-1, 1].map((z) =>
				block(
					[0.014, 0.24, 0.014],
					wood('#7a5a3a'),
					[s * (w / 2 - 0.1), 0, d * 0.42 + z * 0.07],
					0.003
				)
			)
		),
		...Array.from({ length: Math.round(w / 0.17) }, (_, i) =>
			group(
				[poinsettia(seed + i, 0.85 + (i % 2) * 0.15)],
				[-w / 2 + 0.12 + i * 0.17, 0.252, d * 0.42 + (i % 2 ? -0.04 : 0.04)]
			)
		),
		...[-0.3, 0.1, 0.4].map((x, i) => group([poinsettia(seed + 20 + i, 1.1)], [x * w, 0, d * 0.8])),
		// a lantern hung from the roof on a chain over the staging; its light wavers on the tiles
		mesh(rod(0.0022, (hb + hf) / 2 - 0.6, 4), iron(), [-0.085, 0.6, d * 0.5]),
		group([lantern()], [-0.085, 0.43, d * 0.5]),
		anchor(
			'glow',
			{ label: 'Lanterns', radius: 0.36, color: '#ffc070', strength: 0.14, lift: 0.006 },
			[-0.085, 0, d * 0.78]
		)
	]);
};

// ---------------------------------------------------------------------------------------------
// Story props
// ---------------------------------------------------------------------------------------------

/** A knitted glove lying flat, fingers toward +z. */
export const glove = (color: string): Group => {
	const knit = fabric(color);
	return group([
		block([0.05, 0.012, 0.05], knit, [0, 0, 0], 0.005),
		block([0.05, 0.014, 0.022], fabric('#f2efe6'), [0, 0, -0.033], 0.005),
		...[-0.018, -0.006, 0.006, 0.018].map((x, i) =>
			block([0.011, 0.01, 0.035 - Math.abs(i - 1.5) * 0.004], knit, [x, 0, 0.04], 0.005)
		),
		block([0.012, 0.01, 0.03], knit, [-0.03, 0, 0.008], 0.005, 0.7)
	]);
};

/** Story: a hole broken in the pond ice, black water, slabs of ice heaved up round it, a lost red glove at its lip. */
export const iceHole = (seed: number): Group => {
	const r = rng(seed);
	const hole = mesh(
		plate(`gdhole${seed}`, blob(0.11, seed), 0.003),
		waterMat(),
		[0, 0.002, 0],
		0,
		false
	);
	hole.rotation.x = -Math.PI / 2;
	return group([
		hole,
		...Array.from({ length: 9 }, (_, i) => {
			const a = (i / 9) * TAU + r() * 0.3;
			const d = 0.12 + r() * 0.03;
			const o = mesh(
				rbox(0.05 + r() * 0.04, 0.012, 0.04 + r() * 0.03, 0.003),
				iceMat(),
				[Math.cos(a) * d, 0.008, Math.sin(a) * d * 0.8],
				-a,
				false
			);
			o.rotation.z = (r() - 0.5) * 0.5;
			o.rotation.x = (r() - 0.5) * 0.4;
			return o;
		}),
		group([glove('#b8141c')], [0.2, 0.002, 0.06], 0.9)
	]);
};

/** Story: one skate left on the ice on its side, far from its pair, laces trailing. */
export const lostSkate = (): Group =>
	group([
		lay(skate(), 0, Math.PI / 2 - 0.1, 0.9),
		stick([0.0, 0.02, 0.0], [-0.07, 0.002, 0.05], 0.002, 0.002, painted('#f2efe6'), 3)
	]);

/** A long striped scarf dropped in a loose S on the snow. */
export const droppedScarf = (seed: number): Group => {
	const r = rng(seed);
	return group(
		Array.from({ length: 9 }, (_, i) => {
			const t = i / 8;
			return mesh(
				puffy(0.045, 0.01, 0.03, 0.008, 0.4),
				fabric(i % 2 ? '#f2efe6' : '#2a4ea0'),
				[Math.sin(t * TAU * 0.8) * 0.06, 0.004, t * 0.26 - 0.13],
				Math.cos(t * TAU * 0.8) * 0.8 + (r() - 0.5) * 0.2,
				false
			);
		})
	);
};

/**
 * Story: a trail of footprints, `n` steps heading +z with a slight wander (seeded), that stops dead
 * at a dropped scarf. Returns the trail; the scarf lies at its end, at local z ≈ n × 0.075.
 */
export const footTrail = (n: number, seed: number): Group => {
	const r = rng(seed);
	let [x, a] = [0, 0];
	const prints = Array.from({ length: n }, (_, i) => {
		a += (r() - 0.5) * 0.25;
		x += Math.sin(a) * 0.075;
		const side = i % 2 ? 1 : -1;
		const o = mesh(
			plate('gdprint', blob(0.02, 7, 10), 0.002),
			hollowMat(),
			[x + side * 0.022, 0.001, i * 0.075],
			a,
			false
		);
		o.rotation.x = -Math.PI / 2;
		o.scale.set(0.65, 1.3, 1);
		return o;
	});
	return group([...prints, group([droppedScarf(seed)], [x, 0, n * 0.075 + 0.08], 0.4)]);
};

/** Story: a red glass bauble smashed in the snow: two curved shards, its gold cap, glittering splinters. */
export const brokenBauble = (seed: number): Group => {
	const r = rng(seed);
	const red = ceramic('#b8141c');
	const shard = (phi: number, len: number, theta: number): Mesh =>
		mesh(new SphereGeometry(0.03, 10, 6, phi, len, theta, 1.2), red, [0, 0, 0], 0, false);
	return group([
		group([shard(0, 2.2, 0.4)], [0, 0.012, 0]).rotateX(2.4),
		group([shard(2.6, 1.6, 0.6)], [0.06, 0.008, 0.03]).rotateZ(1.8),
		group(
			[
				mesh(rod(0.008, 0.012, 8), painted(GARDEN.gold, undefined, 0.3)),
				ring(0.004, 0.0015, brass(), [0, 0.014, 0], 6)
			],
			[-0.05, 0, 0.04]
		).rotateZ(1.4),
		...Array.from({ length: 10 }, () =>
			mesh(
				rbox(0.008, 0.002, 0.006, 0.0005),
				red,
				[(r() - 0.5) * 0.16, 0.002, (r() - 0.5) * 0.12],
				r() * TAU,
				false
			)
		)
	]);
};

/** Story: a pot smashed on the tiles, its poinsettia flung out with a spray of soil. */
export const smashedPot = (seed: number): Group => {
	const r = rng(seed);
	const tc = painted(GARDEN.terracotta, undefined, 0.8);
	const profile = [
		[0.03, 0],
		[0.04, 0.06],
		[0.046, 0.062],
		[0.046, 0.075]
	].map(([x, y]) => new Vector2(x, y));
	const half = (start: number, len: number): Mesh =>
		mesh(new LatheGeometry(profile, 10, start, len), tc);
	return group([
		spill(0.09, seed, painted('#3a2618', undefined, 0.95), [0.02, 0.001, 0.02]),
		lay(half(0, Math.PI), 0.1, Math.PI / 2, 0.4),
		group([lay(half(Math.PI * 1.1, Math.PI * 0.7), Math.PI / 2, 0.3, 1.8)], [0.09, 0, -0.06]),
		...Array.from({ length: 5 }, () =>
			mesh(
				rbox(0.016, 0.004, 0.012, 0.001),
				tc,
				[-0.04 + r() * 0.16, 0.002, -0.06 + r() * 0.12],
				r() * TAU,
				false
			)
		),
		group([lay(poinsettia(seed, 1), 0, Math.PI / 2 + 0.2, 2.2)], [0.13, 0, 0.06])
	]);
};

/** Story: a brick lying on the tiles in a scatter of broken glass (a pane put in from outside). */
export const brickAndGlass = (seed: number): Group => {
	const r = rng(seed);
	return group([
		block([0.06, 0.02, 0.03], painted(GARDEN.brick, undefined, 0.85), [0, 0, 0], 0.003, 0.5),
		...Array.from({ length: 12 }, () =>
			mesh(
				plate(
					'gdshard',
					[
						[0, 0],
						[0.02, 0.004],
						[0.006, 0.016]
					] as P,
					0.002
				),
				paneMat(),
				[(r() - 0.5) * 0.22, 0.003, (r() - 0.5) * 0.16],
				r() * TAU,
				false
			).rotateX(-Math.PI / 2)
		)
	]);
};

// ---------------------------------------------------------------------------------------------
// Beyond the garden
// ---------------------------------------------------------------------------------------------

/**
 * The corner of the house the garden belongs to, `h` high: brick walls (+x and +z faces, the
 * corner at the origin), lit sash windows with snowy sills and a wreath, snow along the eaves.
 */
export const houseCorner = (h: number, brick: Material): Group => {
	const frame = painted(GARDEN.frame, undefined, 0.4);
	const lit = glow('#ffe0a0', '#ffa040', 1.6);
	const windowAt = (x: number, z: number, rotY: number): Group =>
		group(
			[
				block([0.42, 0.6, 0.02], lit, [0, 0, 0], 0.003),
				block([0.48, 0.04, 0.04], frame, [0, -0.04, 0.01], 0.006),
				block([0.48, 0.04, 0.04], frame, [0, 0.6, 0.01], 0.006),
				...[-1, 0, 1].map((s) => block([0.025, 0.6, 0.03], frame, [s * 0.21, 0, 0.01], 0.004)),
				block([0.42, 0.025, 0.03], frame, [0, 0.29, 0.01], 0.004),
				snowCap(0.5, 0.07, [0, 0.0, 0.04], 0.025)
			],
			[x, 0.7, z],
			rotY
		);
	return group([
		mesh(rbox(2.4, h, 2.4, 0.01), brick, [-1.2, h / 2, -1.2]),
		block([2.6, 0.08, 2.6], painted(GARDEN.stone, undefined, 0.8), [-1.2, h, -1.2], 0.01),
		snowCap(2.6, 2.6, [-1.2, h + 0.08, -1.2], 0.08),
		windowAt(-0.8, 0.0, 0),
		windowAt(0.0, -0.8, Math.PI / 2),
		group([wreath(0.1, 9)], [-1.7, 1.2, 0.03]),
		group([drift(2.2, 31)], [-1.2, 0, 0.12]),
		group([drift(2.2, 32)], [0.12, 0, -1.2], Math.PI / 2)
	]);
};
