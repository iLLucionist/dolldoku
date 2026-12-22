/**
 * SPIKE-002 round 4b (throwaway): the more varied office's own pieces, on the same kit and
 * conventions as theme-office-kit.ts (origin at the floor point under the piece, front toward +z;
 * wall pieces have their back on z = 0 and their bottom at y = 0):
 * - open plan: desks with a life each (photos, a duck, a robot, headphones, a pen cup, a brick
 *   tower, sticky notes on the monitor), a felt divider, a plant wall with the studio's logo, a
 *   bike on the wall, a mood board, a corgi asleep in its bed, bean bags;
 * - corner office: a panoramic window onto the city at dusk, a globe bar standing open;
 * - break room: a foosball table, a neon coffee sign, a vending machine, birthday bunting and a
 *   birthday cake with a slice gone;
 * - meeting room: the revenue chart on a screen trolley, a whiteboard on castors full of drawings,
 *   a conference phone, takeaway cups.
 * Story props (seeded): a keyboard yanked off a desk with its sticky notes, a slice of cake dropped
 * face down.
 */
import {
	CylinderGeometry,
	type Group,
	type Material,
	type Object3D,
	SphereGeometry,
	TorusGeometry
} from 'three';
import { lathe as turn } from './dolls.ts';
import {
	ball,
	block,
	brass,
	ceramic,
	disc,
	fabric,
	glow,
	group,
	lathe,
	leaf,
	leafMat,
	mesh,
	painted,
	plate,
	rbox,
	rod,
	slab
} from './kit.ts';
import { lay, spill } from './story.ts';
import { rng } from './textures.ts';
import {
	at3,
	black,
	laminate,
	monitor,
	mug,
	oak,
	OFFICE,
	papers,
	sized,
	STICKY,
	strut,
	succulent,
	walnut
} from './theme-office-kit.ts';
import {
	globeSkin,
	graphArt,
	lit,
	logoArt,
	moodArt,
	mossArt,
	photoArt,
	skyline,
	steel,
	vendingArt,
	whiteboardArt
} from './theme-office-tex.ts';

type V3 = [number, number, number];
const TAU = Math.PI * 2;
const PI = Math.PI;

/** Scales an object per axis. */
const scaled = (o: Object3D, x: number, y: number, z: number): Object3D => {
	o.scale.set(x, y, z);
	return o;
};

/** A tube through points (neon, cables, bike frames): rods between them, a ball at every joint. */
const tube = (pts: V3[], r: number, m: Material): Object3D[] => [
	...pts.slice(1).map((p, i) => strut(pts[i], p, r, m)),
	...pts.slice(1, -1).map((p) => mesh(ball(r, 6), m, p, 0, false))
];

// ---------------------------------------------------------------------------------------------
// Desk life
// ---------------------------------------------------------------------------------------------

/** A sticky note standing in the xy plane (stick it to a monitor, divider or glass). */
export const stickyNote = (color: string): Object3D =>
	block([0.034, 0.034, 0.002], painted(color, undefined, 0.8), [0, 0, 0], 0.0008);

/** A small standing photo frame with a seeded snapshot. */
const photoFrame = (seed: number): Object3D =>
	group([
		block([0.05, 0.062, 0.008], black(), [0, 0, 0], 0.002),
		block([0.04, 0.05, 0.002], painted('#ffffff', photoArt(seed), 0.5), [0, 0.006, 0.005], 0.0008)
	]).rotateX(-0.18);

/** A yellow rubber duck. */
const rubberDuck = (): Object3D => {
	const y = painted('#f2c81c', undefined, 0.3);
	return group([
		scaled(mesh(ball(0.022, 10), y, [0, 0.016, 0]), 1.25, 0.75, 1),
		mesh(ball(0.015, 10), y, [0, 0.042, 0.012]),
		scaled(
			mesh(ball(0.007, 6), painted(OFFICE.burnt, undefined, 0.3), [0, 0.04, 0.027]),
			1.3,
			0.5,
			1
		)
	]);
};

/** A little tin robot in a colour, antenna up. */
const toyRobot = (color: string): Object3D => {
	const m = painted(color, undefined, 0.3);
	return group([
		...[-1, 1].map((s) => block([0.01, 0.02, 0.012], steel(), [s * 0.008, 0, 0], 0.002)),
		block([0.034, 0.03, 0.022], m, [0, 0.02, 0], 0.004),
		block([0.026, 0.022, 0.02], steel(), [0, 0.05, 0], 0.004),
		...[-1, 1].map((s) =>
			mesh(ball(0.004, 6), glow('#e8fff6', '#5affc8', 1.6), [s * 0.006, 0.062, 0.011], 0, false)
		),
		mesh(rod(0.0012, 0.018), steel(), [0, 0.072, 0]),
		mesh(ball(0.004, 6), painted(OFFICE.red, undefined, 0.3), [0, 0.09, 0])
	]);
};

