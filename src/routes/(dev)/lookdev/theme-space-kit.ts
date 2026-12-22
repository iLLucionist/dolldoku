/**
 * SPIKE-002 round 4 (throwaway): the aether station's furniture, fittings and story props, in
 * the Victorian retro-future manner: polished brass and copper, riveted iron, mahogany and walnut,
 * oxblood leather, green glass lamps, amber vacuum tubes, a glowing aether engine and Tesla arcs.
 * Same kit and conventions as `victorian.ts`: origin at the floor point under a piece (or, for
 * things hung on a wall, at the wall face), front toward +z. Every glowing part is emissive; the
 * house supplies at most six point lights.
 */
import {
	CylinderGeometry,
	DoubleSide,
	ExtrudeGeometry,
	type Material,
	type Mesh,
	MeshPhysicalMaterial,
	type Object3D,
	Path,
	PlaneGeometry,
	Shape,
	type Texture
} from 'three';
import { anchor as point, tagged } from './ambient.ts';
import { limb } from './dolls.ts';
import {
	ball,
	block,
	brass,
	ceramic,
	copper,
	disc,
	fabric,
	glow,
	group,
	iron,
	lathe,
	leather,
	mesh,
	painted,
	plate,
	puffy,
	rbox,
	rod,
	turnedLeg,
	wood
} from './kit.ts';
import { lay, spill } from './story.ts';
import { dial, quilted, rng, tiled } from './textures.ts';
import { gaugeFace, plaque, scorch, starChart, starfield } from './theme-space-tex.ts';
import { bar, ring } from './victorian.ts';

type V3 = [number, number, number];
type P = [number, number][];
const TAU = Math.PI * 2;
const pi = Math.PI;

/** The station's cabinet woods: mahogany on the bridge, walnut elsewhere, oak in the engine room. */
export const TIMBER = { mahogany: '#5a2014', walnut: '#4a2c18', oak: '#7a5530', teak: '#8a5a30' };

// ---------------------------------------------------------------------------------------------
// Materials and shared textures
// ---------------------------------------------------------------------------------------------

const own = new Map<string, Material>();
const texs = new Map<string, Texture>();

/** Forgets this theme's own materials and textures (call once per house build). */
export const resetSpaceKit = (): void => {
	own.clear();
	texs.clear();
};

/** Memoizes one of this theme's own materials (the kit has no emissive-map or metal-map maker). */
export const memo = (key: string, make: () => Material): Material =>
	own.get(key) ?? own.set(key, make()).get(key)!;

/** Memoizes a texture for this build, so repeated fittings share one canvas. */
export const once = (key: string, make: () => Texture): Texture =>
	texs.get(key) ?? texs.set(key, make()).get(key)!;

/** Dark aged brass: the less polished fittings, the backs of things. */
export const oldBrass = (): Material =>
	memo(
		'oldbrass',
		() => new MeshPhysicalMaterial({ color: '#a07a36', metalness: 1, roughness: 0.48 })
	);

/** Polished steel or nickel: tools, needles, cage wires. */
export const steel = (color = '#c4c8cc', rough = 0.3): Material =>
	memo(
		`steel${color}${rough}`,
		() => new MeshPhysicalMaterial({ color, metalness: 0.85, roughness: rough })
	);

/** A metal surface carrying a painted map (engraved brass, riveted hull plates). */
export const metalMap = (tex: Texture, metalness = 0.85, rough = 0.38): Material =>
	memo(
		`mm${tex.uuid}${metalness}${rough}`,
		() => new MeshPhysicalMaterial({ map: tex, metalness, roughness: rough })
	);

/** A lit picture: the texture glows (the starfield behind a porthole). */
export const lit = (tex: Texture, k = 1.3): Material =>
	memo(
		`lit${tex.uuid}${k}`,
		() =>
			new MeshPhysicalMaterial({
				color: '#101010',
				emissive: '#ffffff',
				emissiveMap: tex,
				emissiveIntensity: k,
				roughness: 0.2,
				clearcoat: 1,
				clearcoatRoughness: 0.05
			})
	);

/** Green cased glass for lamp shades: glossy, glowing faintly from the bulb inside. */
const greenGlass = (): Material =>
	memo(
		'greenglass',
		() =>
			new MeshPhysicalMaterial({
				color: '#1d6a3a',
				emissive: '#2f9a58',
				emissiveIntensity: 0.45,
				roughness: 0.2,
				clearcoat: 1,
				side: DoubleSide
			})
	);

/** Frozen steam: soft, pale, half see-through. */
const steam = (): Material =>
	memo(
		'steam',
		() =>
			new MeshPhysicalMaterial({
				color: '#f4f2ee',
				roughness: 1,
				transparent: true,
				opacity: 0.55,
				depthWrite: false
			})
	);

/** A see-through decal (soot on a wall): the map's alpha shows the wall through. */
const decal = (tex: Texture): Material =>
	memo(
		`decal${tex.uuid}`,
		() =>
			new MeshPhysicalMaterial({
				map: tex,
				transparent: true,
				depthWrite: false,
				roughness: 1,
				polygonOffset: true,
				polygonOffsetFactor: -2
			})
	);

/** Glowing amber valve glass. */
export const amber = (): Material => glow('#ffe2b0', '#ff9a2a', 2.6);
/** The aether: a cold cyan glow. */
export const aether = (): Material => glow('#d8fffa', '#3adcd0', 2.8);
/** A Tesla arc: violet-white and very bright, so the bloom catches it. */
const arcGlow = (): Material => glow('#f6eeff', '#b88aff', 5);
/** A warm filament bulb. */
const bulb = (): Material => glow('#fff4dc', '#ffc870', 2.6);
/** A firebox's glowing coals. */
export const embers = (): Material => glow('#3a0a04', '#ff5a1a', 2.2);
/** Hot tea, glossy. */
const tea = (): Material => ceramic('#5a2a10');

// ---------------------------------------------------------------------------------------------
// Small parts
// ---------------------------------------------------------------------------------------------

const shapes = new Map<string, ExtrudeGeometry>();
/** A flat outline with a round hole (square when `square`), `t` thick, centred on z = 0, facing +z. */
export const holed = (outer: number, r: number, t: number, square: boolean): ExtrudeGeometry => {
	const key = `${outer},${r},${t},${square}`;
	const hit = shapes.get(key);
	if (hit) return hit;
	const sh = new Shape();
	if (square) {
		const h = outer / 2;
		sh.moveTo(-h, -h);
		sh.lineTo(h, -h);
		sh.lineTo(h, h);
		sh.lineTo(-h, h);
		sh.lineTo(-h, -h);
	} else sh.absarc(0, 0, outer, 0, TAU, false);
	sh.holes.push(new Path().absarc(0, 0, r, 0, TAU, true));
	const g = new ExtrudeGeometry(sh, {
		depth: t,
		bevelEnabled: true,
		bevelThickness: 0.004,
		bevelSize: 0.004,
		bevelSegments: 1,
		curveSegments: 24
	});
	g.translate(0, 0, -t / 2);
	shapes.set(key, g);
	return g;
};

