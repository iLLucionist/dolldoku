/**
 * SPIKE-002 round 5 (throwaway): the steampunk office's room pieces, on theme-office-sp-kit.ts
 * (origin at the floor point under the piece, front toward +z; wall pieces have their back on
 * z = 0 and their bottom at y = 0):
 * - the engine hall (open plan): partners' desks with a life each (brass-arm LCDs, keyboards,
 *   banker's lamps, keepsakes), a green-baize screen down the island, the printer on its walnut
 *   cabinet, iron pilasters, iron-framed factory windows, a pneumatic-tube station, a gear clock,
 *   a penny-farthing on the wall, a blueprint board, the firm's sign, the corgi in its basket;
 * - the director's study (corner office): a partners' desk with a wide monitor, a globe bar;
 * - the mess room (break room): a copper espresso machine, a walnut kitchenette with a marble top,
 *   a modern steel fridge, an automat, a walnut foosball table, a marquee COFFEE sign, bunting, a
 *   marble bistro table and a birthday cake;
 * - the board room (meeting room): a mahogany board table, the revenue chart on a brass easel, a
 *   glass board on castors, a brass arc lamp, a conference phone, takeaway cups.
 * Ambient anchors (ambient.ts): the printer (`printer` output slot, `lamps` status), the espresso
 * machine (`steam`), the automat's card reader (`lamps`), the marquee bulbs (`lamps` chaser), the
 * candles (`flame`), Edison bulbs (`glow`, in the kit), the screens (`screen` tags).
 */
import {
	CylinderGeometry,
	type Group,
	type Material,
	type Object3D,
	SphereGeometry,
	TorusGeometry
} from 'three';
import { anchor } from './ambient.ts';
import { lathe as turn } from './dolls.ts';
import {
	ball,
	block,
	brass,
	ceramic,
	copper,
	disc,
	fabric,
	gilt,
	glow,
	group,
	lathe,
	leather,
	mesh,
	painted,
	plate,
	rbox,
	rod,
	slab,
	turnedLeg
} from './kit.ts';
import { lay, spill } from './story.ts';
import { marble, rng } from './textures.ts';
import {
	armMonitor,
	at3,
	automaton,
	bankersLamp,
	deskPhone,
	deskPlant,
	edisonBulb,
	fernPot,
	headphones,
	ironM,
	keyboard,
	laptop,
	lcd,
	mahogany,
	mug,
	noShadow,
	OFFICE,
	oak,
	papers,
	paperM,
	penCup,
	photoFrame,
	pocketWatch,
	scaled,
	sized,
	smartphone,
	STICKY,
	strut,
	tube,
	walnut,
	walnut2
} from './theme-office-sp-kit.ts';
import {
	automatArt,
	blueprint,
	clockFace,
	firmSign,
	gaugeDial,
	globeSkin,
	graphArt,
	lit,
	marqueeFace,
	oldBrass,
	plastic,
	printerPanel,
	sepia,
	skyline,
	steel,
	tag,
	tech,
	whiteboardArt
} from './theme-office-sp-tex.ts';

type V3 = [number, number, number];
type P = [number, number][];
const TAU = Math.PI * 2;
const PI = Math.PI;

/** A cog's outline (for `plate`): `teeth` teeth on radius `R`, roots at 0.84 R. */
const cogOutline = (R: number, teeth: number): P =>
	Array.from({ length: teeth * 4 }, (_, i) => {
		const a = (i / (teeth * 4)) * TAU;
		const rr = i % 4 < 2 ? R : R * 0.84;
		return [Math.cos(a) * rr, Math.sin(a) * rr];
	});

/** A brass cog `R` across, `t` thick, in the xy plane, with a hub. */
export const cog = (R: number, teeth: number, t = 0.012, m: Material = brass()): Group =>
	group([
		mesh(plate(`ofcog${R},${teeth}`, cogOutline(R, teeth), t), m, [0, 0, 0], 0, false),
		mesh(rod(R * 0.25, t * 1.6, 12), oldBrass(), [0, 0, -t * 0.8], 0, false).rotateX(PI / 2)
	]);

/** A sticky note standing in the xy plane (stick it to a monitor or a screen). */
export const stickyNote = (color: string): Object3D =>
	block([0.034, 0.034, 0.002], painted(color, undefined, 0.8), [0, 0, 0], 0.0008);

// ---------------------------------------------------------------------------------------------
// The engine hall: desks
// ---------------------------------------------------------------------------------------------

/** A seeded Fisher-Yates shuffle (a copy). */
const shuffle = <T>(xs: T[], r: () => number): T[] => {
	const out = [...xs];
	for (let i = out.length - 1; i > 0; i--) {
		const j = Math.floor(r() * (i + 1));
		[out[i], out[j]] = [out[j], out[i]];
	}
	return out;
};

/** The personal things a desk may carry, picked by seed: Victorian brass beside modern kit. */
const KEEPSAKES: ((seed: number) => Object3D)[] = [
	(s) => photoFrame(painted('#ffffff', sepia(s), 0.5)),
	() => automaton(),
	() => headphones(),
	penCup,
	(s) => deskPlant(s),
	() => pocketWatch(),
	() => smartphone(),
	() => deskPhone()
];

/**
 * A walnut pedestal desk with a green leather top: drawers with brass pulls, an LCD on a brass arm
 * at the back (sticky notes on its bezel), a keyboard (unless it has been yanked off), a mug, three
 * keepsakes (seeded), sometimes papers or a banker's lamp. Sitter +z; `name` names its screen.
 */
export const partnersDesk = (
	w: number,
	d: number,
	seed: number,
	name: string,
	o: { keyboard?: boolean; lamp?: boolean } = {}
): Group => {
	const r = rng(seed);
	const top = 0.375;
	const picks = shuffle([...KEEPSAKES.keys()], r).slice(0, o.lamp ? 2 : 3);
	const slots: V3[] = [
		[-w * 0.36, -0.1, 0.4],
		[w * 0.36, -0.12, -0.5],
		[-w * 0.32, 0.1, 0.2]
	];
	const mugs = [OFFICE.cream, OFFICE.green, OFFICE.oxblood, '#f3efe6', OFFICE.navy];
	const ped = 0.15;
	return group([
		mesh(slab(w, d, 0.025, 0.01), walnut(), [0, 0.35, 0]),
		block([w - 0.05, 0.002, d - 0.05], leather(OFFICE.green), [0, top - 0.001, 0], 0.001),
		...[-1, 1].flatMap((s) => [
			block([ped, 0.35, d - 0.03], walnut(), [s * (w / 2 - ped / 2 - 0.01), 0, 0], 0.006),
			...[0, 1, 2].flatMap((i) => [
				block(
					[ped - 0.025, 0.095, 0.01],
					walnut2(),
					[s * (w / 2 - ped / 2 - 0.01), 0.025 + i * 0.105, d / 2 - 0.016],
					0.003
				),
				mesh(
					ball(0.006, 6),
					brass(),
					[s * (w / 2 - ped / 2 - 0.01), 0.075 + i * 0.105, d / 2 - 0.006],
					0,
					false
				)
			])
		]),
		at3(armMonitor(seed % 4, seed, name), [0, top, -d / 2 + 0.05]),
		...Array.from({ length: 1 + Math.floor(r() * 2) }, (_, i) =>
			at3(
				stickyNote(STICKY[Math.floor(r() * STICKY.length)]),
				[0.08 - i * 0.05 + r() * 0.01, top + 0.06 + r() * 0.05, -d / 2 + 0.136],
				(r() - 0.5) * 0.3
			)
		),
		...(o.keyboard === false ? [] : [at3(keyboard(), [0, top, 0.07], (r() - 0.5) * 0.15)]),
		at3(mug(mugs[Math.floor(r() * mugs.length)]), [w * 0.38, top, 0.05], r() * TAU),
		...(o.lamp ? [at3(bankersLamp(), [-w * 0.33, top, -0.08], 0.25)] : []),
		...picks.map((k, i) =>
			at3(KEEPSAKES[k](seed + k), [slots[i][0], top, slots[i][1]], slots[i][2] + (r() - 0.5) * 0.4)
		),
		...(r() < 0.5 ? [at3(papers(seed + 9, 2), [w * 0.15, top, 0.14], r())] : [])
	]);
};