/** Over-ear headphones lying flat on a desk. */
const headphones = (): Object3D =>
	group([
		mesh(new TorusGeometry(0.034, 0.004, 6, 16, PI), black(), [0, 0.012, 0]).rotateX(-PI / 2),
		...[-1, 1].map((s) => mesh(rod(0.018, 0.014, 12), black(), [s * 0.034, 0, 0]))
	]);

/** A pen cup with three pens and a pencil. */
const penCup = (seed: number): Object3D => {
	const r = rng(seed);
	return group([
		mesh(rod(0.018, 0.05, 12), painted(OFFICE.teal, undefined, 0.4)),
		...[OFFICE.red, '#2a4ea0', '#26282b', '#e8b81c'].map((c, i) => {
			const a = (i / 4) * TAU + r();
			return mesh(rod(0.003, 0.075, 6), painted(c, undefined, 0.4), [
				Math.cos(a) * 0.008,
				0.01,
				Math.sin(a) * 0.008
			]).rotateX((r() - 0.5) * 0.4);
		})
	]);
};

/** A tower of toy bricks in primary colours. */
const brickTower = (seed: number): Object3D => {
	const r = rng(seed);
	const cs = [OFFICE.red, '#2a4ea0', '#f2c81c', '#3f8a3a', '#f4f1e8'];
	return group(
		Array.from({ length: 4 + Math.floor(r() * 3) }, (_, i) =>
			block(
				[0.03, 0.014, 0.018],
				painted(cs[Math.floor(r() * cs.length)], undefined, 0.25),
				[(r() - 0.5) * 0.008, i * 0.014, 0],
				0.002,
				(r() - 0.5) * 0.3
			)
		)
	);
};

/** A keyboard and a mouse. */
const keyboard = (): Object3D =>
	group([
		block([0.15, 0.008, 0.05], laminate(), [0, 0, 0], 0.003),
		block([0.138, 0.003, 0.04], painted('#c9c6be', undefined, 0.5), [0, 0.008, 0], 0.001),
		scaled(mesh(ball(0.012, 8), laminate(), [0.11, 0.004, 0.01]), 0.8, 0.45, 1.2)
	]);

/** A seeded Fisher-Yates shuffle (a copy). */
const shuffle = <T>(xs: T[], r: () => number): T[] => {
	const out = [...xs];
	for (let i = out.length - 1; i > 0; i--) {
		const j = Math.floor(r() * (i + 1));
		[out[i], out[j]] = [out[j], out[i]];
	}
	return out;
};

/** The personal things a desk may carry, picked by seed. */
const KEEPSAKES: ((seed: number) => Object3D)[] = [
	photoFrame,
	() => rubberDuck(),
	(s) => toyRobot([OFFICE.coral, OFFICE.teal, OFFICE.mustard][s % 3]),
	() => headphones(),
	penCup,
	brickTower,
	(s) => succulent(s, [OFFICE.coral, '#e9e3d6', OFFICE.mustard][s % 3]),
	(s) => photoFrame(s + 50)
];

/**
 * A desk with a life: white laminate on a black frame, a monitor with sticky notes on its bezel, a
 * keyboard (unless it has been yanked off), a mug and three keepsakes (seeded), sometimes papers.
 * Sitter on +z; `w` × `d`.
 */
export const lifeDesk = (w: number, d: number, seed: number, withKeyboard = true): Group => {
	const r = rng(seed);
	const top = 0.375;
	const picks = shuffle([...KEEPSAKES.keys()], r).slice(0, 3);
	const slots: [number, number, number][] = [
		[-w * 0.36, -0.1, 0.4],
		[w * 0.36, -0.12, -0.5],
		[-w * 0.32, 0.1, 0.2]
	];
	const mugs = [OFFICE.coral, OFFICE.mustard, '#f3efe6', OFFICE.teal, OFFICE.rose];
	return group([
		mesh(slab(w, d, 0.025, 0.012), laminate(), [0, 0.35, 0]),
		block([w + 0.004, 0.008, 0.012], oak(), [0, top - 0.017, d / 2 - 0.004], 0.003),
		...[-1, 1].flatMap((s) => [
			block([0.02, 0.35, 0.02], black(), [s * (w / 2 - 0.05), 0, d / 2 - 0.05], 0.005),
			block([0.02, 0.35, 0.02], black(), [s * (w / 2 - 0.05), 0, -d / 2 + 0.05], 0.005),
			block([0.02, 0.014, d - 0.08], black(), [s * (w / 2 - 0.05), 0, 0], 0.005)
		]),
		at3(monitor(), [0, top, -d / 2 + 0.1]),
		...Array.from({ length: 1 + Math.floor(r() * 3) }, (_, i) =>
			at3(
				stickyNote(STICKY[Math.floor(r() * STICKY.length)]),
				[0.1 - i * 0.04 + r() * 0.01, top + 0.06 + r() * 0.1, -d / 2 + 0.109],
				(r() - 0.5) * 0.3
			)
		),
		...(withKeyboard ? [at3(keyboard(), [0, top, 0.06], (r() - 0.5) * 0.15)] : []),
		at3(mug(mugs[Math.floor(r() * mugs.length)]), [w * 0.38, top, 0.04], r() * TAU),
		...picks.map((k, i) =>
			at3(KEEPSAKES[k](seed + k), [slots[i][0], top, slots[i][1]], slots[i][2] + (r() - 0.5) * 0.4)
		),
		...(r() < 0.5 ? [at3(papers(seed + 9, 2), [w * 0.15, top, 0.14], r())] : [])
	]);
};