/** A ring standing upright in the xy plane (facing +z), centred on `at`. */
export const vring = (R: number, r: number, m: Material, at: V3, segs = 24): Mesh => {
	const o = ring(R, r, m, at, segs);
	o.rotation.x = pi / 2;
	return o;
};

/** A rod from a to b (any direction). */
export const strut = (a: V3, b: V3, r: number, m: Material, segs = 8): Mesh =>
	mesh(limb(a, b, r, r, segs), m);

/** A spoked wheel upright in the xy plane: rim, `n` spokes, a hub; `handles` adds turned grips past the rim. */
const wheel = (R: number, n: number, rimM: Material, hubM: Material, handles = false): Object3D =>
	group([
		vring(R, R * 0.07, rimM, [0, 0, 0], 32),
		...Array.from({ length: n }, (_, i) => {
			const a = (i / n) * TAU;
			const len = handles ? R * 1.32 : R;
			const s = strut([0, 0, 0], [Math.cos(a) * len, Math.sin(a) * len, 0], R * 0.045, rimM, 6);
			return handles
				? group([s, mesh(ball(R * 0.085, 8), rimM, [Math.cos(a) * len, Math.sin(a) * len, 0])])
				: s;
		}),
		mesh(
			lathe(`aehub${R}`, [
				[0, -R * 0.12],
				[R * 0.16, -R * 0.12],
				[R * 0.2, 0],
				[R * 0.16, R * 0.12],
				[0, R * 0.14]
			]),
			hubM
		).rotateX(pi / 2),
		...(handles ? [vring(R * 0.45, R * 0.04, hubM, [0, 0, 0.004], 24)] : [])
	]);

/** A brass valve wheel facing +z. */
export const valveWheel = (r: number): Object3D => wheel(r, 4, brass(), oldBrass());

/**
 * A pressure gauge facing +z: a brass case and an enamel face; `cracked` puts the needle in the red.
 * `live` gauges carry their needle as geometry instead of paint (a `hide` stand-in) and a `needle`
 * anchor, so the ambient layer can make it tremble.
 */
export const gauge = (r: number, seed: number, cracked = false, live = false): Object3D => {
	const face = mesh(
		disc(20),
		ceramic('#ffffff', gaugeFace(seed, cracked, !live)),
		[0, 0, 0.021],
		0,
		false
	);
	face.scale.set(r, r, 1);
	// the needle's angle as gaugeFace paints it (canvas y runs down, so the angle flips)
	const v = cracked ? 0.97 : 0.3 + rng(seed)() * 0.35;
	const rest = -(pi * 0.75 + v * pi * 1.5);
	const [len, tail] = [(r * 46) / 64, (r * 8) / 64];
	const needle = mesh(
		new PlaneGeometry(len + tail, r * 0.05),
		memo('needle', () =>
			tagged(painted('#141010', undefined, 0.4), 'space:needle', 'hide', {
				for: 'custom',
				label: 'Gauge needles'
			})
		),
		[(Math.cos(rest) * (len - tail)) / 2, (Math.sin(rest) * (len - tail)) / 2, 0.0235],
		0,
		false
	);
	needle.rotation.z = rest;
	return group([
		mesh(
			lathe(`aegauge${r}`, [
				[0, 0],
				[r + 0.012, 0],
				[r + 0.015, 0.016],
				[r + 0.006, 0.026],
				[r, 0.02],
				[0, 0.02]
			]),
			brass()
		).rotateX(pi / 2),
		face,
		...(live
			? [
					needle,
					point(
						'needle',
						{ label: 'Gauge needles', rest, len, tail, width: r * 0.07 },
						[0, 0, 0.022]
					)
				]
			: [])
	]);
};

/** A brass nameplate on a walnut backing, hung flat on a wall. */
export const nameplate = (text: string, w = 0.3): Object3D =>
	group([
		block([w + 0.03, w / 4 + 0.03, 0.012], wood(TIMBER.walnut), [0, 0, 0.006], 0.004),
		block(
			[w, w / 4, 0.004],
			metalMap(
				once(`plaque${text}`, () => plaque(text)),
				0.7,
				0.35
			),
			[0, 0.015, 0.014],
			0.001
		)
	]);

// ---------------------------------------------------------------------------------------------
// Wall fittings
// ---------------------------------------------------------------------------------------------

/**
 * A porthole filling a square wall hole `s` (hang it with `out: -0.05`, `y` at the sill): the
 * starfield set back in the wall, a lined round tube, a square mounting plate in `plateM` on both
 * faces, and a proud brass bezel ring with a circle of bolts and two hinge lugs.
 */
export const porthole = (
	s: number,
	plateM: Material,
	name = 'porthole',
	sky?: Texture
): Object3D => {
	const r = s * 0.38;
	const tube = new CylinderGeometry(r, r, 0.12, 24, 1, true);
	tube.rotateX(pi / 2);
	const c = s / 2;
	const stars = tagged(
		lit(sky ?? once('stars', () => starfield(7)), 2.6),
		`space:${name}`,
		'stars',
		{
			label: 'Viewport stars',
			bg: '#08102a',
			density: 0.6,
			opacity: 0.7,
			shoot: [9, 24]
		}
	);
	return group([
		mesh(rbox(s + 0.3, s + 0.3, 0.004, 0.001), stars, [0, c, -0.076], 0, false),
		// an iron cover over the starfield's back, so the outside of the hull shows plate, not stars
		block([s + 0.34, s + 0.34, 0.006], iron(), [0, -0.17, -0.084], 0.002),
		mesh(tube, oldBrass(), [0, c, 0], 0, false),
		mesh(holed(s + 0.06, r, 0.02, true), plateM, [0, c, 0.06]),
		mesh(holed(s + 0.06, r, 0.02, true), plateM, [0, c, -0.06]),
		mesh(holed(r + 0.05, r - 0.004, 0.03, false), brass(), [0, c, 0.08]),
		...Array.from({ length: 10 }, (_, i) => {
			const a = (i / 10) * TAU + pi / 10;
			return mesh(ball(0.01, 6), oldBrass(), [
				Math.cos(a) * (r + 0.03),
				c + Math.sin(a) * (r + 0.03),
				0.098
			]);
		}),
		...[-1, 1].map((k) =>
			block([0.03, 0.05, 0.03], brass(), [-(r + 0.06), c + k * r * 0.5 - 0.025, 0.08], 0.006)
		)
	]);
};

/** A wall sconce: a brass back plate and swan-neck arm, a green glass shade over a glowing bulb. */
export const sconce = (): Object3D =>
	group([
		mesh(
			lathe('aesconceplate', [
				[0, 0],
				[0.045, 0],
				[0.045, 0.01],
				[0.03, 0.02],
				[0, 0.02]
			]),
			brass()
		).rotateX(pi / 2),
		strut([0, 0, 0.015], [0, 0.06, 0.07], 0.007, brass()),
		strut([0, 0.06, 0.07], [0, 0.1, 0.13], 0.007, brass()),
		mesh(
			lathe(
				'aeshade',
				[
					[0.07, 0],
					[0.066, 0.008],
					[0.034, 0.05],
					[0.014, 0.066],
					[0, 0.07]
				],
				18
			),
			greenGlass(),
			[0, 0.03, 0.13]
		),
		mesh(ball(0.022, 10), bulb(), [0, 0.035, 0.13])
	]);

