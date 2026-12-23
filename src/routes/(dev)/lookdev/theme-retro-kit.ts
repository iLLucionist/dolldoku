/**
 * SPIKE-002 round 5 (throwaway): the 1980s mainframe office's furniture and equipment, as a
 * hand-made model of a tidy, windowless early-80s corporate floor: beige terminals with green or
 * amber CRTs, desk phones with coiled cords, fabric-panelled cubicle partitions, typist chairs on
 * five-star bases, steel filing cabinets, a photocopier; tall mainframe cabinets with reel-to-reel
 * tape drives and lamp panels, a line printer with fan-fold green-bar paper, an operator console;
 * a vending machine, a percolator, a laminate table with moulded chairs; a wood-veneer desk, a
 * leather executive chair, a credenza. Same conventions as `victorian.ts`: origin at the floor
 * point under the piece, front toward +z; wall pieces have their back on z = 0.
 *
 * Ambient (ambient.ts): every CRT is a tagged `screen`, every tape reel a tagged `spin`, every lamp
 * panel carries a `lamps` anchor over its (dimly printed) lamps, the percolator a `steam` anchor.
 * Tiny props don't cast shadows.
 */
import {
	BufferAttribute,
	BufferGeometry,
	CatmullRomCurve3,
	type Group,
	type Material,
	type Object3D,
	TorusGeometry,
	TubeGeometry,
	Vector3
} from 'three';
import { anchor } from './ambient.ts';
import { limb } from './dolls.ts';
import { plant } from './furniture.ts';
import {
	ball,
	block,
	ceramic,
	disc,
	fabric,
	glass,
	glow,
	group,
	lathe,
	leather,
	mesh,
	painted,
	puffy,
	rbox,
	rod,
	slab
} from './kit.ts';
import { rng, tiled } from './textures.ts';
import {
	chrome,
	crtArt,
	greenBar,
	lampField,
	laminateGrain,
	lit,
	mapped,
	plastic,
	reelArt,
	RETRO,
	tag,
	vendingArt,
	veneer,
	weave
} from './theme-retro-tex.ts';

export type V3 = [number, number, number];
const TAU = Math.PI * 2;
const PI = Math.PI;
/** Indicator colours for the animated lamp fields: red, amber, green, white. */
const LAMPS = ['#ff4a2a', '#ffb02a', '#6aff7a', '#fff4d8'];

const geos = new Map<string, BufferGeometry>();
/** Memoizes one of this theme's own geometries (cords, ribbons) under a key. */
const geo = <G extends BufferGeometry>(key: string, make: () => G): G =>
	(geos.get(key) as G) ?? (geos.set(key, make()).get(key) as G);

/** Places an object at a point with a y turn. */
export const at3 = (o: Object3D, p: V3, rotY = 0): Object3D => {
	o.position.set(...p);
	o.rotation.y = rotY;
	return o;
};

/** A rod between two points (frames, legs, struts). */
export const strut = (a: V3, b: V3, r: number, m: Material, cast = true): Object3D =>
	mesh(limb(a, b, r, r, 8), m, [0, 0, 0], 0, cast);

/** A non-shadow-casting mesh (tiny props). */
export const small = (g: BufferGeometry, m: Material, p: V3 = [0, 0, 0], rotY = 0): Object3D =>
	mesh(g, m, p, rotY, false);

/**
 * A flat ribbon (tape, paper) through points `[x, y, z]`, `w` wide, its width across the path in
 * the xz plane; `twist` turns it on edge (0 lies flat). Memoized under `key`.
 */
export const ribbon = (key: string, pts: V3[], w: number, twist = 0): BufferGeometry =>
	geo(`rib${key}`, () => {
		const pos: number[] = [];
		const uv: number[] = [];
		const idx: number[] = [];
		let len = 0;
		pts.forEach((p, i) => {
			const a = pts[Math.max(0, i - 1)];
			const b = pts[Math.min(pts.length - 1, i + 1)];
			const t = new Vector3(b[0] - a[0], 0, b[2] - a[2]);
			// a path running straight up or down: take the side across x
			if (t.lengthSq() < 1e-8) t.set(0, 0, 1);
			t.normalize();
			const side = new Vector3(-t.z, 0, t.x).multiplyScalar((w / 2) * Math.cos(twist));
			const up = (w / 2) * Math.sin(twist);
			if (i > 0)
				len += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1], p[2] - pts[i - 1][2]);
			pos.push(p[0] - side.x, p[1] - up, p[2] - side.z, p[0] + side.x, p[1] + up, p[2] + side.z);
			uv.push(0, len / w, 1, len / w);
			if (i > 0) {
				const k = (i - 1) * 2;
				idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
			}
		});
		const g = new BufferGeometry();
		g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
		g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2));
		g.setIndex(idx);
		g.computeVertexNormals();
		return g;
	});