/** A felt desk divider `w` long, standing on a desk top line, sticky notes on both faces. */
export const divider = (w: number, color: string, seed: number): Group => {
	const r = rng(seed);
	return group([
		block([w, 0.17, 0.024], fabric(color), [0, 0.37, 0], 0.01),
		...Array.from({ length: 7 }, () => {
			const side = r() < 0.5 ? 1 : -1;
			return at3(
				stickyNote(STICKY[Math.floor(r() * STICKY.length)]),
				[(r() - 0.5) * (w - 0.06), 0.42 + r() * 0.08, side * 0.013],
				side > 0 ? 0 : PI
			);
		})
	]);
};

// ---------------------------------------------------------------------------------------------
// Open plan
// ---------------------------------------------------------------------------------------------

/** A living plant wall `w` × `h` in an oak frame over a planter trough, the studio's logo roundel in it. */
export const plantWall = (w: number, h: number, seed: number): Group => {
	const r = rng(seed);
	const greens = ['#2f5f34', '#4c7f42', '#6a9a4a', '#3d6e3a', '#7aa35a', '#25502c'];
	const logo: [number, number] = [w * 0.16, h * 0.58];
	const n = Math.round(w * h * 120);
	const leaves = Array.from({ length: n }, () => [r() * w - w / 2, 0.06 + r() * (h - 0.1)]).filter(
		([x, y]) => Math.hypot(x - logo[0], y - logo[1]) > 0.2
	);
	return group([
		block([w, h, 0.03], painted('#ffffff', mossArt(), 0.95), [0, 0, 0], 0.004),
		...[-1, 1].map((s) => block([0.03, h, 0.05], oak(), [s * (w / 2 + 0.015), 0, 0], 0.006)),
		block([w + 0.06, 0.03, 0.05], oak(), [0, h, 0], 0.006),
		block([w + 0.06, 0.1, 0.14], walnut(), [0, -0.08, 0.02], 0.01),
		...leaves.map(([x, y], i) => {
			const lf = mesh(
				leaf(0.07 + r() * 0.06, 0.026 + r() * 0.012, 0.3),
				leafMat(greens[i % greens.length]),
				[x, y, 0.03],
				0,
				false
			);
			lf.rotation.set((r() - 0.5) * 1.2, -PI / 2 + (r() - 0.5) * 2.4, 0);
			return lf;
		}),
		sized(
			mesh(disc(28), painted('#ffffff', logoArt(), 0.4), [logo[0], logo[1], 0.05], 0, false),
			0.16
		),
		mesh(new TorusGeometry(0.165, 0.012, 6, 32), brass(), [logo[0], logo[1], 0.048], 0, false)
	]);
};

/** A fixed-gear bike hung on two wall hooks, in the wall's plane (wall piece; back at z = 0). */
export const wallBike = (color: string): Group => {
	const frame = painted(color, undefined, 0.3);
	const z = 0.07;
	const rear: V3 = [-0.2, 0.13, z];
	const front: V3 = [0.21, 0.13, z];
	const bb: V3 = [-0.02, 0.11, z];
	const seat: V3 = [-0.08, 0.31, z];
	const head: V3 = [0.15, 0.31, z];
	const headLo: V3 = [0.165, 0.25, z];
	const wheel = (c: V3): Object3D[] => [
		mesh(new TorusGeometry(0.125, 0.01, 6, 32), black(), c, 0, false),
		mesh(new TorusGeometry(0.112, 0.004, 4, 32), steel(), c, 0, false),
		mesh(ball(0.012, 6), steel(), c, 0, false),
		...[0, 1, 2, 3].map((i) => {
			const a = (i / 4) * PI;
			return strut(
				[c[0] + Math.cos(a) * 0.11, c[1] + Math.sin(a) * 0.11, z],
				[c[0] - Math.cos(a) * 0.11, c[1] - Math.sin(a) * 0.11, z],
				0.0015,
				steel()
			);
		})
	];
	return group([
		...wheel(rear),
		...wheel(front),
		...tube([rear, bb, seat, rear], 0.009, frame),
		...tube([bb, headLo], 0.01, frame),
		...tube([seat, head], 0.009, frame),
		strut(headLo, front, 0.007, frame),
		strut([-0.085, 0.3, z], [-0.1, 0.34, z], 0.006, steel()),
		block([0.09, 0.016, 0.035], fabric('#3a2a22'), [-0.11, 0.34, z], 0.008),
		strut(head, [0.15, 0.35, z], 0.007, steel()),
		strut([0.15, 0.35, z - 0.07], [0.15, 0.35, z + 0.07], 0.006, steel()),
		...[-1, 1].map((s) => block([0.02, 0.012, 0.03], black(), [0.15, 0.344, z + s * 0.07], 0.004)),
		mesh(new TorusGeometry(0.03, 0.005, 4, 16), steel(), bb, 0, false),
		...[-0.05, 0.08].map((x) =>
			group([block([0.014, 0.014, 0.08], black(), [x, 0.3, 0.04], 0.004)])
		)
	]);
};