/** A run of copper pipes `len` long along a wall: brass flanges, iron brackets, a valve wheel and a gauge. */
export const pipeRun = (len: number, seed: number): Object3D => {
	const n = Math.max(2, Math.round(len / 0.5));
	return group([
		bar(0.022, len, copper(), [0, 0.03, 0.04], 'x', 12),
		bar(0.013, len, oldBrass(), [0, -0.035, 0.028], 'x', 8),
		...Array.from({ length: n }, (_, i) => {
			const x = -len / 2 + ((i + 0.5) * len) / n;
			return group([
				bar(0.03, 0.02, brass(), [x + 0.12, 0.03, 0.04], 'x', 12),
				block([0.03, 0.11, 0.05], iron(), [x, -0.06, 0.025], 0.006)
			]);
		}),
		bar(0.008, 0.06, brass(), [len * 0.28, 0.03, 0.07], 'z', 6),
		group([valveWheel(0.045)], [len * 0.28, 0.03, 0.1]),
		strut([-len * 0.22, 0.03, 0.06], [-len * 0.22, 0.1, 0.06], 0.008, brass()),
		group([gauge(0.04, seed)], [-len * 0.22, 0.14, 0.04])
	]);
};

/** A speaking tube: a brass pipe up the wall ending in a flared mouthpiece with a whistle plug on a chain. */
export const speakingTube = (): Object3D =>
	group([
		bar(0.016, 0.6, brass(), [0, 0.3, 0.03], 'y', 10),
		strut([0, 0.0, 0.03], [0, -0.04, 0.08], 0.016, brass(), 10),
		mesh(
			lathe(
				'aehorn',
				[
					[0.016, 0],
					[0.022, 0.03],
					[0.04, 0.06],
					[0.046, 0.064],
					[0.036, 0.064],
					[0.016, 0.03]
				],
				18
			),
			brass(),
			[0, -0.04, 0.08]
		).rotateX(pi / 2 - 0.3),
		mesh(ball(0.014, 8), oldBrass(), [0.05, -0.1, 0.09]),
		...[0, 1, 2, 3].map((i) =>
			mesh(ball(0.004, 4), oldBrass(), [0.03 + i * 0.005, -0.06 - i * 0.012, 0.1])
		),
		...[0.2, 0.45].map((y) => block([0.05, 0.03, 0.03], iron(), [0, y, 0.015], 0.005))
	]);

/** A rack of `n` amber vacuum tubes on a walnut cabinet: brass sockets, a cage, a gauge and a knife switch. */
export const tubeRack = (n: number, seed: number): Object3D => {
	const w = 0.08 * n + 0.08;
	return group([
		block([w, 0.2, 0.12], wood(TIMBER.walnut), [0, 0, 0.06], 0.01),
		block([w - 0.03, 0.15, 0.006], brass(), [0, 0.025, 0.12], 0.003),
		...Array.from({ length: n }, (_, i) => {
			const x = -w / 2 + 0.08 + i * 0.08;
			return group([
				mesh(rod(0.022, 0.03, 10), iron(), [x, 0.2, 0.06]),
				mesh(
					lathe('aetube', [
						[0, 0],
						[0.018, 0],
						[0.02, 0.03],
						[0.019, 0.09],
						[0.01, 0.11],
						[0.004, 0.125],
						[0, 0.125]
					]),
					amber(),
					[x, 0.23, 0.06]
				)
			]);
		}),
		block([w, 0.012, 0.13], brass(), [0, 0.38, 0.06], 0.004),
		...[-1, 1].map((s) =>
			strut([s * (w / 2 - 0.01), 0.2, 0.06], [s * (w / 2 - 0.01), 0.38, 0.06], 0.006, brass())
		),
		group([gauge(0.035, seed)], [-w / 2 + 0.06, 0.08, 0.12]),
		block([0.05, 0.016, 0.02], iron(), [w / 2 - 0.06, 0.06, 0.12], 0.003),
		strut([w / 2 - 0.06, 0.07, 0.135], [w / 2 - 0.05, 0.14, 0.17], 0.005, copper()),
		mesh(ball(0.011, 8), leather('#1a0e08'), [w / 2 - 0.05, 0.14, 0.17])
	]);
};

/** A brass pan rail with three copper frying pans hanging flat from hooks. */
export const panRail = (len: number): Object3D =>
	group([
		bar(0.009, len, brass(), [0, 0, 0.05], 'x', 8),
		...[-1, 1].map((s) =>
			strut([s * (len / 2 - 0.02), 0, 0], [s * (len / 2 - 0.02), 0, 0.05], 0.007, brass())
		),
		...[0.11, 0.08, 0.06].map((r, i) => {
			const x = -len / 2 + 0.1 + i * ((len - 0.2) / 2);
			const cy = -0.12 - r;
			const pan = mesh(disc(18), copper(), [x, cy, 0.03], 0, false);
			pan.scale.set(r, r, 1);
			return group([
				strut([x, 0, 0.05], [x, -0.05, 0.05], 0.003, iron()),
				strut([x, -0.05, 0.05], [x, -0.12, 0.05], 0.009, iron()),
				pan,
				vring(r, 0.01, copper(), [x, cy, 0.04])
			]);
		})
	]);

// ---------------------------------------------------------------------------------------------
// Bridge
// ---------------------------------------------------------------------------------------------

/** The great ship's wheel on a walnut binnacle column with brass collars; the wheel faces +z. */
export const shipsWheel = (): Object3D =>
	group([
		mesh(
			lathe(
				'aebinnacle',
				[
					[0, 0],
					[0.16, 0],
					[0.16, 0.04],
					[0.1, 0.07],
					[0.085, 0.3],
					[0.1, 0.42],
					[0.12, 0.44],
					[0, 0.46]
				],
				16
			),
			wood(TIMBER.mahogany, undefined, 1.3)
		),
		...[0.05, 0.42].map((y) => ring(y < 0.2 ? 0.14 : 0.105, 0.012, brass(), [0, y, 0], 20)),
		// a domed compass binnacle on top
		mesh(
			lathe('aecompass', [
				[0, 0],
				[0.09, 0],
				[0.09, 0.03],
				[0.07, 0.08],
				[0.03, 0.1],
				[0, 0.1]
			]),
			brass(),
			[0, 0.46, -0.02]
		),
		block([0.05, 0.12, 0.06], oldBrass(), [0, 0.42, 0.09], 0.01),
		group([wheel(0.26, 8, wood(TIMBER.mahogany, undefined, 1.3), brass(), true)], [0, 0.6, 0.14])
	]);