// ---------------------------------------------------------------------------------------------
// Finishes
// ---------------------------------------------------------------------------------------------

/** Beige computer plastic. */
export const beige = (): Material => plastic(RETRO.beige, 0.45);
/** Putty-grey plastic (keyboards, trims). */
export const putty = (): Material => plastic(RETRO.putty, 0.5);
/** Dark charcoal plastic (keys, bezels, bases). */
export const dark = (): Material => plastic('#34312e', 0.5);
/** Baked-enamel steel (filing cabinets, mainframe cabinets). */
export const enamel = (color = '#a7a9a4'): Material => plastic(color, 0.5);
/** Oak-grain laminate (desk tops). */
export const laminate = (): Material => mapped(laminateGrain('#c9a070', '#7a5432', 61), 0.4);
/** Walnut veneer (the manager's furniture). */
export const walnutVeneer = (): Material => mapped(veneer('#6a4428', '#2a160a', 3, 71), 0.35);
/** Paper. */
export const paperM = (): Material => painted('#f2eedf', undefined, 0.85);
/** Brass fittings. */
export const brassy = (): Material => painted('#c9a24a', undefined, 0.3);

// ---------------------------------------------------------------------------------------------
// Desk things
// ---------------------------------------------------------------------------------------------

/**
 * A beige terminal: a deep CRT housing, a recessed screen glowing in `ink` (a tagged `screen` of
 * its own, `name`), and a separate keyboard in front. `message` fixes one message on the screen
 * (it then only flickers).
 */
export const terminal = (ink: string, name: string, seed: number, message?: string[]): Group => {
	const shell = beige();
	const screen = tag(lit(crtArt(ink, seed, message), 1.3), name, 'screen', {
		label: 'Terminals',
		mode: message ? 'flicker' : 'terminal',
		ink,
		bg: '#060a06',
		rate: 0.6 + (seed % 5) * 0.15
	});
	return group([
		block([0.16, 0.145, 0.11], shell, [0, 0.012, 0], 0.012),
		block([0.12, 0.11, 0.09], shell, [0, 0.03, -0.085], 0.025),
		block([0.1, 0.012, 0.12], putty(), [0, 0, -0.02], 0.004),
		block([0.134, 0.104, 0.006], dark(), [0, 0.034, 0.054], 0.006),
		small(rbox(0.114, 0.084, 0.006, 0.008), screen, [0, 0.086, 0.057]),
		small(rbox(0.02, 0.006, 0.004, 0.001), putty(), [0.055, 0.022, 0.056]),
		// keyboard: putty plastic with a dark key field
		block([0.17, 0.016, 0.07], putty(), [0, 0, 0.12], 0.006),
		small(rbox(0.15, 0.006, 0.05, 0.002), dark(), [0, 0.018, 0.118])
	]);
};

/** The coiled cord of a desk phone: a helix from the handset end down to the body. */
const cord = (): BufferGeometry =>
	geo('phonecord', () => {
		const pts = Array.from({ length: 90 }, (_, i) => {
			const t = i / 89;
			const a = t * TAU * 12;
			const c = new Vector3(-0.05 - t * 0.02, 0.035 - Math.sin(t * PI) * 0.03, -0.015 + t * 0.03);
			return c.add(new Vector3(Math.cos(a) * 0.006, Math.sin(a) * 0.006, 0));
		});
		return new TubeGeometry(new CatmullRomCurve3(pts), 160, 0.0018, 4);
	});

/** A desk phone: a sloped body with a key pad, the handset across the top, a coiled cord. */
export const deskPhone = (color: string = RETRO.beige): Group =>
	group([
		block([0.075, 0.028, 0.085], plastic(color, 0.4), [0, 0, 0], 0.01),
		small(rbox(0.04, 0.004, 0.035, 0.002), dark(), [0, 0.029, 0.02]),
		small(rbox(0.095, 0.02, 0.024, 0.01), plastic(color, 0.4), [0, 0.04, -0.018]),
		small(cord(), dark())
	]);

/** Wire in/out trays: two stacked steel trays with paper in them. */
export const trays = (): Group =>
	group([
		...[0, 0.03].flatMap((y) => [
			small(rbox(0.09, 0.004, 0.12, 0.002), chrome(), [0, y + 0.002, 0]),
			small(rbox(0.08, 0.006, 0.11, 0.001), paperM(), [0, y + 0.008, 0])
		]),
		...[-1, 1].flatMap((s) => [
			small(rod(0.002, 0.03), chrome(), [s * 0.042, 0, 0.055]),
			small(rod(0.002, 0.03), chrome(), [s * 0.042, 0, -0.055])
		])
	]);