/** A mood board in a thin oak frame (wall piece). */
export const moodBoard = (w: number, h: number): Group =>
	group([
		block([w, h, 0.02], oak(), [0, 0, 0.01], 0.004),
		block([w - 0.03, h - 0.03, 0.004], painted('#ffffff', moodArt(), 0.8), [0, 0.015, 0.021], 0.001)
	]);

/** A corgi asleep, curled in a round mustard dog bed. */
export const dogInBed = (): Group => {
	const fur = painted('#c8742f', undefined, 0.6);
	const white = painted('#f4ede0', undefined, 0.6);
	return group([
		scaled(
			mesh(new TorusGeometry(0.15, 0.055, 8, 24), fabric(OFFICE.mustard), [0, 0.05, 0]).rotateX(
				PI / 2
			),
			1,
			1,
			0.75
		),
		mesh(
			lathe(
				'ofdogbed',
				[
					[0, 0],
					[0.16, 0],
					[0.16, 0.04],
					[0, 0.045]
				],
				20
			),
			fabric('#efe2bf')
		),
		scaled(mesh(new SphereGeometry(0.09, 14, 10), fur, [-0.01, 0.08, 0]), 1.25, 0.6, 0.95),
		scaled(mesh(new SphereGeometry(0.05, 10, 8), white, [0.04, 0.07, 0.05]), 1.2, 0.6, 0.8),
		mesh(ball(0.045, 12), fur, [0.09, 0.08, 0.06]),
		scaled(mesh(ball(0.024, 8), white, [0.125, 0.07, 0.08]), 1, 0.8, 1),
		mesh(ball(0.008, 6), black(), [0.145, 0.075, 0.09], 0, false),
		...[-1, 1].map((s) =>
			mesh(
				lathe(
					'ofear',
					[
						[0, 0],
						[0.02, 0],
						[0, 0.045]
					],
					6
				),
				fur,
				[0.08 + s * 0.02, 0.11, 0.04 - s * 0.018]
			).rotateZ(-s * 0.4)
		),
		...[0, 1].map((i) => mesh(ball(0.017, 8), white, [0.06 + i * 0.03, 0.035, 0.1 - i * 0.02]))
	]);
};

/** A bean bag slumped on the floor. */
export const beanBag = (color: string): Group =>
	group([
		mesh(
			lathe(
				`ofbean${color}`,
				[
					[0, 0],
					[0.17, 0.005],
					[0.2, 0.07],
					[0.17, 0.15],
					[0.1, 0.2],
					[0, 0.19]
				],
				18
			),
			fabric(color)
		).rotateZ(0.12),
		scaled(mesh(ball(0.09, 10), fabric(color), [0, 0.16, -0.08]), 1.4, 0.8, 0.8)
	]);

// ---------------------------------------------------------------------------------------------
// Corner office
// ---------------------------------------------------------------------------------------------

/**
 * A floor-to-ceiling window onto the city at dusk for a `w` × `h` hole: the lit skyline at
 * mid-wall, a black frame with mullions and a transom, a slim sill, a roller blind at the head.
 */
export const cityWindow = (w: number, h: number): Group => {
	const f = black();
	const b = 0.022;
	const n = Math.max(2, Math.round(w / 0.45));
	return group([
		mesh(rbox(w, h, 0.01, 0.002), lit('skyline', skyline, 1.05), [0, h / 2, -0.02], 0, false),
		block([w, b, 0.05], f, [0, 0, 0], 0.004),
		block([w, b, 0.05], f, [0, h - b, 0], 0.004),
		block([w, 0.014, 0.04], f, [0, h * 0.78, 0], 0.003),
		...Array.from({ length: n + 1 }, (_, i) => {
			const x = Math.min(w / 2 - b / 2, Math.max(-w / 2 + b / 2, -w / 2 + (i * w) / n));
			return block([i % n ? 0.014 : b, h, 0.05], f, [x, 0, 0], 0.003);
		}),
		block([w + 0.04, 0.018, 0.09], walnut(), [0, -0.018, 0.04], 0.005),
		mesh(rod(0.022, w - 0.04, 12), laminate(), [w / 2 - 0.02, h - 0.05, 0.06]).rotateZ(PI / 2),
		block([w - 0.06, h * 0.12, 0.004], fabric('#e9e1d0'), [0, h * 0.86, 0.065], 0.001)
	]);
};

