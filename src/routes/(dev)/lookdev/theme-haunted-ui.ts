/**
 * SPIKE-008 (throwaway): the haunted house's ornaments, one builder each, for the wiring in
 * `ui-themes.ts`:
 * - `hauntedPlate`: a little headstone of tarnished iron: an arch-topped tablet on a verdigris
 *   backing, bone-white capitals faintly aglow, two rusty rivets.
 * - `hauntedRim`: the board's rim as a band of tarnished cast iron with a bone inlay line either side
 *   (the pinstripes) and a spear-headed railing post at each corner, outside the letters.
 * - `HAUNTED_RIM`: bone-white letters edged black, lit a sickly green.
 * - `hauntedCase`: the doll shelf as a coffin stood on end: an ebonised six-sided case, tufted plum
 *   silk inside, brass handles down both sides, cobwebs in the shoulders, a brass plate on the lid's
 *   crown, a candle guttering on top.
 */
import {
	type BufferGeometry,
	ExtrudeGeometry,
	Group,
	type Mesh,
	MeshPhysicalMaterial,
	MeshStandardMaterial,
	DoubleSide,
	Path,
	PlaneGeometry,
	Shape,
	Vector2
} from 'three';
import { arch, ball, lathe, merge, mesh, rbox, rod } from './kit.ts';
import type { PlateBuilder } from './ui-plates.ts';
import type { CaseStyle } from './ui-shelf.ts';
import { uiPhys } from './ui-mats.ts';
import { FONTS, ink, type Lettering, sdf, widthOf } from './ui-text.ts';
import type { UiTheme } from './ui-themes.ts';
import { cobweb, coffinSilk } from './theme-haunted-tex.ts';

type V2 = [number, number];

// ---------------------------------------------------------------------------------------------
// Room plates
// ---------------------------------------------------------------------------------------------

const CARVED: Lettering = { font: FONTS.cinzel700, spacing: 0.08, upper: true, em: 0.88 };

