/**
 * SPIKE-002 round 5 (throwaway): the aether station's control-deck pieces, retro-futurist in the
 * Wolfenstein II manner but built with Victorian craft (green and ivory enamel, brass, walnut, bakelite):
 * the great round viewport with radial mullions onto deep space and a ringed planet, sloped
 * console desks set in a curved bank (gauges with needles, toggle banks, rows of indicator lamps,
 * a hooded scope), tall mainframe cabinets with tape reels and lamp matrices, the captain's chair
 * on a brass pedestal, a periscope and a compass-rose deck plate.
 * Conventions as in `theme-space-kit.ts`: origin at the floor point under a piece (wall pieces at
 * the wall face), front toward +z. Every light here is emissive. For the ambient layer
 * (`ambient.ts`) each lamp bank carries a `lamps` anchor, the starfields are tagged `stars`, the
 * scopes `screen` and the reels `spin`; the static lamp lenses are `hide` stand-ins.
 */
import {
	type BufferGeometry,
	LatheGeometry,
	type Material,
	MeshPhysicalMaterial,
	type Object3D,
	PlaneGeometry,
	Vector2
} from 'three';
import {
	arch,
	ball,
	block,
	brass,
	disc,
	group,
	iron,
	lathe,
	leather,
	mesh,
	painted,
	plate,
	puffy,
	rod,
	wood
} from './kit.ts';
import { anchor as point, tagged } from './ambient.ts';
import { rng, tiled } from './textures.ts';
import {
	gauge,
	holed,
	lit,
	memo,
	metalMap,
	oldBrass,
	once,
	steel,
	strut,
	TIMBER,
	vring
} from './theme-space-kit.ts';
import { engravedMap, buttoned } from './theme-space-tex.ts';
import {
	LAMP_COLORS,
	lampPalette,
	panelFace,
	planet,
	reelFace,
	scope,
	vista
} from './theme-space-panels.ts';
import { bar, ring } from './victorian.ts';

type V3 = [number, number, number];
const pi = Math.PI;
const TAU = pi * 2;

// ---------------------------------------------------------------------------------------------
// Materials
// ---------------------------------------------------------------------------------------------

/** Bottle-green enamel: console and cabinet bodies (ivory instrument faces sit on it). */
export const enamel = (): Material => painted('#2c4838', undefined, 0.36);
/** Black bakelite: knobs, switch tips, the scope hoods. */
const bakelite = (): Material => painted('#141210', undefined, 0.25);
/** An engraved instrument face in ivory enamel (seeded label strips and scales). */
const face = (seed: number): Material =>
	painted(
		'#ffffff',
		once(`face${seed % 4}`, () => panelFace('#e8dec6', '#5a4a30', seed % 4)),
		0.35
	);

/**
 * Indicator-lamp glass: glossy coloured lenses that glow, the colour picked by each lens's UVs
 * from a palette of `LAMP_COLORS` (one material per switch `label`, so each group's stand-in shows
 * again when its own label is switched off).
 */
export const lampGlass = (label = 'Console lamps'): Material =>
	memo(`lampglass:${label}`, () => {
		const pal = once('lamps', lampPalette);
		// a stand-in: hidden while the ambient lamps (same spots, same colours) run over it
		return tagged(
			new MeshPhysicalMaterial({
				color: '#ffffff',
				map: pal,
				emissive: '#ffffff',
				emissiveMap: pal,
				emissiveIntensity: 2.4,
				roughness: 0.25,
				clearcoat: 1
			}),
			'space:lamp-glass',
			'hide',
			{ for: 'lamps', label }
		);
	});

const domes = new Map<string, BufferGeometry>();
/** A lamp lens: a low dome facing +z whose UVs all point at one palette colour (`c`, an index into `LAMP_COLORS`). */
export const lens = (r: number, c: number): BufferGeometry => {
	const key = `${r},${c}`;
	const hit = domes.get(key);
	if (hit) return hit;
	const g = new LatheGeometry(
		[0, 0.35, 0.7, 0.92, 1].map(
			(t) => new Vector2(Math.cos(t * (pi / 2)) * r, Math.sin(t * (pi / 2)) * r * 0.7)
		),
		8
	);
	g.rotateX(pi / 2);
	const uv = g.attributes.uv;
	for (let i = 0; i < uv.count; i++) uv.setXY(i, (c + 0.5) / LAMP_COLORS.length, 0.5);
	domes.set(key, g);
	return g;
};