/** A globe drinks cabinet standing open: walnut tripod, a brass meridian, bottles and glasses inside. */
export const globeBar = (): Group => {
	const R = 0.15;
	const cy = 0.36;
	const bottle = (c: string, h: number, key: string): Object3D =>
		mesh(
			lathe(
				key,
				[
					[0, 0],
					[0.024, 0],
					[0.024, h * 0.62],
					[0.009, h * 0.8],
					[0.008, h],
					[0, h]
				],
				12
			),
			ceramic(c)
		);
	return group([
		...[0, 1, 2].map((i) => {
			const a = (i / 3) * TAU + PI / 6;
			return strut(
				[Math.cos(a) * 0.17, 0, Math.sin(a) * 0.17],
				[Math.cos(a) * 0.1, cy - 0.06, Math.sin(a) * 0.1],
				0.012,
				walnut()
			);
		}),
		mesh(new TorusGeometry(0.11, 0.008, 6, 24), walnut(), [0, 0.12, 0], 0, false).rotateX(PI / 2),
		mesh(new SphereGeometry(R, 24, 10, 0, TAU, PI / 2, PI / 2), globeSkin(), [0, cy, 0]),
		mesh(new TorusGeometry(R + 0.012, 0.006, 6, 40), brass(), [0, cy, 0], 0, false).rotateX(PI / 2),
		sized(mesh(disc(20), walnut(), [0, cy - 0.04, 0], 0, false).rotateX(-PI / 2), R * 0.93),
		at3(bottle('#a0581c', 0.16, 'ofbt1'), [-0.05, cy - 0.04, -0.03]),
		at3(bottle('#2f5a3a', 0.18, 'ofbt2'), [0.02, cy - 0.04, -0.06]),
		at3(bottle('#cfe0e6', 0.14, 'ofbt3'), [0.06, cy - 0.04, 0.02]),
		...[-1, 1].map((s) =>
			mesh(rod(0.016, 0.04, 10), ceramic('#dfeaee'), [s * 0.04 - 0.01, cy - 0.04, 0.07])
		),
		group(
			[
				mesh(new SphereGeometry(R, 24, 10, 0, TAU, 0, PI / 2), globeSkin(), [0, 0, R]),
				mesh(new TorusGeometry(R + 0.006, 0.005, 6, 40), brass(), [0, 0, R], 0, false).rotateX(
					PI / 2
				)
			],
			[0, cy, -R]
		).rotateX(-1.9)
	]);
};

// ---------------------------------------------------------------------------------------------
// Break room
// ---------------------------------------------------------------------------------------------

/** A foosball table along x: an oak cabinet with orange trim, a green pitch, eight rods with players. */
export const foosball = (): Group => {
	const L = 0.72;
	const W = 0.4;
	const top = 0.42;
	const red = painted(OFFICE.red, undefined, 0.3);
	const blue = painted(OFFICE.navy, undefined, 0.3);
	const burnt = painted(OFFICE.burnt, undefined, 0.35);
	// goalie, defence, attack, midfield, midfield, attack, defence, goalie
	const teams = [0, 0, 1, 0, 1, 0, 1, 1];
	const counts = [1, 2, 3, 5, 5, 3, 2, 1];
	return group([
		...[-1, 1].flatMap((sx) =>
			[-1, 1].map((sz) =>
				block(
					[0.04, top - 0.14, 0.04],
					black(),
					[sx * (L / 2 - 0.05), 0, sz * (W / 2 - 0.05)],
					0.008
				)
			)
		),
		// an open box: a floor, two long sides and two ends, an orange rim on the walls
		block([L, 0.04, W], oak(), [0, top - 0.14, 0], 0.01),
		...[-1, 1].flatMap((s) => [
			block([L, 0.1, 0.03], oak(), [0, top - 0.1, s * (W / 2 - 0.015)], 0.008),
			block([0.03, 0.1, W], oak(), [s * (L / 2 - 0.015), top - 0.1, 0], 0.008),
			block([L + 0.01, 0.014, 0.036], burnt, [0, top, s * (W / 2 - 0.015)], 0.005),
			block([0.036, 0.014, W + 0.01], burnt, [s * (L / 2 - 0.015), top, 0], 0.005),
			block([0.012, 0.03, 0.1], black(), [s * (L / 2 - 0.035), top - 0.1, 0], 0.003)
		]),
		block(
			[L - 0.06, 0.006, W - 0.06],
			painted('#3f8a3a', undefined, 0.7),
			[0, top - 0.1, 0],
			0.002
		),
		block([0.006, 0.002, W - 0.07], painted('#f4f1e8'), [0, top - 0.094, 0], 0.001),
		mesh(ball(0.012, 8), painted('#f4f1e8', undefined, 0.3), [0.05, top - 0.082, 0.04]),
		...teams.flatMap((t, i) => {
			const x = -L / 2 + 0.06 + (i * (L - 0.12)) / 7;
			const n = counts[i];
			const grip = t ? W / 2 + 0.14 : -(W / 2 + 0.14);
			return [
				strut([x, top - 0.03, -W / 2 - 0.12], [x, top - 0.03, W / 2 + 0.12], 0.004, steel()),
				mesh(rod(0.01, 0.06, 8), black(), [x, top - 0.03, grip - 0.03]).rotateX(PI / 2),
				...Array.from({ length: n }, (_, k) => {
					const z = n === 1 ? 0 : -W / 2 + 0.06 + (k * (W - 0.12)) / (n - 1);
					return group([
						block([0.014, 0.05, 0.016], t ? blue : red, [x, top - 0.085, z], 0.004),
						mesh(ball(0.009, 6), t ? blue : red, [x, top - 0.022, z])
					]);
				})
			];
		})
	]);
};

