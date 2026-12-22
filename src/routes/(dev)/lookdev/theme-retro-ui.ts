/**
 * SPIKE-002 round 5 (throwaway): the 1980s mainframe office's ornaments, one builder each, for the
 * wiring in `ui-themes.ts` and `ui-shelf.ts`:
 * - `retroPlate`: an engraved two-layer plastic door sign: a brown face with white capitals cut
 *   through to the white core (the core shows as a thin white edge), two chrome screws.
 * - `retroRim`: the board's rim as a putty-grey plastic band with a dark hairline either side, and
 *   under every letter a strip of black embossing tape, so the white letters always read: white on
 *   near-black, whatever the light (Top and Iso, day and night).
 * - `RETRO_RIM`: the rim's lettering and colours (white ink, CRT-green when lit).
 * - `retroCase`: the doll shelf as a grey steel storage cabinet: enamelled carcass, a perforated
 *   dark back, a steel divider between the two slots of each row, a kick plinth, and on top a beige
 *   terminal glowing green and a stack of ring binders.
 */
import {
	type BufferGeometry,
	CanvasTexture,
	ExtrudeGeometry,
	Group,
	type Mesh,
	MeshPhysicalMaterial,
	MeshStandardMaterial,
	type Object3D,
	Path,
	RepeatWrapping,
	Shape,
	SRGBColorSpace
} from 'three';
import { ball, merge, mesh, rbox } from './kit.ts';
import type { PlateBuilder } from './ui-plates.ts';
import type { CaseStyle } from './ui-shelf.ts';
import { uiPhys } from './ui-mats.ts';
import { FONTS, ink, type Lettering, sdf, widthOf } from './ui-text.ts';

type V2 = [number, number];

// ---------------------------------------------------------------------------------------------
// Room plates
// ---------------------------------------------------------------------------------------------

const ENGRAVED: Lettering = { font: FONTS.cinzel700, spacing: 0.12, upper: true, em: 0.9 };