/** A rotary card file: a drum of index cards between two chrome knobs on a dark stand. */
export const rolodex = (): Group =>
	group([
		small(rbox(0.06, 0.012, 0.05, 0.004), dark(), [0, 0.006, 0]),
		small(rbox(0.05, 0.035, 0.035, 0.014), painted('#f4efe0', undefined, 0.8), [0, 0.04, 0]),
		...[-1, 1].map((s) => small(ball(0.009, 8), chrome(), [s * 0.03, 0.04, 0]))
	]);

/** A mug in a colour. */
export const mug = (color: string): Group =>
	group([
		small(
			lathe(
				'rtmug',
				[
					[0, 0],
					[0.018, 0],
					[0.019, 0.042],
					[0.016, 0.042],
					[0.015, 0.005],
					[0, 0.005]
				],
				10
			),
			ceramic(color)
		),
		small(rbox(0.006, 0.024, 0.016, 0.003), ceramic(color), [0.021, 0.022, 0])
	]);

/** A loose stack of paper. */
export const sheets = (seed: number, n = 3, m: Material = paperM()): Group => {
	const r = rng(seed);
	return group(
		Array.from({ length: n }, (_, i) =>
			small(
				rbox(0.075, 0.002, 0.1, 0.001),
				m,
				[(r() - 0.5) * 0.03, 0.001 + i * 0.0015, (r() - 0.5) * 0.03],
				(r() - 0.5) * 0.5
			)
		)
	);
};

/** A rubber plant in a beige pot. */
export const rubberPlant = (seed: number, scale = 0.85): Group => plant(seed, scale, '#d8cdb2');

// ---------------------------------------------------------------------------------------------
// Cubicles
// ---------------------------------------------------------------------------------------------

/** A cubicle partition panel `w` long, `h` high: woven fabric in `color` in a putty frame, on two feet. */
export const partition = (w: number, h: number, color: string, seed: number): Group => {
	const cloth = fabric('#ffffff', tiled(weave(color, seed), w / 0.25, h / 0.25));
	const frame = putty();
	return group([
		block([w - 0.02, h - 0.02, 0.03], cloth, [0, 0.01, 0], 0.006),
		block([w, 0.016, 0.036], frame, [0, h - 0.016, 0], 0.006),
		...[-1, 1].flatMap((s) => [
			block([0.016, h, 0.036], frame, [(s * (w - 0.016)) / 2, 0, 0], 0.005),
			block([0.03, 0.012, 0.12], dark(), [(s * (w - 0.08)) / 2, 0, 0], 0.004)
		])
	]);
};

/** A cubicle desk `w` × `d`: an oak-grain laminate top on putty side panels and a modesty panel, a drawer pedestal. */
export const desk = (w: number, d: number, h = 0.34): Group =>
	group([
		block([w, 0.025, d], laminate(), [0, h - 0.025, 0], 0.006),
		block([w - 0.04, h - 0.12, 0.016], putty(), [0, 0.1, -d / 2 + 0.03], 0.004),
		block([0.02, h - 0.025, d - 0.04], putty(), [-(w - 0.04) / 2, 0, 0], 0.004),
		block([0.13, h - 0.03, d - 0.06], enamel('#b7b2a2'), [w / 2 - 0.08, 0, 0], 0.006),
		...[0.08, 0.17, 0.25].map((y) =>
			small(rbox(0.05, 0.008, 0.006, 0.002), chrome(), [w / 2 - 0.08, y, d / 2 - 0.028])
		)
	]);

/** A typist's chair: fabric seat and small back on a chrome stem, a dark five-star base on castors. */
export const swivelChair = (color: string): Group => {
	const b = dark();
	const f = fabric(color);
	return group([
		...Array.from({ length: 5 }, (_, i) => {
			const a = (i / 5) * TAU;
			return block(
				[0.02, 0.016, 0.14],
				b,
				[Math.sin(a) * 0.065, 0.014, Math.cos(a) * 0.065],
				0.006,
				a
			);
		}),
		...Array.from({ length: 5 }, (_, i) => {
			const a = (i / 5) * TAU;
			return small(ball(0.013, 6), b, [Math.sin(a) * 0.13, 0.013, Math.cos(a) * 0.13]);
		}),
		mesh(rod(0.012, 0.2), chrome(), [0, 0.03, 0]),
		mesh(puffy(0.24, 0.045, 0.23, 0.03, 0.5), f, [0, 0.235, 0.01]),
		strut([0, 0.24, -0.06], [0, 0.3, -0.13], 0.01, chrome()),
		mesh(puffy(0.2, 0.15, 0.04, 0.04, 0.3), f, [0, 0.37, -0.135]).rotateX(-0.1)
	]);
};