/** How a bank of lamps runs in the ambient layer (see `ambient-lamps.ts`). */
export type LampRun = {
	pattern: 'counter' | 'chaser' | 'random' | 'breathe' | 'twinkle' | 'status';
	rate: number;
};

/**
 * A bank of indicator lamps facing +z centred on `at`, on a dark bezel plate: `cols` × `rows`,
 * spaced `step`, colours drawn from `colours` (indices into `LAMP_COLORS`, seeded). The static
 * lenses carry the look; an ambient `lamps` anchor over them (same points, same colours) runs
 * them in the `run` pattern.
 */
export const lampGrid = (
	cols: number,
	rows: number,
	step: number,
	colours: number[],
	seed: number,
	run: LampRun,
	at: V3
): Object3D => {
	const r = rng(seed);
	const lr = step * 0.32;
	const spots = Array.from({ length: cols * rows }, (_, i): [V3, number] => [
		[((i % cols) - (cols - 1) / 2) * step, (Math.floor(i / cols) - (rows - 1) / 2) * step, 0.003],
		colours[Math.floor(r() * colours.length)]
	]);
	return group(
		[
			block(
				[cols * step + 0.012, rows * step + 0.012, 0.004],
				bakelite(),
				[0, -(rows * step + 0.012) / 2, 0],
				0.001
			),
			...spots.map(([p, c]) => mesh(lens(lr, c), lampGlass(), p, 0, false)),
			point(
				'lamps',
				{
					points: spots.map(([[x, y]]): V3 => [x, y, lr * 0.7]),
					colors: spots.map(([, c]) => LAMP_COLORS[c]),
					size: step * 0.55,
					label: 'Console lamps',
					off: 0.08,
					nudge: 0.006,
					...run
				},
				[0, 0, 0.003]
			)
		],
		at
	);
};

/** A row of `n` toggle switches facing +z on a brass strip, tips up or down (seeded). */
const toggles = (n: number, step: number, seed: number, at: V3): Object3D => {
	const r = rng(seed);
	return group(
		[
			block([n * step + 0.01, 0.022, 0.004], brass(), [0, -0.011, 0], 0.001),
			...Array.from({ length: n }, (_, i) => {
				const x = (i - (n - 1) / 2) * step;
				const up = r() < 0.5 ? 1 : -1;
				const tip: V3 = [x, up * 0.016, 0.022];
				return group([
					mesh(ball(0.0055, 6), steel(), [x, 0, 0.004], 0, false),
					mesh(ball(0.0045, 6), bakelite(), tip, 0, false),
					strutLite([x, 0, 0.004], tip)
				]);
			})
		],
		at
	);
};

/** A thin steel lever from a to b (no shadow: too small to cast one). */
const strutLite = (a: V3, b: V3): Object3D => {
	const o = strut(a, b, 0.0022, steel(), 5);
	o.castShadow = false;
	return o;
};

/** A row of `n` bakelite knobs with brass skirts facing +z. */
const knobs = (n: number, step: number, r: number, at: V3): Object3D =>
	group(
		Array.from({ length: n }, (_, i) => {
			const k = mesh(
				lathe(`aeknob${r}`, [
					[0, 0],
					[r * 1.3, 0],
					[r * 1.25, r * 0.25],
					[r, r * 0.35],
					[r * 0.9, r * 1.1],
					[0, r * 1.2]
				]),
				bakelite(),
				[(i - (n - 1) / 2) * step, 0, 0],
				0,
				false
			);
			k.rotation.x = pi / 2;
			return group([
				k,
				vring(r * 1.3, r * 0.12, brass(), [(i - (n - 1) / 2) * step, 0, 0.002], 12)
			]);
		}),
		at
	);

