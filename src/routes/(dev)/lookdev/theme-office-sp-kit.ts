/**
 * SPIKE-002 round 5 (throwaway): the office theme's kit, "Victorian steampunk infused with modern
 * tech": the palette (walnut, oak, mahogany, bottle-green leather, oxblood, brass, cast iron) and
 * the pieces every room shares: the modern tech (LCD monitors on brass arms, laptops, keyboards,
 * desk phones, smartphones, headphones), banker's lamps, Edison bulbs, captain's chairs on cast-iron
 * swivel bases, bentwood chairs, plants in brass jardinières, papers and mugs; and the story props.
 * Same kit and conventions as `victorian.ts`: origin at the floor point under the piece, front
 * toward +z; wall pieces have their back on z = 0.
 *
 * Ambient-ready (ambient.ts): each LCD's picture is its own tagged `screen` surface
 * (`office:<name>`); Edison bulbs carry a `glow` point anchor; status LEDs a `lamps` anchor.
 *
 * Prototype versus theme dressing (PBI-059): the story prototypes (`spill`, `lay`, `jitter`) come
 * from story.ts; coffee over documents, a toppled chair, a jammed shredder, a broken award, a
 * smashed mug and a spilt glass are this theme's dressing of them.
 */
import {
	type Group,
	LatheGeometry,
	type Material,
	type Object3D,
	TorusGeometry,
	Vector2
} from 'three';
import { anchor } from './ambient.ts';
import { limb } from './dolls.ts';
import {
	ball,
	block,
	brass,
	ceramic,
	disc,
	gilt,
	glow,
	group,
	lathe,
	leaf,
	leafMat,
	leather,
	mesh,
	painted,
	puffy,
	rbox,
	rod,
	wood
} from './kit.ts';
import { lay, spill } from './story.ts';
import { oldBrass, screenOf, steel, tag, tech } from './theme-office-sp-tex.ts';
import { rng } from './textures.ts';

type V3 = [number, number, number];
const TAU = Math.PI * 2;
const PI = Math.PI;

/** The theme's woods, leathers, metals and accents. */
export const OFFICE = {
	oak: '#b5814a',
	walnut: '#4a2a17',
	walnut2: '#5e3820',
	mahogany: '#5a1f14',
	mahogany2: '#6e2a1a',
	green: '#2c4a34',
	oxblood: '#5e1a16',
	cognac: '#8a4520',
	iron: '#1e2622',
	cream: '#efe4c8',
	ochre: '#b8842e',
	teal: '#2a6a6a',
	rose: '#c98a86',
	claret: '#6a1a2a',
	navy: '#24324e',
	paper: '#f4f1e8',
	coral: '#d0644a',
	mustard: '#d0a03a',
	red: '#b8352a',
	amber: '#ffa23a'
};

/** Sticky-note colours (the modern office survives). */
export const STICKY = ['#f4e27a', '#f4a6b4', '#9fd0e8', '#b8e0a0', '#f7b267'];

/** Cast iron painted a deep green-black (columns, chair bases, window frames). */
export const ironM = (): Material => painted(OFFICE.iron, undefined, 0.45);
/** French-polished walnut. */
export const walnut = (): Material => wood(OFFICE.walnut);
/** Figured walnut for drawer fronts and doors. */
export const walnut2 = (): Material => wood(OFFICE.walnut2, undefined, 1.3);
/** Golden oak. */
export const oak = (): Material => wood(OFFICE.oak, undefined, 0.7);
/** Flame mahogany (the board room). */
export const mahogany = (): Material => wood(OFFICE.mahogany);
/** Copier paper. */
export const paperM = (): Material => painted(OFFICE.paper, undefined, 0.85);

/** Scales a piece uniformly. */
export const sized = <T extends Object3D>(o: T, s: number): T => {
	o.scale.setScalar(s);
	return o;
};