/** A low green-baize screen `w` long down a desk island: walnut posts, a brass top rail, sticky notes on both faces. */
export const baizeScreen = (w: number, seed: number): Group => {
	const r = rng(seed);
	const y0 = 0.375;
	return group([
		block([w, 0.15, 0.02], fabric('#2a5a3a'), [0, y0, 0], 0.004),
		mesh(rod(0.007, w + 0.02, 8), brass(), [w / 2 + 0.01, y0 + 0.155, 0]).rotateZ(PI / 2),
		...[-1, 0, 1].map((s) => block([0.024, 0.17, 0.03], walnut(), [s * (w / 2), y0, 0], 0.005)),
		...Array.from({ length: 6 }, () => {
			const side = r() < 0.5 ? 1 : -1;
			return at3(
				stickyNote(STICKY[Math.floor(r() * STICKY.length)]),
				[(r() - 0.5) * (w - 0.08), y0 + 0.04 + r() * 0.07, side * 0.012],
				side > 0 ? 0 : PI
			);
		})
	]);
};

// ---------------------------------------------------------------------------------------------
// The engine hall: the printer, the walls
// ---------------------------------------------------------------------------------------------

/**
 * The printer station: a modern grey laser printer-copier standing on a walnut cabinet with brass
 * corners and pulls. The scanner lid on top, a lit touch panel, an inner output tray under the
 * scanner with a few printed sheets, a paper drawer, a green status lamp, a ream on the floor.
 * Front +z. Ambient: a `printer` anchor in the output tray (local +z is the way a sheet slides
 * out; its `lamp` param is the status lamp, relative to it), the panel tagged `screen`.
 */
export const printerStation = (): Group => {
	const cab = 0.28;
	const W = 0.4;
	const D = 0.3;
	const body = plastic('#d6d6d0');
	const dark = plastic('#3a3c40');
	const y = cab;
	const slotY = y + 0.17;
	return group([
		// the cabinet
		block([0.48, cab - 0.02, 0.34], walnut(), [0, 0.02, 0], 0.008),
		block([0.46, 0.02, 0.32], ironM(), [0, 0, 0], 0.004),
		...[-1, 1].map((s) =>
			block([0.22, cab - 0.06, 0.012], walnut2(), [s * 0.115, 0.04, 0.17], 0.004)
		),
		...[-1, 1].map((s) => mesh(rod(0.004, 0.06, 6), brass(), [s * 0.02, 0.16, 0.18], 0, false)),
		...[-1, 1].flatMap((sx) =>
			[-1, 1].map((sz) =>
				block([0.03, 0.012, 0.03], brass(), [sx * 0.225, cab - 0.008, sz * 0.155], 0.003)
			)
		),
		// the machine: paper drawer, engine, the output gap, the scanner
		block([W, 0.08, D], body, [0, y, 0], 0.01),
		block([W - 0.04, 0.004, 0.006], dark, [0, y + 0.04, D / 2], 0.001),
		block([W, 0.09, D], body, [0, y + 0.08, 0], 0.01),
		block([W - 0.04, 0.03, D - 0.06], dark, [0.0, slotY - 0.003, 0.02], 0.004),
		...[0, 1, 2].map((i) =>
			mesh(
				rbox(0.16, 0.002, 0.22, 0.001),
				paperM(),
				[-0.03 + i * 0.004, slotY + 0.002 + i * 0.002, 0.03 + i * 0.006],
				(i - 1) * 0.05,
				false
			)
		),
		block([0.05, 0.06, D], body, [W / 2 - 0.025, slotY - 0.004, 0], 0.008),
		block([W, 0.05, D], body, [0, slotY + 0.026, 0], 0.01),
		block([W - 0.01, 0.012, D - 0.01], dark, [0, slotY + 0.076, 0], 0.004),
		// the touch panel, tilted up at the front right
		group(
			[
				block([0.12, 0.012, 0.05], dark, [0, 0, 0], 0.004),
				mesh(
					rbox(0.1, 0.002, 0.036, 0.001),
					tag(lit('printerpanel', printerPanel, 1.0), 'screen', 'printer-panel', {
						label: 'Screens',
						mode: 'flicker',
						rate: 0.2
					}),
					[0, 0.012, 0],
					0,
					false
				)
			],
			[0.11, slotY + 0.03, D / 2 + 0.01]
		).rotateX(0.5),
		mesh(
			ball(0.006, 6),
			glow('#d8ffe0', '#3aff6a', 2.2),
			[0.18, slotY + 0.06, D / 2 + 0.004],
			0,
			false
		),
		// the page's way out, and the status lamp (both driven by theme-office-ambient.ts's hook)
		anchor(
			'printer',
			{ label: 'Printer', sheet: [0.16, 0.22], out: 0.04, lamp: [0.21, 0.056, 0.058] },
			[-0.03, slotY + 0.004, D / 2 - 0.05]
		),
		// a ream of paper beside it on the floor
		block([0.16, 0.06, 0.22], paperM(), [0.34, 0, 0.04], 0.004),
		block([0.162, 0.03, 0.222], painted('#2a5a8a', undefined, 0.6), [0.34, 0.015, 0.04], 0.004)
	]);
};

/** A cast-iron half-column `h` tall on a wall (back on z = 0): a fluted shaft, a brass base and capital. */
export const ironPilaster = (h: number): Group => {
	const ir = ironM();
	return group([
		block([0.12, 0.06, 0.07], ir, [0, 0, 0.0], 0.008),
		mesh(rod(0.048, 0.02, 12), oldBrass(), [0, 0.06, 0.02], 0, false),
		mesh(new CylinderGeometry(0.038, 0.042, h - 0.22, 12, 1, false, -PI / 2, PI), ir, [
			0,
			0.08 + (h - 0.22) / 2,
			0.002
		]),
		...[-0.6, 0, 0.6].map((a) =>
			mesh(
				rod(0.004, h - 0.26, 4),
				oldBrass(),
				[Math.sin(a) * 0.04, 0.1, Math.cos(a) * 0.04],
				0,
				false
			)
		),
		mesh(
			lathe(
				'ofcapital',
				[
					[0, 0],
					[0.042, 0],
					[0.05, 0.03],
					[0.07, 0.07],
					[0.075, 0.08],
					[0, 0.08]
				],
				12
			),
			brass(),
			[0, h - 0.14, 0.0]
		),
		block([0.16, 0.05, 0.09], ir, [0, h - 0.06, 0.0], 0.006)
	]);
};