/** An orrery on a walnut drum: a glowing amber sun, brass arms with planets (one ringed), an armillary hoop. */
export const orrery = (seed: number): Object3D => {
	const r = rng(seed);
	const sunY = 0.62;
	const planets: [number, number, string, number][] = [
		[0.12, 0.54, '#c8734a', 0.018],
		[0.19, 0.5, '#3a6ab0', 0.024],
		[0.27, 0.46, '#d8b878', 0.03]
	];
	return group([
		mesh(
			lathe(
				'aeorrbase',
				[
					[0, 0],
					[0.16, 0],
					[0.17, 0.03],
					[0.15, 0.05],
					[0.06, 0.08],
					[0.04, 0.3],
					[0.07, 0.34],
					[0, 0.35]
				],
				18
			),
			wood(TIMBER.walnut, undefined, 1.3)
		),
		mesh(rod(0.012, sunY - 0.35, 8), brass(), [0, 0.35, 0]),
		mesh(ball(0.05, 14), amber(), [0, sunY, 0]),
		vring(0.08, 0.004, brass(), [0, sunY, 0], 24),
		group([vring(0.08, 0.004, brass(), [0, 0, 0], 24)], [0, sunY, 0], pi / 2),
		...planets.map(([d, y, c, pr], i) => {
			const a = r() * TAU;
			const [x, z] = [Math.cos(a) * d, Math.sin(a) * d];
			return group([
				strut([0, y, 0], [x, y, z], 0.004, brass()),
				strut([x, y, z], [x, y + 0.05, z], 0.003, brass()),
				mesh(ball(pr, 10), ceramic(c), [x, y + 0.05 + pr, z]),
				...(i === 2 ? [ring(pr * 1.8, 0.003, brass(), [x, y + 0.05 + pr, z], 18)] : [])
			]);
		})
	]);
};

/** A jagged-edged sheet outline (w × d) torn along its +y edge (seeded). */
const torn = (w: number, d: number, seed: number): P => {
	const r = rng(seed);
	const n = 9;
	return [
		[-w / 2, -d / 2],
		[w / 2, -d / 2],
		...Array.from({ length: n + 1 }, (_, i): [number, number] => [
			w / 2 - (i / n) * w,
			d / 2 + (r() - 0.5) * d * 0.25
		])
	];
};

/** A half of the torn star chart, lying flat (tears along +z), the paper painted with the chart. */
export const tornChart = (w: number, d: number, seed: number): Object3D => {
	const o = mesh(
		plate(`aetorn${w},${d},${seed}`, torn(w, d, seed), 0.002),
		painted(
			'#ffffff',
			tiled(
				once('chart', () => starChart(5)),
				1.6,
				1.6
			),
			0.8
		),
		[0, 0.001, 0],
		0,
		false
	);
	o.rotation.x = -pi / 2;
	return group([o]);
};

/** A walnut chart table: turned legs, a brass gallery rail, the chart's remaining half, dividers and an inkwell. */
export const chartTable = (seed: number): Object3D => {
	const w = 0.62;
	const d = 0.42;
	const h = 0.38;
	const m = wood(TIMBER.mahogany, undefined, 1.2);
	return group([
		...[-1, 1].flatMap((sx) =>
			[-1, 1].map((sz) =>
				mesh(turnedLeg(h - 0.03, 0.025), m, [sx * (w / 2 - 0.05), 0, sz * (d / 2 - 0.05)])
			)
		),
		block([w, 0.03, d], m, [0, h - 0.03, 0], 0.01),
		block([w - 0.06, 0.05, d - 0.06], m, [0, h - 0.08, 0], 0.006),
		...[-1, 1].map((s) => bar(0.005, w, brass(), [0, h + 0.02, s * (d / 2 - 0.01)], 'x', 6)),
		group([tornChart(w - 0.1, d * 0.55, seed)], [0, h + 0.001, -0.06]),
		// brass dividers splayed on the chart
		strut([0.1, h + 0.006, 0.0], [0.2, h + 0.006, -0.08], 0.0035, brass()),
		strut([0.1, h + 0.006, 0.0], [0.22, h + 0.006, 0.02], 0.0035, brass()),
		mesh(ball(0.008, 6), brass(), [0.1, h + 0.008, 0]),
		mesh(
			lathe('aeinkwell', [
				[0, 0],
				[0.03, 0],
				[0.032, 0.02],
				[0.015, 0.035],
				[0, 0.035]
			]),
			ceramic('#1a1a2a'),
			[-0.22, h, 0.13]
		),
		strut([-0.22, h + 0.03, 0.13], [-0.2, h + 0.1, 0.1], 0.003, painted('#e8e0d0'))
	]);
};

/** A dropped pocket watch, its lid sprung open, its chain trailing (seeded). */
export const pocketWatch = (seed: number): Object3D => {
	const r = rng(seed);
	const R = 0.04;
	const face = mesh(disc(20), ceramic('#ffffff', once('dial', dial)), [0, 0.013, 0], 0, false);
	face.rotation.x = -pi / 2;
	face.scale.set(R * 0.86, R * 0.86, 1);
	const lid = group(
		[
			mesh(
				lathe(`aewatchlid${R}`, [
					[0, 0],
					[R, 0],
					[R * 0.9, 0.006],
					[0, 0.008]
				]),
				brass(),
				[0, 0, -R]
			)
		],
		[0, 0.012, R]
	);
	lid.rotation.x = 1.9;
	const chain: Object3D[] = [];
	let [x, z, a] = [0, -R - 0.03, -pi / 2];
	for (let i = 0; i < 14; i++) {
		chain.push(mesh(ball(0.004, 4), brass(), [x, 0.004, z]));
		a += (r() - 0.5) * 0.9;
		x += Math.cos(a) * 0.012;
		z += Math.sin(a) * 0.012;
	}
	return group([
		mesh(
			lathe(`aewatch${R}`, [
				[0, 0],
				[R * 0.9, 0],
				[R, 0.006],
				[R, 0.012],
				[R * 0.92, 0.014],
				[0, 0.014]
			]),
			brass()
		),
		face,
		lid,
		mesh(rod(0.006, 0.012, 8), brass(), [0, 0.007, -R - 0.012]).rotateX(pi / 2),
		ring(0.01, 0.0025, brass(), [0, 0.007, -R - 0.02], 12),
		...chain
	]);
};

// ---------------------------------------------------------------------------------------------
// Cabins
// ---------------------------------------------------------------------------------------------

/** A brass-railed bedstead along z (head at -z): ball finials, spindles, a mattress, an oxblood quilt, a pillow. */
export const brassBed = (len: number, w: number): Object3D => {
	const ends = (z: number, h: number): Object3D[] => [
		...[-1, 1].flatMap((s) => [
			bar(0.014, h, brass(), [s * (w / 2), h / 2, z], 'y', 10),
			mesh(ball(0.024, 10), brass(), [s * (w / 2), h + 0.012, z])
		]),
		...[h - 0.04, h - 0.2].map((y) => bar(0.01, w, brass(), [0, y, z], 'x', 8)),
		...[-0.2, -0.1, 0, 0.1, 0.2].map((x) =>
			bar(0.006, 0.16, brass(), [x * w * 1.4, h - 0.12, z], 'y', 6)
		),
		vring(0.05, 0.006, brass(), [0, h - 0.12, z], 18)
	];
	return group([
		...ends(-len / 2, 0.62),
		...ends(len / 2, 0.42),
		...[-1, 1].map((s) => block([0.02, 0.05, len], iron(), [s * (w / 2 - 0.01), 0.12, 0], 0.006)),
		mesh(puffy(w - 0.04, 0.1, len - 0.06, 0.04, 0.2), fabric('#f2ecdf'), [0, 0.22, 0]),
		mesh(
			puffy(w + 0.03, 0.045, len * 0.66, 0.03, 0.3),
			fabric(
				'#ffffff',
				once('quilt', () => quilted('#7a1e1e', '#e0b870', '#d8a040'))
			),
			[0, 0.28, len * 0.16]
		),
		mesh(puffy(w * 0.7, 0.07, 0.22, 0.03, 0.5), fabric('#fbf6ea'), [0, 0.32, -len / 2 + 0.17])
	]);
};

