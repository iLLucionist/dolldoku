/**
 * SPIKE-009 (throwaway): the Victorian courthouse's furniture, built in the spike's procedural style
 * (kit.ts blocks, lathes and bars; front toward +z, origin on the floor). Courtroom: the judge's
 * raised bench with a high-backed chair, the clerk's table under it, the witness box, the dock with its
 * iron spikes, counsel's table and bench, the public bench, the royal arms, the punkah and wall gas
 * lamps. Chambers: a kneehole desk with a green banker's lamp, a wig on its stand by the robe, the
 * decanter table. Jury room: the long table, juror's chairs, a hat stand, a wall clock.
 * The moving pieces (gavel, quill, punkah, key ring) are exported as models: the house shows a
 * stand-in tagged `hide` and an anchor; the ambient layer (`theme-courthouse-ambient.ts`) lifts a copy.
 */
import { type Group, type Material, Mesh, type Object3D } from 'three';
import { anchor, tagged } from './ambient.ts';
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
	leather,
	leaf,
	leafMat,
	mesh,
	painted,
	plate,
	rbox,
	slab,
	turnedLeg,
	wood
} from './kit.ts';
import { spine } from './textures.ts';
import { bar } from './victorian.ts';
import { briefPage, royalArms } from './theme-courthouse-tex.ts';

type V3 = [number, number, number];

/** The court's cabinet woods: fumed oak (court), walnut (jury), mahogany (chambers). */
export const OAK = '#3b2817';
export const OAK2 = '#4d3520';
export const WALNUT = '#4a2c18';
export const MAHOG = '#5a2418';
export const SCARLET = '#9a1c1c';
export const BAIZE = '#1f4a30';

/**
 * Marks every mesh under `root` as a static stand-in for an ambient animation labelled `label`: it
 * hides while that animation runs (the lifted copy takes its place).
 */
export const standIn = <T extends Object3D>(root: T, label: string): T => {
	const memo = new Map<Material, Material>();
	root.traverse((o) => {
		if (!(o instanceof Mesh)) return;
		const m = o.material as Material;
		if (!memo.has(m)) memo.set(m, tagged(m, `court:${label}`, 'hide', { label }));
		o.material = memo.get(m)!;
	});
	return root;
};

/** Four plain square legs for a table `w` × `d`, `h` high. */
const legs4 = (w: number, d: number, h: number, t: number, m: Material): Object3D[] =>
	[-1, 1].flatMap((sx) =>
		[-1, 1].map((sz) => block([t, h, t], m, [(sx * (w - t)) / 2, 0, (sz * (d - t)) / 2], 0.004))
	);

/** Raised panels across a front `w` wide, from `y0` to `y1`, on a face at z. */
const panels = (w: number, y0: number, y1: number, z: number, n: number, m: Material): Object3D[] =>
	Array.from({ length: n }, (_, i) =>
		block([w / n - 0.05, y1 - y0, 0.012], m, [-w / 2 + (i + 0.5) * (w / n), y0, z + 0.006], 0.005)
	);

/** A bundle of papers tied with pink tape (a brief), lying flat. */
export const brief = (w: number, d: number, h: number, seed: number): Group =>
	group([
		block([w, h, d], painted('#ffffff', briefPage(seed), 0.85), [0, 0, 0], 0.004),
		block([w + 0.004, h + 0.004, 0.008], fabric('#d86a86'), [0, -0.002, d * 0.15], 0.002),
		block([0.008, h + 0.004, d + 0.004], fabric('#d86a86'), [w * 0.2, -0.002, 0], 0.002)
	]);

/** A row of `n` calf-bound law books standing, about `w` wide. */
export const lawBooks = (n: number, h: number, seed: number): Group => {
	const cols = ['#7a2a1c', '#2a3a2a', '#5c3a1e', '#8c6a2a', '#3a1a14'];
	const s = spine();
	return group(
		Array.from({ length: n }, (_, i) => {
			const c = cols[(i * 3 + seed) % cols.length];
			const hh = h * (0.86 + ((i * 7 + seed) % 5) * 0.035);
			return block([0.028, hh, 0.1], leather(c, s), [-(n * 0.03) / 2 + i * 0.03, 0, 0], 0.004);
		})
	);
};

/** An inkstand: a brass tray with two cut-glass wells. */
const inkstand = (): Group =>
	group([
		block([0.12, 0.012, 0.06], brass(), [0, 0, 0], 0.004),
		...[-1, 1].map((s) =>
			mesh(
				lathe('court-inkwell', [
					[0, 0],
					[0.018, 0],
					[0.02, 0.022],
					[0.008, 0.03],
					[0, 0.03]
				]),
				glass('#2a2a3a'),
				[s * 0.03, 0.012, 0]
			)
		)
	]);

