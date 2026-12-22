/**
 * SPIKE-002 round 5 (throwaway): the aether station's hull fittings and big machines: bulkhead
 * ribs with knee brackets, cable trays, riveted airlock frames with hazard sills and round-cornered
 * hatch doors with a wheel, crew bunks in a riveted niche, a locker bank, the aether reactor core
 * on its hazard ring, and the docking platform the station module stands on, with beacons.
 * Conventions as in `theme-space-kit.ts`: floor pieces stand on their origin, front toward +z;
 * wall pieces have their back on the wall face (z = 0) and y = 0 at the floor.
 */
import {
	CylinderGeometry,
	DoubleSide,
	ExtrudeGeometry,
	type Material,
	MeshStandardMaterial,
	type Object3D,
	Path,
	Shape
} from 'three';
import {
	ball,
	block,
	brass,
	copper,
	curtain,
	disc,
	fabric,
	glow,
	group,
	iron,
	lathe,
	mesh,
	painted,
	plate,
	puffy,
	rod
} from './kit.ts';
import { quilted, tiled } from './textures.ts';
import { anchor as point } from './ambient.ts';
import { lampGlass, lens } from './theme-space-deck.ts';
import {
	aether,
	memo,
	gauge,
	oldBrass,
	once,
	steel,
	strut,
	valveWheel,
	vring
} from './theme-space-kit.ts';
import { deckPlates, hazard } from './theme-space-panels.ts';
import { bar, ring } from './victorian.ts';

type V3 = [number, number, number];
type P = [number, number][];
const pi = Math.PI;
const TAU = pi * 2;

/** Gunmetal: ribs, frames, hatches. */
export const gunmetal = (): Material => steel('#5a6064', 0.5);
/** Yellow-and-black hazard striping, `n` stripe pairs across a face. */
export const hazardM = (n = 4): Material =>
	painted(
		'#ffffff',
		once(`hazard${n}`, () => hazard('#e8b020', '#1a1612', n)),
		0.55
	);

/** Points along an arc round (cx, cy) from angle a0 to a1 (radians), `n` steps, both ends included. */
const arcPts = (cx: number, cy: number, r: number, a0: number, a1: number, n = 6): P =>
	Array.from({ length: n + 1 }, (_, i) => {
		const a = a0 + ((a1 - a0) * i) / n;
		return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
	});

/** A rounded-rectangle outline centred on (cx, cy), counter-clockwise. */
const roundRect = (cx: number, cy: number, w: number, h: number, r: number): P => [
	...arcPts(cx + w / 2 - r, cy - h / 2 + r, r, -pi / 2, 0),
	...arcPts(cx + w / 2 - r, cy + h / 2 - r, r, 0, pi / 2),
	...arcPts(cx - w / 2 + r, cy + h / 2 - r, r, pi / 2, pi),
	...arcPts(cx - w / 2 + r, cy - h / 2 + r, r, pi, (3 * pi) / 2)
];

const cut = new Map<string, ExtrudeGeometry>();
/** A `w` × `h` panel (bottom at y = 0, centred on x) with rounded-rectangle openings, `t` thick, centred on z = 0. */
const openPanel = (
	key: string,
	w: number,
	h: number,
	holes: [number, number, number, number, number][],
	t: number
): ExtrudeGeometry => {
	const hit = cut.get(key);
	if (hit) return hit;
	const sh = new Shape();
	sh.moveTo(-w / 2, 0);
	sh.lineTo(w / 2, 0);
	sh.lineTo(w / 2, h);
	sh.lineTo(-w / 2, h);
	sh.lineTo(-w / 2, 0);
	for (const [cx, cy, hw, hh, r] of holes) {
		const pts = roundRect(cx, cy, hw, hh, r).reverse();
		const p = new Path();
		p.moveTo(...pts[0]);
		for (const q of pts.slice(1)) p.lineTo(...q);
		p.lineTo(...pts[0]);
		sh.holes.push(p);
	}
	const g = new ExtrudeGeometry(sh, {
		depth: t - 0.006,
		bevelEnabled: true,
		bevelThickness: 0.003,
		bevelSize: 0.003,
		bevelSegments: 1,
		curveSegments: 4
	});
	g.translate(0, 0, -t / 2 + 0.003);
	cut.set(key, g);
	return g;
};

