/**
 * SPIKE-002 round 4 (throwaway): the board's rim per theme: a band laid on the base slab between the
 * outer walls and the base edge, which the A–E / 1–5 letters lie on (so they always read
 * against the theme's own surface, whatever the base slab is). Each dressing is baked into one mesh
 * per material; its geometry is owned by the returned group (`userData.owned`).
 * - manor: an ebonised inlay between the cream pinstripes (labels.ts lays the stripes on it).
 * - lodge: satin oxblood lacquer with two gold lines, snow drifts with holly in the corners.
 * - garden: a dark slate kerb of dressed blocks, snow along the outer edge, snow-capped corner posts.
 * - ship: a gunmetal dial band between two riveted brass bezels, brass graduations, amber corner jewels.
 * - office (round 4, unused since the steampunk office brings its own): a white model base with
 *   printed hairlines and a north arrow.
 */
import {
	type BufferGeometry,
	ExtrudeGeometry,
	Group,
	type Material,
	type Mesh,
	type Object3D,
	Path,
	Shape
} from 'three';
import { ball, glow, merge, mesh, painted, plate, puffy, rbox, rod } from './kit.ts';
import { holly, snowMat } from './ui-plates.ts';
import { uiPhys } from './ui-mats.ts';
import { FONTS, ink, sdf } from './ui-text.ts';
import { rng } from './textures.ts';

/** Where the letters sit (the middle of the rim) and the band's inner and outer edge. */
export const RIM = 2.86;
/** The lettered band's inner and outer half-width. */
export const IN = 2.66;
export const OUT = 3.05;

/** The four sides' turns: front (+z) and back carry the columns, right (+x) and left the rows. */
const SIDES = [0, Math.PI, Math.PI / 2, -Math.PI / 2];

/** A square ring lying flat from y = 0 to `h`, between half-widths `inner` and `outer`. */
const ring = (inner: number, outer: number, h: number, bevel = 0): BufferGeometry => {
	const sq = (p: Shape | Path, r: number, cw: boolean): void => {
		const pts: [number, number][] = [
			[-r, -r],
			[r, -r],
			[r, r],
			[-r, r]
		];
		const ordered = cw ? pts.reverse() : pts;
		p.moveTo(...ordered[0]);
		for (const q of ordered.slice(1)) p.lineTo(...q);
		p.closePath();
	};
	const s = new Shape();
	sq(s, outer - bevel, false);
	const hole = new Path();
	sq(hole, inner + bevel, true);
	s.holes.push(hole);
	const g = new ExtrudeGeometry(s, {
		depth: Math.max(0.0005, h - 2 * bevel),
		bevelEnabled: bevel > 0,
		bevelThickness: bevel,
		bevelSize: bevel,
		bevelSegments: 1
	});
	g.rotateX(-Math.PI / 2);
	g.translate(0, bevel, 0);
	return g;
};

/** Bakes `parts` into one mesh per material and frees the temporary ring geometries. */
const bake = (parts: Object3D[], temp: BufferGeometry[], extra: Object3D[] = []): Group => {
	const g = new Group();
	g.add(...parts);
	const out = merge(g);
	for (const t of temp) t.dispose();
	out.traverse((o) => {
		const m = o as Mesh;
		if (m.isMesh) m.castShadow = false;
	});
	out.userData.owned = true;
	if (extra.length) out.add(...extra);
	return out;
};

/** A part on a side: `make` builds it in the front side's frame, it is copied to all four sides. */
const onSides = (make: (turn: number) => Object3D[]): Object3D[] =>
	SIDES.flatMap((a) => {
		const g = new Group();
		g.rotation.y = a;
		g.add(...make(a));
		return [g];
	});

const corners: [number, number][] = [
	[1, 1],
	[1, -1],
	[-1, 1],
	[-1, -1]
];

/** A low snow drift: three flattened lumps, the biggest in the middle. */
const drift = (x: number, z: number, s = 1): Object3D[] =>
	(
		[
			[0, 0, 0.15],
			[0.13, 0.06, 0.09],
			[-0.05, -0.13, 0.08]
		] as [number, number, number][]
	).map(([dx, dz, r]) => {
		const m = mesh(ball(r * s, 14), snowMat(), [
			x + dx * s * Math.sign(x),
			0.01,
			z + dz * s * Math.sign(z)
		]);
		m.scale.y = 0.42;
		return m;
	});

/** Victorian manor: a thin ebonised inlay under the letters, so the cream reads on it by day (the bare base wood went pale in the sun). */
export const manorRim = (): Group => {
	const temp = [ring(IN, OUT, 0.004)];
	const ebony = uiPhys('rim-ebony', {
		color: '#1c120c',
		roughness: 0.5,
		clearcoat: 0.3,
		clearcoatRoughness: 0.4
	});
	return bake([mesh(temp[0], ebony)], temp);
};