// ---------------------------------------------------------------------------------------------
// Moving pieces (models shared by the stand-in and the ambient copy)
// ---------------------------------------------------------------------------------------------

/** The judge's gavel lying on its block: origin at the handle's butt (the pivot), head at +x. */
export const gavelModel = (): Group => {
	const m = wood('#5a2a14', undefined, 1.4);
	const head = mesh(
		lathe('court-gavelhead', [
			[0, -0.035],
			[0.016, -0.035],
			[0.019, -0.03],
			[0.019, 0.03],
			[0.016, 0.035],
			[0, 0.035]
		]),
		m,
		[0.085, 0.019, 0]
	);
	head.rotation.x = Math.PI / 2;
	return group([bar(0.005, 0.085, m, [0.042, 0.019, 0], 'x', 8), head]);
};

/** A quill pen: a white goose feather on a shaft, origin at the nib, leaning back toward -z and +x. */
export const quillModel = (): Group => {
	const vane = mesh(leaf(0.11, 0.016, 0.1), leafMat('#f4efe4'), [0, 0, 0]);
	vane.rotation.set(0, 0, Math.PI / 2 - 0.15);
	const tilt = group([bar(0.002, 0.15, painted('#e8dcc0', undefined, 0.4), [0, 0.075, 0], 'y', 5)]);
	const feather = group([vane], [0, 0.04, 0]);
	const g = group([tilt, feather]);
	g.rotation.set(-0.55, 0, -0.35);
	g.scale.setScalar(0.62);
	return group([g]);
};

/** The punkah: a fringed cloth board on two cords, origin at the rod it swings from. */
export const punkahModel = (w: number): Group => {
	const cloth = fabric('#8a3a2c');
	const gold = fabric('#c9a04a');
	return group([
		...[-1, 1].map((s) => bar(0.0025, 0.17, painted('#c8b890'), [s * w * 0.38, -0.085, 0], 'y', 4)),
		block([w, 0.15, 0.012], cloth, [0, -0.32, 0], 0.004),
		block([w + 0.01, 0.025, 0.018], gold, [0, -0.185, 0], 0.004),
		block([w + 0.01, 0.012, 0.016], gold, [0, -0.32, 0], 0.003),
		// the fringe
		...Array.from({ length: Math.round(w / 0.03) }, (_, i) =>
			block([0.012, 0.05, 0.004], gold, [-w / 2 + 0.015 + i * 0.03, -0.37, 0], 0.002)
		)
	]);
};

/** A ring of iron keys on a hook: origin at the hook, the ring and keys hanging below. */
export const keyRingModel = (): Group => {
	const m = iron();
	const ring = mesh(lathe('court-keyring', ringProfile(0.03, 0.003)), m, [0, -0.035, 0]);
	ring.rotation.x = Math.PI / 2;
	const key = (a: number, len: number): Object3D => {
		const k = group([
			bar(0.0035, len, m, [0, -len / 2, 0], 'y', 5),
			block([0.012, 0.016, 0.004], m, [0.006, -len, 0], 0.002),
			mesh(lathe('court-keybow', ringProfile(0.009, 0.0025)), m, [0, 0.006, 0])
		]);
		k.position.set(Math.sin(a) * 0.03, -0.035 - Math.cos(a) * 0.03, 0);
		k.rotation.z = a * 0.5;
		return k;
	};
	return group([ring, key(-0.5, 0.07), key(-0.15, 0.09), key(0.2, 0.06), key(0.55, 0.08)]);
};

/** A torus as a lathe profile (radius R, tube r), lying in xz. */
const ringProfile = (R: number, r: number): [number, number][] =>
	Array.from({ length: 9 }, (_, i): [number, number] => [
		R + Math.cos((i / 8) * Math.PI * 2) * r,
		Math.sin((i / 8) * Math.PI * 2) * r
	]);

// ---------------------------------------------------------------------------------------------
// Courtroom
// ---------------------------------------------------------------------------------------------

/**
 * The judge's bench: a dais with a panelled oak front desk (green leather top, a scarlet fall), the
 * judge's high-backed scarlet chair with a gilt crest, and on the desk the gavel on its block (the
 * ambient gavel taps now and then), an inkstand, the notebook and a carafe.
 */