/** A column of `n` rivet heads from (x, y0) to (x, y1) at depth z. */
const rivetCol = (
	x: number,
	y0: number,
	y1: number,
	z: number,
	n: number,
	m = oldBrass()
): Object3D[] =>
	Array.from({ length: n }, (_, i) =>
		mesh(ball(0.008, 6), m, [x, y0 + ((y1 - y0) * (i + 0.5)) / n, z], 0, false)
	);

// ---------------------------------------------------------------------------------------------
// Ribs, cable runs
// ---------------------------------------------------------------------------------------------

/** A bulkhead rib up a wall face, `h` high: a riveted I-beam with a knee bracket at the top. */
export const rib = (h: number): Object3D => {
	const knee = mesh(
		plate(
			`aeknee${h}`,
			[
				[0, h - 0.26],
				[0.05, h - 0.12],
				[0.17, h - 0.03],
				[0.17, h],
				[0, h]
			],
			0.014
		),
		gunmetal()
	);
	knee.rotation.y = -pi / 2;
	return group([
		block([0.035, h, 0.04], gunmetal(), [0, 0, 0.02], 0.004),
		block([0.085, h, 0.012], gunmetal(), [0, 0, 0.046], 0.004),
		block([0.11, 0.05, 0.03], gunmetal(), [0, 0, 0.02], 0.006),
		knee,
		...rivetCol(-0.028, 0.06, h - 0.05, 0.054, Math.round(h / 0.11)),
		...rivetCol(0.028, 0.06, h - 0.05, 0.054, Math.round(h / 0.11))
	]);
};

/** A cable tray `len` long along a wall face: iron brackets, three cables (rubber, red cloth, braided brass) with brass clamps. */
export const cableTray = (len: number): Object3D => {
	const n = Math.max(2, Math.round(len / 0.45));
	const cables: [Material, number, number][] = [
		[painted('#18181a', undefined, 0.5), 0.05, 0.012],
		[fabric('#7a1c14'), 0.075, 0.01],
		[oldBrass(), 0.1, 0.008]
	];
	return group([
		...cables.map(([m, z, r]) => bar(r, len, m, [0, 0.018, z], 'x', 8)),
		block([len, 0.006, 0.12], gunmetal(), [0, 0, 0.065], 0.002),
		...Array.from({ length: n }, (_, i) => {
			const x = -len / 2 + ((i + 0.5) * len) / n;
			return group([
				block([0.03, 0.08, 0.012], gunmetal(), [x, -0.07, 0.006], 0.003),
				strut([x, -0.06, 0.01], [x, 0, 0.1], 0.006, gunmetal()),
				block([0.022, 0.04, 0.11], brass(), [x, 0.0, 0.07], 0.004)
			]);
		})
	]);
};

// ---------------------------------------------------------------------------------------------
// Airlocks
// ---------------------------------------------------------------------------------------------

/** The doorway the house leaves in an interior wall: `w` wide and `h` high. */
const GAP = { w: 0.6, h: 0.7 };

/**
 * A riveted airlock frame round a doorway (hang it on the wall that owns the door, `along` at the
 * gap's centre, `out` at minus half the wall's thickness so it straddles both faces): a
 * gunmetal U with rounded inner corners, brass rivets on both faces, a hazard-striped sill.
 */
export const airlock = (): Object3D => {
	const { w, h } = GAP;
	const [W, H, ri, ro, t] = [w + 0.2, h + 0.1, 0.12, 0.2, 0.13];
	const outline: P = [
		[-W / 2, 0],
		[-w / 2, 0],
		...arcPts(-w / 2 + ri, h - ri, ri, pi, pi / 2),
		...arcPts(w / 2 - ri, h - ri, ri, pi / 2, 0),
		[w / 2, 0],
		[W / 2, 0],
		...arcPts(W / 2 - ro, H - ro, ro, 0, pi / 2),
		...arcPts(-W / 2 + ro, H - ro, ro, pi / 2, pi)
	];
	return group([
		mesh(plate('aeairlock', outline, t), gunmetal()),
		...[-1, 1].flatMap((side) =>
			[-1, 1].flatMap((k) => rivetCol(k * (w / 2 + 0.05), 0.05, h - 0.1, side * (t / 2 + 0.003), 6))
		),
		...[-1, 1].flatMap((side) =>
			arcPts(0, h - 0.1, w / 2 + 0.05, 0.25, pi - 0.25, 4).map(([x, y]) =>
				mesh(ball(0.008, 6), oldBrass(), [x, y + 0.02, side * (t / 2 + 0.003)], 0, false)
			)
		)
	]);
};

