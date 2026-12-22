/**
 * SPIKE-002 round 5 (throwaway): the steampunk office's ornaments, one builder each, for the wiring
 * in `ui-themes.ts` (Gearwright & Co.: walnut, brass, oxblood enamel, gilt serif capitals):
 * - `gearPlate`: an oxblood enamel plate with gilt serif capitals in a brass frame, two brass
 *   screws (room plates on the walls, name plates on the shelf's lips).
 * - `gearRim`: the board's rim as a French-polished walnut band between two brass lines, and
 *   under every letter an ebony cartouche edged in brass, so the cream letters always read: cream on
 *   near-black, whatever the light (Top and Iso, day and night).
 * - `GEAR_RIM`: the rim's lettering and colours (cream ink with a dark edge, amber when lit).
 * - `gearCase`: the doll shelf as a walnut pigeonhole cabinet: a dark green-baize back, brass
 *   dividers between the two slots of each row, brass corner brackets by every name plate, a
 *   cornice, a plinth on turned feet; on top a banker's lamp glowing green-gold and a stack of
 *   leather ledgers.
 */
import {
	type BufferGeometry,
	ExtrudeGeometry,
	Group,
	LatheGeometry,
	type Mesh,
	MeshPhysicalMaterial,
	MeshStandardMaterial,
	type Object3D,
	Path,
	Shape,
	Vector2
} from 'three';
import { ball, lathe, merge, mesh, rbox } from './kit.ts';
import type { PlateBuilder } from './ui-plates.ts';
import type { CaseStyle } from './ui-shelf.ts';
import { uiPhys } from './ui-mats.ts';
import { FONTS, ink, type Lettering, sdf, widthOf } from './ui-text.ts';

type V2 = [number, number];

// ---------------------------------------------------------------------------------------------
// Room plates
// ---------------------------------------------------------------------------------------------

const GILT: Lettering = { font: FONTS.cinzel700, spacing: 0.08, upper: true, em: 0.9 };

/** The enamel plate: gilt serif capitals on oxblood enamel, a brass frame, two brass screws. */
export const gearPlate: PlateBuilder = (name, onSync) => {
	const w = widthOf(name, 0.085, GILT) + 0.2;
	const h = 0.15;
	const t = sdf(name, 0.085, '#f2d58a', GILT, ink(0.35), onSync);
	t.position.set(0, -0.002, 0.017);
	const frame = uiPhys('office-plate-brass', { color: '#d9ad55', metalness: 1, roughness: 0.3 });
	const enamel = uiPhys('office-plate-enamel', {
		color: '#5a1612',
		roughness: 0.3,
		clearcoat: 0.8,
		clearcoatRoughness: 0.15
	});
	const g = new Group();
	g.add(
		mesh(rbox(w + 0.03, h + 0.03, 0.014, 0.01), frame, [0, 0, -0.002]),
		mesh(rbox(w, h, 0.014, 0.006), enamel, [0, 0, 0.004]),
		...[-1, 1].map((s) => {
			const m = mesh(ball(0.011, 10), frame, [s * (w / 2 - 0.035), 0, 0.012]);
			m.scale.z = 0.4;
			return m;
		}),
		t
	);
	g.rotation.order = 'YXZ';
	return g;
};

// ---------------------------------------------------------------------------------------------
// The rim
// ---------------------------------------------------------------------------------------------

/** Where the letters sit and the band's inner and outer half-width (as in ui-rim.ts). */
const RIM = 2.86;
const IN = 2.66;
const OUT = 3.05;
/** The four sides' turns: front (+z) and back carry the columns, right (+x) and left the rows. */
const SIDES = [0, Math.PI, Math.PI / 2, -Math.PI / 2];