/** A neon sign on the wall: a coffee cup in amber with pink steam rising (wall piece). */
export const neonSign = (): Group => {
	const amber = glow('#ffe6c0', OFFICE.amber, 2.6);
	const pink = glow('#ffd6e8', OFFICE.pink, 2.6);
	const z = 0.03;
	const cup: V3[] = [
		[-0.11, 0.2, z],
		[-0.09, 0.04, z],
		[0.09, 0.04, z],
		[0.11, 0.2, z],
		[-0.11, 0.2, z]
	];
	const handle: V3[] = Array.from({ length: 7 }, (_, i) => {
		const a = -PI / 2 + (i / 6) * PI;
		return [0.1 + Math.cos(a) * 0.045, 0.13 + Math.sin(a) * 0.045, z];
	});
	const steam = (x0: number): V3[] =>
		Array.from({ length: 9 }, (_, i) => [x0 + Math.sin(i * 0.9) * 0.02, 0.25 + i * 0.025, z]);
	return group([
		...tube(cup, 0.007, amber),
		...tube(handle, 0.007, amber),
		...tube(
			[
				[-0.17, 0.02, z],
				[0.17, 0.02, z]
			],
			0.007,
			amber
		),
		...[-0.05, 0.0, 0.05].flatMap((x) => tube(steam(x), 0.006, pink)),
		...[-0.12, 0.12].map((x) => block([0.012, 0.012, z], steel(), [x, 0.1, 0], 0.003))
	]);
};

/** A red vending machine with a lit window of snacks and cans, a keypad and a flap; front +z. */
export const vendingMachine = (): Group => {
	const body = painted(OFFICE.red, undefined, 0.3);
	return group([
		block([0.42, 0.84, 0.32], body, [0, 0, 0], 0.02),
		mesh(
			rbox(0.27, 0.6, 0.006, 0.002),
			lit('vending', vendingArt, 1.0),
			[-0.055, 0.49, 0.161],
			0,
			false
		),
		block([0.29, 0.62, 0.01], black(), [-0.055, 0.18, 0.157], 0.004),
		block([0.09, 0.2, 0.01], painted('#26282b', undefined, 0.4), [0.15, 0.52, 0.161], 0.004),
		...Array.from({ length: 9 }, (_, i) =>
			mesh(ball(0.007, 6), painted('#d9dde2', undefined, 0.3), [
				0.13 + (i % 3) * 0.02,
				0.66 - Math.floor(i / 3) * 0.022,
				0.168
			])
		),
		mesh(ball(0.006, 6), glow('#e8fff0', '#5aff8a', 2), [0.15, 0.7, 0.168], 0, false),
		block([0.26, 0.08, 0.02], black(), [-0.055, 0.06, 0.16], 0.006),
		block([0.4, 0.06, 0.01], glow('#fff4ea', '#ff7a6a', 1.3), [0, 0.76, 0.161], 0.004)
	]);
};

/** Party bunting `len` long sagging between two pins (wall piece): seeded flags in `colors`. */
export const bunting = (len: number, colors: string[], seed: number): Group => {
	const r = rng(seed);
	const n = Math.round(len / 0.07);
	const sag = 0.07;
	const y = (t: number): number => -sag * (1 - (2 * t - 1) ** 2);
	const z = 0.02;
	const pts: V3[] = Array.from({ length: 13 }, (_, i) => [-len / 2 + (i / 12) * len, y(i / 12), z]);
	return group([
		...tube(pts, 0.002, painted('#f4f1e8')),
		...Array.from({ length: n }, (_, i) => {
			const t = (i + 0.5) / n;
			return mesh(
				plate(
					'offlag',
					[
						[-0.026, 0],
						[0.026, 0],
						[0, -0.06]
					],
					0.003
				),
				fabric(colors[Math.floor(r() * colors.length)], undefined, true),
				[-len / 2 + t * len, y(t) - 0.002, z],
				(r() - 0.5) * 0.4,
				false
			);
		})
	]);
};