/**
 * The airlock's coaming: a low riveted gunmetal threshold across a doorway (along x, centred),
 * hazard-striped on top. It stands on the floor, so it still marks the airlock when the
 * cutaway lowers the walls and hides their frames.
 */
export const coaming = (): Object3D => {
	const [w, d, h] = [GAP.w + 0.04, 0.26, 0.022];
	return group([
		block([w, h, d], gunmetal(), [0, 0, 0], 0.006),
		block([w - 0.03, 0.003, d - 0.05], hazardM(4), [0, h, 0], 0.001),
		...[-1, 1].flatMap((k) =>
			Array.from({ length: 7 }, (_, i) =>
				mesh(
					ball(0.006, 6),
					oldBrass(),
					[(i / 6 - 0.5) * (w - 0.04), h, k * (d / 2 - 0.012)],
					0,
					false
				)
			)
		)
	]);
};

/**
 * An airlock hatch swung open flat against a wall (front +z, its bottom at y = 0, hinges on the
 * -x edge): a round-cornered gunmetal door with a raised rim, a valve wheel, four dogs and a
 * small round sight-glass.
 */
export const hatch = (): Object3D => {
	const [w, h, t] = [0.5, 0.64, 0.035];
	const cy = 0.04 + h / 2;
	const sight = mesh(
		disc(16),
		painted('#0c1418', undefined, 0.05),
		[0, cy + 0.17, t + 0.006],
		0,
		false
	);
	sight.scale.set(0.045, 0.045, 1);
	return group([
		mesh(plate('aehatch', roundRect(0, cy, w, h, 0.14), t), gunmetal(), [0, 0, t / 2]),
		mesh(
			plate('aehatchrim', roundRect(0, cy, w - 0.08, h - 0.08, 0.1), 0.012),
			steel('#7a8084', 0.4),
			[0, 0, t + 0.004]
		),
		group([valveWheel(0.1)], [0, cy - 0.02, t + 0.03]),
		bar(0.012, 0.05, brass(), [0, cy - 0.02, t + 0.02], 'z', 8),
		...[
			[-w / 2 + 0.04, cy],
			[w / 2 - 0.04, cy],
			[0, cy + h / 2 - 0.04],
			[0, cy - h / 2 + 0.04]
		].map(([x, y]) => block([0.04, 0.03, 0.025], iron(), [x, y - 0.015, t + 0.012], 0.005)),
		sight,
		vring(0.05, 0.008, brass(), [0, cy + 0.17, t + 0.008], 16),
		...[cy - 0.2, cy + 0.2].map((y) => bar(0.016, 0.08, brass(), [-w / 2 - 0.01, y, 0.02], 'y', 10))
	]);
};

// ---------------------------------------------------------------------------------------------
// Crew quarters
// ---------------------------------------------------------------------------------------------

/**
 * Two berths in a riveted niche against a wall (front +z, back at z = 0), `len` long: celadon
 * enamel carcass with round-cornered berth openings, mattresses, quilted blankets and pillows, a
 * half-drawn curtain on the upper berth, brass rails, a ladder and a glowing reading lamp.
 */