/** The headstone plaque: an arch-topped iron tablet, bone capitals, a verdigris backing, two rivets. */
export const hauntedPlate: PlateBuilder = (name, onSync) => {
	const w = widthOf(name, 0.085, CARVED) + 0.18;
	const h = 0.17;
	const t = sdf(name, 0.085, '#ece2c8', CARVED, ink(0.6, ['#7affc0', 0.12]), onSync);
	t.position.set(0, -0.012, 0.02);
	const iron = uiPhys('haunted-plate-iron', { color: '#3a3834', metalness: 0.55, roughness: 0.6 });
	const verd = uiPhys('haunted-plate-verd', { color: '#4e6a5c', metalness: 0.3, roughness: 0.7 });
	const rust = uiPhys('haunted-rivet', { color: '#6a3e24', metalness: 0.5, roughness: 0.55 });
	const g = new Group();
	const back = mesh(arch(w + 0.03, h + 0.05, 0.012), verd, [0, -(h + 0.05) / 2, -0.004]);
	const face = mesh(arch(w, h + 0.02, 0.016), iron, [0, -(h + 0.02) / 2, 0.006]);
	g.add(
		back,
		face,
		...[-1, 1].map((s) => {
			const m = mesh(ball(0.011, 8), rust, [s * (w / 2 - 0.03), -0.045, 0.016]);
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

/** Where the band lies: inner and outer half-widths (as in ui-rim.ts). */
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

/** The rim's lettering: bone on the dark iron, a sickly green when the hovered tile lights it. */
export const HAUNTED_RIM = {
	letters: {
		font: FONTS.cinzel800,
		spacing: 0.05,
		em: 0.9,
		outline: { width: '5%', color: '#0a0808' }
	} as Lettering,
	ink: '#ece2c8',
	lit: '#c8ffe0',
	glow: ['#4dff9a', 2.2] as [string, number],
	stripes: '#9a8e76',
	top: 0.0105
};

/**
 * The band: tarnished cast iron (matte: it fills a lot of screen), a bone inlay line along each
 * edge, a railing post with a spearhead at each corner. Baked into one mesh per material; the group
 * owns its geometry (`userData.owned`).
 */
export const hauntedRim = (): Group => {
	const temp = [ring(IN, OUT, 0.008), ring(2.69, 2.698, 0.0085), ring(3.018, 3.026, 0.0085)];
	const ironM = uiPhys('haunted-rim', { color: '#24221f', metalness: 0.35, roughness: 0.7 });
	const bone = uiPhys('haunted-rim-line', { color: '#9a8e76', roughness: 0.6 });
	const post = uiPhys('haunted-rim-post', { color: '#1a1816', metalness: 0.5, roughness: 0.55 });
	const g = new Group();
	g.add(mesh(temp[0], ironM), mesh(temp[1], bone), mesh(temp[2], bone));
	for (const sx of [-1, 1])
		for (const sz of [-1, 1]) {
			const x = sx * 2.98;
			const z = sz * 2.98;
			g.add(
				mesh(rbox(0.06, 0.03, 0.06, 0.008), post, [x, 0.015, z]),
				mesh(rod(0.008, 0.12, 6), post, [x, 0.03, z]),
				mesh(
					lathe(
						'hrimspear',
						[
							[0, 0],
							[0.02, 0],
							[0, 0.05]
						],
						4
					),
					post,
					[x, 0.15, z]
				)
			);
		}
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
// The shelf: a coffin stood on end
// ---------------------------------------------------------------------------------------------

/** The coffin's six-sided outline (front view) at half-widths `top`, `sh` (shoulder), `bot`, inset by `i`. */
const coffin = (
	yTop: number,
	ySh: number,
	yBot: number,
	top: number,
	sh: number,
	bot: number,
	i: number
): V2[] => [
	[-(top - i), yTop - i],
	[top - i, yTop - i],
	[sh - i, ySh],
	[bot - i, yBot + i],
	[-(bot - i), yBot + i],
	[-(sh - i), ySh]
];

/** The doll shelf as an upright coffin: ebonised case, plum silk lining, brass handles, cobwebs. */
export const hauntedCase: CaseStyle = {
	crest: { scale: 1.3, drop: 0.24 },
	light: {
		key: ['#d0d8e8', 2.3],
		hemi: ['#c0c8d8', '#1a1410', 0.65],
		lamp: ['#ffb070', 2.8],
		env: 0.2
	},
	build: (k) => {
		const { W, D, bodyTop, bodyBottom } = k;
		const ebony = k.own(
			new MeshPhysicalMaterial({
				color: '#1e1614',
				roughness: 0.5,
				clearcoat: 0.6,
				clearcoatRoughness: 0.3
			})
		);
		const silk = k.own(coffinSilk());
		silk.repeat.set(W / 0.4, (bodyTop - bodyBottom) / 0.4);
		const lining = k.own(new MeshStandardMaterial({ map: silk, roughness: 0.55 }));
		const brass = k.own(
			new MeshPhysicalMaterial({ color: '#b08a42', metalness: 1, roughness: 0.4 })
		);
		const shelf = k.own(new MeshStandardMaterial({ color: '#2a201c', roughness: 0.6 }));
		const web = k.own(
			new MeshStandardMaterial({
				map: k.own(cobweb()),
				alphaTest: 0.35,
				side: DoubleSide,
				color: '#e8e8e0',
				roughness: 0.9
			})
		);
		const yTop = bodyTop + 0.3;
		const ySh = bodyTop - 0.95;
		const yBot = bodyBottom - 0.12;
		const [top, sh, bot] = [W / 2 + 0.16, W / 2 + 0.38, W / 2 + 0.17];
		const outer = coffin(yTop, ySh, yBot, top, sh, bot, 0);
		const inner = coffin(yTop, ySh, yBot, top, sh, bot, 0.13);
		// the case: the outline with the inside cut out, as deep as the shelf
		const s = new Shape(outer.map(([x, y]) => new Vector2(x, y)));
		s.holes.push(
			new Path(
				inner
					.slice()
					.reverse()
					.map(([x, y]) => new Vector2(x, y))
			)
		);
		const frame = k.temp(
			new ExtrudeGeometry(s, {
				depth: D + 0.06,
				bevelEnabled: true,
				bevelSize: 0.02,
				bevelThickness: 0.02,
				bevelSegments: 2
			})
		);
		frame.translate(0, 0, -(D + 0.06) / 2);
		k.part(frame, ebony, [0, 0, 0]);
		// the back: tufted silk filling the inner outline
		const back = k.temp(
			new ExtrudeGeometry(new Shape(inner.map(([x, y]) => new Vector2(x, y))), {
				depth: 0.03,
				bevelEnabled: false
			})
		);
		k.part(back, lining, [0, 0, -D / 2 - 0.02]);
		// brass handles down both sides: a bar on two posts
		for (const sx of [-1, 1])
			for (const y of [ySh - 0.4, (ySh + yBot) / 2, yBot + 0.6]) {
				const t = (ySh - y) / (ySh - yBot);
				const x = sx * (sh + (bot - sh) * t + 0.05);
				k.box(0.05, 0.36, 0.05, 0.02, brass, [x, y, 0]);
				for (const dy of [-0.16, 0.16])
					k.box(0.08, 0.04, 0.04, 0.01, brass, [x - sx * 0.03, y + dy, 0]);
			}
		// a candle guttering on the crown
		k.part(
			lathe('hcasecandlestick', [
				[0, 0],
				[0.1, 0],
				[0.04, 0.05],
				[0.03, 0.2],
				[0.07, 0.24],
				[0, 0.25]
			]),
			brass,
			[W / 2 - 0.35, yTop + 0.02, 0]
		);
		k.box(
			0.07,
			0.3,
			0.07,
			0.03,
			k.own(new MeshStandardMaterial({ color: '#ece2c8', roughness: 0.6 })),
			[W / 2 - 0.35, yTop + 0.42, 0]
		);
		k.box(
			0.06,
			0.1,
			0.06,
			0.03,
			k.own(
				new MeshStandardMaterial({ color: '#ffc870', emissive: '#ffa040', emissiveIntensity: 2 })
			),
			[W / 2 - 0.35, yTop + 0.62, 0]
		).castShadow = false;
		// cobwebs in the shoulders
		for (const sx of [-1, 1]) {
			const p = k.part(k.temp(new PlaneGeometry(0.6, 0.6)), web, [
				sx * (W / 2 - 0.05),
				bodyTop - 0.35,
				D / 2 - 0.05
			]);
			p.scale.x = -sx;
			p.castShadow = false;
		}
		return {
			board: shelf,
			lip: ebony,
			// a thin brass line on each shelf's front
			row: (y) => {
				k.box(W - 0.1, 0.02, 0.02, 0.005, brass, [0, y - 0.02, D / 2 - 0.02]);
			}
		};
	}
};

/** The haunted house's ornaments, as a set for `ui-themes.ts`. */
export const HAUNTED_UI: UiTheme = {
	rim: { ...HAUNTED_RIM, band: hauntedRim },
	plate: hauntedPlate,
	marker: '#bfffe0',
	shelf: hauntedCase
};