export const judgesBench = (): Group => {
	const oak = wood(OAK);
	const oak2 = wood(OAK2, undefined, 1.3);
	const red = leather('#8a1a16');
	const top = 0.64;
	return group([
		block([1.5, 0.12, 0.6], oak, [0, 0, 0], 0.01),
		block([1.54, 0.025, 0.64], oak2, [0, 0.105, 0], 0.006),
		// the front desk, panelled, with a scarlet fall hung over its middle
		block([1.36, top - 0.12, 0.07], oak, [0, 0.12, 0.2], 0.008),
		...panels(1.3, 0.18, top - 0.06, 0.235, 4, oak2),
		block([1.42, 0.03, 0.24], oak2, [0, top, 0.13], 0.008),
		mesh(slab(1.3, 0.18, 0.006, 0.004, 0.002), leather('#1f4a30'), [0, top + 0.03, 0.12]),
		block([0.36, 0.2, 0.012], fabric(SCARLET), [0, top - 0.17, 0.25], 0.004),
		block([0.38, 0.025, 0.02], gilt(), [0, top - 0.01, 0.25], 0.004),
		// the chair: a tall arched back in scarlet leather, gilt finials and a crest
		block([0.34, 0.06, 0.26], red, [0, 0.38, -0.12], 0.02),
		block([0.38, 0.78, 0.06], oak, [0, 0.12, -0.24], 0.01),
		block([0.3, 0.56, 0.02], red, [0, 0.34, -0.205], 0.01),
		mesh(plate('court-crest', crest(0.38, 0.14), 0.04), oak, [0, 0.9, -0.24]),
		...[-1, 1].map((s) => mesh(ball(0.025, 8), gilt(), [s * 0.18, 0.93, -0.24])),
		mesh(ball(0.03, 8), gilt(), [0, 1.03, -0.24]),
		// on the desk: the gavel on its block, the inkstand, the notebook, a water carafe
		mesh(
			lathe('court-soundblock', [
				[0, 0],
				[0.04, 0],
				[0.042, 0.008],
				[0.04, 0.016],
				[0, 0.016]
			]),
			wood('#5a2a14', undefined, 1.4),
			[0.3, top + 0.035, 0.1]
		),
		at3(standIn(gavelModel(), 'Gavel'), [0.22, top + 0.051, 0.05], 0.4),
		anchor('gavel', { label: 'Gavel' }, [0.22, top + 0.051, 0.05], 0.4),
		at3(inkstand(), [-0.32, top + 0.035, 0.14], 0),
		block([0.14, 0.012, 0.1], leather('#2a1a12'), [-0.1, top + 0.035, 0.12], 0.004),
		block([0.13, 0.004, 0.09], painted('#f2ead8'), [-0.1, top + 0.047, 0.12], 0.002),
		mesh(
			lathe('court-carafe', [
				[0, 0],
				[0.025, 0],
				[0.03, 0.03],
				[0.012, 0.07],
				[0.012, 0.085],
				[0, 0.085]
			]),
			glass('#c8dcd8'),
			[0.52, top + 0.035, 0.08]
		)
	]);
};

/** Places a piece at a local point with a y turn (for building groups). */
const at3 = (o: Object3D, p: V3, rotY: number): Object3D => {
	o.position.set(...p);
	o.rotation.y = rotY;
	return o;
};

/** An arched crest outline `w` wide, `h` tall (the judge's chair). */
const crest = (w: number, h: number): [number, number][] => [
	[-w / 2, 0],
	[w / 2, 0],
	[w / 2, h * 0.3],
	[w * 0.3, h * 0.55],
	[w * 0.12, h * 0.6],
	[0, h],
	[-w * 0.12, h * 0.6],
	[-w * 0.3, h * 0.55],
	[-w / 2, h * 0.3]
];

/** The punkah's wall brackets and the cloth stand-in; anchor at the rod (`theme-courthouse-ambient.ts` swings it). */
export const punkah = (w: number, out: number, y: number): Group => {
	const m = iron();
	return group([
		...[-1, 1].flatMap((s) => [
			block([0.02, 0.08, 0.02], m, [s * w * 0.42, y - 0.04, 0.01], 0.004),
			bar(0.006, out, m, [s * w * 0.42, y, out / 2], 'z', 6),
			mesh(ball(0.012, 6), brass(), [s * w * 0.42, y, out])
		]),
		bar(0.006, w * 0.9, painted('#c8b890'), [0, y, out], 'x', 6),
		at3(standIn(punkahModel(w), 'Punkah'), [0, y, out], 0),
		anchor('punkah', { label: 'Punkah', w }, [0, y, out])
	]);
};