/** Scales an object per axis. */
export const scaled = <T extends Object3D>(o: T, x: number, y: number, z: number): T => {
	o.scale.set(x, y, z);
	return o;
};

/** A rod between two points, for frames, arcs, pipes and lamp arms. */
export const strut = (a: V3, b: V3, r: number, m: Material, segs = 8): Object3D =>
	mesh(limb(a, b, r, r, segs), m);

/** A tube through points (pipes, cables, frames): rods between them, a ball at every joint. */
export const tube = (pts: V3[], r: number, m: Material, segs = 8): Object3D[] => [
	...pts.slice(1).map((p, i) => strut(pts[i], p, r, m, segs)),
	...pts.slice(1, -1).map((p) => mesh(ball(r, 6), m, p, 0, false))
];

/** Places a piece at a local point with a y turn (for building groups). */
export const at3 = <T extends Object3D>(o: T, p: V3, rotY = 0): T => {
	o.position.set(...p);
	o.rotation.y = rotY;
	return o;
};

/** No shadow from this subtree (tiny props: their shadows cost more than they show). */
export const noShadow = <T extends Object3D>(o: T): T => {
	o.traverse((c) => (c.castShadow = false));
	return o;
};

// ---------------------------------------------------------------------------------------------
// Modern tech
// ---------------------------------------------------------------------------------------------

/** What the ambient layer draws over each kind of desk picture (subtle, changing content). */
const SCREEN_MODE = ['flicker', 'terminal', 'flicker', 'chart'];

/**
 * A thin LCD panel `w` × `h` (bottom centre at the origin, screen toward +z): a black bezel and
 * its own lit picture (`kind`, `seed`), tagged `screen` as `office:<name>`.
 */
export const lcd = (w: number, h: number, kind: number, seed: number, name: string): Group =>
	group([
		block([w, h, 0.01], tech(), [0, 0, 0], 0.003),
		mesh(
			rbox(w - 0.012, h - 0.012, 0.002, 0.0008),
			tag(screenOf(kind, seed), 'screen', name, {
				label: 'Screens',
				mode: SCREEN_MODE[kind % 4],
				rate: 0.3
			}),
			[0, h / 2, 0.0055],
			0,
			false
		)
	]);

/**
 * A flat LCD monitor on a brass articulated arm clamped to the back edge of a desk: a clamp and
 * pillar, an arm link with knuckles, a black tilt head. The screen's centre sits about 0.12 up and
 * 0.075 forward of the clamp; `kind`, `seed` and `name` go to its picture.
 */
export const armMonitor = (kind: number, seed: number, name: string, w = 0.24): Group => {
	const b = brass();
	const j1: V3 = [0, 0.1, 0];
	const j2: V3 = [0, 0.115, 0.06];
	return group([
		block([0.035, 0.03, 0.04], oldBrass(), [0, -0.012, -0.004], 0.005),
		mesh(rod(0.008, 0.1), b, [0, 0.01, 0]),
		strut(j1, j2, 0.006, b),
		mesh(ball(0.011, 8), oldBrass(), j1, 0, false),
		mesh(ball(0.01, 8), oldBrass(), j2, 0, false),
		at3(lcd(w, w * 0.6, kind, seed, name), [0, 0.045, 0.075]),
		block([0.04, 0.04, 0.012], tech(), [0, 0.095, 0.066], 0.004)
	]);
};

/** An open laptop, lid leaning back by `lean`, screen toward +z, its own lit picture. */
export const laptop = (lean: number, kind: number, seed: number, name: string): Group =>
	group([
		block([0.2, 0.01, 0.14], steel(), [0, 0, 0], 0.004),
		block([0.17, 0.002, 0.07], tech(), [0, 0.01, 0.012], 0.001),
		group(
			[
				block([0.2, 0.135, 0.008], steel(), [0, 0, 0], 0.004),
				mesh(
					rbox(0.184, 0.118, 0.002, 0.001),
					tag(screenOf(kind, seed), 'screen', name, {
						label: 'Screens',
						mode: SCREEN_MODE[kind % 4],
						rate: 0.3
					}),
					[0, 0.068, 0.0045],
					0,
					false
				)
			],
			[0, 0.008, -0.066]
		).rotateX(-lean)
	]);