/** A four-drawer steel filing cabinet `h` high with chrome pulls and label holders. */
export const filingCabinet = (color = '#9a9c96', h = 0.6): Group =>
	group([
		block([0.22, h, 0.28], enamel(color), [0, 0, 0], 0.008),
		...Array.from({ length: 4 }, (_, i) => {
			const y = h - (i + 0.5) * (h / 4);
			return group([
				small(rbox(0.2, h / 4 - 0.012, 0.006, 0.003), enamel(color), [0, y, 0.141]),
				small(rbox(0.07, 0.012, 0.012, 0.004), chrome(), [0, y - 0.02, 0.148]),
				small(rbox(0.04, 0.02, 0.004, 0.001), paperM(), [0, y + 0.02, 0.146])
			]);
		})
	]);

/** A floor-standing photocopier: a beige body, a darker lid, a paper tray and a green start lamp. */
export const copier = (): Group =>
	group([
		block([0.4, 0.3, 0.3], beige(), [0, 0, 0], 0.012),
		block([0.38, 0.03, 0.26], putty(), [0, 0.3, -0.01], 0.008),
		block([0.36, 0.02, 0.24], dark(), [0, 0.33, -0.01], 0.006),
		block([0.12, 0.012, 0.18], putty(), [0.26, 0.16, 0], 0.004),
		small(rbox(0.1, 0.004, 0.15, 0.001), paperM(), [0.26, 0.175, 0]),
		small(rbox(0.1, 0.02, 0.06, 0.004), dark(), [-0.12, 0.31, 0.12]),
		small(ball(0.008, 6), glow('#d8ffd8', '#3aff6a', 2), [-0.08, 0.322, 0.13]),
		block([0.34, 0.012, 0.01], dark(), [0, 0.1, 0.152], 0.003)
	]);

// ---------------------------------------------------------------------------------------------
// The computer room
// ---------------------------------------------------------------------------------------------

/** A tall cabinet carcass `w` × `h` × `d` in two-tone enamel: body, a coloured top band, a dark plinth. */
const cabinet = (w: number, h: number, d: number, band: string): Object3D[] => [
	block([w, h, d], enamel('#c9c6bb'), [0, 0, 0], 0.01),
	block([w + 0.004, 0.07, d + 0.004], enamel(band), [0, h - 0.08, 0], 0.008),
	block([w + 0.004, 0.04, d + 0.004], dark(), [0, 0, 0], 0.006)
];

/**
 * A reel-to-reel tape drive: a tall cabinet with a smoked window over two reels (each a tagged
 * `spin`, stepping like a real drive, `name`-a and -b), a read head between, a lamp row under.
 */
export const tapeDrive = (name: string, seed: number, band: string = RETRO.slate): Group => {
	const face = mapped(reelArt(), 0.4);
	const reels = (['a', 'b'] as const).map((k, i) => {
		const r = small(
			disc(24),
			tag(face, `${name}-${k}`, 'spin', {
				label: 'Tape drives',
				rate: (i ? -1 : 1) * (1.6 + (seed % 3) * 0.4),
				step: 0.5,
				center: [0.5, 0.5]
			}),
			[0, 0.62 - i * 0.2, 0.113]
		);
		r.scale.setScalar(0.075);
		return r;
	});
	return group([
		...cabinet(0.3, 0.82, 0.22, band),
		block([0.22, 0.46, 0.01], dark(), [0, 0.3, 0.106], 0.006),
		...reels,
		small(rbox(0.06, 0.03, 0.012, 0.004), chrome(), [0, 0.52, 0.114]),
		small(rbox(0.21, 0.44, 0.003, 0.004), glass('#5a6a76'), [0, 0.52, 0.12]),
		small(rbox(0.2, 0.03, 0.004, 0.002), lit(lampField(8, 1, 13 + seed), 1.0), [0, 0.22, 0.112]),
		anchor(
			'lamps',
			{
				label: 'Lamp panels',
				grid: [8, 1, 0.025, 0],
				colors: LAMPS,
				pattern: 'status',
				rate: 1.5,
				size: 0.012
			},
			[0, 0.22, 0.116]
		)
	]);
};

