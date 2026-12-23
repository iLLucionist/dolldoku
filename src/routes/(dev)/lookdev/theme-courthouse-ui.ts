/**
 * SPIKE-009 (throwaway): the courthouse's ornaments, one builder each, for the wiring in
 * `ui-themes.ts` (oak, gilt, green leather, a legal serif):
 * - `courtPlate`: a carved fumed-oak board with gilt serif capitals on a bottle-green leather inlay,
 *   a gilt fillet round it, two brass pins (room plates on the walls, name plates in the jury box).
 * - `courtRim`: the board's rim as a fumed-oak band between two gilt fillets, and under every letter a
 *   bottle-green leather inlay tooled in gilt, so the gilt letters always read: light on dark green,
 *   whatever the light (Top and Iso, day and night).
 * - `COURT_RIM`: the rim's lettering and colours (gilt ink with a dark edge, a warm gas-lamp amber
 *   when lit).
 * - `juryBox`: the doll shelf as the jury box: a panelled oak box with turned corner posts and gilt
 *   finials, a scarlet-cushioned bench behind each row of dolls, panelled oak backs, a brass rail with
 *   a scarlet curtain along the top, the royal crown on a cartouche over it, a panelled front.
 */
import {
	type BufferGeometry,
	ExtrudeGeometry,
	Group,
	type Mesh,
	MeshPhysicalMaterial,
	type Object3D,
	Path,
	Shape
} from 'three';
import { ball, lathe, merge, mesh, rbox } from './kit.ts';
import type { PlateBuilder } from './ui-plates.ts';
import type { CaseStyle } from './ui-shelf.ts';
import { uiPhys } from './ui-mats.ts';
import { FONTS, ink, type Lettering, sdf, widthOf } from './ui-text.ts';

type V2 = [number, number];

const OAK = '#3b2817';
const GILT_C = '#e8c770';

// ---------------------------------------------------------------------------------------------
// Room plates
// ---------------------------------------------------------------------------------------------

const LEGAL: Lettering = { font: FONTS.cinzel700, spacing: 0.08, upper: true, em: 0.9 };