export const bunks = (len: number): Object3D => {
	const [d, h] = [0.36, 1.0];
	const enamel = painted('#8aa892', undefined, 0.45);
	const inner = painted('#c8d8c4', undefined, 0.7);
	const ow = len - 0.12;
	const berths = [0.06, 0.5];
	const quilt = fabric(
		'#ffffff',
		once('bunkquilt', () => quilted('#2e3e6a', '#c8b07a', '#9a3a2a'))
	);
	return group([
		block([len, h, 0.02], inner, [0, 0, 0.01], 0.004),
		...[-1, 1].map((k) => block([0.03, h, d], enamel, [k * (len / 2 - 0.015), 0, d / 2], 0.006)),
		block([len, 0.03, d], enamel, [0, h - 0.03, d / 2], 0.006),
		mesh(
			openPanel(
				'aebunkfront',
				len,
				h,
				berths.map((y) => [0, y + 0.2, ow, 0.32, 0.08]),
				0.03
			),
			enamel,
			[0, 0, d]
		),
		...berths.flatMap((y, i) => [
			block([len - 0.04, 0.04, d - 0.02], enamel, [0, y, d / 2], 0.006),
			mesh(puffy(ow, 0.06, d - 0.06, 0.02, 0.3), fabric('#f2ecdc'), [0, y + 0.07, d / 2]),
			mesh(puffy(ow * 0.65, 0.04, d - 0.04, 0.015, 0.4), quilt, [
				ow * 0.17,
				y + 0.1,
				d / 2 + 0.005
			]),
			mesh(puffy(0.12, 0.05, d - 0.12, 0.02, 0.6), fabric('#fbf8f0'), [
				-ow / 2 + 0.09,
				y + 0.11,
				d / 2
			]),
			bar(0.005, ow, brass(), [0, y + 0.37, d + 0.025], 'x', 6),
			...rivetCol(-len / 2 + 0.03, y + 0.06, y + 0.4, d + 0.018, 4),
			...rivetCol(len / 2 - 0.03, y + 0.06, y + 0.4, d + 0.018, 4),
			...(i === 1
				? [
						mesh(
							curtain(ow * 0.35, 0.3, 3),
							fabric('#7a1c14', undefined, true),
							[ow / 2 - ow * 0.18, y + 0.06, d + 0.03],
							0,
							false
						)
					]
				: [])
		]),
		// the reading lamp in the upper berth, the ladder at the foot
		mesh(
			ball(0.02, 10),
			glow('#fff4dc', '#ffc870', 2.4),
			[-ow / 2 + 0.05, berths[1] + 0.3, 0.06],
			0,
			false
		),
		vring(0.026, 0.004, brass(), [-ow / 2 + 0.05, berths[1] + 0.3, 0.07], 12),
		...[-1, 1].map((k) =>
			bar(0.007, 0.58, brass(), [len / 2 - 0.09 + k * 0.06, 0.29, d + 0.045], 'y', 6)
		),
		...[0.12, 0.26, 0.4].map((y) =>
			bar(0.005, 0.12, brass(), [len / 2 - 0.09, y, d + 0.045], 'x', 6)
		)
	]);
};

/** A bank of `n` riveted crew lockers on a wall face (back at z = 0): vent slots, brass handles and number plates. */
export const lockers = (n: number): Object3D => {
	const [w, h, d] = [0.17, 0.66, 0.14];
	const m = painted('#5e7a66', undefined, 0.4);
	return group([
		...Array.from({ length: n }, (_, i) => {
			const x = (i - (n - 1) / 2) * w;
			return group([
				block([w - 0.006, h, d], m, [x, 0.02, d / 2], 0.006),
				block([w - 0.03, h - 0.06, 0.008], painted('#6a8a72', undefined, 0.4), [x, 0.05, d], 0.003),
				...[0, 1, 2, 3].map((k) =>
					block(
						[w - 0.07, 0.008, 0.004],
						painted('#1c2420', undefined, 0.6),
						[x, h - 0.1 - k * 0.022, d + 0.004],
						0.001
					)
				),
				block([0.012, 0.06, 0.016], brass(), [x + w / 2 - 0.035, h * 0.45, d + 0.006], 0.003),
				block([0.05, 0.022, 0.004], brass(), [x, h - 0.2, d + 0.005], 0.001)
			]);
		}),
		block([n * w + 0.02, 0.02, d + 0.02], gunmetal(), [0, h + 0.02, (d + 0.02) / 2], 0.004)
	]);
};

// ---------------------------------------------------------------------------------------------
// Reactor room
// ---------------------------------------------------------------------------------------------

/**
 * The aether reactor core: a glowing cyan column (an ambient `glow` pulses round it) in a brass cage of bars and
 * copper coil rings, on an iron drum with gauges and valve wheels, under a brass dome with three
 * copper pipes arching down to the deck, all on a yellow-and-black hazard ring.
 */