/** The clerk's table under the bench: green baize, a ledger open, papers, the clerk's quill in its well. */
export const clerksTable = (): Group => {
	const oak = wood(OAK2);
	const h = 0.3;
	return group([
		...legs4(0.84, 0.32, h, 0.03, oak),
		block([0.86, 0.03, 0.34], oak, [0, h, 0], 0.006),
		mesh(slab(0.78, 0.28, 0.004, 0.004, 0.0015), fabric(BAIZE), [0, h + 0.03, 0]),
		// the open ledger: two pages on a leather board
		block([0.26, 0.012, 0.17], leather('#3a1a12'), [-0.12, h + 0.034, 0.02], 0.004),
		...[-1, 1].map((s) =>
			block(
				[0.12, 0.006, 0.15],
				painted('#ffffff', briefPage(70 + s), 0.85),
				[-0.12 + s * 0.064, h + 0.046, 0.02],
				0.002
			)
		),
		at3(brief(0.12, 0.17, 0.03, 71), [0.24, h + 0.034, -0.04], 0.2),
		mesh(
			lathe('court-inkwell2', [
				[0, 0],
				[0.02, 0],
				[0.022, 0.025],
				[0.01, 0.032],
				[0, 0.032]
			]),
			glass('#2a2a3a'),
			[0.08, h + 0.034, -0.08]
		),
		// the quill writes in the ledger (ambient); its resting copy stands in the well
		at3(standIn(quillModel(), 'Quill'), [0.08, h + 0.05, -0.08], 0),
		anchor('quill', { label: 'Quill' }, [-0.07, h + 0.052, 0.04])
	]);
};

/** The witness box: a raised, panelled stand with turned corner posts, a ledge and a Bible. */
export const witnessBox = (): Group => {
	const oak = wood(OAK);
	const oak2 = wood(OAK2, undefined, 1.3);
	const s = 0.36;
	const floor = 0.14;
	return group([
		block([s, floor, s], oak, [0, 0, 0], 0.008),
		block([0.14, 0.07, 0.12], oak, [s / 2 + 0.07, 0, 0.08], 0.006),
		...[-1, 1].map((k) => block([0.025, 0.3, s], oak, [k * (s / 2 - 0.012), floor, 0], 0.005)),
		block([s, 0.3, 0.025], oak, [0, floor, s / 2 - 0.012], 0.005),
		...panels(s - 0.04, floor + 0.04, floor + 0.26, s / 2, 2, oak2),
		block([s + 0.04, 0.025, 0.07], oak2, [0, floor + 0.3, s / 2 - 0.02], 0.006),
		...[-1, 1].map((k) =>
			mesh(turnedLeg(0.5, 0.02), oak2, [k * (s / 2 - 0.012), floor, s / 2 - 0.012])
		),
		...[-1, 1].map((k) =>
			mesh(ball(0.022, 8), gilt(), [k * (s / 2 - 0.012), floor + 0.52, s / 2 - 0.012])
		),
		block([0.07, 0.02, 0.05], leather('#1a1210'), [0.06, floor + 0.325, s / 2 - 0.02], 0.004),
		block([0.02, 0.004, 0.03], gilt(), [0.06, floor + 0.346, s / 2 - 0.02], 0.002)
	]);
};

/** The dock: a panelled enclosure with a row of iron spikes along its top rail, a gate at the back. */
export const dock = (w: number, d: number): Group => {
	const oak = wood(OAK);
	const oak2 = wood(OAK2, undefined, 1.3);
	const h = 0.34;
	const spikes = (len: number, at: V3, along: 'x' | 'z'): Object3D[] =>
		Array.from({ length: Math.round(len / 0.045) }, (_, i) => {
			const t = -len / 2 + 0.02 + i * 0.045;
			const p: V3 = along === 'x' ? [at[0] + t, at[1], at[2]] : [at[0], at[1], at[2] + t];
			return group([
				bar(0.003, 0.08, iron(), [p[0], p[1] + 0.04, p[2]], 'y', 4),
				mesh(ball(0.006, 4), iron(), [p[0], p[1] + 0.085, p[2]])
			]);
		});
	return group([
		block([w, 0.04, d], oak, [0, 0, 0], 0.006),
		block([w, h, 0.03], oak, [0, 0, d / 2 - 0.015], 0.006),
		...panels(w - 0.04, 0.06, h - 0.05, d / 2, 3, oak2),
		...[-1, 1].map((s) => block([0.03, h, d], oak, [s * (w / 2 - 0.015), 0, 0], 0.006)),
		block([w * 0.3, h, 0.03], oak, [-w * 0.35, 0, -d / 2 + 0.015], 0.006),
		block([w + 0.03, 0.025, 0.05], oak2, [0, h, d / 2 - 0.015], 0.006),
		...[-1, 1].map((s) => block([0.05, 0.025, d], oak2, [s * (w / 2 - 0.015), h, 0], 0.006)),
		...spikes(w, [0, h + 0.025, d / 2 - 0.015], 'x'),
		...[-1, 1].flatMap((s) => spikes(d - 0.06, [s * (w / 2 - 0.015), h + 0.025, 0], 'z')),
		bar(0.005, w, iron(), [0, h + 0.1, d / 2 - 0.015], 'x', 5)
	]);
};