/** The engraved plastic door sign: white capitals cut through a brown face, a white core edge, two screws. */
export const retroPlate: PlateBuilder = (name, onSync) => {
	const w = widthOf(name, 0.085, ENGRAVED) + 0.2;
	const h = 0.15;
	const t = sdf(name, 0.085, '#f6f2e8', ENGRAVED, ink(0.5), onSync);
	t.position.set(0, -0.002, 0.017);
	const core = uiPhys('retro-plate-core', { color: '#f2eee4', roughness: 0.5 });
	const face = uiPhys('retro-plate-face', {
		color: '#3e2a1c',
		roughness: 0.35,
		clearcoat: 0.6,
		clearcoatRoughness: 0.25
	});
	const screw = uiPhys('retro-screw', { color: '#c9ccd0', metalness: 1, roughness: 0.25 });
	const g = new Group();
	g.add(
		mesh(rbox(w + 0.016, h + 0.016, 0.012, 0.008), core, [0, 0, -0.002]),
		mesh(rbox(w, h, 0.014, 0.006), face, [0, 0, 0.004]),
		...[-1, 1].map((s) => {
			const m = mesh(ball(0.01, 10), screw, [s * (w / 2 - 0.035), 0, 0.012]);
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

/** The rim's lettering: white on the black tape, CRT green when the tile under the pointer lights it. */
export const RETRO_RIM = {
	letters: { font: FONTS.cinzel800, spacing: 0.06, em: 0.95 } as Lettering,
	ink: '#f6f2e8',
	lit: '#8affa0',
	glow: ['#2aff6a', 1.6] as [string, number],
	top: 0.0105
};

/**
 * The band: putty-grey plastic, a dark hairline along each edge, and a strip of black embossing
 * tape under each of the five letters on every side; matte standard materials (it fills a lot of
 * screen). Baked into one mesh per material; the group owns its geometry (`userData.owned`).
 */
export const retroRim = (): Group => {
	const temp = [ring(IN, OUT, 0.008), ring(2.69, 2.698, 0.0085), ring(3.018, 3.026, 0.0085)];
	const putty = uiPhys('retro-rim', { color: '#bdb39c', roughness: 0.6 });
	const line = uiPhys('retro-rim-line', { color: '#2b2a29', roughness: 0.6 });
	// satin vinyl: a glossier coat mirrored the bright day sky from straight above (Top by day)
	const tape = uiPhys('retro-tape', {
		color: '#141414',
		roughness: 0.6,
		clearcoat: 0.15,
		clearcoatRoughness: 0.6
	});
	const strip = rbox(0.3, 0.003, 0.25, 0.001);
	const sides: Object3D[] = SIDES.map((a) => {
		const g = new Group();
		g.rotation.y = a;
		g.add(...[-2, -1, 0, 1, 2].map((x) => mesh(strip, tape, [x, 0.0085, RIM], 0, false)));
		return g;
	});
	const g = new Group();
	g.add(mesh(temp[0], putty), mesh(temp[1], line), mesh(temp[2], line), ...sides);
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

/** A perforated steel back: dark grey with a grid of round holes (pegboard). */
const pegboard = (): CanvasTexture => {
	const c = document.createElement('canvas');
	c.width = c.height = 128;
	const g = c.getContext('2d')!;
	g.fillStyle = '#4a4d4f';
	g.fillRect(0, 0, 128, 128);
	g.fillStyle = '#1a1b1c';
	for (let i = 0; i < 8; i++)
		for (let j = 0; j < 8; j++) {
			g.beginPath();
			g.arc(8 + i * 16, 8 + j * 16, 3.2, 0, Math.PI * 2);
			g.fill();
		}
	const t = new CanvasTexture(c);
	t.colorSpace = SRGBColorSpace;
	t.wrapS = t.wrapT = RepeatWrapping;
	return t;
};

/** A CRT page for the terminal on top: green text lines on dark glass. */
const crtPage = (): CanvasTexture => {
	const c = document.createElement('canvas');
	c.width = 128;
	c.height = 96;
	const g = c.getContext('2d')!;
	g.fillStyle = '#050805';
	g.fillRect(0, 0, 128, 96);
	g.fillStyle = '#58ff7a';
	g.font = 'bold 12px monospace';
	['SUSPECTS', 'FILE  6 OF 6', 'READY', '> _'].forEach((l, i) => g.fillText(l, 10, 22 + i * 18));
	const t = new CanvasTexture(c);
	t.colorSpace = SRGBColorSpace;
	return t;
};

/** The doll shelf as a grey steel storage cabinet with a slot per suspect. */
export const retroCase: CaseStyle = {
	crest: { scale: 1.3, drop: 0.2 },
	light: {
		key: ['#f2f8ee', 2.3],
		hemi: ['#eef4ea', '#3a3a34', 0.8],
		lamp: ['#e8f4ff', 2.2],
		env: 0.3
	},
	build: (k) => {
		const { W, D, ROW, bodyTop, bodyBottom } = k;
		const enamel = k.own(
			new MeshPhysicalMaterial({
				color: '#a9aba5',
				roughness: 0.45,
				clearcoat: 0.3,
				clearcoatRoughness: 0.4
			})
		);
		const trim = k.own(new MeshStandardMaterial({ color: '#5e605c', roughness: 0.5 }));
		const pegs = k.own(pegboard());
		pegs.repeat.set(W / 0.25, (bodyTop - bodyBottom) / 0.25);
		const back = k.own(new MeshStandardMaterial({ map: pegs, roughness: 0.7 }));
		const beige = k.own(new MeshStandardMaterial({ color: '#d9cdb0', roughness: 0.45 }));
		const dark = k.own(new MeshStandardMaterial({ color: '#34312e', roughness: 0.5 }));
		const screen = k.own(
			new MeshStandardMaterial({
				color: '#050605',
				emissive: '#ffffff',
				emissiveMap: k.own(crtPage()),
				emissiveIntensity: 1.3,
				roughness: 0.2
			})
		);
		const bodyH = bodyTop - bodyBottom;
		const bodyY = (bodyTop + bodyBottom) / 2;
		// carcass: a perforated back, enamel sides, a top and a kick plinth
		k.box(W, bodyH, 0.04, 0.006, back, [0, bodyY, -D / 2]);
		for (const s of [-1, 1]) {
			k.box(0.08, bodyH + 0.1, D, 0.012, enamel, [s * (W / 2 + 0.04), bodyY + 0.02, 0]);
			k.box(0.02, bodyH + 0.06, 0.03, 0.006, trim, [
				s * (W / 2 + 0.04),
				bodyY + 0.02,
				D / 2 + 0.005
			]);
		}
		k.box(W + 0.2, 0.08, D + 0.06, 0.014, enamel, [0, bodyTop + 0.06, 0.01]);
		k.box(W + 0.16, 0.16, D - 0.04, 0.01, trim, [0, bodyBottom - 0.08, -0.01]);
		k.box(W + 0.2, 0.04, D + 0.02, 0.01, enamel, [0, bodyBottom - 0.02, 0.0]);
		// on top: a beige terminal glowing green and a stack of ring binders
		const top = bodyTop + 0.1;
		const tx = W / 2 - 0.45;
		k.box(0.5, 0.42, 0.4, 0.03, beige, [tx, top + 0.23, -0.06]);
		k.box(0.36, 0.3, 0.3, 0.06, beige, [tx, top + 0.24, -0.32]);
		k.box(0.42, 0.32, 0.02, 0.02, dark, [tx, top + 0.25, 0.14]);
		k.box(0.36, 0.26, 0.012, 0.02, screen, [tx, top + 0.25, 0.152]).castShadow = false;
		k.box(0.52, 0.05, 0.2, 0.015, beige, [tx, top + 0.025, 0.3]);
		let y = top;
		for (const [c, h] of [
			['#a24a2a', 0.09],
			['#2f6f6c', 0.08],
			['#c99a32', 0.1],
			['#34312e', 0.08]
		] as [string, number][]) {
			const m = k.own(new MeshStandardMaterial({ color: c, roughness: 0.5 }));
			k.box(0.56, h, 0.42, 0.01, m, [-W / 2 + 0.45, y + h / 2, -0.02]);
			y += h;
		}
		return {
			board: enamel,
			lip: trim,
			// a steel divider between the two slots of every row
			row: (yy) => {
				k.box(0.03, ROW - 0.1, D - 0.08, 0.006, enamel, [0, yy + (ROW - 0.1) / 2, -0.03]);
			}
		};
	}
};