/** A sea chest: walnut with a domed lid, brass straps and corners, a lock plate, rope handles. */
export const seaChest = (): Object3D => {
	const [w, h, d] = [0.44, 0.2, 0.26];
	const lid = new CylinderGeometry(d / 2, d / 2, w, 18, 1, false, 0, pi);
	lid.rotateZ(pi / 2);
	return group([
		block([w, h, d], wood(TIMBER.walnut), [0, 0, 0], 0.01),
		mesh(lid, wood(TIMBER.walnut), [0, h, 0]),
		...[-0.13, 0.13].flatMap((x) => [
			block([0.03, h + 0.004, d + 0.008], brass(), [x, 0, 0], 0.003),
			mesh(
				new CylinderGeometry(d / 2 + 0.004, d / 2 + 0.004, 0.03, 18, 1, false, 0, pi).rotateZ(
					pi / 2
				),
				brass(),
				[x, h, 0]
			)
		]),
		block([0.06, 0.07, 0.008], brass(), [0, h - 0.06, d / 2], 0.003),
		mesh(ball(0.008, 6), iron(), [0, h - 0.03, d / 2 + 0.008]),
		...[-1, 1].map((s) => {
			const o = ring(0.035, 0.007, fabric('#c8b080'), [s * (w / 2 + 0.006), h * 0.6, 0], 14);
			o.rotation.z = pi / 2;
			return o;
		})
	]);
};

/** A pressure suit on an iron stand: canvas body and limbs, lead boots, a brass corselet and round diving helmet with three ports. */
export const divingSuit = (): Object3D => {
	const canvas = fabric('#c8b48a');
	const hy = 0.78;
	const port = (at: V3, rotY: number, r: number): Object3D => {
		const pane = mesh(disc(16), painted('#141a20', undefined, 0.05), [0, 0, 0.008], 0, false);
		pane.scale.set(r, r, 1);
		return group([vring(r, 0.009, brass(), [0, 0, 0.008], 18), pane], at, rotY);
	};
	return group([
		mesh(
			lathe('aestandfoot', [
				[0, 0],
				[0.16, 0],
				[0.15, 0.02],
				[0, 0.025]
			]),
			iron()
		),
		mesh(rod(0.014, 0.6, 8), iron(), [0, 0.02, 0]),
		...[-1, 1].flatMap((s) => [
			block([0.08, 0.05, 0.12], iron(), [s * 0.06, 0.025, 0.02], 0.012),
			mesh(limb([s * 0.06, 0.07, 0], [s * 0.065, 0.34, 0], 0.045, 0.05, 10), canvas),
			mesh(limb([s * 0.16, 0.62, 0], [s * 0.2, 0.38, 0.03], 0.04, 0.038, 10), canvas),
			mesh(ball(0.04, 10), leather('#3a2a1a'), [s * 0.205, 0.36, 0.035])
		]),
		mesh(puffy(0.3, 0.34, 0.2, 0.08, 0.3), canvas, [0, 0.33, 0]),
		mesh(
			lathe(
				'aecorselet',
				[
					[0.1, 0],
					[0.17, 0.02],
					[0.15, 0.06],
					[0.08, 0.1],
					[0, 0.1]
				],
				20
			),
			brass(),
			[0, 0.6, 0]
		),
		...Array.from({ length: 8 }, (_, i) => {
			const a = (i / 8) * TAU;
			return mesh(ball(0.009, 6), oldBrass(), [Math.cos(a) * 0.15, 0.63, Math.sin(a) * 0.14]);
		}),
		mesh(ball(0.13, 16), copper(), [0, hy, 0]),
		port([0, hy, 0.125], 0, 0.06),
		...[-1, 1].map((s) => port([s * 0.125, hy, 0], (s * pi) / 2, 0.038)),
		mesh(ball(0.03, 8), brass(), [0, hy + 0.12, 0]),
		// the air hose from the back of the helmet down to the floor
		mesh(limb([0, hy, -0.12], [0.05, 0.4, -0.2], 0.016, 0.016, 8), leather('#2a1e16')),
		mesh(limb([0.05, 0.4, -0.2], [0.18, 0.02, -0.18], 0.016, 0.016, 8), leather('#2a1e16'))
	]);
};

/**
 * Spilt tea frozen in the air (the station's fickle gravity): a teacup tumbling mid-air above its
 * saucer, the tea leaving it in an arc of glossy droplets (seeded).
 */
export const floatingTea = (seed: number): Object3D => {
	const r = rng(seed);
	const china = ceramic('#f4efe4');
	const cupPts: P = [
		[0, 0],
		[0.016, 0],
		[0.018, 0.005],
		[0.03, 0.02],
		[0.034, 0.036],
		[0.031, 0.037],
		[0.027, 0.021],
		[0, 0.007]
	];
	const cup = group([
		mesh(lathe('aecup', cupPts, 16), china),
		mesh(
			lathe(
				'aecuphandle',
				[
					[0.034, 0.01],
					[0.048, 0.018],
					[0.034, 0.028]
				],
				6
			),
			china
		)
	]);
	cup.rotation.set(0.4, 0, 1.9);
	const saucer = mesh(
		lathe(
			'aesaucer',
			[
				[0, 0],
				[0.034, 0],
				[0.05, 0.007],
				[0.051, 0.009],
				[0.034, 0.005],
				[0, 0.005]
			],
			18
		),
		china
	);
	saucer.rotation.set(0.5, 0, -0.3);
	const drops = Array.from({ length: 13 }, (_, i) => {
		const t = (i + 1) / 13;
		const dr = 0.004 + r() * 0.01 * (1 - t * 0.5);
		const o = mesh(ball(dr, 8), tea(), [
			0.03 + t * 0.26 + (r() - 0.5) * 0.03,
			0.33 + Math.sin(t * pi * 0.8) * 0.1 - t * 0.12 + (r() - 0.5) * 0.02,
			(r() - 0.5) * 0.08
		]);
		o.scale.set(1, 0.8 + r() * 0.4, 1);
		return o;
	});
	return group([
		group([cup], [0, 0.3, 0]),
		group([saucer], [-0.05, 0.16, 0.04]),
		...drops,
		spill(0.05, seed, painted('#4a2410', undefined, 0.05), [0.22, 0.001, 0.02])
	]);
};