/** Counsel's table: a plain oak table with briefs in pink tape, law books and a red bag for the wig. */
export const counselTable = (): Group => {
	const oak = wood(OAK2);
	const h = 0.3;
	return group([
		...legs4(0.78, 0.32, h, 0.028, oak),
		block([0.8, 0.03, 0.34], oak, [0, h, 0], 0.006),
		at3(brief(0.14, 0.2, 0.04, 81), [-0.24, h + 0.03, 0.02], -0.2),
		at3(brief(0.13, 0.19, 0.03, 82), [-0.22, h + 0.07, 0.01], 0.15),
		at3(brief(0.14, 0.2, 0.025, 83), [0.05, h + 0.03, 0.05], 0.4),
		at3(lawBooks(5, 0.12, 2), [0.27, h + 0.03, -0.08], 0),
		mesh(slab(0.1, 0.06, 0.03, 0.02, 0.006), fabric('#7a1a22'), [0.18, h + 0.03, 0.08])
	]);
};

/** A pew or bench `len` long: a plank seat, a high panelled back, end boards with a scroll. */
export const pew = (len: number, back = 0.34, m = wood(OAK)): Group =>
	group([
		block([len, 0.03, 0.18], m, [0, 0.17, 0], 0.006),
		block([len, back, 0.025], m, [0, 0.02, -0.08], 0.006),
		...[-1, 1].map((s) =>
			mesh(plate('court-pewend', pewEnd(back + 0.03), 0.025), m, [s * (len / 2), 0, 0])
		)
	]);

/** A pew's end board: a rectangle with a scrolled top, in the yz plane (as an outline in xy, turned). */
const pewEnd = (h: number): [number, number][] => [
	[-0.1, 0],
	[0.1, 0],
	[0.1, 0.22],
	[0.06, 0.24],
	[-0.06, h - 0.02],
	[-0.1, h]
];

/** A wall gas lamp: a brass bracket, a tulip glass shade glowing; a flame and its glow (ambient). */
export const gasBracket = (): Group =>
	group([
		block([0.04, 0.07, 0.02], brass(), [0, -0.035, 0.01], 0.006),
		bar(0.005, 0.1, brass(), [0, 0, 0.06], 'z', 6),
		bar(0.005, 0.06, brass(), [0, 0.03, 0.11], 'y', 6),
		mesh(
			lathe('court-tulip', [
				[0.012, 0],
				[0.035, 0.03],
				[0.036, 0.055],
				[0.028, 0.07]
			]),
			glow('#fff4dc', '#ffcf80', 1.8),
			[0, 0.06, 0.11],
			0,
			false
		),
		anchor(
			'flame',
			{
				label: 'Gas lamps',
				width: 0.012,
				height: 0.03,
				speed: 0.5,
				nudge: 0.04,
				colors: ['#e8f0ff', '#8ab0ff', '#ffd080']
			},
			[0, 0.075, 0.11]
		),
		anchor(
			'glow',
			{
				label: 'Gas lamps',
				radius: [0.3, 0.3],
				color: '#ffc070',
				strength: 0.18,
				mode: 'breathe',
				wall: true,
				day: 0.15
			},
			[0, 0.08, 0.04]
		)
	]);

/** The royal arms over the bench: the painted arms on a carved oak cartouche, back on z = 0. */
export const royalArmsPanel = (w: number): Group => {
	const h = w * 0.78;
	return group([
		mesh(plate('court-arms', crest(w + 0.06, h + 0.08), 0.02), wood(OAK), [0, -0.04, 0.01]),
		block([w, h, 0.006], painted('#ffffff', royalArms(), 0.5), [0, 0, 0.022], 0.002)
	]);
};

/** A tall Gothic window for the courtroom: lancet glazing in lead cames, oak frame, deep sill, no curtains. */
export const lancet = (w: number, h: number, trim: Material): Group => {
	const frameM = wood(OAK2);
	const lead = iron();
	return group([
		mesh(rbox(w, h, 0.01, 0.002), glow('#b8c8d8', '#d8e4f4', 0.75), [0, h / 2, -0.02], 0, false),
		block([w, 0.035, 0.05], frameM, [0, 0, 0], 0.006),
		block([w, 0.035, 0.05], frameM, [0, h - 0.035, 0], 0.006),
		...[-1, 1].map((s) => block([0.035, h, 0.05], frameM, [s * (w / 2 - 0.0175), 0, 0], 0.006)),
		block([0.02, h, 0.03], frameM, [0, 0, 0], 0.004),
		// lead cames: a diamond lattice of thin bars
		...Array.from({ length: 6 }, (_, i) =>
			block([w - 0.06, 0.004, 0.006], lead, [0, 0.08 + i * ((h - 0.14) / 5), -0.006], 0.001)
		),
		block([w + 0.12, 0.03, 0.15], trim, [0, -0.03, 0.05], 0.008),
		block([0.045, h + 0.05, 0.016], trim, [-w / 2 - 0.022, 0, 0.058], 0.005),
		block([0.045, h + 0.05, 0.016], trim, [w / 2 + 0.022, 0, 0.058], 0.005),
		mesh(plate(`court-lancethead${w}`, lancetHead(w + 0.09), 0.02), trim, [0, h, 0.058])
	]);
};

