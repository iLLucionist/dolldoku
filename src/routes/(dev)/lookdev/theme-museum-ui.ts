/**
 * SPIKE-011 (throwaway): the Victorian museum's ornaments, one builder each, for the wiring in
 * `ui-themes.ts`:
 * - `museumPlate`: an exhibit card: cream card with a thin black rule, engraved black capitals, in a
 *   slim brass frame on an ebony backing.
 * - `museumRim`: the board's rim as a band of pale veined marble between two brass lines, so the
 *   black engraved capitals read dark-on-light by day and by night (the marble holds its value under
 *   the moonlight); the hovered tile's letters light crimson, the colour of the velvet ropes.
 * - `MUSEUM_RIM`: the rim's lettering and colours.
 * - `museumCase`: the doll shelf as a tall glazed museum vitrine: ebonised posts and cornice, glass
 *   sides and front with a slim centre mullion, glass shelves on nickel brackets, a green velvet back,
 *   a cabinet base with drawers on bracket feet, and a catalogue card standing beside every doll.
 *   Unlike the aether station's mahogany-and-brass cabinet it is mostly glass and black, cool and
 *   quiet, the dolls shown like exhibits.
 */
import {
	type BufferGeometry,
	ExtrudeGeometry,
	Group,
	type Mesh,
	MeshPhysicalMaterial,
	MeshStandardMaterial,
	Path,
	Shape
} from 'three';
import { merge, mesh, rbox } from './kit.ts';
import { marble } from './textures.ts';
import type { PlateBuilder } from './ui-plates.ts';
import type { CaseStyle } from './ui-shelf.ts';
import { uiMat, uiPhys } from './ui-mats.ts';
import { FONTS, ink, type Lettering, sdf, widthOf } from './ui-text.ts';
import { exhibitCard } from './theme-museum-tex.ts';

type V2 = [number, number];

// ---------------------------------------------------------------------------------------------
// Room plates
// ---------------------------------------------------------------------------------------------

const CARD: Lettering = { font: FONTS.cinzel700, spacing: 0.1, upper: true, em: 0.9 };

/** The exhibit card plate: black capitals on cream, a thin black rule, a slim brass frame, ebony behind. */
export const museumPlate: PlateBuilder = (name, onSync) => {
	const w = widthOf(name, 0.08, CARD) + 0.18;
	const h = 0.15;
	const t = sdf(name, 0.08, '#1c1814', CARD, ink(0.6), onSync);
	t.position.set(0, -0.002, 0.02);
	const ebony = uiPhys('museum-plate-ebony', { color: '#1a1412', roughness: 0.45, clearcoat: 0.4 });
	const brass = uiPhys('museum-plate-brass', { color: '#d4a74e', metalness: 1, roughness: 0.3 });
	const card = uiPhys('museum-plate-card', { color: '#f2ead6', roughness: 0.8 });
	const rule = uiPhys('museum-plate-rule', { color: '#1c1814', roughness: 0.7 });
	const g = new Group();
	g.add(
		mesh(rbox(w + 0.05, h + 0.05, 0.012, 0.006), ebony, [0, 0, -0.006]),
		mesh(rbox(w + 0.02, h + 0.02, 0.012, 0.004), brass, [0, 0, 0.002]),
		mesh(rbox(w, h, 0.012, 0.002), card, [0, 0, 0.006]),
		mesh(rbox(w - 0.024, h - 0.024, 0.012, 0.001), rule, [0, 0, 0.0075]),
		mesh(rbox(w - 0.032, h - 0.032, 0.012, 0.001), card, [0, 0, 0.0085]),
		t
	);
	g.rotation.order = 'YXZ';
	return g;
};

// ---------------------------------------------------------------------------------------------
// The rim
// ---------------------------------------------------------------------------------------------

const IN = 2.66;
const OUT = 3.05;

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

/** The rim's lettering: cream gilt capitals with a dark edge, lit crimson (the velvet ropes) on the hovered tile. */
export const MUSEUM_RIM = {
	letters: {
		font: FONTS.cinzel800,
		spacing: 0.06,
		em: 0.95,
		outline: { width: '4%', color: '#0e0c0b' }
	} as Lettering,
	ink: '#f2e6c6',
	lit: '#ff5a64',
	glow: ['#ff2a40', 2.4] as [string, number],
	top: 0.0105
};

/**
 * The band: black veined marble (matte enough not to mirror the sky from above), a brass line along
 * each edge. Baked into one mesh per material; the group owns its geometry (`userData.owned`).
 */