/** A mainframe processor cabinet: a big panel of indicator lamps (a `lamps` anchor counting) over a row of switches. */
export const lampCabinet = (seed: number, w = 0.34, band: string = RETRO.rust): Group => {
	const pw = w - 0.08;
	return group([
		...cabinet(w, 0.82, 0.24, band),
		block([w - 0.06, 0.34, 0.01], dark(), [0, 0.38, 0.116], 0.006),
		small(rbox(pw, 0.27, 0.004, 0.003), lit(lampField(10, 9, seed), 0.9), [0, 0.56, 0.122]),
		anchor(
			'lamps',
			{
				grid: [10, 9, pw / 10, 0.27 / 9],
				colors: LAMPS,
				label: 'Lamp panels',
				pattern: seed % 2 ? 'counter' : 'random',
				rate: 3 + (seed % 3),
				size: 0.012
			},
			[0, 0.56, 0.126]
		),
		...Array.from({ length: 8 }, (_, i) =>
			small(rbox(0.012, 0.03, 0.012, 0.003), enamel(i % 3 ? '#e8e2cc' : RETRO.rust), [
				-w / 2 + 0.05 + i * ((w - 0.1) / 7),
				0.4,
				0.124
			])
		)
	]);
};

/** A disk storage unit: a waist-high cabinet with a smoked lid over a disk pack and a status lamp row. */
export const diskUnit = (seed: number): Group =>
	group([
		...cabinet(0.3, 0.38, 0.28, RETRO.teal),
		small(rbox(0.22, 0.012, 0.2, 0.004), glass('#5a6a76'), [0, 0.386, 0]),
		small(rod(0.08, 0.05, 18), chrome(), [0, 0.33, 0]),
		small(rbox(0.1, 0.02, 0.004, 0.002), lit(lampField(4, 1, 7 + seed), 1.0), [0.06, 0.25, 0.142]),
		anchor(
			'lamps',
			{
				label: 'Lamp panels',
				grid: [4, 1, 0.025, 0],
				colors: LAMPS,
				pattern: 'random',
				rate: 2,
				size: 0.012
			},
			[0.06, 0.25, 0.146]
		)
	]);

/** A line printer: a wide beige cabinet, its fan-fold stack in front and the printed sheet rising out of the hood and curling back. */
export const linePrinter = (): Group => {
	const paper = mapped(greenBar(), 0.85);
	return group([
		block([0.5, 0.34, 0.28], beige(), [0, 0, 0], 0.012),
		block([0.5, 0.06, 0.3], putty(), [0, 0.34, -0.01], 0.012),
		block([0.48, 0.012, 0.01], dark(), [0, 0.3, 0.142], 0.003),
		small(rbox(0.1, 0.03, 0.01, 0.004), dark(), [0.16, 0.37, 0.14]),
		small(ball(0.008, 6), glow('#fff0c8', '#ffae3a', 2.2), [0.13, 0.385, 0.146]),
		block([0.38, 0.06, 0.2], paper, [0, 0, 0.26], 0.004),
		// the hook's anchor: a fold of paper fed out now and then (theme-retro-ambient.ts)
		anchor('lineprinter', { label: 'Line printer' }, [0, 0, 0]),
		mesh(
			ribbon(
				'printerfeed',
				[
					[0, 0.4, -0.02],
					[0, 0.47, -0.06],
					[0, 0.5, -0.12],
					[0, 0.46, -0.2],
					[0, 0.36, -0.24],
					[0, 0.2, -0.25]
				],
				0.36
			),
			mapped(greenBar(), 0.85, '#ffffff', true)
		)
	]);
};

/** The operator's console: an enamel desk with a sloped lamp-and-switch panel (a `lamps` anchor chasing). */
export const operatorConsole = (seed: number): Group => {
	const panel = group(
		[
			mesh(rbox(0.66, 0.16, 0.05, 0.008), enamel(RETRO.slate)),
			small(rbox(0.6, 0.1, 0.004, 0.003), lit(lampField(14, 4, seed), 0.9), [0, 0.01, 0.027]),
			anchor(
				'lamps',
				{
					grid: [14, 4, 0.6 / 14, 0.1 / 4],
					colors: LAMPS,
					label: 'Lamp panels',
					pattern: 'chaser',
					rate: 6,
					size: 0.011
				},
				[0, 0.01, 0.031]
			)
		],
		[0, 0.42, -0.12]
	);
	panel.rotation.x = -0.5;
	return group([
		block([0.7, 0.32, 0.36], enamel('#bfbcb1'), [0, 0, 0], 0.01),
		block([0.72, 0.02, 0.38], laminate(), [0, 0.32, 0], 0.006),
		panel,
		block([0.3, 0.012, 0.01], dark(), [0, 0.2, 0.182], 0.003)
	]);
};

