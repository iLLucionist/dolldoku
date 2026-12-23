/**
 * SPIKE-009 (throwaway): the courthouse's holding cells and its world. Cells: iron bars with a cell
 * door (one left ajar: the story), an iron cot with a straw tick, a slop bucket, the gaoler's table
 * with his lantern and register, the key ring on its hook (the ambient layer sways it), a barred
 * window. World: the house stands on a judge's desk: a green leather blotter with gilt tooling, and
 * round it, at desk scale, a giant gavel and sound block, a cut-glass inkwell with a quill, briefs in
 * pink tape, red wax seals and a seal, and a giant green banker's lamp lighting it all at night.
 * Front toward +z, origin on the floor (desk props: on the desk top).
 */
import {
	ExtrudeGeometry,
	type Group,
	MeshStandardMaterial,
	type Object3D,
	Path,
	Shape
} from 'three';
import { anchor } from './ambient.ts';
import {
	block,
	brass,
	ceramic,
	fabric,
	glass,
	glow,
	group,
	iron,
	lathe,
	leaf,
	leafMat,
	mesh,
	painted,
	rbox,
	slab,
	wood
} from './kit.ts';
import { bar } from './victorian.ts';
import { brief, keyRingModel, quillModel, standIn } from './theme-courthouse-kit.ts';
import { blotter } from './theme-courthouse-tex.ts';

type V3 = [number, number, number];

/** Places a piece at a local point with a y turn. */
const at3 = (o: Object3D, p: V3, rotY = 0): Object3D => {
	o.position.set(...p);
	o.rotation.y = rotY;
	return o;
};

// ---------------------------------------------------------------------------------------------
// Cells
// ---------------------------------------------------------------------------------------------

/**
 * A run of iron bars `len` long along x, `h` high, with top, middle and bottom rails; a door gap of
 * `door` width at `doorAt` (x), its barred door swung open by `open` radians (0 = shut).
 */
export const bars = (len: number, h: number, doorAt: number, door: number, open: number): Group => {
	const m = iron();
	const gap = 0.055;
	const run = (from: number, to: number): Object3D[] => [
		...Array.from({ length: Math.max(1, Math.round((to - from) / gap)) }, (_, i) =>
			bar(0.006, h, m, [from + gap / 2 + i * gap, h / 2, 0], 'y', 5)
		),
		...[0.02, h * 0.55, h - 0.02].map((y) =>
			block([to - from, 0.018, 0.022], m, [(from + to) / 2, y - 0.009, 0], 0.003)
		)
	];
	const d0 = doorAt - door / 2;
	const d1 = doorAt + door / 2;
	const leafDoor = group(run(0, door).map((o) => o));
	leafDoor.add(block([0.03, 0.05, 0.03], brass(), [door - 0.03, h * 0.5, 0.02], 0.004));
	const hinge = group([leafDoor], [d0, 0, 0]);
	hinge.rotation.y = -open;
	return group([
		...run(-len / 2, d0),
		...run(d1, len / 2),
		block([0.03, h, 0.03], m, [d0 - 0.015, 0, 0], 0.004),
		block([0.03, h, 0.03], m, [d1 + 0.015, 0, 0], 0.004),
		hinge
	]);
};

/** An iron cot: a flat iron frame on short legs, a straw tick and a grey blanket folded at its foot. */
export const cot = (): Group => {
	const m = iron();
	return group([
		...[-1, 1].flatMap((sx) =>
			[-1, 1].map((sz) => bar(0.008, 0.14, m, [sx * 0.33, 0.07, sz * 0.13], 'y', 5))
		),
		block([0.7, 0.02, 0.28], m, [0, 0.12, 0], 0.004),
		block([0.66, 0.05, 0.26], fabric('#c8b47a'), [0, 0.14, 0], 0.02),
		block([0.2, 0.04, 0.27], fabric('#6a6c66'), [0.22, 0.19, 0], 0.015),
		block([0.14, 0.035, 0.18], fabric('#d8ccaa'), [-0.25, 0.19, 0], 0.015)
	]);
};

/** A wooden slop bucket with iron hoops. */
export const bucket = (): Group =>
	group([
		mesh(
			lathe('court-bucket', [
				[0, 0],
				[0.05, 0],
				[0.06, 0.1],
				[0.055, 0.1],
				[0.045, 0.01],
				[0, 0.01]
			]),
			wood('#6a4a2a', undefined, 0.3)
		),
		...[0.02, 0.08].map((y) =>
			mesh(
				lathe(`court-hoop${y}`, [
					[0.051 + y * 0.1, y],
					[0.054 + y * 0.1, y],
					[0.054 + y * 0.1, y + 0.01],
					[0.051 + y * 0.1, y + 0.01]
				]),
				iron()
			)
		)
	]);