/** A slim black keyboard and a mouse. */
export const keyboard = (): Group =>
	noShadow(
		group([
			block([0.15, 0.007, 0.05], tech(), [0, 0, 0], 0.003),
			block([0.138, 0.002, 0.04], painted('#3a3c40', undefined, 0.5), [0, 0.007, 0], 0.001),
			scaled(mesh(ball(0.012, 8), tech(), [0.11, 0.004, 0.01]), 0.8, 0.45, 1.2)
		])
	);

/** A desk phone: a black base with a small grey display and a handset on its cradle. */
export const deskPhone = (): Group =>
	noShadow(
		group([
			block([0.07, 0.02, 0.08], tech(), [0, 0, 0], 0.006),
			block([0.04, 0.002, 0.018], painted('#9aa8a6', undefined, 0.3), [0.01, 0.02, -0.01], 0.001),
			block([0.022, 0.016, 0.08], tech(), [-0.028, 0.02, 0], 0.007)
		])
	);

/** A smartphone lying flat: black glass on an aluminium edge. */
export const smartphone = (): Group =>
	noShadow(
		group([
			block([0.034, 0.004, 0.07], steel(), [0, 0, 0], 0.003),
			block([0.032, 0.001, 0.067], tech(), [0, 0.004, 0], 0.0005)
		])
	);

/** Over-ear headphones lying flat on a desk (modern black). */
export const headphones = (): Group =>
	noShadow(
		group([
			mesh(new TorusGeometry(0.034, 0.004, 6, 16, PI), tech(), [0, 0.012, 0]).rotateX(-PI / 2),
			...[-1, 1].map((s) => mesh(rod(0.018, 0.014, 12), tech(), [s * 0.034, 0, 0]))
		])
	);

// ---------------------------------------------------------------------------------------------
// Victorian desk things and lamps
// ---------------------------------------------------------------------------------------------

/** An enamel mug with a handle. */
export const mug = (color: string): Group =>
	noShadow(
		group([
			mesh(
				lathe(
					'ofmug',
					[
						[0, 0],
						[0.02, 0],
						[0.022, 0.048],
						[0.019, 0.048],
						[0.017, 0.006],
						[0, 0.006]
					],
					12
				),
				ceramic(color)
			),
			mesh(
				lathe(
					'ofmughandle',
					Array.from({ length: 7 }, (_, i): [number, number] => [
						0.012 + Math.cos((i / 6) * TAU) * 0.0035,
						Math.sin((i / 6) * TAU) * 0.0035
					]),
					10
				),
				ceramic(color),
				[0.024, 0.026, 0]
			).rotateX(PI / 2)
		])
	);

/** A few sheets of paper, fanned (seeded). */
export const papers = (seed: number, n = 3): Group => {
	const r = rng(seed);
	return group(
		Array.from({ length: n }, (_, i) =>
			mesh(
				rbox(0.075, 0.002, 0.1, 0.001),
				paperM(),
				[(r() - 0.5) * 0.04, 0.001 + i * 0.0015, (r() - 0.5) * 0.04],
				(r() - 0.5) * 0.6,
				false
			)
		)
	);
};

/** A half-cylinder shell (radius `r`, length `l` along y before turning), open on one side. */
const halfShade = (r: number, l: number): LatheGeometry =>
	new LatheGeometry(
		[
			[0, -l / 2],
			[r, -l / 2],
			[r, l / 2],
			[0, l / 2]
		].map(([x, y]) => new Vector2(x, y)),
		12,
		PI / 2,
		PI
	);