/** Icing and sponge for the cake. */
const ICING = '#f4a6b4';
const SPONGE = '#e9c98a';

/** A cake wedge from angle `phi0` over `len` (a whole cake with a slice gone, or the slice). */
const cakeWedge = (r: number, h: number, phi0: number, len: number): Object3D[] => {
	const face = (phi: number): Object3D => {
		const o = block([r - 0.002, h - 0.004, 0.002], painted(SPONGE, undefined, 0.8), [
			Math.sin(phi) * (r / 2),
			0,
			Math.cos(phi) * (r / 2)
		]);
		o.rotation.y = phi - PI / 2;
		return o;
	};
	return [
		mesh(
			turn(
				[
					[0, 0],
					[r, 0],
					[r, h],
					[r - 0.004, h + 0.004],
					[0, h + 0.004]
				],
				24,
				phi0,
				len
			),
			ceramic(ICING)
		),
		face(phi0),
		face(phi0 + len)
	];
};

/** A birthday cake on a stand with a slice gone, candles lit, a cake knife and the slice on a plate. */
export const birthdayCake = (seed: number): Group => {
	const r = rng(seed);
	const cy = 0.04;
	const candles = [OFFICE.teal, OFFICE.mustard, OFFICE.coral, '#2a4ea0', OFFICE.teal];
	return group([
		mesh(
			lathe(
				'ofcakestand',
				[
					[0, 0],
					[0.05, 0],
					[0.02, 0.01],
					[0.014, 0.035],
					[0.1, 0.036],
					[0.1, 0.04],
					[0, 0.04]
				],
				20
			),
			ceramic('#f4f1ea')
		),
		...cakeWedge(0.08, 0.06, 0.3, TAU - 0.95).map((o) => {
			o.position.y += cy;
			return o;
		}),
		...Array.from({ length: 10 }, (_, i) => {
			const a = 0.45 + (i / 10) * (TAU - 1.2);
			return mesh(ball(0.007, 6), ceramic('#fbf7ef'), [
				Math.sin(a) * 0.072,
				cy + 0.064,
				Math.cos(a) * 0.072
			]);
		}),
		...candles.flatMap((c, i) => {
			const a = 0.8 + (i / candles.length) * (TAU - 1.6);
			const p: V3 = [Math.sin(a) * 0.04, cy + 0.064, Math.cos(a) * 0.04];
			return [
				mesh(rod(0.003, 0.03, 6), painted(c, undefined, 0.4), p),
				scaled(
					mesh(ball(0.005, 6), glow('#fff2c0', '#ffb040', 3), [p[0], p[1] + 0.037, p[2]], 0, false),
					1,
					1.6,
					1
				)
			];
		}),
		group(
			[
				mesh(rod(0.06, 0.004, 16), ceramic('#f4f1ea')),
				...cakeWedge(0.075, 0.056, 0, 0.6).map((o) => {
					o.position.y += 0.004;
					return o;
				})
			],
			[0.17, 0, 0.06],
			r() * TAU
		),
		block([0.14, 0.003, 0.014], steel(), [0.05, 0.04, 0.13], 0.001, 0.5)
	]);
};

// ---------------------------------------------------------------------------------------------
// Meeting room
// ---------------------------------------------------------------------------------------------

/** A screen trolley: a big screen showing the revenue chart on two posts, a camera bar, castors. */
export const screenTrolley = (w: number, h: number): Group => {
	const lift = 0.46;
	return group([
		...[-1, 1].flatMap((s) => [
			block([0.04, 0.02, 0.3], black(), [s * 0.16, 0.02, 0], 0.006),
			...[-1, 1].map((t) => mesh(ball(0.016, 6), black(), [s * 0.16, 0.016, t * 0.13])),
			block([0.03, lift + h * 0.6, 0.03], steel(), [s * 0.16, 0.03, -0.01], 0.006)
		]),
		block([0.3, 0.012, 0.18], black(), [0, 0.24, 0.0], 0.004),
		block([w, h, 0.035], black(), [0, lift, 0.02], 0.008),
		mesh(
			rbox(w - 0.03, h - 0.03, 0.002, 0.001),
			lit('graph', graphArt, 1.2),
			[0, lift + h / 2, 0.039],
			0,
			false
		),
		block([0.16, 0.03, 0.03], black(), [0, lift + h, 0.025], 0.006),
		mesh(ball(0.008, 6), ceramic('#3a4a6a'), [0, lift + h + 0.015, 0.042], 0, false)
	]);
};