// ---------------------------------------------------------------------------------------------
// The break room
// ---------------------------------------------------------------------------------------------

/** A snack vending machine: a brown-and-mustard body, a lit window, a selector panel and a coin slot. */
export const vendingMachine = (): Group =>
	group([
		// (the body stops 1 cm under the mustard top band: equal tops fought for the same pixels)
		block([0.4, 0.79, 0.3], plastic(RETRO.brown, 0.35), [0, 0, 0], 0.02),
		block([0.42, 0.12, 0.31], plastic(RETRO.mustard, 0.35), [0, 0.68, 0], 0.015),
		small(rbox(0.26, 0.52, 0.006, 0.002), lit(vendingArt(), 1.0), [-0.055, 0.38, 0.152]),
		block([0.28, 0.54, 0.008], dark(), [-0.055, 0.11, 0.148], 0.004),
		block([0.08, 0.2, 0.008], chrome(), [0.15, 0.36, 0.152], 0.004),
		...Array.from({ length: 8 }, (_, i) =>
			small(ball(0.006, 6), dark(), [
				0.135 + (i % 2) * 0.03,
				0.52 - Math.floor(i / 2) * 0.025,
				0.158
			])
		),
		small(rbox(0.36, 0.06, 0.004, 0.002), glow('#fff4d8', '#ffc870', 1.4), [0, 0.74, 0.157]),
		block([0.24, 0.06, 0.02], dark(), [-0.055, 0.05, 0.152], 0.006)
	]);

/** A kitchenette counter `len` long against a wall: veneer doors, a laminate top, a steel sink at `sink`. */
export const counter = (len: number, sink: number): Group => {
	const doors = Math.round(len / 0.22);
	const fronts = painted('#ffffff', tiled(veneer('#8a5a34', '#3a2210', 2, 33), doors / 2, 1), 0.45);
	return group([
		block([len, 0.3, 0.26], fronts, [0, 0.02, 0], 0.006),
		block([len, 0.02, 0.24], dark(), [0, 0, 0], 0.004),
		block([len + 0.02, 0.025, 0.28], plastic('#e6dcc0', 0.35), [0, 0.32, 0.005], 0.006),
		...Array.from({ length: doors }, (_, i) =>
			small(rbox(0.01, 0.05, 0.01, 0.003), chrome(), [
				-len / 2 + (i + 0.5) * (len / doors) + 0.07,
				0.26,
				0.135
			])
		),
		small(rbox(0.18, 0.004, 0.16, 0.02), chrome(), [sink, 0.346, 0.01]),
		strut([sink, 0.345, -0.1], [sink, 0.42, -0.1], 0.006, chrome(), false),
		strut([sink, 0.42, -0.1], [sink, 0.42, -0.04], 0.006, chrome(), false)
	]);
};

/** A drip percolator on its warming plate: a brown body, a glass carafe of coffee, a red power lamp, a wisp of steam. */
export const percolator = (): Group =>
	group([
		small(rbox(0.08, 0.012, 0.11, 0.004), dark(), [0, 0.006, 0]),
		small(rbox(0.08, 0.15, 0.04, 0.008), plastic(RETRO.brown, 0.35), [0, 0.075, -0.045]),
		small(rbox(0.08, 0.03, 0.11, 0.008), plastic(RETRO.brown, 0.35), [0, 0.135, 0]),
		small(
			lathe(
				'carafe',
				[
					[0, 0],
					[0.032, 0],
					[0.036, 0.04],
					[0.022, 0.075],
					[0.024, 0.085],
					[0, 0.085]
				],
				14
			),
			glass('#5a4636'),
			[0, 0.012, 0.015]
		),
		small(ball(0.006, 6), glow('#ffd0c0', '#ff3a1a', 2.2), [0.03, 0.07, -0.022]),
		anchor(
			'steam',
			{
				label: 'Percolator',
				count: 6,
				life: 2.4,
				rise: 0.12,
				spread: 0.012,
				size: [0.012, 0.04],
				opacity: 0.35
			},
			[0, 0.1, 0.03]
		)
	]);

/** A laminate café table on a chrome pedestal. */
export const cafeTable = (w: number, d: number): Group =>
	group([
		mesh(slab(w, d, 0.024, 0.04, 0.006), plastic('#e6dcc0', 0.3), [0, 0.3, 0]),
		mesh(rod(0.016, 0.3), chrome(), [0, 0, 0]),
		mesh(rod(0.1, 0.012, 16), chrome(), [0, 0, 0])
	]);