/** A small green phosphor scope facing +z: a black hood, a brass bezel, a glowing screen (a `scope` anchor). */
const scopeScreen = (r: number, seed: number, name: string): Object3D => {
	const screen = mesh(
		disc(20),
		tagged(
			lit(
				once(`scope${seed % 3}`, () => scope(seed % 3)),
				1.6
			),
			`space:${name}`,
			'screen',
			{
				label: 'Scopes',
				mode: 'scope',
				ink: '#7dffa0',
				bg: '#031208',
				rate: 0.5
			}
		),
		[0, 0, 0.01],
		0,
		false
	);
	screen.scale.set(r, r, 1);
	return group([
		mesh(holed(r + 0.022, r, 0.03, false), bakelite(), [0, 0, 0.012]),
		vring(r + 0.01, 0.005, brass(), [0, 0, 0.028], 20),
		screen
	]);
};

// ---------------------------------------------------------------------------------------------
// The viewport
// ---------------------------------------------------------------------------------------------

/**
 * The great viewport filling a square wall hole `s` (hang it with `out: -0.05`, `y` at the sill):
 * deep space set just behind the hull with a ringed planet in front of it (both `stars`
 * anchors), a lined round tube, riveted iron plates on both faces, and a heavy brass bezel with
 * eight radial mullions and an inner ring, Nautilus fashion. An iron cowling hides the starfield
 * from outside.
 */
export const viewport = (s: number, plateM: Material, name: string, seed: number): Object3D => {
	const r = s * 0.46;
	const c = s / 2;
	const tube = mesh(
		lathe(
			`aevptube${r}`,
			[
				[r, -0.06],
				[r, 0.06]
			],
			40
		),
		oldBrass(),
		[0, c, 0],
		0,
		false
	);
	tube.rotation.x = pi / 2;
	const stars = mesh(
		new PlaneGeometry(s + 0.32, s + 0.32),
		tagged(
			lit(
				tiled(
					once('vista', () => vista(seed)),
					1,
					1
				),
				2.6
			),
			`space:${name}`,
			'stars',
			{
				// half see-through, so the painted nebula and the planet still show under the drifting stars
				label: 'Viewport stars',
				bg: '#08102a',
				density: 0.6,
				opacity: 0.7,
				shoot: [6, 16]
			}
		),
		[0, c, -0.078],
		0,
		false
	);
	const world = mesh(
		new PlaneGeometry(0.62, 0.62),
		new MeshPhysicalMaterial({
			color: '#000000',
			map: once('planet', () => planet(seed + 1)),
			emissive: '#ffffff',
			emissiveMap: once('planet', () => planet(seed + 1)),
			emissiveIntensity: 2.2,
			alphaTest: 0.5,
			roughness: 1
		}),
		[s * 0.08, c - s * 0.12, -0.064],
		0,
		false
	);
	world.rotation.z = -0.15;
	const mullions = Array.from({ length: 8 }, (_, i) => {
		const a = (i / 8) * TAU + pi / 8;
		const [x0, y0, x1, y1] = [
			Math.cos(a) * 0.1,
			Math.sin(a) * 0.1,
			Math.cos(a) * r,
			Math.sin(a) * r
		];
		return strut([x0, c + y0, 0.07], [x1, c + y1, 0.07], 0.011, brass(), 6);
	});
	return group([
		stars,
		world,
		block([s + 0.36, s + 0.36, 0.006], iron(), [0, c - (s + 0.36) / 2, -0.086], 0.002),
		tube,
		mesh(holed(s + 0.06, r, 0.02, true), plateM, [0, c, 0.06]),
		mesh(holed(s + 0.06, r, 0.02, true), plateM, [0, c, -0.06]),
		mesh(holed(r + 0.07, r - 0.01, 0.05, false), brass(), [0, c, 0.085]),
		vring(r * 0.55, 0.012, brass(), [0, c, 0.07], 32),
		vring(0.1, 0.016, brass(), [0, c, 0.07], 16),
		...mullions,
		...Array.from({ length: 20 }, (_, i) => {
			const a = (i / 20) * TAU;
			return mesh(
				ball(0.014, 6),
				oldBrass(),
				[Math.cos(a) * (r + 0.045), c + Math.sin(a) * (r + 0.045), 0.112],
				0,
				false
			);
		}),
		// hinge lugs and the storm-shutter dogs
		...[-1, 1].map((k) =>
			block([0.05, 0.08, 0.05], brass(), [-(r + 0.09), c + k * r * 0.5 - 0.04, 0.07], 0.008)
		),
		...[0.25, 0.75, 1.25, 1.75].map((t) =>
			block(
				[0.04, 0.025, 0.04],
				iron(),
				[Math.cos(t * pi) * (r + 0.11), c + Math.sin(t * pi) * (r + 0.11) - 0.012, 0.075],
				0.006
			)
		)
	]);
};