/** A double-sided whiteboard on a steel stand with castors, covered in the session's drawings. */
export const mobileWhiteboard = (w: number, h: number): Group => {
	const lift = 0.3;
	return group([
		...[-1, 1].flatMap((s) => [
			block([0.024, 0.02, 0.26], steel(), [s * (w / 2 + 0.02), 0.02, 0], 0.006),
			...[-1, 1].map((t) => mesh(ball(0.014, 6), black(), [s * (w / 2 + 0.02), 0.014, t * 0.11])),
			block([0.022, lift + h + 0.02, 0.022], steel(), [s * (w / 2 + 0.02), 0.03, 0], 0.005)
		]),
		block([w, h, 0.02], painted('#ffffff', whiteboardArt(), 0.2), [0, lift, 0], 0.004),
		block([w * 0.5, 0.012, 0.05], steel(), [0, lift - 0.012, 0.03], 0.004),
		...[OFFICE.red, '#2a4ea0', '#2f8a3a'].map((c, i) =>
			mesh(rbox(0.06, 0.012, 0.012, 0.005), painted(c, undefined, 0.3), [
				-0.08 + i * 0.07,
				lift,
				0.04
			])
		)
	]);
};

/** A three-armed conference phone with a green light. */
export const conferencePhone = (): Group =>
	group([
		mesh(rod(0.04, 0.016, 16), painted('#3a3d42', undefined, 0.4)),
		...[0, 1, 2]
			.map((i) =>
				block(
					[0.03, 0.012, 0.1],
					painted('#3a3d42', undefined, 0.4),
					[0, 0, 0],
					0.006,
					(i / 3) * TAU
				)
			)
			.map((o, i) => {
				const a = (i / 3) * TAU;
				o.position.set(Math.sin(a) * 0.05, 0.006, Math.cos(a) * 0.05);
				return o;
			}),
		mesh(ball(0.006, 6), glow('#e8fff0', '#5aff8a', 2), [0, 0.018, 0], 0, false)
	]);

/** A takeaway coffee cup with a lid and a sleeve. */
export const takeaway = (sleeve: string): Group =>
	group([
		mesh(
			lathe(
				'oftakeaway',
				[
					[0, 0],
					[0.018, 0],
					[0.025, 0.07],
					[0, 0.07]
				],
				12
			),
			painted('#f4f1e8', undefined, 0.5)
		),
		mesh(rod(0.0235, 0.022, 12), painted(sleeve, undefined, 0.7), [0, 0.025, 0]),
		mesh(rod(0.027, 0.01, 12), painted('#ffffff', undefined, 0.4), [0, 0.07, 0])
	]);

// ---------------------------------------------------------------------------------------------
// Story props
// ---------------------------------------------------------------------------------------------

/**
 * A keyboard yanked off a desk: lying upside down on the floor, its cable running back up to the
 * desk top at local `to`, sticky notes and a few keycaps scattered round it.
 */
export const yankedKeyboard = (seed: number, to: V3): Group => {
	const r = rng(seed);
	const cable: V3[] = [
		[0.06, 0.01, -0.02],
		[0.12, 0.004, -0.06],
		[to[0] * 0.6, 0.004, to[2] * 0.7],
		[to[0], to[1] * 0.4, to[2]],
		to
	];
	return group([
		lay(group([keyboard()]), PI - 0.05, 0.06, 0.5),
		...tube(cable, 0.003, black()),
		...Array.from({ length: 5 }, () =>
			mesh(
				rbox(0.034, 0.002, 0.034, 0.0008),
				painted(STICKY[Math.floor(r() * STICKY.length)], undefined, 0.8),
				[-0.15 + r() * 0.3, 0.001, -0.05 + r() * 0.22],
				r() * TAU,
				false
			)
		),
		...Array.from({ length: 4 }, () =>
			block([0.01, 0.006, 0.01], laminate(), [-0.1 + r() * 0.2, 0, 0.05 + r() * 0.1], 0.002, r())
		)
	]);
};

/** A slice of birthday cake dropped face down: icing smeared round it, a fork, a paper plate, crumbs. */
export const droppedCake = (seed: number): Group => {
	const r = rng(seed);
	return group([
		spill(0.07, seed, ceramic(ICING), [0.02, 0.001, 0.0]),
		lay(group(cakeWedge(0.075, 0.056, 0, 0.6)), PI, 0, 0.7),
		at3(
			lay(mesh(rod(0.06, 0.004, 16), painted('#f4f1e8', undefined, 0.6)), 0.25, 0.1),
			[0.14, 0, 0.08]
		),
		block([0.07, 0.003, 0.01], steel(), [-0.1, 0, 0.07], 0.001, 1.1),
		...Array.from({ length: 7 }, () =>
			mesh(ball(0.005 + r() * 0.004, 6), painted(SPONGE, undefined, 0.8), [
				-0.1 + r() * 0.2,
				0.003,
				-0.08 + r() * 0.16
			])
		)
	]);
};

/** A cylinder of radius `r` and height `h` lying along x, resting on y = 0. */
export const lying = (r: number, h: number, m: Material, segs = 12): Object3D =>
	mesh(new CylinderGeometry(r, r, h, segs), m, [0, r, 0]).rotateZ(PI / 2);