// ---------------------------------------------------------------------------------------------
// Galley
// ---------------------------------------------------------------------------------------------

/** A cast-iron range with a glowing firebox under a horizontal copper boiler with gauges and a flue. */
export const boilerStove = (seed: number): Object3D => {
	const w = 0.7;
	const boil = mesh(
		lathe(
			'aeboilh',
			[
				[0, 0],
				[0.08, 0],
				[0.11, 0.03],
				[0.11, 0.47],
				[0.08, 0.5],
				[0, 0.5]
			],
			18
		),
		copper()
	);
	boil.rotation.z = pi / 2;
	boil.position.set(w / 2 - 0.1, 0.56, -0.04);
	return group([
		block([w, 0.42, 0.36], iron(), [0, 0, 0], 0.015),
		block([w + 0.03, 0.025, 0.38], steel('#9aa0a6', 0.35), [0, 0.42, 0], 0.006),
		// the firebox: a grate over glowing coals
		block([0.22, 0.14, 0.01], embers(), [-0.17, 0.12, 0.178], 0.004),
		// ambient: flames behind the grate, firelight flickering on the deck, the kettle steaming
		point(
			'flame',
			{ label: 'Galley stove', tongues: 3, width: 0.025, height: 0.06, spread: 0.14, nudge: 0.02 },
			[-0.17, 0.13, 0.17]
		),
		point(
			'glow',
			{ label: 'Galley stove', mode: 'flicker', color: '#ff7a2a', radius: 0.32, strength: 0.3 },
			[-0.17, 0.005, 0.34]
		),
		point(
			'steam',
			{
				label: 'Galley stove',
				count: 8,
				life: 2,
				rise: 0.16,
				spread: 0.012,
				size: [0.02, 0.07],
				opacity: 0.35
			},
			[0.0, 0.57, 0.08]
		),
		...[0, 1, 2, 3, 4].map((i) =>
			bar(0.005, 0.15, brass(), [-0.25 + i * 0.04, 0.19, 0.188], 'y', 6)
		),
		block([0.24, 0.16, 0.012], oldBrass(), [-0.17, 0.11, 0.174], 0.004),
		block([0.24, 0.2, 0.012], iron(), [0.16, 0.08, 0.183], 0.005),
		bar(0.008, 0.16, brass(), [0.16, 0.25, 0.2], 'x', 6),
		bar(0.01, w, brass(), [0, 0.34, 0.2], 'x', 8),
		boil,
		...[-0.18, 0.08].map((x) => ring(0.113, 0.01, brass(), [x, 0.56, -0.04], 20).rotateZ(pi / 2)),
		...[-0.12, 0.12].map((x, i) => group([gauge(0.04, seed + i, false, true)], [x, 0.6, 0.08])),
		mesh(rod(0.035, 0.75, 12), iron(), [-0.25, 0.42, -0.12]),
		ring(0.04, 0.008, brass(), [-0.25, 0.8, -0.12], 14),
		mesh(
			lathe('aekettle', [
				[0, 0],
				[0.05, 0],
				[0.055, 0.04],
				[0.045, 0.09],
				[0.015, 0.1],
				[0.02, 0.115],
				[0, 0.115]
			]),
			copper(),
			[0.0, 0.445, 0.08]
		)
	]);
};

/** Pneumatic food tubes: three brass tubes down the wall into a glass-fronted receiver with a capsule waiting, and a bell pull. */
export const foodTubes = (): Object3D =>
	group([
		block([0.26, 0.24, 0.1], wood(TIMBER.walnut), [0, 0, 0.05], 0.01),
		block([0.2, 0.16, 0.006], painted('#20262a', undefined, 0.05), [0, 0.04, 0.1], 0.002),
		...[-1, 1].map((s) => bar(0.006, 0.18, brass(), [s * 0.105, 0.12, 0.104], 'y', 6)),
		bar(0.006, 0.22, brass(), [0, 0.03, 0.104], 'x', 6),
		bar(0.006, 0.22, brass(), [0, 0.21, 0.104], 'x', 6),
		// the capsule inside
		bar(0.03, 0.12, copper(), [0, 0.1, 0.06], 'x', 12),
		...[-1, 1].map((s) => mesh(ball(0.03, 10), brass(), [s * 0.06, 0.1, 0.06])),
		...[-0.07, 0, 0.07].map((x) => bar(0.022, 0.42, brass(), [x, 0.45, 0.05], 'y', 12)),
		...[-0.07, 0, 0.07].map((x) => ring(0.027, 0.006, oldBrass(), [x, 0.36, 0.05], 12)),
		strut([0.15, 0.22, 0.06], [0.15, 0.1, 0.07], 0.003, brass()),
		mesh(ball(0.016, 8), ceramic('#f0e8d8'), [0.15, 0.09, 0.07])
	]);

/** A mahogany refectory table with two benches, pewter plates, copper mugs and a brass teapot. */
export const longTable = (len: number): Object3D => {
	const m = wood(TIMBER.mahogany, undefined, 1.2);
	const bench = (z: number): Object3D[] => [
		block([len - 0.1, 0.03, 0.12], m, [0, 0.19, z], 0.008),
		...[-1, 1].map((s) => block([0.03, 0.19, 0.1], m, [s * (len / 2 - 0.12), 0, z], 0.006))
	];
	return group([
		block([len, 0.03, 0.36], m, [0, 0.36, 0], 0.01),
		...[-1, 1].map((s) => block([0.05, 0.36, 0.26], m, [s * (len / 2 - 0.1), 0, 0], 0.01)),
		block([len - 0.2, 0.04, 0.03], m, [0, 0.08, 0], 0.006),
		...bench(-0.3),
		...bench(0.3),
		...[-0.25, 0.05, 0.3].flatMap((x, i) => [
			mesh(rod(0.05, 0.006, 16), steel('#a8aaa8', 0.4), [x, 0.39, i % 2 ? -0.1 : 0.1]),
			mesh(
				lathe('aemug', [
					[0, 0],
					[0.022, 0],
					[0.024, 0.05],
					[0, 0.05]
				]),
				copper(),
				[x + 0.07, 0.39, i % 2 ? -0.06 : 0.06]
			)
		]),
		mesh(
			lathe('aeteapot', [
				[0, 0],
				[0.04, 0],
				[0.055, 0.03],
				[0.05, 0.06],
				[0.025, 0.08],
				[0.012, 0.095],
				[0, 0.1]
			]),
			brass(),
			[-0.05, 0.39, 0]
		),
		strut([-0.0, 0.43, 0.0], [0.04, 0.47, 0.0], 0.007, brass())
	]);
};

/**
 * The burst steam pipe (hung on a wall): a copper main split open in curled petals, a frozen
 * plume of steam, and a soot scorch spreading on the wall behind (seeded).
 */