/** A one-piece moulded plastic chair on a chrome sled. */
export const mouldedChair = (color: string): Group => {
	const shell = plastic(color, 0.3);
	return group([
		mesh(puffy(0.2, 0.025, 0.19, 0.04, 0.2), shell, [0, 0.21, 0.01]),
		mesh(rbox(0.19, 0.17, 0.02, 0.05), shell, [0, 0.31, -0.09]).rotateX(-0.18),
		...[-1, 1].flatMap((s) => [
			strut([s * 0.08, 0.005, 0.09], [s * 0.08, 0.005, -0.09], 0.005, chrome()),
			strut([s * 0.08, 0.005, 0.07], [s * 0.07, 0.2, 0.05], 0.005, chrome()),
			strut([s * 0.08, 0.005, -0.07], [s * 0.07, 0.2, -0.05], 0.005, chrome())
		])
	]);
};

/** A small fridge with a freezer door and chrome bar handles. */
export const fridge = (): Group =>
	group([
		block([0.3, 0.6, 0.28], plastic('#e9dfc4', 0.3), [0, 0, 0], 0.02),
		small(rbox(0.3, 0.004, 0.282, 0.001), dark(), [0, 0.42, 0]),
		strut([0.12, 0.44, 0.15], [0.12, 0.54, 0.15], 0.006, chrome(), false),
		strut([0.12, 0.2, 0.15], [0.12, 0.38, 0.15], 0.006, chrome(), false)
	]);

// ---------------------------------------------------------------------------------------------
// The manager's office
// ---------------------------------------------------------------------------------------------

/** The manager's walnut-veneer desk: two pedestals, a leather blotter, a banker's lamp, a pen set and an amber terminal. */
export const managerDesk = (): Group => {
	const v = walnutVeneer();
	return group([
		block([0.76, 0.03, 0.4], v, [0, 0.33, 0], 0.008),
		...[-1, 1].flatMap((s) => [
			block([0.2, 0.33, 0.36], v, [s * 0.27, 0, 0], 0.008),
			...[0.08, 0.18, 0.27].map((y) =>
				small(rbox(0.05, 0.01, 0.008, 0.003), brassy(), [s * 0.27, y, -0.184])
			)
		]),
		block([0.36, 0.22, 0.012], v, [0, 0.1, 0.15], 0.004),
		small(rbox(0.34, 0.004, 0.22, 0.004), leather('#2f4a3a'), [0, 0.362, 0.02]),
		// a banker's lamp: a brass stem and a green glass shade glowing warm underneath
		small(rod(0.03, 0.01, 14), brassy(), [0.26, 0.36, -0.08]),
		small(rod(0.005, 0.1), brassy(), [0.26, 0.36, -0.08]),
		mesh(rbox(0.14, 0.03, 0.05, 0.02), glass('#1f6a3a'), [0.26, 0.47, -0.06], 0, false),
		small(rbox(0.12, 0.004, 0.03, 0.002), glow('#fff0d0', '#ffc070', 2.0), [0.26, 0.453, -0.06]),
		small(rbox(0.08, 0.016, 0.04, 0.006), painted('#2a1a10', undefined, 0.3), [-0.1, 0.368, 0.1]),
		strut([-0.11, 0.38, 0.1], [-0.125, 0.43, 0.09], 0.003, brassy(), false),
		at3(terminal(RETRO.amber, 'crt-manager', 77), [-0.24, 0.36, -0.06], 0.5)
	]);
};

/** A high-backed executive swivel chair in oxblood leather on a chrome five-star base. */
export const executiveChair = (): Group => {
	const hide = leather('#5a1e18');
	return group([
		...Array.from({ length: 5 }, (_, i) => {
			const a = (i / 5) * TAU;
			return block(
				[0.02, 0.018, 0.16],
				chrome(),
				[Math.sin(a) * 0.075, 0.014, Math.cos(a) * 0.075],
				0.006,
				a
			);
		}),
		mesh(rod(0.014, 0.2), chrome(), [0, 0.03, 0]),
		mesh(puffy(0.28, 0.06, 0.26, 0.04, 0.5), hide, [0, 0.24, 0.01]),
		mesh(puffy(0.26, 0.34, 0.06, 0.06, 0.25), hide, [0, 0.46, -0.14]).rotateX(-0.12),
		...[-1, 1].map((s) => mesh(puffy(0.04, 0.05, 0.2, 0.02, 0.3), hide, [s * 0.15, 0.32, 0]))
	]);
};

