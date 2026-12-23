/**
 * SPIKE-010 (throwaway): the ryokan's ornaments, one builder each, for the wiring in `ui-themes.ts`
 * (dark lacquer, gold, pale hinoki, a red seal):
 * - `ryokanPlate`: a kanban signboard: a pale hinoki board with the name brushed in sumi-black
 *   capitals, a dark timber frame, a small red seal at one end (room plates, shelf name plates).
 * - `ryokanRim`: the board's rim as black urushi lacquer between two thin gold lines, with a
 *   vermilion square under each corner; the letters in warm gold, so they read as light on near
 *   black in every light (Top and Iso, day and night).
 * - `RYOKAN_RIM`: the rim's lettering and colours (gold ink with a dark edge, maple orange when lit).
 * - `ryokanCase`: the doll shelf as a kaidan-dansu, the stepped chest of an inn's stair: dark
 *   keyaki with black iron corner fittings and ring pulls, a paper (shoji) back lit softly, and on
 *   its steps a maple bonsai and a stack of lacquer boxes.
 */
import {
	type BufferGeometry,
	ExtrudeGeometry,
	Group,
	type Mesh,
	MeshPhysicalMaterial,
	MeshStandardMaterial,
	type Object3D,
	Path,
	Shape,
	TorusGeometry
} from 'three';
import { ball, merge, mesh, rbox } from './kit.ts';
import type { PlateBuilder } from './ui-plates.ts';
import type { CaseStyle } from './ui-shelf.ts';
import { uiPhys } from './ui-mats.ts';
import { FONTS, ink, type Lettering, sdf, widthOf } from './ui-text.ts';
import { shoji } from './theme-ryokan-tex.ts';

type V2 = [number, number];

// ---------------------------------------------------------------------------------------------
// Room plates
// ---------------------------------------------------------------------------------------------

const BRUSHED: Lettering = { font: FONTS.cormorant700, spacing: 0.1, upper: true, em: 0.82 };

/** The kanban: sumi capitals on a pale hinoki board in a dark frame, a red seal at the right. */
export const ryokanPlate: PlateBuilder = (name, onSync) => {
	const w = widthOf(name, 0.095, BRUSHED) + 0.22;
	const h = 0.15;
	const t = sdf(name, 0.095, '#1a1410', BRUSHED, ink(0.7), onSync);
	t.position.set(-0.025, -0.004, 0.017);
	const frame = uiPhys('ryokan-plate-frame', {
		color: '#2a1c12',
		roughness: 0.4,
		clearcoat: 0.6,
		clearcoatRoughness: 0.3
	});
	const board = uiPhys('ryokan-plate-board', { color: '#e8d6b0', roughness: 0.7 });
	const seal = uiPhys('ryokan-plate-seal', { color: '#b8281e', roughness: 0.6 });
	const g = new Group();
	g.add(
		mesh(rbox(w + 0.035, h + 0.035, 0.016, 0.006), frame, [0, 0, -0.002]),
		mesh(rbox(w, h, 0.016, 0.004), board, [0, 0, 0.004]),
		mesh(rbox(0.04, 0.04, 0.004, 0.002), seal, [w / 2 - 0.05, -0.02, 0.013]),
		t
	);
	g.rotation.order = 'YXZ';
	return g;
};

// ---------------------------------------------------------------------------------------------
// The rim
// ---------------------------------------------------------------------------------------------

/** Where the letters sit and the band's inner and outer half-width (as in ui-rim.ts). */
const IN = 2.66;
const OUT = 3.05;
const RIM = 2.86;
/** The four corners. */
const CORNERS: V2[] = [
	[-1, -1],
	[1, -1],
	[1, 1],
	[-1, 1]
];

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

/** The rim's lettering: warm gold with a dark edge on the black lacquer, maple orange when lit. */
export const RYOKAN_RIM = {
	letters: {
		font: FONTS.cormorant700,
		spacing: 0.02,
		em: 0.8,
		outline: { width: '5%', color: '#0e0806' }
	} as Lettering,
	ink: '#f0d18a',
	lit: '#ffb060',
	glow: ['#ff6a20', 2.2] as [string, number],
	top: 0.0105
};

/**
 * The band: black urushi lacquer, satin (a mirror coat would turn grey under the day sky from Top),
 * two thin gold lines, a vermilion lacquer square at each corner with a gold boss. Baked into one
 * mesh per material; the group owns its geometry (`userData.owned`).
 */