/** A tin lantern with a glass chimney; its flame and glow are ambient anchors. */
export const tinLantern = (): Group =>
	group([
		mesh(
			lathe('court-lanternfoot', [
				[0, 0],
				[0.04, 0],
				[0.04, 0.025],
				[0, 0.025]
			]),
			painted('#3a3a36', undefined, 0.4)
		),
		mesh(
			lathe('court-lanternglass', [
				[0.022, 0.025],
				[0.034, 0.06],
				[0.034, 0.09],
				[0.02, 0.12]
			]),
			glow('#fff1c8', '#ffb050', 2.0),
			[0, 0, 0],
			0,
			false
		),
		...[-1, 1].map((s) => bar(0.0025, 0.1, iron(), [s * 0.037, 0.075, 0], 'y', 4)),
		mesh(
			lathe('court-lanterncap', [
				[0, 0.12],
				[0.04, 0.12],
				[0.02, 0.15],
				[0, 0.155]
			]),
			painted('#3a3a36', undefined, 0.4)
		),
		anchor(
			'flame',
			{ label: 'Lanterns', width: 0.014, height: 0.035, speed: 0.7, nudge: 0.04 },
			[0, 0.05, 0]
		),
		anchor(
			'glow',
			{ label: 'Lanterns', radius: 0.28, color: '#ffb050', strength: 0.24, lift: 0.002 },
			[0, 0, 0]
		)
	]);

/** The gaoler's table: a plain deal table with his lantern, the cells' register and a tin mug; a stool. */
export const gaolersTable = (): Group => {
	const deal = wood('#a8875a', undefined, 0.3);
	return group([
		...[-1, 1].flatMap((sx) =>
			[-1, 1].map((sz) => block([0.025, 0.28, 0.025], deal, [sx * 0.2, 0, sz * 0.12], 0.004))
		),
		block([0.46, 0.025, 0.3], deal, [0, 0.28, 0], 0.005),
		at3(tinLantern(), [-0.13, 0.305, -0.05]),
		block([0.14, 0.03, 0.19], painted('#3a2416', undefined, 0.6), [0.08, 0.305, 0.02], 0.004),
		mesh(
			lathe('court-tinmug', [
				[0, 0],
				[0.022, 0],
				[0.022, 0.04],
				[0, 0.04]
			]),
			ceramic('#9aa0a0'),
			[0.18, 0.305, -0.08]
		),
		at3(
			group([
				mesh(slab(0.16, 0.16, 0.025, 0.06, 0.008), deal, [0, 0.17, 0]),
				...[0, 1, 2].map((i) => {
					const a = (i / 3) * Math.PI * 2;
					const b = bar(0.01, 0.18, deal, [Math.cos(a) * 0.05, 0.085, Math.sin(a) * 0.05], 'y', 5);
					b.rotation.set(Math.sin(a) * 0.15, 0, -Math.cos(a) * 0.15);
					return b;
				})
			]),
			[0.05, 0, 0.3]
		)
	]);
};

/** The key ring on its wall hook (hung on a wall): the stand-in and the anchor the ambient layer swings. */
export const keyHook = (): Group =>
	group([
		block([0.06, 0.08, 0.016], wood('#4a3220'), [0, -0.04, 0.008], 0.004),
		bar(0.004, 0.03, iron(), [0, 0, 0.025], 'z', 5),
		at3(standIn(keyRingModel(), 'Keys'), [0, 0, 0.04]),
		anchor('keys', { label: 'Keys' }, [0, 0, 0.04])
	]);

/** A small barred cell window, high in the wall: glass glowing, an iron frame, four bars. */
export const cellWindow = (w: number, h: number): Group => {
	const m = iron();
	return group([
		mesh(rbox(w, h, 0.01, 0.002), glow('#dfe8ee', '#e8f0ff', 0.9), [0, h / 2, -0.02], 0, false),
		...Array.from({ length: 4 }, (_, i) =>
			bar(0.008, h, m, [-w / 2 + ((i + 0.5) * w) / 4, h / 2, 0.02], 'y', 5)
		),
		block([w + 0.04, 0.02, 0.03], m, [0, 0, 0.02], 0.004),
		block([w + 0.04, 0.02, 0.03], m, [0, h - 0.02, 0.02], 0.004),
		block([w + 0.1, 0.03, 0.1], painted('#cfc8b4'), [0, -0.03, 0.03], 0.006)
	]);
};

