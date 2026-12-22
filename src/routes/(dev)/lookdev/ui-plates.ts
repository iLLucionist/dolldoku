/**
 * SPIKE-002 round 4 (throwaway): name plates per theme, one builder each, used for the room plates
 * on the walls and the name plates on the shelf. Every plate is centered on its origin with its front
 * toward +z, about 0.2 tall, and sized to its text.
 * - brass: the Victorian engraved brass plaque on a dark wood backing.
 * - painted sign: a cream board with red folk lettering in a green frame, a cap of snow and a holly sprig.
 * - signpost: a weathered pine arrow with carved green letters and snow on top, on a short stake on walls.
 * - riveted: a chamfered brass plate with etched letters, four rivets and an amber indicator jewel.
 * - door sign: brushed aluminium on four steel caps, charcoal tracked capitals, a coral accent bar.
 */
import { Group, type Object3D } from 'three';
import {
	ball,
	ceramic,
	glow,
	leaf,
	leafMat,
	mesh,
	painted,
	plate,
	puffy,
	rbox,
	wood
} from './kit.ts';
import { FONTS, ink, type Lettering, sdf, widthOf } from './ui-text.ts';
import { uiPhys } from './ui-mats.ts';

/** Builds a plate for `name`; `onWall` is true for room plates (false on the shelf's lip). */
export type PlateBuilder = (name: string, onSync: () => void, onWall?: boolean) => Group;

type V2 = [number, number];

const finish = (parts: Object3D[]): Group => {
	const g = new Group();
	g.add(...parts);
	g.rotation.order = 'YXZ';
	return g;
};

/** Snow for caps and drifts: bright, matte, faintly cool. */
export const snowMat = () => painted('#f7faff', undefined, 0.85);

/** A holly sprig in the xy plane: two glossy leaves and three red berries, about 0.12 across at scale 1. */
export const holly = (x: number, y: number, z: number, s = 1): Group => {
	const g = new Group();
	for (const a of [0.5, Math.PI - 0.5]) {
		const l = mesh(leaf(0.075, 0.036, 0.2), leafMat('#1d5a2e'));
		l.rotation.x = Math.PI / 2;
		const turn = new Group();
		turn.rotation.z = a;
		turn.add(l);
		g.add(turn);
	}
	const berry = ceramic('#c4161c');
	for (const [bx, by] of [
		[-0.014, 0.008],
		[0.014, 0.008],
		[0, -0.012]
	] as V2[])
		g.add(mesh(ball(0.016, 10), berry, [bx, by, 0.015]));
	g.position.set(x, y, z);
	g.scale.setScalar(s);
	return g;
};

const BRASS: Lettering = { font: FONTS.cinzel700, spacing: 0.04, em: 0.85 };

/** The Victorian plaque: polished pale brass on a dark backing, text engraved in dark brown. */
export const brassPlate: PlateBuilder = (name, onSync) => {
	const w = widthOf(name, 0.1, BRASS) + 0.16;
	const t = sdf(name, 0.1, '#2a1a10', BRASS, ink(), onSync);
	t.position.z = 0.016;
	const face = uiPhys('plate-brass', { color: '#f0cf86', metalness: 0.85, roughness: 0.28 });
	return finish([
		mesh(rbox(w + 0.04, 0.19, 0.02, 0.008), wood('#3b2418'), [0, 0, -0.004]),
		mesh(rbox(w, 0.15, 0.02, 0.01), face, [0, 0, 0.004]),
		t
	]);
};

const FOLK: Lettering = { font: FONTS.cormorant700i, spacing: 0.02, em: 0.6 };

/** Christmas lodge: a cream painted board, red folk lettering, green frame, snow cap and holly. */
export const paintedSign: PlateBuilder = (name, onSync) => {
	const w = widthOf(name, 0.12, FOLK) + 0.18;
	const t = sdf(name, 0.12, '#9a1a14', FOLK, ink(0.55), onSync);
	t.position.set(0.01, -0.006, 0.017);
	return finish([
		mesh(rbox(w + 0.05, 0.2, 0.02, 0.012), painted('#284a33', undefined, 0.5), [0, 0, -0.004]),
		mesh(rbox(w, 0.155, 0.02, 0.01), painted('#f4e8cf', undefined, 0.55), [0, 0, 0.004]),
		mesh(puffy(w + 0.06, 0.035, 0.05, 0.016, 0.7), snowMat(), [0.01, 0.1, 0.002]),
		holly(-w / 2 + 0.02, 0.085, 0.03),
		t
	]);
};

const CARVED: Lettering = { font: FONTS.cormorant700, spacing: 0.03, upper: true, em: 0.72 };