export const reactor = (seed: number): Object3D => {
	const coreM = aether();
	const R = 0.15;
	const slices = 20;
	const pie = (i: number): Object3D =>
		mesh(
			new CylinderGeometry(0.5, 0.5, 0.008, 2, 1, false, (i / slices) * TAU, TAU / slices),
			painted(i % 2 ? '#1a1612' : '#e8b020', undefined, 0.55),
			[0, 0.004, 0],
			0,
			false
		);
	const pipe = (a: number): Object3D[] => {
		const [c, s] = [Math.cos(a), Math.sin(a)];
		const p0: V3 = [c * 0.16, 0.86, s * 0.16];
		const p1: V3 = [c * 0.32, 0.92, s * 0.32];
		const p2: V3 = [c * 0.44, 0.7, s * 0.44];
		const p3: V3 = [c * 0.44, 0.02, s * 0.44];
		return [
			strut(p0, p1, 0.024, copper(), 10),
			strut(p1, p2, 0.024, copper(), 10),
			strut(p2, p3, 0.024, copper(), 10),
			mesh(ball(0.03, 10), brass(), p1),
			mesh(ball(0.03, 10), brass(), p2),
			mesh(rod(0.05, 0.04, 12), oldBrass(), [p3[0], 0, p3[2]])
		];
	};
	return group([
		...Array.from({ length: slices }, (_, i) => pie(i)),
		mesh(rod(0.53, 0.012, 40), iron()),
		mesh(
			lathe(
				'aereactorbase',
				[
					[0, 0],
					[0.3, 0],
					[0.3, 0.1],
					[0.26, 0.14],
					[0.18, 0.16],
					[0, 0.16]
				],
				24
			),
			iron()
		),
		ring(0.3, 0.012, brass(), [0, 0.1, 0], 28),
		...[0, 1].map((i) => {
			const a = pi * 0.25 + i * pi * 0.5;
			return group(
				[gauge(0.04, seed + i, false, true)],
				[Math.cos(a) * 0.29, 0.06, Math.sin(a) * 0.29],
				pi / 2 - a
			);
		}),
		group(
			[valveWheel(0.05)],
			[0.31 * Math.cos(pi * 0.75), 0.05, 0.31 * Math.sin(pi * 0.75)],
			pi / 2 - pi * 0.75
		),
		// the core and its cage
		mesh(rod(0.085, 0.62, 18), coreM, [0, 0.16, 0], 0, false),
		...Array.from({ length: 8 }, (_, i) => {
			const a = (i / 8) * TAU;
			return bar(0.009, 0.62, brass(), [Math.cos(a) * R, 0.47, Math.sin(a) * R], 'y', 6);
		}),
		...[0.26, 0.47, 0.68].map((y) => ring(R + 0.012, 0.02, copper(), [0, y, 0], 24)),
		mesh(
			lathe(
				'aereactorcap',
				[
					[0, 0],
					[0.2, 0],
					[0.2, 0.03],
					[0.15, 0.08],
					[0.07, 0.11],
					[0.03, 0.16],
					[0, 0.16]
				],
				24
			),
			brass(),
			[0, 0.76, 0]
		),
		mesh(ball(0.035, 12), coreM, [0, 0.95, 0], 0, false),
		// ambient: the core light pulsing on the deck round it
		point(
			'glow',
			{
				label: 'Aether core',
				mode: 'pulse',
				color: '#5ae6ff',
				radius: 0.7,
				strength: 0.45,
				speed: 0.6
			},
			[0, 0.012, 0]
		),
		...[0, 1, 2].flatMap((i) => pipe(pi / 2 + (i * TAU) / 3))
	]);
};

// ---------------------------------------------------------------------------------------------
// The docking platform
// ---------------------------------------------------------------------------------------------

/**
 * What the station module stands on: a riveted gunmetal docking platform with hazard-striped
 * edges and four docking clamps carrying beacon lamps (red to port, green to starboard; one
 * ambient `lamps` anchor).
 */