export const burstPipe = (len: number, seed: number): Object3D => {
	const r = rng(seed);
	const petals = Array.from({ length: 5 }, (_, i) => {
		const a = (i / 5) * TAU + r() * 0.4;
		const p = block([0.03, 0.004, 0.045], copper(), [0, 0, 0], 0.002);
		p.position.set(0, Math.sin(a) * 0.03, 0.06 + Math.cos(a) * 0.03);
		p.rotation.set(a + pi / 2, 0, (r() - 0.5) * 0.6);
		return p;
	});
	const puffs = Array.from({ length: 7 }, (_, i) => {
		const t = i / 6;
		const pr = 0.025 + t * 0.05;
		return mesh(ball(pr, 10), steam(), [
			(r() - 0.5) * 0.06 + t * 0.06,
			t * 0.22 + (r() - 0.5) * 0.03,
			0.08 + t * 0.12
		]);
	});
	const soot = mesh(new PlaneGeometry(0.6, 0.5), decal(scorch(seed)), [0, 0.06, 0.003], 0, false);
	soot.receiveShadow = true;
	return group([
		soot,
		bar(0.022, len / 2 - 0.05, copper(), [-len / 4 - 0.025, 0, 0.06], 'x', 12),
		bar(0.022, len / 2 - 0.05, copper(), [len / 4 + 0.025, 0, 0.06], 'x', 12),
		...[-1, 1].map((s) => bar(0.03, 0.02, brass(), [s * (len / 2 - 0.05), 0, 0.06], 'x', 12)),
		...[-1, 1].map((s) =>
			block([0.03, 0.1, 0.06], iron(), [s * (len / 2 - 0.12), -0.08, 0.03], 0.006)
		),
		group(petals, [-0.035, 0, 0]),
		group(
			petals.map((p) => p.clone()),
			[0.035, 0, 0],
			pi
		),
		...puffs
	]);
};

// ---------------------------------------------------------------------------------------------
// Engine room
// ---------------------------------------------------------------------------------------------

/** The aether engine: an iron plinth, copper coils, a glowing aether orb in a brass armillary cage, flywheels each side. */
export const aetherEngine = (): Object3D => {
	const cy = 0.44;
	const fly = (s: number): Object3D =>
		group([
			group([wheel(0.15, 6, iron(), brass())], [s * 0.38, 0.3, 0], pi / 2),
			block([0.06, 0.15, 0.1], iron(), [s * 0.38, 0, 0], 0.01),
			bar(0.016, 0.38, steel(), [s * 0.2, 0.3, 0], 'x', 8)
		]);
	return group([
		mesh(
			lathe(
				'aeplinth',
				[
					[0, 0],
					[0.26, 0],
					[0.26, 0.08],
					[0.22, 0.12],
					[0.12, 0.14],
					[0, 0.14]
				],
				8
			),
			iron()
		),
		ring(0.24, 0.012, brass(), [0, 0.08, 0], 8),
		...[0.17, 0.2, 0.23].map((y) => ring(0.13, 0.016, copper(), [0, y, 0], 20)),
		mesh(ball(0.15, 20), aether(), [0, cy, 0]),
		vring(0.19, 0.008, brass(), [0, cy, 0], 32),
		group([vring(0.19, 0.008, brass(), [0, 0, 0], 32)], [0, cy, 0], pi / 2),
		ring(0.19, 0.008, brass(), [0, cy, 0], 32),
		...[0.62, 0.65, 0.68].map((y) => ring(0.07, 0.012, copper(), [0, y, 0], 16)),
		mesh(
			lathe('aecrown', [
				[0, 0],
				[0.09, 0],
				[0.05, 0.04],
				[0.012, 0.06],
				[0.012, 0.2],
				[0, 0.2]
			]),
			brass(),
			[0, 0.6, 0]
		),
		mesh(ball(0.025, 10), brass(), [0, 0.82, 0]),
		fly(-1),
		fly(1)
	]);
};

/** A zigzag arc from a to b: short glowing strokes, jittered (seeded). */
const arc = (a: V3, b: V3, seed: number): Object3D[] => {
	const r = rng(seed);
	const n = 7;
	const pts: V3[] = Array.from({ length: n + 1 }, (_, i) => {
		const t = i / n;
		const j = i === 0 || i === n ? 0 : 0.035;
		return [
			a[0] + (b[0] - a[0]) * t + (r() - 0.5) * j,
			a[1] + (b[1] - a[1]) * t + (r() - 0.5) * j,
			a[2] + (b[2] - a[2]) * t + (r() - 0.5) * j
		];
	});
	return pts
		.slice(1)
		.map((p, i) => mesh(limb(pts[i], p, 0.004, 0.004, 4), arcGlow(), [0, 0, 0], 0, false));
};

/** A Tesla coil on a walnut base: a banded copper column, a brass toroid, arcs jumping to a discharge ball. */
export const teslaCoil = (seed: number): Object3D => {
	const top: V3 = [0, 0.66, 0];
	const ballAt: V3 = [-0.24, 0.42, 0.06];
	return group([
		block([0.28, 0.08, 0.28], wood(TIMBER.walnut), [0, 0, 0], 0.012),
		block([0.3, 0.012, 0.3], brass(), [0, 0.08, 0], 0.004),
		mesh(rod(0.045, 0.5, 14), copper(), [0, 0.09, 0]),
		...Array.from({ length: 9 }, (_, i) =>
			ring(0.047, 0.004, oldBrass(), [0, 0.13 + i * 0.05, 0], 14)
		),
		ring(0.085, 0.032, brass(), [0, 0.63, 0], 22),
		mesh(ball(0.03, 10), brass(), top),
		// the discharge post and ball
		mesh(rod(0.01, 0.4, 8), iron(), [ballAt[0], 0, ballAt[2]]),
		mesh(ball(0.035, 12), brass(), ballAt),
		...arc([-0.03, 0.66, 0.01], [ballAt[0] + 0.03, ballAt[1] + 0.02, ballAt[2]], seed),
		...arc([0.05, 0.66, 0.05], [0.22, 0.8, 0.12], seed + 1),
		...arc([0.0, 0.69, -0.04], [0.05, 0.92, -0.12], seed + 2),
		// ambient: an occasional live arc from the toroid to the discharge ball
		point(
			'arc',
			{
				label: 'Tesla coil',
				to: [ballAt[0] + 0.03, ballAt[1] - top[1] + 0.02, ballAt[2]],
				color: '#d8c0ff',
				gap: [2.5, 7],
				length: 0.35
			},
			top
		)
	]);
};