/**
 * A banker's lamp: a brass foot and stem, a green cased-glass half-cylinder shade (along x) with
 * its warm underside lit, a pull chain.
 */
export const bankersLamp = (): Group => {
	const b = brass();
	return group([
		mesh(
			lathe(
				'ofbankfoot',
				[
					[0, 0],
					[0.05, 0],
					[0.05, 0.008],
					[0.02, 0.018],
					[0, 0.018]
				],
				16
			),
			b
		),
		mesh(rod(0.005, 0.12), b, [0, 0.015, -0.01]),
		strut([0, 0.13, -0.01], [0, 0.14, 0.012], 0.005, b),
		mesh(halfShade(0.034, 0.12), painted('#1f6a3a', undefined, 0.12), [0, 0.148, 0.02]).rotateZ(
			PI / 2
		),
		mesh(
			rbox(0.11, 0.003, 0.05, 0.001),
			glow('#fff2d0', '#ffd890', 1.6),
			[0, 0.146, 0.02],
			0,
			false
		),
		...[0, 1, 2].map((i) => mesh(ball(0.0025, 4), b, [0.03, 0.13 - i * 0.006, 0.02], 0, false))
	]);
};

/**
 * An Edison bulb in a brass lampholder, hanging from its socket (origin at the socket's top): a
 * pale glass globe glowing amber; a soft `glow` anchor breathes on it.
 */
export const edisonBulb = (s = 1): Group =>
	sized(
		group([
			mesh(rod(0.009, 0.024, 10), oldBrass(), [0, -0.024, 0], 0, false),
			mesh(
				lathe(
					'ofedison',
					[
						[0, 0],
						[0.012, -0.004],
						[0.018, -0.02],
						[0.017, -0.035],
						[0.01, -0.046],
						[0, -0.048]
					],
					12
				),
				glow('#fff0c8', '#ffb050', 2.2),
				[0, -0.024, 0],
				0,
				false
			),
			anchor(
				'glow',
				{
					label: 'Edison bulbs',
					radius: 0.045,
					color: '#ffb060',
					strength: 0.45,
					mode: 'breathe',
					speed: 0.35,
					wall: true,
					nudge: 0.03
				},
				[0, -0.05, 0]
			)
		]),
		s
	);

/** A swivel captain's chair: a bentwood back and arms, a buttoned leather seat, a cast-iron four-star base on castors; front +z. */
export const captainChair = (leatherC: string, timber = OFFICE.oak): Group => {
	const t = wood(timber, undefined, 0.8);
	const l = leather(leatherC);
	const ir = ironM();
	return group([
		...Array.from({ length: 4 }, (_, i) => {
			const a = (i / 4) * TAU + PI / 4;
			return block(
				[0.02, 0.018, 0.14],
				ir,
				[Math.sin(a) * 0.065, 0.016, Math.cos(a) * 0.065],
				0.006,
				a
			);
		}),
		...Array.from({ length: 4 }, (_, i) => {
			const a = (i / 4) * TAU + PI / 4;
			return mesh(
				ball(0.013, 6),
				oldBrass(),
				[Math.sin(a) * 0.13, 0.013, Math.cos(a) * 0.13],
				0,
				false
			);
		}),
		mesh(rod(0.016, 0.18), ir, [0, 0.03, 0]),
		mesh(rod(0.06, 0.02, 12), oldBrass(), [0, 0.19, 0], 0, false),
		block([0.27, 0.03, 0.25], t, [0, 0.205, 0], 0.012),
		mesh(puffy(0.25, 0.04, 0.23, 0.02, 0.4), l, [0, 0.235, 0.01]),
		// the bentwood back: a curved crest rail on spindles, sweeping into the arms
		mesh(new TorusGeometry(0.13, 0.016, 6, 16, PI), t, [0, 0.37, 0.0]).rotateX(PI / 2),
		...[-0.8, -0.4, 0, 0.4, 0.8].map((k) => {
			const a = PI / 2 + k;
			return strut(
				[Math.cos(a) * 0.12, 0.235, -Math.sin(a) * 0.12],
				[Math.cos(a) * 0.13, 0.37, -Math.sin(a) * 0.13],
				0.007,
				t,
				6
			);
		}),
		...[-1, 1].map((s) => strut([s * 0.13, 0.235, 0.09], [s * 0.13, 0.37, 0.0], 0.009, t, 6))
	]);
};