// ---------------------------------------------------------------------------------------------
// Consoles
// ---------------------------------------------------------------------------------------------

/** The console's side profile (z, y): a cabinet, the sloped desk rising to a hooded back panel. */
const DESK = { d: 0.3, front: 0.27, back: 0.36, hood: 0.58, slopeZ: -0.05 };

/**
 * One sloped console desk `w` wide (front toward +z): a bottle-green enamel body on a walnut plinth,
 * the sloped face with two gauges, a toggle bank and a lamp row, and an upright hood carrying a
 * scope or a lamp matrix under a walnut cap with a brass rail. `kind` varies the layout.
 */
export const consoleDesk = (w: number, seed: number, name: string, kind: 0 | 1 | 2): Object3D => {
	const { d, front, back, hood, slopeZ } = DESK;
	const zf = d / 2;
	const zb = -d / 2;
	const body = mesh(
		plate(
			'aedesk',
			[
				[zb, 0],
				[zf, 0],
				[zf, front],
				[slopeZ, back],
				[slopeZ, hood],
				[zb, hood]
			],
			w
		),
		enamel()
	);
	body.rotation.y = -pi / 2;
	// the sloped face: local x across, y up the slope, z out of the face
	const run = zf - slopeZ;
	const rise = back - front;
	const L = Math.hypot(run, rise);
	const a = Math.atan2(rise, run);
	const slope = group([
		mesh(new PlaneGeometry(w - 0.04, L - 0.02), face(seed), [0, L / 2, 0.005], 0, false),
		group([gauge(0.034, seed, false, true)], [-w / 2 + 0.07, L * 0.58, 0.004]),
		group([gauge(0.028, seed + 1, false, true)], [w / 2 - 0.065, L * 0.6, 0.004]),
		lampGrid(kind === 2 ? 6 : 5, 1, 0.026, [0, 1, 2], seed + 2, { pattern: 'chaser', rate: 3 }, [
			0,
			L * 0.86,
			0.006
		]),
		toggles(kind === 1 ? 5 : 7, 0.026, seed + 3, [0, L * 0.3, 0.006]),
		knobs(2, 0.05, 0.012, [-w / 2 + 0.09, L * 0.16, 0.006])
	]);
	// lifted off the body by its bevel (plates grow 0.006 past their outline)
	slope.position.set(0, front + 0.007 * Math.cos(a), zf + 0.007 * Math.sin(a));
	slope.rotation.x = a - pi / 2;
	const hoodH = hood - back;
	const hoodFace =
		kind === 0
			? [
					group(
						[scopeScreen(0.06, seed, `${name}-scope`)],
						[-w * 0.18, back + hoodH / 2 + 0.005, slopeZ + 0.007]
					),
					lampGrid(3, 4, 0.028, [1, 2, 3, 4], seed + 4, { pattern: 'random', rate: 1.5 }, [
						w * 0.2,
						back + hoodH / 2 + 0.01,
						slopeZ + 0.011
					])
				]
			: kind === 1
				? [
						lampGrid(10, 4, 0.03, [0, 1, 2, 4], seed + 5, { pattern: 'counter', rate: 2 }, [
							0,
							back + hoodH / 2 + 0.01,
							slopeZ + 0.011
						])
					]
				: [
						...[-1, 0, 1].map((k) =>
							group(
								[gauge(0.04, seed + 6 + k, false, true)],
								[k * w * 0.3, back + hoodH / 2 + 0.01, slopeZ + 0.009]
							)
						),
						lampGrid(9, 1, 0.026, [2, 3], seed + 9, { pattern: 'breathe', rate: 0.4 }, [
							0,
							back + 0.03,
							slopeZ + 0.011
						])
					];
	return group([
		block([w - 0.02, 0.04, d - 0.04], wood(TIMBER.walnut), [0, 0, 0], 0.006),
		body,
		slope,
		...hoodFace,
		// walnut cap and brass rail along the hood; brass edging along the desk's front edge
		block(
			[w + 0.01, 0.025, slopeZ - zb + 0.04],
			wood(TIMBER.walnut, undefined, 1.2),
			[0, hood, (zb + slopeZ) / 2],
			0.008
		),
		bar(0.006, w, brass(), [0, hood + 0.04, (zb + slopeZ) / 2], 'x', 6),
		...[-1, 1].map((k) =>
			strutLite(
				[k * (w / 2 - 0.02), hood + 0.025, (zb + slopeZ) / 2],
				[k * (w / 2 - 0.02), hood + 0.04, (zb + slopeZ) / 2]
			)
		),
		bar(0.007, w, brass(), [0, front, zf], 'x', 6),
		block([w - 0.06, 0.09, 0.004], face(seed + 1), [0, 0.07, zf + 0.007], 0.001),
		mesh(
			new PlaneGeometry(w - 0.05, hoodH - 0.03),
			face(seed + 2),
			[0, back + hoodH / 2, slopeZ + 0.007],
			0,
			false
		)
	]);
};