export const ryokanRim = (): Group => {
	const temp = [ring(IN, OUT, 0.008), ring(2.69, 2.702, 0.0088), ring(3.012, 3.024, 0.0088)];
	const lacquer = uiPhys('ryokan-rim-urushi', {
		color: '#140c0a',
		roughness: 0.5,
		clearcoat: 0.25,
		clearcoatRoughness: 0.5
	});
	const gold = uiPhys('ryokan-rim-gold', { color: '#d4a64e', metalness: 1, roughness: 0.35 });
	const vermilion = uiPhys('ryokan-rim-shu', {
		color: '#9c2418',
		roughness: 0.5,
		clearcoat: 0.3,
		clearcoatRoughness: 0.5
	});
	const corners: Object3D[] = CORNERS.flatMap(([sx, sz]) => [
		mesh(rbox(0.3, 0.012, 0.3, 0.01), vermilion, [sx * RIM, 0.004, sz * RIM], 0, false),
		mesh(ball(0.035, 12), gold, [sx * RIM, 0.012, sz * RIM], 0, false)
	]);
	const g = new Group();
	g.add(mesh(temp[0], lacquer), mesh(temp[1], gold), mesh(temp[2], gold), ...corners);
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

/** The doll shelf as a kaidan-dansu (a stepped chest) in dark keyaki with black iron fittings. */
export const ryokanCase: CaseStyle = {
	crest: { scale: 1.3, drop: 0.2 },
	light: {
		key: ['#ffe8c8', 2.4],
		hemi: ['#fff2dc', '#3a2618', 0.75],
		lamp: ['#ffd8a0', 3],
		env: 0.25
	},
	build: (k) => {
		const { W, D, ROW, bodyTop, bodyBottom } = k;
		const keyaki = k.own(
			new MeshPhysicalMaterial({
				color: '#5a3420',
				roughness: 0.45,
				clearcoat: 0.8,
				clearcoatRoughness: 0.2
			})
		);
		const edge = k.own(
			new MeshPhysicalMaterial({
				color: '#2a1810',
				roughness: 0.4,
				clearcoat: 0.8,
				clearcoatRoughness: 0.2
			})
		);
		const ironM = k.own(
			new MeshStandardMaterial({ color: '#1c1a1a', metalness: 0.6, roughness: 0.5 })
		);
		const paper = k.own(shoji('#f4ecda', '#4a3020', 77));
		paper.repeat.set(W / 0.5, (bodyTop - bodyBottom) / 0.5);
		const back = k.own(
			new MeshStandardMaterial({
				map: paper,
				emissive: '#ffd8a0',
				emissiveIntensity: 0.12,
				emissiveMap: paper,
				roughness: 0.9
			})
		);
		const urushi = k.own(
			new MeshPhysicalMaterial({
				color: '#17100d',
				roughness: 0.3,
				clearcoat: 1,
				clearcoatRoughness: 0.1
			})
		);
		const shu = k.own(
			new MeshPhysicalMaterial({
				color: '#a3261b',
				roughness: 0.35,
				clearcoat: 1,
				clearcoatRoughness: 0.12
			})
		);
		const red = k.own(new MeshStandardMaterial({ color: '#b3241a', roughness: 0.7 }));
		const bodyH = bodyTop - bodyBottom;
		const bodyY = (bodyTop + bodyBottom) / 2;
		// carcass: a lit shoji back, keyaki sides with dark edges, a top and a plinth
		k.box(W, bodyH, 0.04, 0.006, back, [0, bodyY, -D / 2]);
		for (const s of [-1, 1]) {
			k.box(0.1, bodyH + 0.12, D, 0.012, keyaki, [s * (W / 2 + 0.05), bodyY + 0.02, 0]);
			k.box(0.03, bodyH + 0.12, 0.03, 0.006, edge, [s * (W / 2 + 0.085), bodyY + 0.02, D / 2]);
			// iron corner fittings top and bottom
			for (const y of [bodyTop + 0.02, bodyBottom + 0.02])
				k.box(0.13, 0.1, 0.02, 0.004, ironM, [s * (W / 2 + 0.05), y, D / 2 + 0.01]);
		}
		k.box(W + 0.24, 0.07, D + 0.06, 0.012, keyaki, [0, bodyTop + 0.06, 0.01]);
		k.box(W + 0.26, 0.02, D + 0.08, 0.006, edge, [0, bodyTop + 0.1, 0.01]);
		k.box(W + 0.24, 0.16, D + 0.04, 0.012, keyaki, [0, bodyBottom - 0.08, 0]);
		// the plinth's drawers: two fronts with iron ring pulls
		const ringG = k.temp(new TorusGeometry(0.03, 0.006, 6, 16));
		for (const s of [-1, 1]) {
			k.box(W / 2 - 0.06, 0.12, 0.02, 0.006, edge, [(s * W) / 4, bodyBottom - 0.08, D / 2 + 0.02]);
			k.box(0.08, 0.06, 0.008, 0.003, ironM, [(s * W) / 4, bodyBottom - 0.07, D / 2 + 0.034]);
			k.part(ringG, ironM, [(s * W) / 4, bodyBottom - 0.1, D / 2 + 0.04]);
		}
		// on top: the steps of the chest, a maple bonsai and a stack of lacquer boxes
		const top = bodyTop + 0.11;
		k.box(W / 2, 0.24, D - 0.08, 0.012, keyaki, [-W / 4, top + 0.12, -0.02]);
		k.box(W / 2 - 0.02, 0.02, D - 0.06, 0.004, edge, [-W / 4, top + 0.245, -0.02]);
		k.box(0.36, 0.05, 0.24, 0.01, edge, [W / 4, top + 0.025, -0.02]);
		k.box(
			0.3,
			0.04,
			0.18,
			0.01,
			k.own(new MeshStandardMaterial({ color: '#3a5a6a', roughness: 0.3 })),
			[W / 4, top + 0.07, -0.02]
		);
		const trunk = k.own(new MeshStandardMaterial({ color: '#3a2a22', roughness: 0.8 }));
		k.box(0.03, 0.18, 0.03, 0.01, trunk, [W / 4, top + 0.18, -0.02]);
		for (const [dx, dy, s] of [
			[0, 0.3, 0.13],
			[-0.12, 0.24, 0.09],
			[0.12, 0.26, 0.1]
		] as [number, number, number][]) {
			const c = k.part(k.temp(ball(s, 12).clone()), red, [W / 4 + dx, top + dy, -0.02]);
			c.scale.set(1.3, 0.6, 1);
		}
		for (const [i, m] of [urushi, shu, urushi].entries())
			k.box(0.3 - i * 0.04, 0.07, 0.24 - i * 0.03, 0.012, m, [
				-W / 4,
				top + 0.28 + i * 0.07,
				-0.02
			]);
		return {
			board: keyaki,
			lip: edge,
			// a keyaki divider between the two slots of every row
			row: (yy) => {
				k.box(0.035, ROW - 0.1, D - 0.08, 0.006, keyaki, [0, yy + (ROW - 0.1) / 2, -0.03]);
			}
		};
	}
};