/** A Thonet bentwood café chair: a hoop back, a round cane seat, splayed legs; front +z. */
export const bentwood = (seat = '#c9a46a'): Group => {
	const t = wood('#3a1e10', undefined, 0.9);
	return group([
		...[-1, 1].flatMap((sx) =>
			[-1, 1].map((sz) => strut([sx * 0.1, 0, sz * 0.1], [sx * 0.08, 0.23, sz * 0.08], 0.009, t, 6))
		),
		mesh(new TorusGeometry(0.085, 0.006, 4, 18), t, [0, 0.11, 0], 0, false).rotateX(PI / 2),
		mesh(rod(0.12, 0.02, 18), t, [0, 0.23, 0]),
		mesh(rod(0.105, 0.003, 18), painted(seat, undefined, 0.8), [0, 0.25, 0], 0, false),
		...[-1, 1].map((s) => strut([s * 0.08, 0.24, -0.09], [s * 0.085, 0.48, -0.11], 0.008, t, 6)),
		mesh(new TorusGeometry(0.085, 0.008, 5, 16, PI), t, [0, 0.47, -0.11], 0, false),
		mesh(new TorusGeometry(0.06, 0.006, 5, 14, PI), t, [0, 0.36, -0.105], 0, false)
	]);
};

/** A fern in a brass jardinière on three ball feet, `s` its size. */
export const fernPot = (seed: number, s = 1): Group => {
	const r = rng(seed);
	const greens = ['#3d6e3a', '#4c7f42', '#2f5f34', '#5a8a48'];
	return sized(
		group([
			...[0, 1, 2].map((i) => {
				const a = (i / 3) * TAU;
				return mesh(
					ball(0.016, 6),
					oldBrass(),
					[Math.cos(a) * 0.07, 0.012, Math.sin(a) * 0.07],
					0,
					false
				);
			}),
			mesh(
				lathe(
					'ofjardin',
					[
						[0, 0.01],
						[0.07, 0.01],
						[0.1, 0.06],
						[0.11, 0.15],
						[0.12, 0.17],
						[0.1, 0.17],
						[0, 0.15]
					],
					16
				),
				brass()
			),
			...Array.from({ length: 13 }, (_, i) => {
				const lf = mesh(
					leaf(0.2 + r() * 0.08, 0.05, 0.55),
					leafMat(greens[i % 4]),
					[0, 0.16, 0],
					(i / 13) * TAU + r() * 0.4,
					i % 3 === 0
				);
				lf.rotateZ(0.5 + r() * 0.5);
				return lf;
			})
		]),
		s
	);
};

/** A small aspidistra in a brass pot, for a desk. */
export const deskPlant = (seed: number): Group => {
	const r = rng(seed);
	return noShadow(
		group([
			mesh(
				lathe(
					'ofdeskpot',
					[
						[0, 0],
						[0.022, 0],
						[0.028, 0.04],
						[0, 0.04]
					],
					10
				),
				brass()
			),
			...Array.from({ length: 6 }, (_, i) => {
				const lf = mesh(
					leaf(0.05 + r() * 0.02, 0.014, 0.3),
					leafMat('#3f7a44'),
					[0, 0.04, 0],
					i * 2.4
				);
				lf.rotateZ(0.7 + r() * 0.3);
				return lf;
			})
		])
	);
};