// ---------------------------------------------------------------------------------------------
// The world: the judge's desk
// ---------------------------------------------------------------------------------------------

/**
 * The blotter under the house: a green leather frame with gilt tooling and dark leather corners,
 * open in the middle (the house's base covers it), so nothing inside the house finds it as a surface.
 */
export const blotterPad = (w: number, open: number): Group => {
	const corner = painted('#3a1a10', undefined, 0.5);
	const sq = (p: Shape | Path, r: number, cw: boolean): void => {
		const pts: [number, number][] = [
			[-r, -r],
			[r, -r],
			[r, r],
			[-r, r]
		];
		const o = cw ? pts.reverse() : pts;
		p.moveTo(...o[0]);
		for (const q of o.slice(1)) p.lineTo(...q);
		p.closePath();
	};
	const shape = new Shape();
	sq(shape, w / 2, false);
	const hole = new Path();
	sq(hole, open / 2, true);
	shape.holes.push(hole);
	const g = new ExtrudeGeometry(shape, { depth: 0.016, bevelEnabled: false });
	g.rotateX(-Math.PI / 2);
	// the one blotter texture spans the whole pad
	const pos = g.attributes.position;
	const uv = g.attributes.uv;
	for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) / w + 0.5, 0.5 - pos.getZ(i) / w);
	return group([
		mesh(g, new MeshStandardMaterial({ map: blotter(91), roughness: 0.75 }), [0, 0, 0], 0, false),
		...[-1, 1].flatMap((sx) =>
			[-1, 1].map((sz) =>
				mesh(
					slab(0.7, 0.7, 0.02, 0.02, 0.006),
					corner,
					[sx * (w / 2 - 0.32), 0, sz * (w / 2 - 0.32)],
					0,
					false
				)
			)
		)
	]);
};

/** A giant gavel lying on the desk, at desk scale (its head about a room wide). */
export const giantGavel = (): Group => {
	const m = wood('#4a1e10', undefined, 1.6);
	const head = mesh(
		lathe(
			'court-giantgavel',
			[
				[0, -0.55],
				[0.26, -0.55],
				[0.3, -0.48],
				[0.3, -0.1],
				[0.27, -0.06],
				[0.27, 0.06],
				[0.3, 0.1],
				[0.3, 0.48],
				[0.26, 0.55],
				[0, 0.55]
			],
			24
		),
		m,
		[0, 0.3, 0]
	);
	head.rotation.x = Math.PI / 2;
	const handle = mesh(
		lathe(
			'court-giantgavelhandle',
			[
				[0, 0],
				[0.09, 0],
				[0.1, 0.1],
				[0.07, 0.4],
				[0.08, 1.5],
				[0.06, 1.6],
				[0, 1.6]
			],
			16
		),
		m,
		[0, 0.3, 0]
	);
	handle.rotation.z = -Math.PI / 2;
	return group([
		head,
		handle,
		...[-0.12, 0.12].map((z) =>
			mesh(
				lathe(
					'court-gband',
					[
						[0.302, -0.02],
						[0.31, -0.02],
						[0.31, 0.02],
						[0.302, 0.02]
					],
					24
				),
				brass(),
				[0, 0.3, z]
			).rotateX(Math.PI / 2)
		)
	]);
};

/** The giant sound block the gavel strikes. */
export const soundBlock = (): Group =>
	group([
		mesh(
			lathe(
				'court-giantblock',
				[
					[0, 0],
					[0.62, 0],
					[0.66, 0.06],
					[0.64, 0.16],
					[0.58, 0.2],
					[0, 0.2]
				],
				32
			),
			wood('#4a1e10', undefined, 1.6)
		)
	]);

/** A cut-glass inkwell with a brass lid flipped open and a giant quill standing in it. */
export const giantInkwell = (): Group => {
	const quill = quillModel();
	quill.scale.setScalar(11);
	return group([
		mesh(
			lathe(
				'court-giantink',
				[
					[0, 0],
					[0.42, 0],
					[0.45, 0.05],
					[0.45, 0.42],
					[0.3, 0.5],
					[0.14, 0.52],
					[0.14, 0.58],
					[0, 0.58]
				],
				10
			),
			glass('#3a4a58')
		),
		mesh(
			lathe(
				'court-giantink-in',
				[
					[0, 0.05],
					[0.38, 0.05],
					[0.38, 0.3],
					[0, 0.3]
				],
				10
			),
			painted('#0c0c1c', undefined, 0.2)
		),
		mesh(
			lathe(
				'court-giantlid',
				[
					[0, 0],
					[0.17, 0],
					[0.17, 0.04],
					[0, 0.06]
				],
				16
			),
			brass(),
			[0.2, 0.6, 0]
		),
		at3(quill, [0, 0.55, 0], 0.6)
	]);
};