/** A pointed-arch hood over a lancet, `w` wide. */
const lancetHead = (w: number): [number, number][] => [
	[-w / 2, 0],
	[w / 2, 0],
	[w * 0.32, w * 0.2],
	[0, w * 0.32],
	[-w * 0.32, w * 0.2]
];

// ---------------------------------------------------------------------------------------------
// Chambers
// ---------------------------------------------------------------------------------------------

/** A green banker's lamp: brass foot and stem, a green glass shade glowing underneath; a glow (ambient). */
export const bankersLamp = (): Group => {
	const shade = mesh(
		lathe('court-bankshade', [
			[0, 0.03],
			[0.02, 0.028],
			[0.05, 0.008],
			[0.052, 0],
			[0.0, 0.006]
		]),
		ceramic('#1f6a3a'),
		[0, 0.11, 0]
	);
	shade.scale.set(1.4, 1, 0.7);
	return group([
		block([0.07, 0.012, 0.05], brass(), [0, 0, 0], 0.006),
		bar(0.004, 0.1, brass(), [0, 0.06, -0.012], 'y', 6),
		shade,
		mesh(rbox(0.11, 0.004, 0.05, 0.001), glow('#fff6dc', '#ffe0a0', 2.2), [0, 0.108, 0], 0, false),
		anchor(
			'glow',
			{
				label: 'Lamps',
				radius: [0.34, 0.26],
				color: '#ffd890',
				strength: 0.22,
				mode: 'breathe',
				day: 0.2,
				speed: 0.4
			},
			[0, 0, 0.04]
		)
	]);
};

/** The judge's kneehole desk in mahogany: two pedestals, a tooled green leather top, a banker's lamp, books. */
export const kneeholeDesk = (): Group => {
	const m = wood(MAHOG);
	const m2 = wood('#6e2e1c', undefined, 1.3);
	const w = 0.82;
	const d = 0.42;
	return group([
		...[-1, 1].flatMap((s) => [
			block([0.24, 0.34, d - 0.02], m, [s * (w / 2 - 0.12), 0, 0], 0.01),
			...[0, 1, 2].map((i) =>
				block([0.2, 0.09, 0.012], m2, [s * (w / 2 - 0.12), 0.03 + i * 0.105, d / 2 - 0.005], 0.004)
			),
			...[0, 1, 2].map((i) =>
				mesh(ball(0.008, 6), brass(), [s * (w / 2 - 0.12), 0.075 + i * 0.105, d / 2 + 0.004])
			)
		]),
		block([w - 0.48, 0.22, 0.015], m, [0, 0.12, -d / 2 + 0.03], 0.004),
		block([w, 0.035, d], m, [0, 0.34, 0], 0.008),
		mesh(slab(w - 0.08, d - 0.08, 0.004, 0.004, 0.0015), leather('#1f4a30'), [0, 0.375, 0]),
		at3(bankersLamp(), [-0.26, 0.38, -0.08], 0.2),
		at3(lawBooks(4, 0.11, 4), [0.26, 0.38, -0.12], 0),
		at3(brief(0.13, 0.19, 0.03, 91), [0.05, 0.38, 0.06], -0.3),
		at3(inkstand(), [-0.04, 0.38, -0.1], 0)
	]);
};

/** A desk chair: a buttoned green leather tub on a swivel foot. */
export const deskChair = (): Group =>
	group([
		mesh(
			lathe('court-swivel', [
				[0, 0],
				[0.1, 0],
				[0.1, 0.02],
				[0.02, 0.05],
				[0.02, 0.2],
				[0, 0.2]
			]),
			wood(MAHOG)
		),
		block([0.3, 0.07, 0.28], leather('#1f4a30'), [0, 0.2, 0], 0.03),
		block([0.32, 0.2, 0.06], leather('#1f4a30'), [0, 0.25, -0.12], 0.03),
		...[-1, 1].map((s) => block([0.05, 0.12, 0.24], leather('#1f4a30'), [s * 0.14, 0.25, 0], 0.025))
	]);