/** Christmas garden: a weathered pine arrow sign, carved green capitals, snow along the top; on walls it stands on a stake. */
export const signpost: PlateBuilder = (name, onSync, onWall = true) => {
	const w = widthOf(name, 0.1, CARVED) + 0.14;
	const h = 0.16;
	const outline: V2[] = [
		[-w / 2, -h / 2],
		[w / 2, -h / 2],
		[w / 2 + 0.075, 0],
		[w / 2, h / 2],
		[-w / 2, h / 2]
	];
	const t = sdf(name, 0.1, '#1d3a26', CARVED, ink(0.7), onSync);
	t.position.set(0, -0.004, 0.016);
	const pine = painted('#d8ccaa', undefined, 0.8);
	const parts: Object3D[] = [
		mesh(plate(`ui-arrow${w.toFixed(3)}`, outline, 0.026), pine, [0, 0, 0]),
		mesh(puffy(w + 0.02, 0.032, 0.04, 0.014, 0.8), snowMat(), [0, h / 2 + 0.008, 0]),
		t
	];
	if (onWall)
		parts.push(mesh(rbox(0.035, 0.16, 0.024, 0.006), wood('#5b4632'), [-w / 4, -0.15, -0.02]));
	return finish(parts);
};

const ETCHED: Lettering = { font: FONTS.cinzel800, spacing: 0.1, em: 0.95 };

/** The ether-ship: a chamfered brass plate with etched letters, four rivets and an amber indicator jewel. */
export const riveted: PlateBuilder = (name, onSync) => {
	const w = widthOf(name, 0.09, ETCHED) + 0.22;
	const h = 0.16;
	const c = 0.035;
	const chamfer = (hw: number, hh: number): V2[] => [
		[-hw + c, -hh],
		[hw - c, -hh],
		[hw, -hh + c],
		[hw, hh - c],
		[hw - c, hh],
		[-hw + c, hh],
		[-hw, hh - c],
		[-hw, -hh + c]
	];
	const t = sdf(name, 0.09, '#1e140b', ETCHED, ink(0.45), onSync);
	t.position.set(0.03, 0, 0.019);
	const brass = uiPhys('plate-brass-ship', { color: '#e6bf6e', metalness: 0.9, roughness: 0.3 });
	const gun = uiPhys('gunmetal', { color: '#2a2d33', metalness: 0.7, roughness: 0.42 });
	const rivet = uiPhys('rivet', { color: '#b88a3e', metalness: 1, roughness: 0.25 });
	const rivets = [-1, 1].flatMap((sx) =>
		[-1, 1].map((sy) =>
			mesh(ball(0.013, 8), rivet, [sx * (w / 2 - 0.035), sy * (h / 2 - 0.032), 0.016])
		)
	);
	return finish([
		mesh(
			plate(`ui-gun${w.toFixed(3)}`, chamfer(w / 2 + 0.025, h / 2 + 0.025), 0.016),
			gun,
			[0, 0, -0.006]
		),
		mesh(plate(`ui-ship${w.toFixed(3)}`, chamfer(w / 2, h / 2), 0.022), brass, [0, 0, 0.004]),
		mesh(ball(0.02, 12), glow('#ffc070', '#ff8c1a', 2.2), [-w / 2 + 0.065, 0, 0.016]),
		...rivets,
		t
	]);
};

const TRACKED: Lettering = { font: FONTS.cormorant600, spacing: 0.16, upper: true, em: 0.86 };

/** The office: a brushed aluminium door sign on four steel caps, tracked charcoal capitals, a coral bar. */
export const doorSign: PlateBuilder = (name, onSync) => {
	const w = widthOf(name, 0.085, TRACKED) + 0.2;
	const h = 0.16;
	const t = sdf(name, 0.085, '#1f2226', TRACKED, ink(0.6), onSync);
	t.position.set(0.025, 0, 0.016);
	const alu = uiPhys('aluminium', { color: '#d3d6da', metalness: 0.8, roughness: 0.36 });
	const steel = uiPhys('steel-cap', { color: '#9aa0a6', metalness: 1, roughness: 0.22 });
	const caps = [-1, 1].flatMap((sx) =>
		[-1, 1].map((sy) => {
			const cap = mesh(ball(0.011, 10), steel, [sx * (w / 2 - 0.025), sy * (h / 2 - 0.025), 0.01]);
			cap.scale.z = 0.5;
			return cap;
		})
	);
	return finish([
		mesh(rbox(w, h, 0.012, 0.01), alu, [0, 0, 0.002]),
		mesh(rbox(0.016, 0.09, 0.004, 0.002), painted('#e8613c', undefined, 0.4), [
			-w / 2 + 0.05,
			0,
			0.01
		]),
		...caps,
		t
	]);
};