/** Wax: a red seal pressed on a ribbon tag, desk scale. */
export const waxSeal = (seed: number): Group => {
	const red = ceramic('#a0141a');
	return group([
		mesh(
			lathe(
				`court-seal${seed % 3}`,
				[
					[0, 0],
					[0.16 + (seed % 3) * 0.02, 0],
					[0.17 + (seed % 3) * 0.02, 0.025],
					[0.12, 0.04],
					[0, 0.04]
				],
				18
			),
			red
		),
		block([0.08, 0.008, 0.4], fabric('#d86a86'), [0.0, 0.0, 0.22], 0.003)
	]);
};

/** A brass seal (the desk seal) with a turned ebony handle, standing. */
export const deskSeal = (): Group =>
	group([
		mesh(
			lathe(
				'court-desksealfoot',
				[
					[0, 0],
					[0.16, 0],
					[0.16, 0.08],
					[0.08, 0.12],
					[0, 0.12]
				],
				20
			),
			brass()
		),
		mesh(
			lathe(
				'court-desksealhandle',
				[
					[0, 0.12],
					[0.06, 0.12],
					[0.09, 0.4],
					[0.05, 0.6],
					[0.1, 0.72],
					[0, 0.8]
				],
				16
			),
			painted('#1a1210', undefined, 0.3)
		)
	]);

/** A stack of briefs in pink tape, desk scale. */
export const briefStack = (): Group =>
	group(
		[0, 1, 2, 3].map((i) => {
			const b = brief(1.1, 1.5, 0.12, 200 + i);
			b.position.set((i % 2) * 0.06 - 0.03, i * 0.12, (i % 3) * 0.04);
			b.rotation.y = (i - 1.5) * 0.12;
			return b;
		})
	);

/** The giant green banker's lamp on the desk behind the house: the world's night light. */
export const giantBankersLamp = (): Group => {
	const shade = mesh(
		lathe(
			'court-giantshade',
			[
				[0, 0.5],
				[0.3, 0.48],
				[0.85, 0.12],
				[0.9, 0],
				[0.0, 0.08]
			],
			28
		),
		ceramic('#1f6a3a'),
		[0, 1.45, 0]
	);
	shade.scale.set(1.5, 1, 0.75);
	return group([
		mesh(
			lathe(
				'court-giantlampfoot',
				[
					[0, 0],
					[0.6, 0],
					[0.6, 0.08],
					[0.25, 0.2],
					[0, 0.2]
				],
				24
			),
			brass()
		),
		bar(0.06, 1.3, brass(), [0, 0.8, -0.2], 'y', 10),
		shade,
		mesh(slab(2.2, 0.9, 0.02, 0.2, 0.006), glow('#fff6dc', '#ffe0a0', 2.4), [0, 1.43, 0], 0, false),
		anchor(
			'glow',
			{
				label: 'Lamps',
				radius: [2.4, 1.6],
				color: '#ffd890',
				strength: 0.2,
				mode: 'breathe',
				day: 0.0,
				speed: 0.3
			},
			[0, 0, 0.3]
		)
	]);
};

/** A pair of pince-nez left on the desk, desk scale (a nod to the judge). */
export const pinceNez = (): Group => {
	const m = brass();
	return group([
		...[-1, 1].map((s) =>
			mesh(
				lathe(
					'court-lens',
					[
						[0, 0],
						[0.2, 0],
						[0.2, 0.02],
						[0, 0.02]
					],
					20
				),
				glass('#c8d8e0'),
				[s * 0.24, 0, 0]
			)
		),
		...[-1, 1].map((s) =>
			mesh(
				lathe(
					'court-lensrim',
					[
						[0.2, 0],
						[0.22, 0],
						[0.22, 0.025],
						[0.2, 0.025]
					],
					20
				),
				m,
				[s * 0.24, 0, 0]
			)
		),
		bar(0.015, 0.1, m, [0, 0.03, 0], 'x', 6)
	]);
};

/** A sprig of laurel on the desk: a few leaves (the wreath the court gilds). Small, for colour. */
export const laurel = (): Group =>
	group(
		Array.from({ length: 9 }, (_, i) => {
			const l = mesh(leaf(0.28, 0.08, 0.15), leafMat('#3a5a2a'), [
				i * 0.12 - 0.5,
				0.01,
				((i % 2) * 2 - 1) * 0.06
			]);
			l.rotation.y = ((i % 2) * 2 - 1) * 0.7;
			return l;
		})
	);