/** The court plate: gilt capitals on green leather inlaid in a carved oak board, a gilt fillet, two pins. */
export const courtPlate: PlateBuilder = (name, onSync) => {
	const w = widthOf(name, 0.08, LEGAL) + 0.2;
	const h = 0.15;
	const t = sdf(name, 0.08, GILT_C, LEGAL, ink(0.35, ['#3a2808', 0.2]), onSync);
	t.position.set(0, -0.002, 0.018);
	const oak = uiPhys('court-plate-oak', {
		color: OAK,
		roughness: 0.5,
		clearcoat: 0.7,
		clearcoatRoughness: 0.25
	});
	const leather = uiPhys('court-plate-leather', {
		color: '#1c4430',
		roughness: 0.55,
		clearcoat: 0.3
	});
	const gilt = uiPhys('court-plate-gilt', { color: '#d4a64e', metalness: 1, roughness: 0.35 });
	const g = new Group();
	g.add(
		mesh(rbox(w + 0.05, h + 0.05, 0.018, 0.012), oak, [0, 0, -0.003]),
		mesh(rbox(w - 0.01, h - 0.01, 0.014, 0.004), gilt, [0, 0, 0.003]),
		mesh(rbox(w - 0.02, h - 0.02, 0.014, 0.003), leather, [0, 0, 0.005]),
		...[-1, 1].map((s) => {
			const m = mesh(ball(0.009, 10), gilt, [s * (w / 2 + 0.002), 0, 0.012]);
			m.scale.z = 0.5;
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

/** The rim's lettering: gilt with a dark edge on the green leather inlays, gas-lamp amber when lit. */
export const COURT_RIM = {
	letters: {
		font: FONTS.cinzel800,
		spacing: 0.04,
		em: 0.9,
		outline: { width: '4%', color: '#120a04' }
	} as Lettering,
	ink: '#f0d48a',
	lit: '#fff0c0',
	glow: ['#ffb040', 2.4] as [string, number],
	top: 0.0105
};

/**
 * The band: fumed oak between two gilt fillets, and under each of the five letters on every side a
 * bottle-green leather inlay with a thin gilt edge; matte standard oak (it fills a lot of screen).
 * Baked into one mesh per material; the group owns its geometry (`userData.owned`).
 */
export const courtRim = (): Group => {
	const temp = [ring(IN, OUT, 0.008), ring(2.69, 2.702, 0.0086), ring(3.012, 3.024, 0.0086)];
	const oak = uiPhys('court-rim-oak', { color: OAK, roughness: 0.55 });
	const gilt = uiPhys('court-rim-gilt', { color: '#d4a64e', metalness: 1, roughness: 0.35 });
	const leather = uiPhys('court-rim-leather', { color: '#14301f', roughness: 0.6 });
	const edge = rbox(0.33, 0.0015, 0.27, 0.02);
	const plate = rbox(0.3, 0.0022, 0.24, 0.018);
	const sides: Object3D[] = SIDES.map((a) => {
		const g = new Group();
		g.rotation.y = a;
		g.add(
			...[-2, -1, 0, 1, 2].flatMap((x) => [
				mesh(edge, gilt, [x, 0.0083, RIM], 0, false),
				mesh(plate, leather, [x, 0.0094, RIM], 0, false)
			])
		);
		return g;
	});
	const g = new Group();
	g.add(mesh(temp[0], oak), mesh(temp[1], gilt), mesh(temp[2], gilt), ...sides);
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
// The shelf: the jury box
// ---------------------------------------------------------------------------------------------

/** The doll shelf as the jury box: panelled oak, a scarlet-cushioned bench behind each row, a curtain rail. */
export const juryBox: CaseStyle = {
	crest: { scale: 1.3, drop: 0.2 },
	light: {
		key: ['#ffe6c0', 2.5],
		hemi: ['#fff0dc', '#2a1a10', 0.7],
		lamp: ['#ffcf8a', 3.0],
		env: 0.25
	},
	build: (k) => {
		const { W, D, ROW, bodyTop, bodyBottom } = k;
		const pol = (c: string): MeshPhysicalMaterial =>
			k.own(
				new MeshPhysicalMaterial({
					color: c,
					roughness: 0.45,
					clearcoat: 0.8,
					clearcoatRoughness: 0.2
				})
			);
		const oak = pol('#3b2817');
		const oak2 = pol('#4d3520');
		const scarlet = k.own(
			new MeshPhysicalMaterial({ color: '#8a1a16', roughness: 0.5, clearcoat: 0.35 })
		);
		const gilt = k.own(
			new MeshPhysicalMaterial({ color: '#d4a64e', metalness: 1, roughness: 0.32 })
		);
		const bodyH = bodyTop - bodyBottom;
		const bodyY = (bodyTop + bodyBottom) / 2;
		// the back: tall raised oak panels, three to a row
		k.box(W, bodyH, 0.04, 0.006, oak, [0, bodyY, -D / 2]);
		// sides with a moulded edge, turned corner posts with gilt finials
		for (const s of [-1, 1]) {
			k.box(0.1, bodyH + 0.08, D, 0.016, oak, [s * (W / 2 + 0.04), bodyY, 0]);
			const post = lathe(
				'ui-court-post',
				[
					[0, 0],
					[0.06, 0],
					[0.06, 0.06],
					[0.04, 0.1],
					[0.045, bodyH + 0.1],
					[0.06, bodyH + 0.16],
					[0, bodyH + 0.18]
				],
				14
			);
			k.part(post, oak2, [s * (W / 2 + 0.08), bodyBottom - 0.08, D / 2 + 0.02]);
			k.part(ball(0.06, 12), gilt, [s * (W / 2 + 0.08), bodyTop + 0.17, D / 2 + 0.02]);
		}
		// cornice, a brass curtain rail and a scarlet curtain hung along the top
		const corniceY = bodyTop + 0.05;
		k.box(W + 0.24, 0.1, D + 0.1, 0.025, oak, [0, corniceY, 0.02]);
		k.box(W + 0.32, 0.05, D + 0.16, 0.02, oak2, [0, corniceY + 0.07, 0.04]);
		k.box(W + 0.22, 0.016, 0.02, 0.006, gilt, [0, corniceY - 0.03, D / 2 + 0.08]);
		const top = corniceY + 0.095;
		for (const s of [-1, 1])
			k.box(0.03, 0.34, 0.03, 0.008, gilt, [s * (W / 2 - 0.05), top + 0.17, 0]);
		k.box(W - 0.06, 0.025, 0.025, 0.01, gilt, [0, top + 0.34, 0]);
		for (let i = 0; i < 14; i++)
			k.box(W / 14 - 0.01, 0.26, 0.03, 0.012, scarlet, [
				-W / 2 + (i + 0.5) * (W / 14),
				top + 0.19,
				(i % 2) * 0.02 - 0.01
			]);
		// the crown on a carved cartouche over the middle
		k.box(0.46, 0.3, 0.06, 0.04, oak2, [0, top + 0.18, 0.05]);
		k.part(
			lathe(
				'ui-court-crown',
				[
					[0, 0],
					[0.12, 0],
					[0.13, 0.04],
					[0.1, 0.12],
					[0.04, 0.16],
					[0, 0.18]
				],
				8
			),
			gilt,
			[0, top + 0.22, 0.08]
		);
		// the front: a panelled oak apron on a plinth
		k.box(W + 0.28, 0.14, D + 0.12, 0.025, oak, [0, bodyBottom - 0.07, 0.02]);
		for (let i = 0; i < 4; i++)
			k.box(W / 4 - 0.08, 0.08, 0.02, 0.008, oak2, [
				-W / 2 + (i + 0.5) * (W / 4),
				bodyBottom - 0.07,
				D / 2 + 0.09
			]);
		return {
			board: oak2,
			lip: oak,
			// each row: a scarlet-cushioned bench behind the dolls, its back panelled in oak
			row: (y) => {
				k.box(W - 0.04, 0.32, 0.16, 0.012, oak, [0, y + 0.16, -D / 2 + 0.11]);
				k.box(W - 0.08, 0.05, 0.15, 0.025, scarlet, [0, y + 0.345, -D / 2 + 0.11]);
				k.box(W - 0.06, 0.03, 0.05, 0.01, oak2, [0, y + ROW - 0.2, -D / 2 + 0.05]);
				for (let i = 0; i < 6; i++)
					k.box(W / 6 - 0.06, ROW - 0.7, 0.012, 0.006, oak2, [
						-W / 2 + (i + 0.5) * (W / 6),
						y + 0.55 + (ROW - 0.7) / 2,
						-D / 2 + 0.03
					]);
			},
			// a gilt pin each side of every name plate
			place: (x, yy) => {
				for (const sx of [-1, 1])
					k.part(ball(0.018, 8), gilt, [x + sx * 0.5, yy - 0.045, D / 2 + 0.015]);
			}
		};
	}
};