/**
 * A curved bank of `n` console desks on an arc of radius `R` round the origin (the captain's
 * chair), spanning `arc` radians centred on -z, every desk facing the centre; brass posts between.
 */
export const consoleBank = (
	n: number,
	R: number,
	arc: number,
	seed: number,
	name: string
): Object3D => {
	const step = arc / n;
	const w = 2 * (R - DESK.d / 2) * Math.sin(step / 2) - 0.005;
	const kinds: (0 | 1 | 2)[] = [1, 0, 2, 0, 1, 2, 0];
	return group(
		Array.from({ length: n }, (_, i) => {
			const a = -arc / 2 + step * (i + 0.5);
			const desk = consoleDesk(w, seed + i * 11, `${name}-${i + 1}`, kinds[i % kinds.length]);
			return group([desk], [Math.sin(a) * R, 0, -Math.cos(a) * R], -a);
		})
	);
};

// ---------------------------------------------------------------------------------------------
// Mainframes
// ---------------------------------------------------------------------------------------------

/**
 * A tall mainframe cabinet (front +z), `h` high: walnut-framed green enamel, two tape reels
 * behind glass (a `tape` anchor; the reel map is centred, so a later effect turns it by
 * `map.rotation`), a lamp matrix (a `blink` anchor), knobs, toggles and a punched-tape slot, a
 * louvred kick plate and a brass crest.
 */