/** A visitor's chair: a chrome cantilever frame, a tweed seat and back. */
export const visitorChair = (color: string): Group => {
	const f = fabric(color);
	return group([
		strut([-0.09, 0.005, 0.1], [0.09, 0.005, 0.1], 0.006, chrome()),
		...[-1, 1].flatMap((s) => [
			strut([s * 0.09, 0.005, 0.1], [s * 0.09, 0.005, -0.08], 0.006, chrome()),
			strut([s * 0.09, 0.005, -0.08], [s * 0.09, 0.22, -0.08], 0.006, chrome())
		]),
		mesh(puffy(0.21, 0.04, 0.2, 0.03, 0.4), f, [0, 0.22, 0.01]),
		mesh(puffy(0.21, 0.14, 0.035, 0.03, 0.3), f, [0, 0.33, -0.1]).rotateX(-0.12)
	]);
};

/** A low walnut credenza with sliding doors and brass pulls. */
export const credenza = (w: number): Group => {
	const v = walnutVeneer();
	return group([
		block([w, 0.26, 0.22], v, [0, 0.03, 0], 0.008),
		...[-1, 1].map((s) => block([0.03, 0.03, 0.2], dark(), [s * (w / 2 - 0.05), 0, 0], 0.004)),
		...[-1, 1].map((s) => small(rbox(0.01, 0.06, 0.008, 0.003), brassy(), [s * 0.04, 0.16, 0.112]))
	]);
};

/** A paper shredder on its waste bin, a red power lamp. */
export const shredder = (): Group =>
	group([
		block([0.16, 0.2, 0.12], plastic('#5e5a54', 0.5), [0, 0, 0], 0.01),
		block([0.17, 0.05, 0.13], beige(), [0, 0.2, 0], 0.01),
		small(rbox(0.12, 0.004, 0.012, 0.001), dark(), [0, 0.251, 0]),
		small(ball(0.006, 6), glow('#ffd0c0', '#ff3a1a', 2), [0.06, 0.255, 0.04])
	]);

// ---------------------------------------------------------------------------------------------
// The desk fan
// ---------------------------------------------------------------------------------------------

/**
 * A desk fan's head (origin at the neck pivot, blowing toward +z): a motor pod, a wire cage of a
 * ring and four spokes, and three blades on a hub in a child named `blades` (it spins about z).
 * Built with plain meshes so the ambient hook can build a moving copy with its own materials.
 */
export const fanHead = (body: Material, cage: Material, blade: Material): Group => {
	const blades = group(
		[
			small(ball(0.011, 10), body),
			...[0, 1, 2].map((i) => {
				const b = group([small(rbox(0.026, 0.044, 0.003, 0.0015), blade, [0, 0.026, 0])]);
				b.rotation.z = (i / 3) * TAU;
				b.rotation.y = 0.25;
				return b;
			})
		],
		[0, 0, 0.012]
	);
	blades.name = 'blades';
	return group([
		small(rbox(0.05, 0.05, 0.06, 0.02), body, [0, 0, -0.035]),
		small(
			geo('fancage', () => new TorusGeometry(0.056, 0.0028, 4, 28)),
			cage,
			[0, 0, 0.024]
		),
		small(
			geo('fancageback', () => new TorusGeometry(0.056, 0.0028, 4, 28)),
			cage,
			[0, 0, 0.002]
		),
		...[0, 1, 2, 3].map((i) => {
			const s = small(rbox(0.112, 0.0025, 0.0025, 0.001), cage, [0, 0, 0.026]);
			s.rotation.z = (i / 4) * PI;
			return s;
		}),
		blades
	]);
};

/**
 * A beige desk fan on a weighted base: the static head is a `hide` stand-in (label 'Desk fan')
 * that the ambient hook replaces with one that oscillates and spins (`deskfan` anchor at the pivot).
 */
export const deskFan = (): Group => {
	const stand = tag(beige(), 'fan-head', 'hide', { label: 'Desk fan' });
	const head = fanHead(stand, stand, stand);
	head.position.set(0, 0.12, 0);
	return group([
		small(rod(0.042, 0.014, 18), beige(), [0, 0, 0]),
		small(rod(0.006, 0.11), chrome(), [0, 0.012, -0.01]),
		small(rbox(0.03, 0.012, 0.016, 0.004), dark(), [0, 0.016, 0.03]),
		head,
		anchor('deskfan', { label: 'Desk fan' }, [0, 0.12, 0])
	]);
};

/** Scales a piece uniformly (anchors inside scale with it). */
export const sized = <O extends Object3D>(o: O, s: number): O => {
	o.scale.setScalar(s);
	return o;
};