/**
 * An iron-framed factory window for a `w` × `h` hole (wall piece; room on +z, its face at
 * z = 0.05): the dusk city behind small panes in a black iron grid, a segmental brick arch over the
 * opening on the room face, an oak sill.
 */
export const factoryWindow = (w: number, h: number): Group => {
	const f = ironM();
	const cols = Math.max(3, Math.round(w / 0.13));
	const rows = Math.max(4, Math.round(h / 0.13));
	const brick = painted('#7a3a24', undefined, 0.7);
	const n = Math.round(w / 0.05);
	const rise = 0.06;
	return group([
		mesh(rbox(w, h, 0.01, 0.002), lit('skyline', skyline, 1.05), [0, h / 2, -0.02], 0, false),
		...Array.from({ length: cols + 1 }, (_, i) =>
			block(
				[i % cols ? 0.01 : 0.026, h, 0.035],
				f,
				[Math.min(w / 2 - 0.013, Math.max(-w / 2 + 0.013, -w / 2 + (i * w) / cols)), 0, 0],
				0.002
			)
		),
		...Array.from({ length: rows + 1 }, (_, j) =>
			block(
				[w, j % rows ? 0.008 : 0.026, 0.03],
				f,
				[0, Math.min(h - 0.026, (j * h) / rows), 0],
				0.002
			)
		),
		block([w + 0.06, 0.022, 0.1], oak(), [0, -0.022, 0.04], 0.005),
		// the arch: tapered bricks fanned over the head
		...Array.from({ length: n }, (_, i) => {
			const t = (i + 0.5) / n;
			const x = -w / 2 - 0.02 + t * (w + 0.04);
			const yy = h + 0.012 + rise * (1 - (2 * t - 1) ** 2);
			const o = block([w / n - 0.006, 0.08, 0.02], brick, [x, yy, 0.055], 0.003);
			o.rotation.z = (0.5 - t) * 0.5;
			return o;
		})
	]);
};

/** A pneumatic-tube station (wall piece, `len` along the wall): twin brass tubes, a drop to a receiver with a glass section, a canister in the tray, a gauge and a lever. */
export const pneumaticTubes = (len: number): Group => {
	const b = brass();
	const y1 = 0.88;
	const y2 = 0.95;
	const z = 0.05;
	const nb = Math.round(len / 0.4);
	return group([
		...[y1, y2].map((y) => mesh(rod(0.016, len, 10), b, [len / 2, y, z]).rotateZ(PI / 2)),
		...Array.from({ length: nb + 1 }, (_, i) =>
			block([0.03, 0.12, 0.05], oldBrass(), [-len / 2 + i * (len / nb), y1 - 0.03, 0.02], 0.004)
		),
		...tube(
			[
				[0, y1, z],
				[0, y1 - 0.04, z + 0.02],
				[0, 0.62, z + 0.03]
			],
			0.016,
			b,
			10
		),
		// the receiver: a brass bell, a glass section, a tray with a canister
		mesh(
			lathe(
				'ofbell',
				[
					[0.016, 0.14],
					[0.03, 0.1],
					[0.05, 0.02],
					[0.05, 0],
					[0, 0]
				],
				14
			),
			oldBrass(),
			[0, 0.48, z + 0.03]
		),
		mesh(rod(0.02, 0.12, 12), glow('#e8f4f0', '#a8d8cc', 0.4), [0, 0.5, z + 0.03], 0, false),
		block([0.14, 0.02, 0.1], walnut(), [0, 0.42, z + 0.03], 0.004),
		mesh(rod(0.016, 0.08, 10), tag(brass(), 'hide', 'post-canister', { label: 'Pneumatic post' }), [
			0.06,
			0.456,
			z + 0.03
		]).rotateZ(PI / 2),
		// where a capsule leaves the tray for the bell (and comes back down)
		anchor('post', { label: 'Pneumatic post' }, [0, 0.48, z + 0.03]),
		block([0.06, 0.06, 0.01], walnut(), [0.08, 0.66, 0.005], 0.004),
		sized(
			mesh(disc(16), painted('#ffffff', gaugeDial(5), 0.4), [0.08, 0.69, 0.011], 0, false),
			0.024
		),
		mesh(new TorusGeometry(0.025, 0.004, 5, 16), b, [0.08, 0.69, 0.012], 0, false),
		strut([-0.06, 0.6, z], [-0.075, 0.68, z + 0.03], 0.004, ironM()),
		mesh(ball(0.009, 6), painted(OFFICE.red, undefined, 0.3), [-0.075, 0.68, z + 0.03], 0, false)
	]);
};

/** A station clock with its works showing (wall piece): an enamel face in a brass bezel over a train of cogs. */
export const gearClock = (r: number): Group =>
	group(
		[
			at3(cog(r * 0.62, 12, 0.012, oldBrass()), [-r * 0.85, r * 0.5, 0.012]),
			at3(cog(r * 0.45, 10, 0.012), [r * 0.95, r * 0.2, 0.012]),
			at3(cog(r * 0.32, 8, 0.012, copper()), [r * 0.55, -r * 0.6, 0.014]),
			mesh(rod(r * 1.04, 0.02, 32), walnut(), [0, 0, 0.012]).rotateX(PI / 2),
			sized(
				mesh(disc(32), painted('#ffffff', clockFace(), 0.35), [0, 0, 0.034], 0, false),
				r * 0.95
			),
			mesh(new TorusGeometry(r, r * 0.07, 8, 36), brass(), [0, 0, 0.032], 0, false)
		],
		[0, r * 1.1, 0]
	);

/** The firm's enamel sign in a brass frame (wall piece) `w` wide. */
export const firmPlaque = (w: number): Group =>
	group([
		block([w + 0.03, w / 4 + 0.03, 0.02], brass(), [0, 0, 0.01], 0.006),
		block([w, w / 4, 0.004], painted('#ffffff', firmSign(), 0.25), [0, 0.015, 0.021], 0.001)
	]);

/** A penny-farthing hung on the wall in its plane (wall piece; back at z = 0). */
export const pennyFarthing = (): Group => {
	const frame = ironM();
	const z = 0.07;
	const big: V3 = [0.1, 0.3, z];
	const small: V3 = [-0.26, 0.13, z];
	const wheel = (c: V3, R: number, spokes: number): Object3D[] => [
		mesh(new TorusGeometry(R, 0.009, 6, 40), tech(), c, 0, false),
		mesh(new TorusGeometry(R - 0.012, 0.004, 4, 40), steel(), c, 0, false),
		mesh(ball(0.014, 6), brass(), c, 0, false),
		...Array.from({ length: spokes }, (_, i) => {
			const a = (i / spokes) * PI;
			return strut(
				[c[0] + Math.cos(a) * (R - 0.012), c[1] + Math.sin(a) * (R - 0.012), z],
				[c[0] - Math.cos(a) * (R - 0.012), c[1] - Math.sin(a) * (R - 0.012), z],
				0.0012,
				steel(),
				4
			);
		})
	];
	const backbone: V3[] = Array.from({ length: 7 }, (_, i) => {
		const a = PI * 0.55 + (i / 6) * PI * 0.55;
		return [big[0] + Math.cos(a) * 0.3, big[1] + Math.sin(a) * 0.3, z];
	});
	return group([
		...wheel(big, 0.27, 8),
		...wheel(small, 0.08, 4),
		...tube([...backbone, small], 0.009, frame),
		strut([big[0], big[1], z], [big[0] - 0.02, big[1] + 0.32, z], 0.009, frame),
		strut(
			[big[0] - 0.02, big[1] + 0.32, z - 0.09],
			[big[0] - 0.02, big[1] + 0.32, z + 0.09],
			0.006,
			steel()
		),
		block([0.08, 0.018, 0.04], leather('#3a2014'), [big[0] - 0.1, big[1] + 0.29, z], 0.008),
		...[-0.15, 0.15].map((x) => block([0.014, 0.014, 0.08], tech(), [x, 0.55, 0.04], 0.004))
	]);
};