/** Christmas lodge: satin oxblood lacquer, two gold lines, snow drifts with holly in each corner. */
export const lodgeRim = (): Group => {
	const temp = [ring(IN, OUT, 0.012, 0.003), ring(2.7, 2.716, 0.016), ring(2.995, 3.011, 0.016)];
	// a satin lacquer: a mirror coat turned the band pink under the bright winter sky (Top, by day)
	const lacquer = uiPhys('rim-lacquer', {
		color: '#5c0f0c',
		roughness: 0.65,
		clearcoat: 0.2,
		clearcoatRoughness: 0.5
	});
	const gold = uiPhys('rim-gold', { color: '#d9a94a', metalness: 1, roughness: 0.3 });
	const sprigs = corners.map(([sx, sz]) => {
		const h = holly(sx * RIM, 0.07, sz * RIM, 1.5);
		h.rotation.set(-Math.PI / 2 + 0.35, 0, Math.atan2(sx, sz));
		return h;
	});
	return bake(
		[
			mesh(temp[0], lacquer),
			mesh(temp[1], gold),
			mesh(temp[2], gold),
			...corners.flatMap(([sx, sz]) => drift(sx * RIM, sz * RIM)),
			...sprigs
		],
		temp
	);
};

/** Christmas garden: a kerb of dressed dark slate blocks, snow along the outside, snow-capped corner posts. */
export const gardenRim = (): Group => {
	const r = rng(2412);
	// dark, damp slate, so the frosted letters read against it under the bright snow (a pale kerb lost them by day)
	const stones: Material[] = ['#4e5054', '#56585c', '#484a4e'].map((c) =>
		painted(c, undefined, 0.92)
	);
	const blocks = onSides(() => {
		const out: Object3D[] = [];
		// five blocks centered on the letters, and two short fillers to the corner posts
		const spans: [number, number][] = [
			...[-2, -1, 0, 1, 2].map((x) => [x - 0.49, x + 0.49] as [number, number]),
			[-IN, -2.51],
			[2.51, IN]
		];
		for (const [a, b] of spans) {
			const h = 0.03 + r() * 0.004;
			const len = b - a - 0.012;
			const block = mesh(rbox(len, h, OUT - IN, 0.008), stones[Math.floor(r() * 3)], [
				(a + b) / 2,
				h / 2,
				RIM
			]);
			block.rotation.y = (r() - 0.5) * 0.012;
			out.push(block);
			// snow along the outer edge, not over the letters
			if (len > 0.3)
				out.push(
					mesh(puffy(len - 0.06, 0.02, 0.05, 0.01, 0.9), snowMat(), [(a + b) / 2, h, OUT - 0.035])
				);
		}
		return out;
	});
	const posts = corners.flatMap(([sx, sz]) => [
		mesh(rbox(0.36, 0.09, 0.36, 0.012), stones[1], [sx * RIM, 0.045, sz * RIM]),
		mesh(puffy(0.34, 0.05, 0.34, 0.02, 0.9), snowMat(), [sx * RIM, 0.095, sz * RIM])
	]);
	return bake([...blocks, ...posts], []);
};

/** The ether-ship: a gunmetal dial band between two riveted brass bezels, brass graduations, amber jewels in the corners. */
export const shipRim = (): Group => {
	const temp = [
		ring(IN + 0.04, OUT - 0.04, 0.012, 0.002),
		ring(IN, IN + 0.045, 0.024, 0.005),
		ring(OUT - 0.045, OUT, 0.024, 0.005)
	];
	const gun = uiPhys('gunmetal', { color: '#2a2d33', metalness: 0.7, roughness: 0.42 });
	const brass = uiPhys('rim-brass', { color: '#d7ab58', metalness: 1, roughness: 0.28 });
	const rivet = uiPhys('rivet', { color: '#b88a3e', metalness: 1, roughness: 0.25 });
	const marks = onSides(() =>
		[-2.5, -1.5, -0.5, 0.5, 1.5, 2.5].flatMap((x) => [
			...(Math.abs(x) < 2 ? [mesh(rbox(0.014, 0.006, 0.18, 0.002), brass, [x, 0.013, RIM])] : []),
			mesh(ball(0.014, 8), rivet, [x, 0.024, IN + 0.022]),
			mesh(ball(0.014, 8), rivet, [x, 0.024, OUT - 0.022])
		])
	);
	const bosses = corners.flatMap(([sx, sz]) => [
		mesh(rod(0.085, 0.03, 20), brass, [sx * RIM, 0, sz * RIM]),
		mesh(ball(0.04, 14), glow('#ffc070', '#ff8c1a', 2.4), [sx * RIM, 0.032, sz * RIM])
	]);
	return bake(
		[mesh(temp[0], gun), mesh(temp[1], brass), mesh(temp[2], brass), ...marks, ...bosses],
		temp
	);
};

/** The office: a white model base with printed charcoal hairlines and a north arrow in the back-left corner. */
export const officeRim = (onSync: () => void): Group => {
	const temp = [ring(IN, OUT, 0.008, 0.002), ring(2.69, 2.697, 0.0088), ring(3.018, 3.025, 0.0088)];
	const board = painted('#f2f1ec', undefined, 0.75);
	const print = painted('#2a2d31', undefined, 0.6);
	const arrow = mesh(
		plate(
			'ui-north',
			[
				[0, 0.13],
				[0.06, -0.08],
				[0, -0.04],
				[-0.06, -0.08]
			],
			0.002
		),
		print,
		[-RIM, 0.009, -RIM + 0.04]
	);
	arrow.rotation.x = -Math.PI / 2;
	const n = sdf(
		'N',
		0.09,
		'#2a2d31',
		{ font: FONTS.cinzel500, spacing: 0, em: 0.8 },
		ink(),
		onSync
	);
	n.rotation.x = -Math.PI / 2;
	n.position.set(-RIM, 0.0095, -RIM - 0.14);
	return bake([mesh(temp[0], board), mesh(temp[1], print), mesh(temp[2], print), arrow], temp, [n]);
};