/** A full-bottomed judge's wig on a turned stand, and a scarlet robe on a hook beside it (a coat stand). */
export const wigStand = (): Group => {
	const m = wood(MAHOG);
	const wig = painted('#ece6da', undefined, 0.95);
	const curls = Array.from({ length: 10 }, (_, i) => {
		const s = i < 5 ? -1 : 1;
		const k = i % 5;
		return mesh(ball(0.026, 8), wig, [s * 0.06, 0.5 - k * 0.035, -0.01 + (k % 2) * 0.01]);
	});
	return group([
		mesh(
			lathe('court-wigfoot', [
				[0, 0],
				[0.09, 0],
				[0.09, 0.02],
				[0.02, 0.04],
				[0, 0.04]
			]),
			m
		),
		bar(0.012, 0.44, m, [0, 0.24, 0], 'y', 8),
		mesh(ball(0.06, 12), painted('#d8c8a8'), [0, 0.5, 0]),
		mesh(ball(0.068, 12), wig, [0, 0.53, -0.006]),
		...curls,
		// the robe on its own hook post behind
		bar(0.01, 0.7, m, [0.2, 0.35, -0.08], 'y', 8),
		block([0.04, 0.02, 0.04], brass(), [0.2, 0.68, -0.06], 0.006),
		mesh(
			lathe('court-robe', [
				[0.02, 0],
				[0.09, 0],
				[0.07, 0.3],
				[0.05, 0.5],
				[0.02, 0.56]
			]),
			fabric(SCARLET),
			[0.2, 0.1, -0.04]
		),
		block([0.1, 0.03, 0.03], fabric('#e8e0d0'), [0.2, 0.6, 0.0], 0.008)
	]);
};

/** A small round table with a silver tray, a port decanter and two glasses, one tipped over (story). */
export const decanterTable = (): Group => {
	const m = wood(MAHOG);
	const silver = ceramic('#cfd3d8');
	return group([
		mesh(turnedLeg(0.3, 0.03), m),
		mesh(
			lathe('court-tripod', [
				[0, 0],
				[0.1, 0],
				[0.1, 0.012],
				[0, 0.03]
			]),
			m
		),
		mesh(
			lathe(
				'court-roundtop',
				[
					[0, 0.3],
					[0.16, 0.3],
					[0.16, 0.32],
					[0, 0.32]
				],
				24
			),
			m
		),
		mesh(
			lathe(
				'court-tray',
				[
					[0, 0.32],
					[0.1, 0.32],
					[0.105, 0.33],
					[0.1, 0.33]
				],
				20
			),
			silver
		),
		mesh(
			lathe('court-decanter', [
				[0, 0],
				[0.035, 0],
				[0.04, 0.04],
				[0.012, 0.09],
				[0.012, 0.11],
				[0.018, 0.12],
				[0, 0.13]
			]),
			glow('#5a0a14', '#3a0208', 0.3),
			[-0.02, 0.33, -0.01]
		),
		mesh(
			lathe('court-glass', [
				[0, 0],
				[0.016, 0],
				[0.004, 0.006],
				[0.004, 0.03],
				[0.02, 0.05],
				[0.018, 0.06]
			]),
			glass('#dfe8ea'),
			[0.05, 0.33, 0.04]
		)
	]);
};

/** An iron strongbox with brass corners and a dial: where the court keeps its exhibits. */
export const strongbox = (): Group =>
	group([
		block([0.3, 0.3, 0.24], painted('#2a2c2a', undefined, 0.45), [0, 0, 0], 0.012),
		block([0.24, 0.22, 0.01], painted('#3a3c38', undefined, 0.4), [0, 0.04, 0.12], 0.006),
		mesh(
			lathe(
				'court-dial',
				[
					[0, 0],
					[0.03, 0],
					[0.03, 0.012],
					[0, 0.012]
				],
				16
			),
			brass(),
			[0.0, 0.17, 0.125]
		).rotateX(Math.PI / 2),
		...[-1, 1].flatMap((sx) =>
			[-1, 1].map((sy) =>
				block([0.03, 0.03, 0.03], brass(), [sx * 0.14, sy > 0 ? 0.27 : 0, 0.11], 0.006)
			)
		)
	]);

// ---------------------------------------------------------------------------------------------
// Jury room
// ---------------------------------------------------------------------------------------------