/** A board of pinned blueprints in a walnut frame (wall piece). */
export const blueprintBoard = (w: number, h: number, seed: number): Group => {
	const r = rng(seed);
	return group([
		block([w, h, 0.02], walnut(), [0, 0, 0.01], 0.004),
		block(
			[w - 0.03, h - 0.03, 0.004],
			painted('#b98a56', undefined, 0.9),
			[0, 0.015, 0.021],
			0.001
		),
		...[0, 1, 2].map((i) => {
			const bw = w * 0.28;
			const o = block(
				[bw, bw * 1.25, 0.002],
				painted('#ffffff', blueprint(seed + i), 0.7),
				[-w * 0.31 + i * w * 0.31, h * 0.18 + (i % 2) * h * 0.08, 0.024],
				0.0005
			);
			o.rotation.z = (r() - 0.5) * 0.12;
			return o;
		}),
		...[0, 1, 2].map((i) =>
			mesh(
				ball(0.008, 6),
				painted(OFFICE.red, undefined, 0.3),
				[-w * 0.31 + i * w * 0.31, h * 0.78, 0.03],
				0,
				false
			)
		)
	]);
};

/** A framed blueprint in a thin gilt frame (wall piece, bottom centre at the origin). */
export const framedBlueprint = (w: number, h: number, seed: number): Group =>
	group([
		block([w, h, 0.02], gilt(), [0, 0, 0.01], 0.004),
		block(
			[w - 0.03, h - 0.03, 0.004],
			painted('#ffffff', blueprint(seed), 0.6),
			[0, 0.015, 0.021],
			0.001
		)
	]);

/** Where the corgi's neck is (its head turns about this point), in the basket's frame. */
export const CORGI_NECK: V3 = [0.06, 0.085, 0.04];

/**
 * The corgi's parts in the basket's frame, in four materials: the body (back, chest, paws, the
 * brass collar tag) and the head (skull, muzzle, nose, ears). The house's static dog and the
 * ambient layer's breathing copy (theme-office-life.ts) are built from the same parts.
 */
export const corgiParts = (
	fur: Material,
	white: Material,
	nose: Material,
	tagM: Material
): { body: Object3D[]; chest: Object3D[]; head: Object3D[] } => ({
	body: [
		scaled(mesh(new SphereGeometry(0.09, 14, 10), fur, [-0.01, 0.08, 0]), 1.25, 0.6, 0.95),
		...[0, 1].map((i) => mesh(ball(0.017, 8), white, [0.06 + i * 0.03, 0.035, 0.1 - i * 0.02])),
		mesh(ball(0.008, 6), tagM, [0.07, 0.05, 0.1], 0, false)
	],
	chest: [scaled(mesh(new SphereGeometry(0.05, 10, 8), white, [0.04, 0.07, 0.05]), 1.2, 0.6, 0.8)],
	head: [
		mesh(ball(0.045, 12), fur, [0.09, 0.08, 0.06]),
		scaled(mesh(ball(0.024, 8), white, [0.125, 0.07, 0.08]), 1, 0.8, 1),
		mesh(ball(0.008, 6), nose, [0.145, 0.075, 0.09], 0, false),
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
		)
	]
});

/**
 * The office corgi asleep, curled in a round wicker basket with a claret cushion. The dog is a
 * 'hide' stand-in (label 'Corgi'): while that animation runs, a breathing copy in the top layer
 * takes its place at the `corgi` anchor.
 */
export const dogInBed = (): Group => {
	const hide = (m: Material, name: string): Material => tag(m, 'hide', name, { label: 'Corgi' });
	const parts = corgiParts(
		hide(painted('#c8742f', undefined, 0.6), 'corgi-fur'),
		hide(painted('#f4ede0', undefined, 0.6), 'corgi-white'),
		hide(tech(), 'corgi-nose'),
		hide(brass(), 'corgi-tag')
	);
	return group([
		scaled(
			mesh(
				new TorusGeometry(0.15, 0.045, 8, 24),
				painted('#a87a3a', undefined, 0.8),
				[0, 0.05, 0]
			).rotateX(PI / 2),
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
			fabric(OFFICE.claret)
		),
		...parts.body,
		...parts.chest,
		...parts.head,
		anchor('corgi', { label: 'Corgi' })
	]);
};

/**
 * A brass ceiling fan on an iron bracket off a wall or column (wall piece; back on z = 0): an arm at
 * 1.36 with a diagonal brace, a downrod, a brass motor housing, four walnut blades on brass irons
 * and a bare Edison bulb underneath. The blades are a 'hide' stand-in (label 'Ceiling fan'): a
 * turning copy at the `fan` anchor replaces them while that animation runs.
 */
export const ceilingFan = (reach = 0.56): Group => {
	const hub: V3 = [0, 1.235, reach];
	const blades = tag(walnut(), 'hide', 'fan-blades', { label: 'Ceiling fan' });
	const irons = tag(brass(), 'hide', 'fan-irons', { label: 'Ceiling fan' });
	return group([
		strut([0, 1.36, 0.06], [0, 1.36, reach], 0.012, ironM()),
		strut([0, 1.1, 0.06], [0, 1.36, reach * 0.62], 0.009, ironM()),
		mesh(new TorusGeometry(0.05, 0.006, 5, 16), ironM(), [0, 1.27, 0.16], PI / 2, false),
		mesh(rod(0.008, 0.11), brass(), [0, 1.25, reach]),
		mesh(
			lathe(
				'offanhousing',
				[
					[0, 0],
					[0.03, 0],
					[0.05, 0.015],
					[0.05, 0.035],
					[0.02, 0.05],
					[0, 0.05]
				],
				16
			),
			brass(),
			[0, 1.215, reach]
		),
		...ceilingFanBlades(blades, irons).map((b) => at3(b, hub, b.rotation.y)),
		at3(edisonBulb(0.9), [0, 1.215, reach]),
		anchor('fan', { label: 'Ceiling fan' }, hub)
	]);
};

/** The fan's four blades round its hub (origin at the hub, in the xz plane), in two materials. */
export const ceilingFanBlades = (blade: Material, iron: Material): Object3D[] =>
	[0, 1, 2, 3].map((i) =>
		group(
			[
				block([0.2, 0.006, 0.055], blade, [0.15, -0.003, 0], 0.003).rotateX(0.18),
				block([0.07, 0.006, 0.016], iron, [0.06, 0.0, 0], 0.002)
			],
			[0, 0, 0],
			(i / 4) * TAU
		)
	);

// ---------------------------------------------------------------------------------------------
// The director's study
// ---------------------------------------------------------------------------------------------