export const mainframe = (seed: number, name: string, h = 0.86): Object3D => {
	const [w, d] = [0.36, 0.22];
	const zf = d / 2;
	const reelTex = tiled(
		once(`reel${seed % 3}`, () => reelFace(seed % 3)),
		1,
		1
	);
	reelTex.center.set(0.5, 0.5);
	reelTex.rotation = rng(seed)() * TAU;
	const reelM = tagged(painted('#ffffff', reelTex, 0.3), `space:${name}-reels`, 'spin', {
		label: 'Tape reels',
		rate: 1.5,
		step: 0.6,
		center: [0.5, 0.5]
	});
	const reel = (x: number): Object3D => {
		const o = mesh(disc(24), reelM, [x, h * 0.74, zf + 0.004], 0, false);
		o.scale.set(0.072, 0.072, 1);
		return o;
	};
	return group([
		block([w, h, d], enamel(), [0, 0, 0], 0.012),
		block([w - 0.05, h * 0.42, 0.004], face(seed), [0, h * 0.1, zf], 0.002),
		// walnut stiles and the kick plate with louvres
		...[-1, 1].map((k) =>
			block([0.025, h + 0.01, d + 0.012], wood(TIMBER.walnut), [k * (w / 2 - 0.006), 0, 0], 0.006)
		),
		block([w - 0.03, 0.07, 0.006], iron(), [0, 0.01, zf], 0.002),
		...[0, 1, 2].map((i) =>
			bar(0.003, w - 0.07, steel('#8a8e90'), [0, 0.027 + i * 0.017, zf + 0.004], 'x', 4)
		),
		// the reels behind a glazed, brass-framed window
		block(
			[w - 0.04, h * 0.25, 0.004],
			painted('#101418', undefined, 0.1),
			[0, h * 0.615, zf],
			0.002
		),
		reel(-0.08),
		reel(0.08),
		block([0.04, 0.05, 0.012], steel(), [0, h * 0.68, zf + 0.006], 0.004),
		mesh(ball(0.008, 6), steel(), [0, h * 0.64, zf + 0.012], 0, false),
		...[-1, 1].map((k) =>
			bar(0.005, h * 0.25, brass(), [k * (w / 2 - 0.02), h * 0.74, zf + 0.006], 'y', 6)
		),
		...[0.615, 0.865].map((t) => bar(0.005, w - 0.04, brass(), [0, h * t, zf + 0.006], 'x', 6)),
		// the lamp matrix, controls and the punched-tape reader
		lampGrid(6, 4, 0.034, [0, 1, 2, 3, 4], seed + 1, { pattern: 'random', rate: 2.5 }, [
			0,
			h * 0.47,
			zf + 0.002
		]),
		block([w - 0.04, 0.003, 0.004], brass(), [0, h * 0.375, zf], 0.001),
		knobs(3, 0.07, 0.014, [0, h * 0.32, zf]),
		toggles(6, 0.03, seed + 2, [0, h * 0.24, zf]),
		block([0.2, 0.014, 0.02], bakelite(), [0, h * 0.15, zf], 0.004),
		block(
			[0.14, 0.004, 0.03],
			painted('#e8dcb0', undefined, 0.8),
			[0, h * 0.15 + 0.007, zf + 0.02],
			0.001
		),
		// the crest: a walnut cornice, a brass pediment and a little gauge
		block([w + 0.03, 0.03, d + 0.03], wood(TIMBER.walnut, undefined, 1.2), [0, h, 0], 0.008),
		mesh(
			plate(
				'aemfped',
				[
					[-0.12, 0],
					[0.12, 0],
					[0.06, 0.06],
					[-0.06, 0.06]
				],
				0.02
			),
			brass(),
			[0, h + 0.03, zf - 0.01]
		),
		group([gauge(0.022, seed + 3, false, true)], [0, h + 0.058, zf]),
		...[-1, 1].map((k) =>
			mesh(ball(0.014, 8), brass(), [k * (w / 2 - 0.01), h + 0.045, 0], 0, false)
		)
	]);
};

// ---------------------------------------------------------------------------------------------
// Captain's chair, periscope, deck plate
// ---------------------------------------------------------------------------------------------