/** A gilt pocket watch lying open, its chain curled. */
export const pocketWatch = (): Group =>
	noShadow(
		group([
			mesh(rod(0.016, 0.006, 16), gilt()),
			sized(
				mesh(disc(16), painted('#f4ecd6', undefined, 0.3), [0, 0.0062, 0], 0, false).rotateX(
					-PI / 2
				),
				0.013
			),
			mesh(new TorusGeometry(0.02, 0.0015, 4, 14, PI * 1.4), gilt(), [0.02, 0.001, 0.01]).rotateX(
				-PI / 2
			)
		])
	);

/** A brass desk automaton: a little riveted robot with a dome head, green eyes and a key in its back. */
export const automaton = (): Group => {
	const b = brass();
	return noShadow(
		group([
			...[-1, 1].map((s) => block([0.01, 0.02, 0.012], oldBrass(), [s * 0.008, 0, 0], 0.002)),
			block([0.034, 0.03, 0.022], b, [0, 0.02, 0], 0.004),
			mesh(ball(0.014, 8), b, [0, 0.062, 0]),
			...[-1, 1].map((s) =>
				mesh(ball(0.0035, 6), glow('#e8fff6', '#5affc8', 1.6), [s * 0.006, 0.064, 0.012], 0, false)
			),
			strut([0, 0.03, -0.012], [0, 0.03, -0.024], 0.002, oldBrass()),
			block([0.016, 0.01, 0.002], oldBrass(), [0, 0.025, -0.025], 0.001)
		])
	);
};

/** A brass pen cup with a fountain pen, a pencil and two biros. */
export const penCup = (seed: number): Group => {
	const r = rng(seed);
	return noShadow(
		group([
			mesh(rod(0.017, 0.05, 12), oldBrass()),
			...['#1a1a1c', '#b8352a', '#d9b25a', '#2a4ea0'].map((c, i) => {
				const a = (i / 4) * TAU + r();
				return mesh(rod(0.003, 0.075, 6), painted(c, undefined, 0.3), [
					Math.cos(a) * 0.008,
					0.01,
					Math.sin(a) * 0.008
				]).rotateX((r() - 0.5) * 0.4);
			})
		])
	);
};

/** A small standing photo frame in gilt with a picture. */
export const photoFrame = (picture: Material): Group =>
	noShadow(
		group([
			block([0.05, 0.062, 0.008], gilt(), [0, 0, 0], 0.002),
			block([0.04, 0.05, 0.002], picture, [0, 0.006, 0.005], 0.0008)
		]).rotateX(-0.18)
	);

// ---------------------------------------------------------------------------------------------
// Story props
// ---------------------------------------------------------------------------------------------

/** A gilt trophy cup on a walnut plinth. */
export const trophy = (): Group =>
	group([
		block([0.07, 0.04, 0.07], walnut(), [0, 0, 0], 0.005),
		mesh(
			lathe(
				'oftrophy',
				[
					[0, 0],
					[0.022, 0],
					[0.008, 0.018],
					[0.006, 0.05],
					[0.03, 0.068],
					[0.04, 0.11],
					[0.036, 0.112],
					[0, 0.08]
				],
				14
			),
			gilt(),
			[0, 0.04, 0]
		)
	]);

/** The award knocked off its plinth: the cup on its side, the plinth turned over, gilt chips. */
export const brokenAward = (seed: number): Group => {
	const r = rng(seed);
	const t = trophy();
	const cup = t.children[1];
	t.remove(cup);
	return group([
		lay(group([cup]), 0.2, PI / 2 - 0.25, 0.9),
		at3(lay(block([0.07, 0.04, 0.07], walnut(), [0, 0, 0], 0.005), 0.3, 0.9), [0.12, 0, 0.06], 0.4),
		...Array.from({ length: 4 }, () =>
			mesh(
				rbox(0.012, 0.004, 0.009, 0.001),
				gilt(),
				[0.03 + r() * 0.12, 0.002, -0.04 + r() * 0.1],
				r() * TAU,
				false
			)
		)
	]);
};