export const museumRim = (): Group => {
	const temp = [ring(IN, OUT, 0.008), ring(2.69, 2.7, 0.0088), ring(3.016, 3.026, 0.0088)];
	const map = marble('#22201f', '#8a8480', 61);
	map.repeat.set(0.8, 0.8);
	const stone = uiMat(
		'museum-rim-marble',
		() => new MeshStandardMaterial({ color: '#ffffff', map, roughness: 0.42 })
	);
	const brass = uiPhys('museum-rim-brass', { color: '#c9a04a', metalness: 1, roughness: 0.35 });
	const g = new Group();
	g.add(mesh(temp[0], stone), mesh(temp[1], brass), mesh(temp[2], brass));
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

/** The doll shelf as a tall glazed museum vitrine with a catalogue card beside every doll. */
export const museumCase: CaseStyle = {
	crest: { scale: 1.3, drop: 0.2 },
	light: {
		key: ['#fff6ea', 2.3],
		hemi: ['#eef2f6', '#2a2a2a', 0.7],
		lamp: ['#fff0d0', 2.4],
		env: 0.34
	},
	build: (k) => {
		const { W, D, ROW, bodyTop, bodyBottom } = k;
		const ebony = k.own(
			new MeshPhysicalMaterial({
				color: '#1b1613',
				roughness: 0.42,
				clearcoat: 0.6,
				clearcoatRoughness: 0.2
			})
		);
		const nickel = k.own(
			new MeshStandardMaterial({ color: '#c9ccc8', metalness: 1, roughness: 0.3 })
		);
		const brass = k.own(
			new MeshStandardMaterial({ color: '#c9a04a', metalness: 1, roughness: 0.32 })
		);
		const velvet = k.own(new MeshStandardMaterial({ color: '#1f3a30', roughness: 0.95 }));
		const glass = k.own(
			new MeshPhysicalMaterial({
				color: '#e8f4f0',
				roughness: 0.05,
				metalness: 0.1,
				clearcoat: 1,
				transparent: true,
				opacity: 0.12,
				depthWrite: false
			})
		);
		const shelfGlass = k.own(
			new MeshPhysicalMaterial({
				color: '#cfe6e0',
				roughness: 0.08,
				clearcoat: 1,
				transparent: true,
				opacity: 0.35,
				depthWrite: false
			})
		);
		const bodyH = bodyTop - bodyBottom;
		const bodyY = (bodyTop + bodyBottom) / 2;
		const post = 0.07;
		// the green velvet back, the ebony posts at the four corners, glass sides
		k.box(W + 0.04, bodyH, 0.03, 0.006, velvet, [0, bodyY, -D / 2]);
		for (const sx of [-1, 1]) {
			for (const sz of [-1, 1])
				k.box(post, bodyH + 0.04, post, 0.01, ebony, [
					sx * (W / 2 + 0.04),
					bodyY,
					sz * (D / 2 - 0.01)
				]);
			k.box(0.012, bodyH, D - 0.06, 0.003, glass, [sx * (W / 2 + 0.04), bodyY, 0]).castShadow =
				false;
		}
		// the front: glass in a slim frame, a centre mullion between the two slots of each row
		k.box(W + 0.06, bodyH, 0.01, 0.003, glass, [0, bodyY, D / 2 + 0.06]).castShadow = false;
		k.box(0.03, bodyH, 0.03, 0.006, ebony, [0, bodyY, D / 2 + 0.065]);
		// the cornice: ebony, a brass line, a stepped top
		const cy = bodyTop + 0.04;
		k.box(W + 0.24, 0.1, D + 0.16, 0.02, ebony, [0, cy, 0.03]);
		k.box(W + 0.26, 0.02, D + 0.18, 0.006, brass, [0, cy + 0.06, 0.03]);
		k.box(W + 0.32, 0.06, D + 0.22, 0.015, ebony, [0, cy + 0.1, 0.03]);
		k.box(W * 0.6, 0.08, D * 0.6, 0.015, ebony, [0, cy + 0.17, 0.0]);
		// the cabinet base: two drawers with nickel pulls, bracket feet
		const by = bodyBottom - 0.16;
		k.box(W + 0.22, 0.3, D + 0.12, 0.02, ebony, [0, by, 0.03]);
		k.box(W + 0.26, 0.03, D + 0.16, 0.008, brass, [0, bodyBottom - 0.005, 0.03]);
		for (const sx of [-1, 1]) {
			k.box(W / 2 - 0.12, 0.2, 0.012, 0.004, ebony, [sx * (W / 4), by, D / 2 + 0.095]);
			k.box(0.14, 0.025, 0.025, 0.008, nickel, [sx * (W / 4), by, D / 2 + 0.11]);
			for (const sz of [-1, 1])
				k.box(0.12, 0.12, 0.12, 0.02, ebony, [sx * (W / 2 + 0.03), by - 0.2, sz * (D / 2 - 0.02)]);
		}
		let n = 0;
		return {
			board: shelfGlass,
			lip: nickel,
			// a nickel bracket under each glass shelf at both ends, and a display light along the top
			row: (y) => {
				for (const sx of [-1, 1])
					k.box(0.05, 0.06, D - 0.1, 0.01, nickel, [sx * (W / 2 - 0.04), y - 0.1, -0.02]);
				k.box(W - 0.2, 0.02, 0.03, 0.008, brass, [0, y + ROW - 0.1, D / 2 - 0.1]);
			},
			// a catalogue card on a little brass stand beside each doll
			place: (x, y) => {
				n += 1;
				const tex = k.own(exhibitCard(`No. ${n}`));
				const card = k.own(new MeshStandardMaterial({ map: tex, roughness: 0.8 }));
				const cx = x + (x < 0 ? 0.42 : -0.42);
				k.box(0.012, 0.09, 0.012, 0.004, brass, [cx, y + 0.045, 0.12]);
				const c = k.box(0.24, 0.15, 0.008, 0.004, card, [cx, y + 0.16, 0.13]);
				c.rotation.x = -0.3;
			}
		};
	}
};