/** The captain's chair (front +z): an oxblood buttoned-leather wingback on a brass pedestal, control heads on the arms. */
export const captainChair = (): Object3D => {
	const hide = leather(
		'#ffffff',
		once('chairhide', () => buttoned('#6a1a14'))
	);
	const plain = leather('#5e1712');
	return group([
		mesh(
			lathe(
				'aepedestal',
				[
					[0, 0],
					[0.17, 0],
					[0.16, 0.02],
					[0.07, 0.05],
					[0.04, 0.09],
					[0.035, 0.18],
					[0.06, 0.2],
					[0, 0.2]
				],
				20
			),
			brass()
		),
		ring(0.17, 0.008, oldBrass(), [0, 0.01, 0], 24),
		mesh(puffy(0.32, 0.07, 0.28, 0.03, 0.4), plain, [0, 0.22, 0.02]),
		block([0.34, 0.03, 0.3], wood(TIMBER.walnut), [0, 0.19, 0.02], 0.01),
		// the tall buttoned back and its wings
		mesh(arch(0.3, 0.42, 0.06), plain, [0, 0.24, -0.13]),
		mesh(puffy(0.22, 0.26, 0.04, 0.02, 0.3), hide, [0, 0.42, -0.09]),
		...[-1, 1].map((k) => {
			const wing = mesh(puffy(0.06, 0.26, 0.12, 0.02, 0.2), plain, [k * 0.16, 0.47, -0.07]);
			wing.rotation.y = k * 0.35;
			return wing;
		}),
		mesh(arch(0.33, 0.44, 0.02), brass(), [0, 0.24, -0.165]),
		// arms: walnut rests ending in brass control heads, a lever on one and a lamp row on the other
		...[-1, 1].map((k) =>
			block([0.05, 0.03, 0.26], wood(TIMBER.walnut, undefined, 1.2), [k * 0.18, 0.31, 0.03], 0.01)
		),
		...[-1, 1].map((k) => block([0.06, 0.03, 0.07], brass(), [k * 0.18, 0.34, 0.13], 0.008)),
		strut([-0.18, 0.37, 0.13], [-0.18, 0.43, 0.16], 0.005, steel()),
		mesh(ball(0.013, 8), painted('#a01810', undefined, 0.2), [-0.18, 0.44, 0.165]),
		group(
			[lampGrid(3, 1, 0.018, [0, 1, 2], 5, { pattern: 'status', rate: 0.6 }, [0, 0, 0])],
			[0.18, 0.372, 0.13],
			0
		).rotateX(-pi / 2),
		...[-1, 1].map((k) => block([0.03, 0.12, 0.03], brass(), [k * 0.18, 0.19, 0.12], 0.006))
	]);
};

/** A periscope (front +z): a brass column on a riveted ring plate, an eyepiece housing with two folding handles, collars up to a cap. */
export const periscope = (): Object3D =>
	group([
		mesh(rod(0.14, 0.02, 20), iron()),
		...Array.from({ length: 10 }, (_, i) => {
			const a = (i / 10) * TAU;
			return mesh(
				ball(0.008, 6),
				oldBrass(),
				[Math.cos(a) * 0.12, 0.02, Math.sin(a) * 0.12],
				0,
				false
			);
		}),
		mesh(rod(0.035, 1.05, 14), brass(), [0, 0.02, 0]),
		...[0.3, 0.85, 1.0].map((y) => ring(0.038, 0.01, oldBrass(), [0, y, 0], 14)),
		block([0.14, 0.14, 0.12], iron(), [0, 0.52, 0.02], 0.02),
		block([0.1, 0.05, 0.06], bakelite(), [0, 0.58, 0.1], 0.015),
		...[-1, 1].map((k) => strut([k * 0.07, 0.56, 0.03], [k * 0.15, 0.56, 0.05], 0.009, steel())),
		...[-1, 1].map((k) =>
			mesh(rod(0.014, 0.07, 10), bakelite(), [k * 0.16, 0.525, 0.05], 0, false)
		),
		mesh(ball(0.05, 12), brass(), [0, 1.07, 0])
	]);

/** A brass compass-rose deck plate let into the floor under the captain's chair. */
export const deckRose = (r: number): Object3D => {
	const top = mesh(
		disc(40),
		metalMap(
			tiled(
				once('engraved', () => engravedMap(91)),
				1,
				1
			),
			0.85,
			0.36
		),
		[0, 0.004, 0],
		0,
		false
	);
	top.scale.set(r, r, 1);
	top.rotation.x = -pi / 2;
	return group([
		mesh(rod(r + 0.03, 0.003, 40), brass(), [0, 0, 0], 0, false),
		top,
		ring(r + 0.02, 0.008, brass(), [0, 0.004, 0], 40)
	]);
};