/**
 * The director's partners' desk: walnut, a green leather top, panelled pedestals, a wide LCD on a
 * brass arm, a laptop, a banker's lamp, a desk phone, a brass nameplate, a sepia photograph and a
 * mug. The director sits at -z and faces +z; the screen and laptop face the director.
 */
export const directorDesk = (): Group => {
	const w = 1.0;
	const d = 0.5;
	const top = 0.35;
	return group([
		mesh(slab(w + 0.02, d + 0.02, 0.03, 0.02), walnut(), [0, top, 0]),
		block([w - 0.08, 0.002, d - 0.08], leather(OFFICE.green), [0, top + 0.03, 0], 0.001),
		...[-1, 1].flatMap((s) => [
			block([0.3, top, d - 0.04], walnut(), [s * (w / 2 - 0.17), 0, 0], 0.01),
			...[0, 1, 2].flatMap((i) => [
				block(
					[0.26, 0.1, 0.012],
					walnut2(),
					[s * (w / 2 - 0.17), 0.02 + i * 0.11, -d / 2 + 0.018],
					0.004
				),
				block(
					[0.06, 0.008, 0.01],
					brass(),
					[s * (w / 2 - 0.17), 0.07 + i * 0.11, -d / 2 + 0.01],
					0.002
				)
			]),
			block([0.26, top - 0.06, 0.012], walnut2(), [s * (w / 2 - 0.17), 0.03, d / 2 - 0.018], 0.004)
		]),
		at3(armMonitor(3, 77, 'director-lcd', 0.34), [0.08, top + 0.03, d / 2 - 0.08], PI),
		at3(laptop(0.3, 0, 78, 'director-laptop'), [-0.22, top + 0.032, -0.02], PI - 0.3),
		at3(bankersLamp(), [-0.38, top + 0.03, 0.14], PI - 0.4),
		at3(keyboard(), [0.08, top + 0.032, -0.08], PI),
		at3(deskPhone(), [0.38, top + 0.032, 0.06], PI + 0.4),
		block([0.14, 0.035, 0.03], brass(), [0.3, top + 0.03, 0.2], 0.006),
		at3(photoFrame(painted('#ffffff', sepia(91), 0.5)), [0.4, top + 0.032, 0.16], PI + 0.4),
		at3(mug(OFFICE.cream), [0.26, top + 0.032, -0.12])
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

/** A walnut sideboard `w` long on turned feet with brass pulls, a fern and a stack of ledgers on top; front +z. */
export const sideboard = (w: number, seed: number): Group => {
	const n = Math.max(2, Math.round(w / 0.25));
	const r = rng(seed);
	return group([
		block([w, 0.27, 0.3], walnut(), [0, 0.04, 0], 0.01),
		...[-1, 1].flatMap((s) =>
			[-1, 1].map((t) => mesh(turnedLeg(0.045, 0.018), walnut(), [s * (w / 2 - 0.04), 0, t * 0.11]))
		),
		mesh(slab(w + 0.02, 0.32, 0.025, 0.01), walnut(), [0, 0.3, 0]),
		...Array.from({ length: n }, (_, i) =>
			group([
				block(
					[w / n - 0.016, 0.22, 0.01],
					walnut2(),
					[-w / 2 + (i + 0.5) * (w / n), 0.065, 0.15],
					0.004
				),
				block([0.04, 0.008, 0.01], brass(), [-w / 2 + (i + 0.5) * (w / n), 0.24, 0.158], 0.002)
			])
		),
		at3(fernPot(seed, 0.55), [-w * 0.3, 0.325, 0]),
		...Array.from({ length: 4 }, (_, i) =>
			block(
				[0.12, 0.025, 0.16],
				leather([OFFICE.oxblood, OFFICE.green, OFFICE.navy, OFFICE.cognac][i]),
				[w * 0.22, 0.325 + i * 0.026, 0],
				0.004,
				(r() - 0.5) * 0.25
			)
		)
	]);
};

// ---------------------------------------------------------------------------------------------
// The mess room
// ---------------------------------------------------------------------------------------------

/**
 * A copper espresso machine after the Victorian lever machines: a domed copper boiler on a brass
 * base with a ball finial, a pressure gauge, two group heads with black handles, a cup under one, a
 * steam wand, a small modern display. Front +z. Ambient: `steam` puffs from the wand, a thread from
 * the dome.
 */
export const espressoMachine = (): Group => {
	const c = copper();
	const b = brass();
	return group([
		block([0.2, 0.03, 0.16], b, [0, 0, 0], 0.006),
		block([0.18, 0.006, 0.08], tech(), [0, 0.03, 0.04], 0.002),
		mesh(
			lathe(
				'ofboiler',
				[
					[0, 0],
					[0.07, 0],
					[0.075, 0.01],
					[0.075, 0.15],
					[0.07, 0.17],
					[0.045, 0.2],
					[0.02, 0.215],
					[0, 0.22]
				],
				18
			),
			c,
			[0, 0.03, -0.02]
		),
		...[0.06, 0.13].map((y) =>
			mesh(new TorusGeometry(0.076, 0.004, 4, 24), b, [0, 0.03 + y, -0.02], 0, false).rotateX(
				PI / 2
			)
		),
		mesh(ball(0.016, 8), b, [0, 0.265, -0.02]),
		mesh(rod(0.004, 0.02), b, [0, 0.245, -0.02]),
		// the gauge
		mesh(rod(0.022, 0.01, 16), b, [0, 0.15, 0.052]).rotateX(PI / 2),
		sized(mesh(disc(16), painted('#ffffff', gaugeDial(9), 0.3), [0, 0.15, 0.063], 0, false), 0.018),
		// two group heads with handles
		...[-1, 1].flatMap((s) => [
			mesh(rod(0.016, 0.03, 10), b, [s * 0.05, 0.06, 0.06]),
			strut([s * 0.05, 0.065, 0.065], [s * 0.05, 0.06, 0.12], 0.006, tech(), 6)
		]),
		at3(mug('#f3efe6'), [-0.05, 0.036, 0.06]),
		// the steam wand
		strut([0.08, 0.1, 0.04], [0.095, 0.05, 0.08], 0.003, steel(), 6),
		block([0.05, 0.02, 0.004], lit('printerpanel', printerPanel, 0.8), [0, 0.2, 0.054], 0.001),
		anchor(
			'steam',
			{
				label: 'Espresso steam',
				count: 14,
				life: 2.2,
				rise: 0.16,
				spread: 0.008,
				drift: 0.02,
				size: [0.012, 0.04],
				opacity: 0.45,
				burst: [6, 14]
			},
			[0.095, 0.05, 0.08]
		),
		anchor(
			'steam',
			{
				label: 'Espresso steam',
				count: 8,
				life: 2.6,
				rise: 0.12,
				spread: 0.01,
				drift: 0.015,
				size: [0.01, 0.035],
				opacity: 0.3
			},
			[0, 0.27, -0.02]
		)
	]);
};

/**
 * A kitchenette run `len` long (along x, back at -z): walnut cupboards with brass cup pulls, a
 * marble worktop, a copper sink with a swan-neck tap at `sinkX`, a glazed wall cupboard at `upX`,
 * the espresso machine at `coffeeX` and a copper kettle at `kettleX`.
 */
export const kitchenette = (
	len: number,
	sinkX: number,
	upX: number,
	coffeeX: number,
	kettleX: number
): Group => {
	const d = 0.3;
	const n = Math.round(len / 0.26);
	const dw = len / n;
	return group([
		block([len, 0.3, d - 0.02], walnut(), [0, 0.03, -0.01], 0.01),
		block([len - 0.02, 0.03, d - 0.06], ironM(), [0, 0, -0.02], 0.004),
		...Array.from({ length: n }, (_, i) => {
			const x = -len / 2 + (i + 0.5) * dw;
			return group([
				block([dw - 0.014, 0.26, 0.012], walnut2(), [x, 0.045, d / 2 - 0.012], 0.004),
				mesh(
					new TorusGeometry(0.014, 0.003, 4, 10, PI),
					brass(),
					[x, 0.26, d / 2 + 0.002],
					0,
					false
				).rotateZ(PI)
			]);
		}),
		block(
			[len + 0.02, 0.025, d + 0.01],
			ceramic('#ffffff', marble('#f2eee6', '#8a8078', 7)),
			[0, 0.33, -0.005],
			0.004
		),
		block([0.24, 0.008, 0.17], copper(), [sinkX, 0.352, 0.0], 0.003),
		block([0.2, 0.004, 0.13], painted('#6a3a24', undefined, 0.3), [sinkX, 0.358, 0.0], 0.002),
		mesh(rod(0.007, 0.12), brass(), [sinkX, 0.355, -0.11]),
		...tube(
			[
				[sinkX, 0.475, -0.11],
				[sinkX, 0.5, -0.08],
				[sinkX, 0.47, -0.04]
			],
			0.006,
			brass()
		),
		group(
			[
				block([0.5, 0.26, 0.16], walnut(), [0, 0, 0], 0.008),
				...[-1, 1].map((s) =>
					block(
						[0.23, 0.22, 0.008],
						glow('#efe6d0', '#fff0d0', 0.25),
						[s * 0.125, 0.02, 0.078],
						0.002
					)
				),
				...[-1, 1].map((s) =>
					block([0.012, 0.24, 0.012], walnut2(), [s * 0.125, 0.01, 0.084], 0.002)
				),
				...[-1, 1].map((s) => mesh(ball(0.006, 6), brass(), [s * 0.02, 0.12, 0.09], 0, false)),
				block([0.54, 0.03, 0.18], walnut(), [0, 0.26, 0.005], 0.006)
			],
			[upX, 0.62, -d / 2 + 0.08]
		),
		at3(espressoMachine(), [coffeeX, 0.355, -0.04]),
		at3(
			mesh(
				lathe(
					'ofkettle',
					[
						[0, 0],
						[0.05, 0],
						[0.055, 0.03],
						[0.045, 0.09],
						[0.02, 0.11],
						[0.008, 0.125],
						[0, 0.125]
					],
					14
				),
				copper()
			),
			[kettleX, 0.355, -0.04]
		),
		at3(mug(OFFICE.green), [kettleX + 0.1, 0.355, 0.04]),
		at3(mug(OFFICE.cream), [kettleX + 0.15, 0.355, -0.02], 1.2)
	]);
};

/** A modern stainless fridge: brushed steel doors, long black handles, a lit water panel, magnets. */
export const fridge = (): Group => {
	const r = rng(55);
	return group([
		block([0.34, 0.68, 0.3], steel(), [0, 0, 0], 0.012),
		block([0.004, 0.66, 0.01], tech(), [0, 0.01, 0.151], 0.001),
		...[-1, 1].map((s) => block([0.012, 0.3, 0.02], tech(), [s * 0.02, 0.26, 0.16], 0.005)),
		block([0.07, 0.1, 0.006], tech(), [-0.09, 0.4, 0.152], 0.003),
		mesh(ball(0.004, 6), glow('#d0f0ff', '#5ac8ff', 1.8), [-0.09, 0.47, 0.156], 0, false),
		...Array.from({ length: 4 }, (_, i) =>
			block(
				[0.04, 0.05, 0.004],
				painted(['#f4e27a', '#9fd0e8', OFFICE.paper, '#f4a6b4'][i], undefined, 0.5),
				[0.06 + r() * 0.06, 0.25 + r() * 0.25, 0.152],
				0.002
			)
		)
	]);
};

/**
 * An automat: an oxblood-lacquered cabinet with brass trim and a pediment, a lit grid of glazed
 * compartments, a brass coin plate and a modern card reader with a green light (`lamps` status).
 */
export const automat = (): Group => {
	const body = painted(OFFICE.oxblood, undefined, 0.25);
	return group([
		block([0.42, 0.82, 0.3], body, [0, 0, 0], 0.012),
		block([0.44, 0.03, 0.32], brass(), [0, 0, 0], 0.006),
		block([0.44, 0.03, 0.32], brass(), [0, 0.82, 0], 0.006),
		mesh(
			plate(
				'ofpediment',
				[
					[-0.22, 0],
					[0.22, 0],
					[0.0, 0.09]
				],
				0.03
			),
			body,
			[0, 0.85, 0.13]
		),
		mesh(
			rbox(0.28, 0.5, 0.006, 0.002),
			lit('automat', automatArt, 1.0),
			[-0.05, 0.47, 0.152],
			0,
			false
		),
		block([0.3, 0.52, 0.01], brass(), [-0.05, 0.21, 0.147], 0.004),
		block([0.08, 0.14, 0.012], brass(), [0.15, 0.46, 0.15], 0.004),
		block([0.05, 0.07, 0.01], tech(), [0.15, 0.3, 0.152], 0.003),
		mesh(ball(0.005, 6), glow('#e8fff0', '#5aff8a', 2), [0.15, 0.352, 0.16], 0, false),
		anchor(
			'lamps',
			{
				label: 'Automat',
				points: [[0, 0, 0]],
				colors: ['#5aff8a'],
				pattern: 'status',
				rate: 0.6,
				size: 0.014,
				duty: 0.9,
				nudge: 0.012
			},
			[0.15, 0.352, 0.162]
		),
		block([0.26, 0.08, 0.02], tech(), [-0.05, 0.06, 0.15], 0.006)
	]);
};

/** A foosball table along x: a walnut cabinet on turned legs, a baize pitch, brass rods with red and navy players. */
export const foosball = (): Group => {
	const L = 0.72;
	const W = 0.4;
	const top = 0.42;
	const red = painted(OFFICE.red, undefined, 0.3);
	const blue = painted(OFFICE.navy, undefined, 0.3);
	// goalie, defence, attack, midfield, midfield, attack, defence, goalie
	const teams = [0, 0, 1, 0, 1, 0, 1, 1];
	const counts = [1, 2, 3, 5, 5, 3, 2, 1];
	return group([
		...[-1, 1].flatMap((sx) =>
			[-1, 1].map((sz) =>
				mesh(turnedLeg(top - 0.14, 0.024), walnut(), [sx * (L / 2 - 0.05), 0, sz * (W / 2 - 0.05)])
			)
		),
		block([L, 0.04, W], walnut(), [0, top - 0.14, 0], 0.01),
		...[-1, 1].flatMap((s) => [
			block([L, 0.1, 0.03], walnut(), [0, top - 0.1, s * (W / 2 - 0.015)], 0.008),
			block([0.03, 0.1, W], walnut(), [s * (L / 2 - 0.015), top - 0.1, 0], 0.008),
			block([L + 0.01, 0.01, 0.036], brass(), [0, top, s * (W / 2 - 0.015)], 0.004),
			block([0.036, 0.01, W + 0.01], brass(), [s * (L / 2 - 0.015), top, 0], 0.004)
		]),
		block([L - 0.06, 0.006, W - 0.06], fabric('#2f6a3a'), [0, top - 0.1, 0], 0.002),
		block([0.006, 0.002, W - 0.07], painted('#f4f1e8'), [0, top - 0.094, 0], 0.001),
		mesh(ball(0.012, 8), painted('#f4f1e8', undefined, 0.3), [0.05, top - 0.082, 0.04]),
		...teams.flatMap((t, i) => {
			const x = -L / 2 + 0.06 + (i * (L - 0.12)) / 7;
			const n = counts[i];
			const grip = t ? W / 2 + 0.14 : -(W / 2 + 0.14);
			return [
				strut([x, top - 0.03, -W / 2 - 0.12], [x, top - 0.03, W / 2 + 0.12], 0.004, brass()),
				mesh(rod(0.01, 0.06, 8), walnut2(), [x, top - 0.03, grip - 0.03]).rotateX(PI / 2),
				...Array.from({ length: n }, (_, k) => {
					const z = n === 1 ? 0 : -W / 2 + 0.06 + (k * (W - 0.12)) / (n - 1);
					return noShadow(
						group([
							block([0.014, 0.05, 0.016], t ? blue : red, [x, top - 0.085, z], 0.004),
							mesh(ball(0.009, 6), t ? blue : red, [x, top - 0.022, z])
						])
					);
				})
			];
		})
	]);
};

/**
 * A marquee sign (wall piece): COFFEE on cream enamel in a brass frame, ringed by bulbs. Ambient: a
 * `lamps` chaser runs round the bulbs.
 */
export const marqueeSign = (): Group => {
	const w = 0.4;
	const h = 0.15;
	const pts: V3[] = [];
	const nx = 8;
	const ny = 3;
	for (let i = 0; i <= nx; i++) pts.push([-w / 2 + (i * w) / nx, h + 0.012, 0.035]);
	for (let j = ny - 1; j > 0; j--) pts.push([w / 2 + 0.012, (j * h) / ny, 0.035]);
	for (let i = nx; i >= 0; i--) pts.push([-w / 2 + (i * w) / nx, -0.012, 0.035]);
	for (let j = 1; j < ny; j++) pts.push([-w / 2 - 0.012, (j * h) / ny, 0.035]);
	const bulb = glow('#fff2c8', '#ffc060', 2.4);
	return group([
		block([w + 0.06, h + 0.06, 0.025], brass(), [0, -0.03, 0.0125], 0.006),
		block([w, h, 0.004], painted('#ffffff', marqueeFace(), 0.3), [0, 0, 0.027], 0.001),
		...pts.map((p) => mesh(ball(0.008, 6), bulb, p, 0, false)),
		anchor(
			'lamps',
			{
				label: 'Marquee',
				points: pts,
				colors: ['#ffd070'],
				pattern: 'chaser',
				rate: 6,
				size: 0.022,
				off: 0.35,
				nudge: 0.01
			},
			[0, 0, 0]
		)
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
	return noShadow(
		group([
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
		])
	);
};

/** A bistro table: a cast-iron pedestal on a tripod foot, a round marble top. */
export const bistroTable = (rTop: number, h: number): Group =>
	group([
		...[0, 1, 2].map((i) => {
			const a = (i / 3) * TAU;
			return strut([0, 0.04, 0], [Math.cos(a) * 0.14, 0.0, Math.sin(a) * 0.14], 0.012, ironM(), 6);
		}),
		mesh(
			lathe(
				'ofbistro',
				[
					[0, 0.02],
					[0.03, 0.02],
					[0.018, 0.08],
					[0.014, h - 0.08],
					[0.03, h - 0.05],
					[0.06, h - 0.03],
					[0, h - 0.03]
				],
				12
			),
			ironM()
		),
		mesh(
			lathe(
				`ofbtop${rTop}`,
				[
					[0, h - 0.03],
					[rTop, h - 0.03],
					[rTop + 0.004, h - 0.015],
					[rTop, h],
					[0, h]
				],
				24
			),
			ceramic('#ffffff', marble('#f2eee6', '#8a8078', 5))
		)
	]);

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

/** A birthday cake on a stand with a slice gone, candles lit (`flame` anchors), a knife and the slice on a plate. */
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
			return mesh(
				ball(0.007, 6),
				ceramic('#fbf7ef'),
				[Math.sin(a) * 0.072, cy + 0.064, Math.cos(a) * 0.072],
				0,
				false
			);
		}),
		...candles.flatMap((c, i) => {
			const a = 0.8 + (i / candles.length) * (TAU - 1.6);
			const p: V3 = [Math.sin(a) * 0.04, cy + 0.064, Math.cos(a) * 0.04];
			return [
				mesh(rod(0.003, 0.03, 6), painted(c, undefined, 0.4), p, 0, false),
				scaled(
					mesh(ball(0.005, 6), glow('#fff2c0', '#ffb040', 3), [p[0], p[1] + 0.037, p[2]], 0, false),
					1,
					1.6,
					1
				),
				anchor(
					'flame',
					{ label: 'Candles', width: 0.007, height: 0.018, speed: 1.4, nudge: 0.006 },
					[p[0], p[1] + 0.032, p[2]]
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
// The board room
// ---------------------------------------------------------------------------------------------

/** A mahogany board table `w` × `d` on turned legs, brass stringing, a brass AV box in the middle. */
export const boardTable = (w: number, d: number): Group =>
	group([
		mesh(slab(w, d, 0.03, 0.04), mahogany(), [0, 0.338, 0]),
		...[-1, 1].flatMap((s) => [
			block([w - 0.08, 0.003, 0.006], brass(), [0, 0.368, s * (d / 2 - 0.04)], 0.001),
			block([0.006, 0.003, d - 0.08], brass(), [s * (w / 2 - 0.04), 0.368, 0], 0.001)
		]),
		block([w - 0.2, 0.06, d - 0.16], mahogany(), [0, 0.28, 0], 0.01),
		...[-1, 1].flatMap((sx) =>
			[-1, 1].map((sz) =>
				mesh(turnedLeg(0.28, 0.03), mahogany(), [sx * (w / 2 - 0.12), 0, sz * (d / 2 - 0.1)])
			)
		),
		block([0.16, 0.012, 0.06], oldBrass(), [0, 0.368, 0], 0.003),
		block([0.12, 0.002, 0.03], tech(), [0, 0.38, 0], 0.001)
	]);

/**
 * The big screen on a brass easel trolley: two brass posts on iron feet with castors, a modern
 * flat panel inside a gilt frame showing the revenue chart (tagged `screen`, mode 'flicker', so
 * the -62 % stays readable), a camera bar on top.
 */
export const screenEasel = (w: number, h: number): Group => {
	const lift = 0.46;
	return group([
		...[-1, 1].flatMap((s) => [
			block([0.04, 0.02, 0.3], ironM(), [s * 0.16, 0.02, 0], 0.006),
			...[-1, 1].map((t) =>
				mesh(ball(0.016, 6), oldBrass(), [s * 0.16, 0.016, t * 0.13], 0, false)
			),
			mesh(rod(0.014, lift + h * 0.6, 10), brass(), [s * 0.16, 0.03, -0.01])
		]),
		strut([-0.16, 0.24, -0.01], [0.16, 0.24, -0.01], 0.008, brass()),
		block([w + 0.05, h + 0.05, 0.03], gilt(), [0, lift - 0.025, 0.012], 0.01),
		block([w, h, 0.035], tech(), [0, lift, 0.02], 0.006),
		mesh(
			rbox(w - 0.03, h - 0.03, 0.002, 0.001),
			tag(lit('graph', graphArt, 1.2), 'screen', 'board-chart', {
				label: 'Screens',
				mode: 'flicker',
				rate: 0.15
			}),
			[0, lift + h / 2, 0.039],
			0,
			false
		),
		block([0.16, 0.03, 0.03], tech(), [0, lift + h + 0.02, 0.025], 0.006),
		mesh(ball(0.008, 6), ceramic('#3a4a6a'), [0, lift + h + 0.035, 0.042], 0, false)
	]);
};

/** A glass board in a mahogany frame on a brass stand with castors, covered in the session's drawings. */
export const glassBoard = (w: number, h: number): Group => {
	const lift = 0.3;
	return group([
		...[-1, 1].flatMap((s) => [
			block([0.024, 0.02, 0.26], ironM(), [s * (w / 2 + 0.03), 0.02, 0], 0.006),
			...[-1, 1].map((t) =>
				mesh(ball(0.014, 6), oldBrass(), [s * (w / 2 + 0.03), 0.014, t * 0.11], 0, false)
			),
			mesh(rod(0.011, lift + h + 0.02, 8), brass(), [s * (w / 2 + 0.03), 0.03, 0])
		]),
		block([w + 0.04, h + 0.04, 0.024], mahogany(), [0, lift - 0.02, 0], 0.006),
		block([w, h, 0.004], painted('#ffffff', whiteboardArt(), 0.15), [0, lift, 0.013], 0.002),
		block([w * 0.5, 0.012, 0.05], mahogany(), [0, lift - 0.03, 0.03], 0.004),
		...[OFFICE.red, '#2a4ea0', '#2f8a3a'].map((c, i) =>
			mesh(
				rbox(0.06, 0.012, 0.012, 0.005),
				painted(c, undefined, 0.3),
				[-0.08 + i * 0.07, lift - 0.012, 0.04],
				0,
				false
			)
		)
	]);
};

/**
 * A brass arc lamp: a black marble foot, a brass arc reaching `reach` toward +z, an open brass cage
 * with an Edison bulb (its `glow` anchor) at about (0, `h` - 0.15, `reach`).
 */
export const arcLamp = (reach: number, h: number): Group => {
	const p0: V3 = [0, 0.08, 0];
	const p1: V3 = [0, h * 1.25, reach * 0.15];
	const p2: V3 = [0, h - 0.12, reach];
	const bez = (t: number): V3 =>
		[0, 1, 2].map((k) => (1 - t) ** 2 * p0[k] + 2 * (1 - t) * t * p1[k] + t * t * p2[k]) as V3;
	const pts = Array.from({ length: 9 }, (_, i) => bez(i / 8));
	return group([
		block([0.14, 0.08, 0.1], ceramic('#ffffff', marble('#2a2622', '#8a8078', 9)), [0, 0, 0], 0.01),
		...pts.slice(1).map((p, i) => strut(pts[i], p, 0.007, brass())),
		...Array.from({ length: 6 }, (_, i) => {
			const a = (i / 6) * TAU;
			return strut(
				[p2[0], p2[1], p2[2]],
				[p2[0] + Math.cos(a) * 0.06, p2[1] - 0.08, p2[2] + Math.sin(a) * 0.06],
				0.003,
				oldBrass(),
				4
			);
		}),
		mesh(
			new TorusGeometry(0.06, 0.004, 4, 18),
			oldBrass(),
			[p2[0], p2[1] - 0.08, p2[2]],
			0,
			false
		).rotateX(PI / 2),
		at3(edisonBulb(1.4), [p2[0], p2[1] - 0.005, p2[2]])
	]);
};

/** A three-armed conference phone with a green light. */
export const conferencePhone = (): Group =>
	noShadow(
		group([
			mesh(rod(0.04, 0.016, 16), tech()),
			...[0, 1, 2].map((i) => {
				const a = (i / 3) * TAU;
				return block(
					[0.03, 0.012, 0.1],
					tech(),
					[Math.sin(a) * 0.05, 0.0, Math.cos(a) * 0.05],
					0.006,
					a
				);
			}),
			mesh(ball(0.006, 6), glow('#e8fff0', '#5aff8a', 2), [0, 0.018, 0], 0, false)
		])
	);

/** A takeaway coffee cup with a lid and a sleeve. */
export const takeaway = (sleeve: string): Group =>
	noShadow(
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
		])
	);

/** A wall-hung LCD in a gilt frame, like a painting (wall piece, bottom centre at the origin). */
export const framedScreen = (
	w: number,
	h: number,
	kind: number,
	seed: number,
	name: string
): Group =>
	group([
		block([w + 0.05, h + 0.05, 0.02], gilt(), [0, -0.025, 0.01], 0.006),
		at3(lcd(w, h, kind, seed, name), [0, 0, 0.02])
	]);

/** An Edison-bulb wall sconce: a brass backplate and a swan-neck arm with a bare bulb (wall piece). */
export const edisonSconce = (): Group =>
	group([
		mesh(rod(0.035, 0.012, 14), oldBrass(), [0, 0.05, 0]).rotateX(PI / 2),
		...tube(
			[
				[0, 0.05, 0.01],
				[0, 0.09, 0.05],
				[0, 0.1, 0.09]
			],
			0.005,
			brass()
		),
		at3(edisonBulb(1.2), [0, 0.1, 0.09])
	]);

// ---------------------------------------------------------------------------------------------
// Story props
// ---------------------------------------------------------------------------------------------

/**
 * A keyboard yanked off a desk: lying upside down on the floor, its cable running back up to the
 * desk top at local `to`, sticky notes scattered round it.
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
		...tube(cable, 0.003, tech()),
		...Array.from({ length: 5 }, () =>
			mesh(
				rbox(0.034, 0.002, 0.034, 0.0008),
				painted(STICKY[Math.floor(r() * STICKY.length)], undefined, 0.8),
				[-0.15 + r() * 0.3, 0.001, -0.05 + r() * 0.22],
				r() * TAU,
				false
			)
		)
	]);
};

/** A slice of birthday cake dropped face down: icing smeared round it, a fork, a saucer, crumbs. */
export const droppedCake = (seed: number): Group => {
	const r = rng(seed);
	return group([
		spill(0.07, seed, ceramic(ICING), [0.02, 0.001, 0.0]),
		lay(group(cakeWedge(0.075, 0.056, 0, 0.6)), PI, 0, 0.7),
		at3(lay(mesh(rod(0.06, 0.004, 16), ceramic('#f4f1ea')), 0.25, 0.1), [0.14, 0, 0.08]),
		block([0.07, 0.003, 0.01], steel(), [-0.1, 0, 0.07], 0.001, 1.1),
		...Array.from({ length: 7 }, () =>
			mesh(
				ball(0.005 + r() * 0.004, 6),
				painted(SPONGE, undefined, 0.8),
				[-0.1 + r() * 0.2, 0.003, -0.08 + r() * 0.16],
				0,
				false
			)
		)
	]);
};