/**
 * A jammed shredder in a walnut cabinet with brass corner posts and a modern black head: a letter
 * stuck half-fed in the slot, a red jam LED (a red `lamps` blink), strips spilt round it.
 */
export const jammedShredder = (seed: number): Group => {
	const r = rng(seed);
	return group([
		block([0.18, 0.22, 0.12], walnut(), [0, 0, 0], 0.008),
		...[-1, 1].flatMap((s) =>
			[-1, 1].map((t) => block([0.012, 0.22, 0.012], brass(), [s * 0.088, 0, t * 0.058], 0.003))
		),
		block([0.19, 0.05, 0.13], tech(), [0, 0.22, 0], 0.008),
		block([0.13, 0.07, 0.002], paperM(), [0, 0.265, 0.004], 0.001, 0).rotateX(-0.15),
		...Array.from({ length: 6 }, (_, i) =>
			mesh(rbox(0.006, 0.035, 0.002, 0.0005), paperM(), [-0.06 + i * 0.022, 0.255, 0.008], 0, false)
		),
		mesh(ball(0.007, 6), glow('#ff4030', '#ff2a1a', 2.4), [0.07, 0.25, 0.066], 0, false),
		anchor(
			'lamps',
			{
				label: 'Shredder',
				points: [[0, 0, 0]],
				colors: ['#ff3a24'],
				pattern: 'status',
				rate: 1.5,
				size: 0.02,
				duty: 0.5,
				nudge: 0.015
			},
			[0.07, 0.25, 0.07]
		),
		...Array.from({ length: 16 }, () =>
			mesh(
				rbox(0.006, 0.002, 0.08 + r() * 0.04, 0.0008),
				paperM(),
				[-0.12 + r() * 0.24, 0.001 + r() * 0.004, 0.08 + r() * 0.12],
				r() * TAU,
				false
			)
		)
	]);
};

/** A smashed enamel mug: two halves, a few shards, coffee pooled round them. */
export const smashedMug = (seed: number): Group => {
	const r = rng(seed);
	const china = ceramic(OFFICE.teal);
	const profile = [
		[0.02, 0],
		[0.022, 0.048],
		[0.019, 0.048],
		[0.017, 0.006],
		[0, 0.006]
	].map(([x, y]) => new Vector2(x, y));
	const half = (start: number, len: number): Object3D =>
		mesh(new LatheGeometry(profile, 10, start, len), china);
	return group([
		spill(0.08, seed, painted('#3a1e0e', undefined, 0.05), [0, 0.001, 0]),
		lay(group([half(0, PI * 1.1)]), 0.1, PI / 2, 0.4),
		at3(lay(group([half(PI * 1.2, PI * 0.7)]), PI / 2, 0.3, 1.8), [0.07, 0, -0.04]),
		...Array.from({ length: 5 }, () =>
			mesh(
				rbox(0.012, 0.003, 0.009, 0.001),
				china,
				[-0.05 + r() * 0.14, 0.002, -0.05 + r() * 0.1],
				r() * TAU,
				false
			)
		)
	]);
};

/** A tumbler knocked over on the table by an open laptop, water spread across the polish. */
export const spiltGlass = (seed: number): Group =>
	group([
		at3(laptop(0.35, 2, 303, 'laptop-spill'), [0, 0, 0], 0.35),
		lay(
			group([
				mesh(
					lathe(
						'oftumbler',
						[
							[0, 0],
							[0.022, 0],
							[0.026, 0.07],
							[0.023, 0.07],
							[0.019, 0.005],
							[0, 0.005]
						],
						14
					),
					ceramic('#cfe0e6')
				)
			]),
			0,
			PI / 2,
			-0.6
		).translateX(0.16),
		spill(0.07, seed, ceramic('#b8d2dc'), [0.2, 0.0015, 0.05])
	]);