/** The jury's long walnut table with a baize runner, a water carafe and glasses, papers and pencils. */
export const juryTable = (w: number, d: number): Group => {
	const m = wood(WALNUT);
	const h = 0.3;
	return group([
		...legs4(w, d, h, 0.035, m),
		block([w - 0.06, 0.05, d - 0.06], m, [0, h - 0.05, 0], 0.006),
		block([w, 0.03, d], m, [0, h, 0], 0.01),
		mesh(slab(w - 0.3, d * 0.4, 0.004, 0.004, 0.0015), fabric(BAIZE), [0, h + 0.03, 0]),
		mesh(
			lathe('court-jug', [
				[0, 0],
				[0.03, 0],
				[0.036, 0.04],
				[0.016, 0.09],
				[0.022, 0.1],
				[0, 0.1]
			]),
			glass('#cfe0e4'),
			[w * 0.12, h + 0.034, 0]
		),
		...[-1, 1, 0.4].map((s, i) =>
			mesh(
				lathe('court-tumbler', [
					[0, 0],
					[0.014, 0],
					[0.018, 0.045],
					[0, 0.045]
				]),
				glass('#dfe8ea'),
				[w * (-0.3 + i * 0.2), h + 0.034, s * d * 0.2]
			)
		),
		...[-0.38, -0.1, 0.25].map((x, i) =>
			block(
				[0.1, 0.004, 0.13],
				painted('#ffffff', briefPage(100 + i), 0.85),
				[x * w, h + 0.034, (i % 2 ? -1 : 1) * d * 0.25],
				0.002
			)
		),
		...[-0.3, 0.32].map((x) =>
			bar(0.003, 0.08, painted('#c8a040'), [x * w, h + 0.036, 0.0], 'x', 5)
		)
	]);
};

/** A juror's chair: oak, a straight panelled back, a leather seat. */
export const juryChair = (): Group => {
	const m = wood(OAK2);
	return group([
		...[-1, 1].flatMap((sx) =>
			[-1, 1].map((sz) => block([0.025, 0.2, 0.025], m, [sx * 0.1, 0, sz * 0.1], 0.004))
		),
		block([0.24, 0.03, 0.24], m, [0, 0.2, 0], 0.006),
		mesh(slab(0.2, 0.2, 0.012, 0.02, 0.004), leather('#5a1a16'), [0, 0.228, 0.005]),
		...[-1, 1].map((s) => block([0.025, 0.28, 0.025], m, [s * 0.1, 0.2, -0.105], 0.004)),
		block([0.22, 0.12, 0.015], m, [0, 0.33, -0.105], 0.004),
		block([0.24, 0.03, 0.03], m, [0, 0.47, -0.105], 0.006)
	]);
};

/** A bentwood hat stand with a bowler and a top hat on its pegs and an umbrella in its foot. */
export const hatStand = (): Group => {
	const m = wood('#2a1a10');
	const black = painted('#151214', undefined, 0.35);
	return group([
		mesh(
			lathe('court-hatfoot', [
				[0, 0],
				[0.1, 0],
				[0.1, 0.015],
				[0, 0.03]
			]),
			m
		),
		bar(0.012, 0.8, m, [0, 0.4, 0], 'y', 8),
		...[0, 1, 2, 3].map((i) => {
			const a = (i / 4) * Math.PI * 2;
			const b = bar(0.006, 0.1, m, [Math.cos(a) * 0.045, 0.74, Math.sin(a) * 0.045], 'y', 5);
			b.rotation.set(Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9);
			return b;
		}),
		mesh(
			lathe(
				'court-tophat',
				[
					[0, 0],
					[0.07, 0],
					[0.07, 0.006],
					[0.04, 0.008],
					[0.042, 0.1],
					[0, 0.1]
				],
				16
			),
			black,
			[0.08, 0.76, 0]
		),
		mesh(
			lathe(
				'court-bowler',
				[
					[0, 0],
					[0.06, 0],
					[0.06, 0.006],
					[0.04, 0.01],
					[0.042, 0.04],
					[0.02, 0.065],
					[0, 0.066]
				],
				16
			),
			black,
			[-0.08, 0.72, 0]
		),
		bar(0.01, 0.4, black, [0.05, 0.2, 0.06], 'y', 6)
	]);
};

/** A round wall clock with a brass bezel (the jury room's time), back on z = 0. */
export const wallClock = (): Group => {
	const face = mesh(
		lathe(
			'court-clockface',
			[
				[0, 0],
				[0.1, 0],
				[0.1, 0.02],
				[0, 0.02]
			],
			24
		),
		painted('#f2ead8', undefined, 0.4)
	);
	face.rotation.x = Math.PI / 2;
	const rim = mesh(lathe('court-clockrim', ringProfile(0.1, 0.012), 24), brass());
	rim.rotation.x = Math.PI / 2;
	rim.position.z = 0.02;
	const hand = (len: number, a: number): Object3D => {
		const b = block([0.006, len, 0.003], painted('#151214'), [0, 0, 0.024], 0.001);
		const g = group([b]);
		g.rotation.z = a;
		return g;
	};
	return group([face, rim, hand(0.07, -2.4), hand(0.05, 0.6)]);
};