/** An upright riveted copper boiler with a domed top, brass bands, a sight glass, a firebox and (when `cracked`) its gauge in the red. */
export const boiler = (seed: number, cracked: boolean): Object3D =>
	group([
		mesh(
			lathe(
				'aeboilv',
				[
					[0, 0],
					[0.2, 0],
					[0.2, 0.6],
					[0.17, 0.68],
					[0.1, 0.73],
					[0, 0.74]
				],
				22
			),
			copper()
		),
		...[0.06, 0.3, 0.58].flatMap((y) => [
			ring(0.203, 0.012, brass(), [0, y, 0], 24),
			...Array.from({ length: 14 }, (_, i) => {
				const a = (i / 14) * TAU;
				return mesh(ball(0.008, 4), oldBrass(), [
					Math.cos(a) * 0.205,
					y + 0.03,
					Math.sin(a) * 0.205
				]);
			})
		]),
		block([0.14, 0.1, 0.03], embers(), [0, 0.08, 0.18], 0.006),
		...[0, 1, 2].map((i) => bar(0.005, 0.14, iron(), [0, 0.1 + i * 0.03, 0.2], 'x', 6)),
		block([0.025, 0.2, 0.02], glow('#bfeee0', '#4ab8a0', 0.8), [-0.1, 0.32, 0.19], 0.006),
		group([gauge(0.065, seed, cracked, true)], [0.05, 0.46, 0.2]),
		bar(0.024, 0.3, copper(), [0, 0.86, -0.08], 'y', 10),
		strut([0, 1.0, -0.08], [0, 1.0, -0.25], 0.024, copper(), 10),
		group([valveWheel(0.06)], [0.2, 0.5, 0], pi / 2),
		// ambient: the relief valve hisses a puff of steam now and then
		point(
			'steam',
			{
				label: 'Steam valve',
				burst: [5, 12],
				count: 14,
				life: 1.4,
				rise: 0.22,
				spread: 0.015,
				size: [0.025, 0.09],
				opacity: 0.55,
				wind: [0.12, 0, 0]
			},
			[0.26, 0.52, 0]
		)
	]);

/** An oak workbench: an iron vice, a hammer, spanners and an oil can, a tool board behind. */
export const workbench = (len: number): Object3D => {
	const m = wood(TIMBER.oak, undefined, 0.6);
	return group([
		block([len, 0.04, 0.32], m, [0, 0.34, 0], 0.008),
		...[-1, 1].map((s) => block([0.05, 0.34, 0.28], m, [s * (len / 2 - 0.05), 0, 0], 0.008)),
		block([len - 0.1, 0.03, 0.26], m, [0, 0.1, 0], 0.006),
		block([0.1, 0.06, 0.08], iron(), [len / 2 - 0.1, 0.38, 0.13], 0.008),
		block([0.1, 0.04, 0.03], iron(), [len / 2 - 0.1, 0.38, 0.19], 0.006),
		bar(0.005, 0.12, steel(), [len / 2 - 0.1, 0.4, 0.22], 'x', 6),
		// a hammer and two spanners laid on the top
		strut([-0.2, 0.39, 0.05], [-0.05, 0.39, 0.08], 0.008, wood('#6a4020')),
		block([0.02, 0.02, 0.07], iron(), [-0.05, 0.38, 0.08], 0.004),
		strut([0.0, 0.385, -0.05], [0.14, 0.385, -0.02], 0.007, steel()),
		ring(0.016, 0.005, steel(), [0.15, 0.385, -0.02], 12),
		mesh(
			lathe('aeoilcan', [
				[0, 0],
				[0.04, 0],
				[0.04, 0.04],
				[0.012, 0.06],
				[0.006, 0.12],
				[0, 0.12]
			]),
			brass(),
			[-0.28, 0.38, -0.08]
		),
		block([len, 0.3, 0.02], wood(TIMBER.oak, undefined, 0.4), [0, 0.38, -0.15], 0.006),
		...[-0.25, -0.1, 0.1, 0.25].map((x, i) =>
			strut(
				[x, 0.62, -0.13],
				[x + (i % 2 ? 0.03 : -0.02), 0.48, -0.13],
				0.007,
				i % 2 ? steel() : brass()
			)
		)
	]);
};

/** A brass telescope on a walnut tripod, raised toward the sky. */
export const telescope = (): Object3D => {
	const apex: V3 = [0, 0.48, 0];
	const dir: V3 = [0.0, 0.55, 0.83];
	const at = (t: number): V3 => [
		apex[0] + dir[0] * t,
		apex[1] + 0.03 + dir[1] * t,
		apex[2] + dir[2] * t
	];
	return group([
		...[0, 1, 2].map((i) => {
			const a = (i / 3) * TAU + pi / 6;
			return strut(apex, [Math.cos(a) * 0.2, 0, Math.sin(a) * 0.2], 0.01, wood(TIMBER.walnut));
		}),
		mesh(ball(0.025, 8), brass(), apex),
		mesh(limb(at(-0.2), at(0.0), 0.022, 0.026, 12), brass()),
		mesh(limb(at(0.0), at(0.18), 0.03, 0.034, 12), brass()),
		mesh(limb(at(0.18), at(0.24), 0.04, 0.04, 12), oldBrass()),
		mesh(limb(at(-0.26), at(-0.2), 0.012, 0.014, 8), leather('#1a120c'))
	]);
};

/** A smashed vacuum tube: its socket lying on its side, a bent filament and glass shards scattered (seeded). */
export const smashedTube = (seed: number): Object3D => {
	const r = rng(seed);
	const glassM = ceramic('#f6dca8');
	return group([
		lay(
			group([
				mesh(rod(0.022, 0.03, 10), iron()),
				mesh(
					lathe('aetubestub', [
						[0, 0],
						[0.02, 0],
						[0.021, 0.02],
						[0.016, 0.035],
						[0.01, 0.028],
						[0, 0.03]
					]),
					glassM,
					[0, 0.03, 0]
				),
				strut([0, 0.03, 0], [0.008, 0.07, 0.004], 0.0025, steel())
			]),
			pi / 2,
			0.2,
			0.4
		),
		...Array.from({ length: 11 }, (_, i) => {
			const a = r() * TAU;
			const d = 0.04 + r() * 0.12;
			const s = 0.008 + r() * 0.016;
			const o = mesh(
				plate(
					`aeshard${i % 3}`,
					[
						[0, 0],
						[1, 0.15],
						[0.35, 0.9]
					],
					0.08
				),
				glassM,
				[Math.cos(a) * d, 0.002, Math.sin(a) * d],
				0,
				false
			);
			o.rotation.set(-pi / 2 + (r() - 0.5) * 0.4, 0, r() * TAU);
			o.scale.set(s * 2, s * 2, 0.04);
			return o;
		})
	]);
};

// ---------------------------------------------------------------------------------------------
// The table round the house
// ---------------------------------------------------------------------------------------------

/** A brass spyglass lying on the velvet, and a pair of dividers. */
export const deskThings = (): Object3D[] => [
	group(
		[
			strut([0, 0.03, 0], [0.5, 0.03, 0], 0.03, brass(), 14),
			strut([0.5, 0.03, 0], [0.78, 0.03, 0], 0.025, brass(), 14),
			strut([-0.05, 0.03, 0], [0, 0.03, 0], 0.036, leather('#3a1a10'), 14),
			strut([0.78, 0.03, 0], [0.86, 0.03, 0], 0.016, oldBrass(), 10)
		],
		[3.6, -0.3, -1.6],
		0.5
	),
	group(
		[
			strut([0, 0.008, 0], [0.32, 0.008, -0.12], 0.007, steel()),
			strut([0, 0.008, 0], [0.33, 0.008, 0.06], 0.007, steel()),
			mesh(ball(0.016, 8), brass(), [0, 0.012, 0])
		],
		[-3.7, -0.3, 1.4],
		-0.7
	)
];