export const platform = (): Object3D[] => {
	const [W, D, y] = [8.4, 8.0, -0.3];
	const plates = once('platform', () => deckPlates('#3e464c', 95).map);
	// standard, not physical: the platform fills much of the screen
	const top = new MeshStandardMaterial({
		map: tiled(plates, W / 1.2, D / 1.2),
		metalness: 0.7,
		roughness: 0.5
	});
	const lamps = lampGlass('Beacons');
	const beacons: [number, number][] = [
		[-1, -1],
		[-1, 1],
		[1, -1],
		[1, 1]
	];
	const clamp = (sx: number, sz: number): Object3D =>
		group(
			[
				block([0.5, 0.1, 0.5], gunmetal(), [0, 0, 0], 0.02),
				block([0.3, 0.06, 0.3], iron(), [0, 0.1, 0], 0.015),
				mesh(rod(0.035, 0.06, 10), brass(), [0, 0.16, 0]),
				mesh(lens(0.05, sx < 0 ? 0 : 2), lamps, [0, 0.22, 0], 0, false),
				...[-1, 1].flatMap((a) =>
					[-1, 1].map((b) => mesh(ball(0.016, 6), oldBrass(), [a * 0.2, 0.1, b * 0.2], 0, false))
				)
			],
			[sx * (W / 2 - 0.45), y + 0.02, sz * (D / 2 - 0.45)]
		);
	return [
		block([W, 0.02, D], top, [0, y, 0], 0.01),
		...[-1, 1].flatMap((s) => [
			block([W, 0.006, 0.14], hazardM(60), [0, y + 0.02, s * (D / 2 - 0.08)], 0.002),
			block([D, 0.006, 0.14], hazardM(60), [s * (W / 2 - 0.08), y + 0.02, 0], 0.002, pi / 2)
		]),
		...beacons.map(([sx, sz]) => clamp(sx, sz)),
		// ambient: the beacons blink slowly, red to port and green to starboard
		point('lamps', {
			label: 'Beacons',
			points: beacons.map(([sx, sz]) => [sx * (W / 2 - 0.45), y + 0.27, sz * (D / 2 - 0.45)]),
			colors: beacons.map(([sx]) => (sx < 0 ? '#ff3a24' : '#4aff6a')),
			pattern: 'status',
			rate: 0.5,
			duty: 0.25,
			size: 0.09,
			nudge: 0.03
		}),
		// a brass edge round the platform
		...[-1, 1].flatMap((s) => [
			block([W + 0.02, 0.03, 0.03], brass(), [0, y, s * (D / 2)], 0.006),
			block([0.03, 0.03, D + 0.02], brass(), [s * (W / 2), y, 0], 0.006)
		])
	];
};

// ---------------------------------------------------------------------------------------------
// Pneumatic post
// ---------------------------------------------------------------------------------------------

/**
 * A pneumatic post line `len` long along a wall face (along local x, its axis 0.09 off the wall):
 * an open-fronted gunmetal channel inside brass hoops, iron brackets, a brass bell-mouthed receiver
 * at each end, and a `capsule` anchor on its axis, along which the ambient layer shoots a capsule
 * now and then (theme-space-fx.ts).
 */
export const pneumaticLine = (len: number): Object3D => {
	const z = 0.09;
	const R = 0.03;
	// the back half of a tube (open toward the room), so the capsule shows inside it
	const channel = new CylinderGeometry(R, R, len, 12, 1, true, pi / 2, pi);
	channel.rotateZ(pi / 2);
	const inside = memo(
		'tubechannel',
		() =>
			new MeshStandardMaterial({
				color: '#3a4446',
				metalness: 0.6,
				roughness: 0.4,
				side: DoubleSide
			})
	);
	const n = Math.max(2, Math.round(len / 0.28));
	const brackets = Math.max(2, Math.round(len / 0.7));
	const mouth = (s: number): Object3D => {
		const bell = mesh(
			lathe('aepostbell', [
				[R + 0.004, 0],
				[R + 0.008, 0.03],
				[R + 0.026, 0.07],
				[R + 0.03, 0.08],
				[R + 0.012, 0.08]
			]),
			brass(),
			[s * (len / 2), 0, z]
		);
		bell.rotation.z = -s * (pi / 2);
		return group([
			bell,
			block([0.12, 0.16, 0.1], gunmetal(), [s * (len / 2 + 0.09), -0.08, 0.05], 0.012),
			block([0.08, 0.03, 0.004], hazardM(3), [s * (len / 2 + 0.09), 0.03, 0.101], 0.001)
		]);
	};
	return group([
		mesh(channel, inside, [0, 0, z], 0, false),
		...Array.from({ length: n + 1 }, (_, i) => {
			const x = -len / 2 + (i * len) / n;
			return ring(R + 0.004, 0.005, brass(), [x, 0, z], 16).rotateZ(pi / 2);
		}),
		...Array.from({ length: brackets }, (_, i) => {
			const x = -len / 2 + ((i + 0.5) * len) / brackets;
			return block([0.025, 0.02, z], iron(), [x, -R - 0.01, z / 2], 0.004);
		}),
		mouth(-1),
		mouth(1),
		point('capsule', { label: 'Pneumatic post', len }, [0, 0, z])
	]);
};