/** A square ring lying flat from y = 0 to `h`, between half-widths `inner` and `outer`. */
const ring = (inner: number, outer: number, h: number): BufferGeometry => {
	const sq = (p: Shape | Path, r: number, cw: boolean): void => {
		const pts: V2[] = [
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
	const s = new Shape();
	sq(s, outer, false);
	const hole = new Path();
	sq(hole, inner, true);
	s.holes.push(hole);
	const g = new ExtrudeGeometry(s, { depth: h, bevelEnabled: false });
	g.rotateX(-Math.PI / 2);
	return g;
};

/** The rim's lettering: cream with a dark edge on the ebony cartouches, amber when the tile under the pointer lights it. */
export const GEAR_RIM = {
	letters: {
		font: FONTS.cinzel800,
		spacing: 0.04,
		em: 0.9,
		outline: { width: '4%', color: '#120a06' }
	} as Lettering,
	ink: '#f6e6c0',
	lit: '#ffcf6a',
	glow: ['#ffa020', 2.2] as [string, number],
	top: 0.0105
};

/**
 * The band: polished walnut between two brass lines, and under each of the five letters on every
 * side an ebony cartouche with a thin brass edge; matte standard walnut (it fills a lot of screen).
 * Baked into one mesh per material; the group owns its geometry (`userData.owned`).
 */
export const gearRim = (): Group => {
	const temp = [ring(IN, OUT, 0.008), ring(2.69, 2.702, 0.0086), ring(3.012, 3.024, 0.0086)];
	const walnut = uiPhys('office-rim-walnut', { color: '#3e2414', roughness: 0.5 });
	const brass = uiPhys('office-rim-brass', { color: '#d4a64e', metalness: 1, roughness: 0.35 });
	const ebony = uiPhys('office-rim-ebony', { color: '#140c08', roughness: 0.45 });
	const edge = rbox(0.33, 0.0015, 0.27, 0.03);
	const plate = rbox(0.3, 0.0022, 0.24, 0.025);
	const sides: Object3D[] = SIDES.map((a) => {
		const g = new Group();
		g.rotation.y = a;
		g.add(
			...[-2, -1, 0, 1, 2].flatMap((x) => [
				mesh(edge, brass, [x, 0.0083, RIM], 0, false),
				mesh(plate, ebony, [x, 0.0094, RIM], 0, false)
			])
		);
		return g;
	});
	const g = new Group();
	g.add(mesh(temp[0], walnut), mesh(temp[1], brass), mesh(temp[2], brass), ...sides);
	const out = merge(g);
	for (const t of temp) t.dispose();
	out.traverse((o) => {
		const m = o as Mesh;
		if (m.isMesh) m.castShadow = false;
	});
	out.userData.owned = true;
	return out;
};

// ---------------------------------------------------------------------------------------------
// The shelf case
// ---------------------------------------------------------------------------------------------

/** The doll shelf as a walnut pigeonhole cabinet with brass fittings and a dark baize back. */
export const gearCase: CaseStyle = {
	crest: { scale: 1.3, drop: 0.2 },
	light: {
		key: ['#ffe2b8', 2.4],
		hemi: ['#fff0dc', '#2a1a10', 0.7],
		lamp: ['#ffcf8a', 3.2],
		env: 0.25
	},
	build: (k) => {
		const { W, D, ROW, bodyTop, bodyBottom } = k;
		const walnut = k.own(
			new MeshPhysicalMaterial({
				color: '#4a2a16',
				roughness: 0.45,
				clearcoat: 0.8,
				clearcoatRoughness: 0.2
			})
		);
		const walnut2 = k.own(
			new MeshPhysicalMaterial({
				color: '#5e3820',
				roughness: 0.45,
				clearcoat: 0.8,
				clearcoatRoughness: 0.2
			})
		);
		const baize = k.own(new MeshStandardMaterial({ color: '#1d3a28', roughness: 0.95 }));
		const brass = k.own(
			new MeshPhysicalMaterial({ color: '#d4a64e', metalness: 1, roughness: 0.3 })
		);
		const bodyH = bodyTop - bodyBottom;
		const bodyY = (bodyTop + bodyBottom) / 2;
		// carcass: a dark baize back, walnut sides with brass-capped front edges
		k.box(W, bodyH, 0.04, 0.006, baize, [0, bodyY, -D / 2]);
		for (const s of [-1, 1]) {
			k.box(0.1, bodyH + 0.08, D, 0.016, walnut, [s * (W / 2 + 0.04), bodyY, 0]);
			k.box(0.05, bodyH + 0.08, 0.05, 0.02, walnut2, [s * (W / 2 + 0.04), bodyY, D / 2 + 0.01]);
		}
		// cornice: two steps and a brass rail
		const corniceY = bodyTop + 0.05;
		k.box(W + 0.24, 0.1, D + 0.1, 0.025, walnut, [0, corniceY, 0.02]);
		k.box(W + 0.32, 0.05, D + 0.16, 0.02, walnut2, [0, corniceY + 0.07, 0.04]);
		k.box(W + 0.22, 0.016, 0.02, 0.006, brass, [0, corniceY - 0.03, D / 2 + 0.08]);
		// plinth on four turned feet
		k.box(W + 0.28, 0.14, D + 0.12, 0.025, walnut, [0, bodyBottom - 0.07, 0.02]);
		const foot = lathe(
			'ui-office-foot',
			[
				[0, 0],
				[0.05, 0],
				[0.07, 0.04],
				[0.05, 0.08],
				[0.06, 0.12],
				[0, 0.12]
			],
			16
		);
		for (const sx of [-1, 1])
			for (const sz of [-1, 1])
				k.part(foot, walnut2, [
					sx * (W / 2 + 0.04),
					bodyBottom - 0.26,
					sz * (D / 2 - 0.04)
				]).castShadow = false;
		// on top: a banker's lamp and a stack of leather ledgers
		const top = corniceY + 0.095;
		const lx = W / 2 - 0.42;
		k.part(
			lathe(
				'ui-office-lampfoot',
				[
					[0, 0],
					[0.16, 0],
					[0.16, 0.03],
					[0.06, 0.06],
					[0, 0.06]
				],
				20
			),
			brass,
			[lx, top, -0.05]
		);
		k.box(0.025, 0.36, 0.025, 0.008, brass, [lx, top + 0.22, -0.08]);
		const shade = k.temp(
			new LatheGeometry(
				[
					[0, -0.2],
					[0.11, -0.2],
					[0.11, 0.2],
					[0, 0.2]
				].map(([x, y]) => new Vector2(x, y)),
				16,
				Math.PI / 2,
				Math.PI
			)
		);
		const green = k.own(
			new MeshPhysicalMaterial({ color: '#1f6a3a', roughness: 0.15, clearcoat: 1 })
		);
		k.part(shade, green, [lx, top + 0.42, 0.0]).rotation.z = Math.PI / 2;
		const glowM = k.own(
			new MeshStandardMaterial({
				color: '#fff2d0',
				emissive: '#ffd890',
				emissiveIntensity: 1.8
			})
		);
		k.box(0.38, 0.01, 0.18, 0.004, glowM, [lx, top + 0.41, 0.0]).castShadow = false;
		let y = top;
		for (const [c, h] of [
			['#5e1a16', 0.08],
			['#2c4a34', 0.07],
			['#24324e', 0.09],
			['#8a4520', 0.07]
		] as [string, number][]) {
			const m = k.own(
				new MeshPhysicalMaterial({
					color: c,
					roughness: 0.5,
					clearcoat: 0.35,
					clearcoatRoughness: 0.4
				})
			);
			k.box(0.56, h, 0.4, 0.012, m, [-W / 2 + 0.45, y + h / 2, -0.02]);
			y += h;
		}
		const screw = lathe(
			'ui-office-screw',
			[
				[0, 0],
				[0.02, 0],
				[0.02, 0.01],
				[0, 0.01]
			],
			12
		);
		return {
			board: walnut,
			lip: walnut2,
			// a walnut divider with a brass edge between the two slots of every row
			row: (yy) => {
				k.box(0.04, ROW - 0.08, D - 0.08, 0.008, walnut, [0, yy + (ROW - 0.08) / 2, -0.03]);
				k.box(0.05, ROW - 0.08, 0.02, 0.006, brass, [0, yy + (ROW - 0.08) / 2, D / 2 - 0.06]);
			},
			// two brass screws hold each name plate
			place: (x, yy) => {
				for (const sx of [-1, 1]) {
					const sc = k.part(screw, brass, [x + sx * 0.5, yy - 0.045, D / 2 + 0.015]);
					sc.rotation.x = Math.PI / 2;
				}
			}
		};
	}
};
