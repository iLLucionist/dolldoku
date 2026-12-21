/**
 * SPIKE-002 (throwaway): the 5×5 dollhouse floor: four tile-aligned rooms with their own floors and
 * wallpaper, walls with wainscoting and door gaps that fold or lower as the camera orbits, the
 * furniture layout and the peg dolls. `buildHouse` returns the scene graph plus the rigs to animate.
 */
import {
	type BufferGeometry,
	Group,
	type Material,
	Mesh,
	type Object3D,
	PlaneGeometry,
	type Texture,
	Vector3
} from 'three';
import {
	armchair,
	bed,
	bookshelf,
	chair,
	drawers,
	fireplace,
	floorLamp,
	flowers,
	frame,
	kitchen,
	plant,
	roundTable,
	sofa,
	tableLamp,
	teacup,
	teapot,
	windowSet
} from './furniture.ts';
import { block, fabric, lathe, mesh, painted, rbox, slab, wood } from './kit.ts';
import { peg } from './pegs.ts';
import {
	braided,
	checker,
	gingham,
	landscape,
	planks,
	portrait,
	quilt,
	rug,
	tiled,
	wallpaper
} from './textures.ts';

type V2 = [number, number];
type V3 = [number, number, number];

/** Floor top: floors sit on the base slab at y = 0. */
export const F = 0.04;
const OUTER_H = 1.5;
const INNER_H = 0.95;
const WAINS = 0.36;

export type RoomDef = {
	name: string;
	x: V2;
	z: V2;
	paper: Texture;
	floor: () => Material[] | Material;
};

/** A wall's animation rig: its fold pivot, the content to squash, its materials for fading, and its normal. */
export type WallRig = {
	pivot: Group;
	content: Group;
	mats: Material[];
	n: V2;
	outer: boolean;
	h: number;
};
export type Lamp = { at: V3; scale: number; color?: string; distance: number };

const plankFloor = (
	seed: number,
	hue: number,
	light: number,
	w: number,
	d: number,
	across: boolean
): Material[] => {
	const { map, bump } = planks(seed, hue, light);
	const [m, b] = [tiled(map, w / 2.64, d / 2.5), tiled(bump, w / 2.64, d / 2.5)];
	if (across)
		for (const t of [m, b]) {
			t.rotation = Math.PI / 2;
			t.repeat.set(d / 2.64, w / 2.5);
		}
	const top = wood('#ffffff', m, 0.5) as Material & { bumpMap: Texture; bumpScale: number };
	top.bumpMap = b;
	top.bumpScale = 1.2;
	const side = wood('#8a5a36');
	return [side, side, top, side, side, side];
};

/** The four rooms, tile-aligned: columns A–E along +x, rows 1–5 along +z. */
export const rooms = (): RoomDef[] => [
	{
		name: 'LIBRARY',
		x: [-2.5, 0.5],
		z: [-2.5, 0.5],
		paper: wallpaper('#2f5a4a', '#24463a', '#e6c36a', '#8fb07a'),
		floor: () => plankFloor(3, 24, 34, 3, 3, false)
	},
	{
		name: 'BEDROOM',
		x: [0.5, 2.5],
		z: [-2.5, 0.5],
		paper: wallpaper('#f2c9c4', '#e3aaa5', '#ffffff', '#9cbf8a'),
		floor: () => plankFloor(5, 32, 62, 2, 3, true)
	},
	{
		name: 'KITCHEN',
		x: [-2.5, -0.5],
		z: [0.5, 2.5],
		paper: wallpaper('#f3e6c4', '#e2cf9e', '#d9674f', '#7fa36a'),
		floor: () => painted('#ffffff', tiled(checker(8, '#2f3a40', '#efe6d4'), 1, 1), 0.35)
	},
	{
		name: 'PARLOUR',
		x: [-0.5, 2.5],
		z: [0.5, 2.5],
		paper: wallpaper('#c9d8e8', '#aac0d8', '#f7f1e3', '#7fa36a'),
		floor: () => plankFloor(9, 28, 48, 3, 2, true)
	}
];

/** The room containing a floor point, if any. */
export const roomAt = (rs: RoomDef[], x: number, z: number): RoomDef | undefined =>
	rs.find((r) => x >= r.x[0] && x <= r.x[1] && z >= r.z[0] && z <= r.z[1]);

type WallSpec = {
	from: number;
	to: number;
	at: number;
	along: 'x' | 'z';
	n: V2;
	outer: boolean;
	hole?: [number, number, number, number];
	attach?: Object3D[];
};

/** Builds a wall as a pivot (at the bottom of its outer face, for folding) holding its pieces, finishes and attachments. */
const wall = (s: WallSpec, rs: RoomDef[]): WallRig => {
	const t = s.outer ? 0.1 : 0.08;
	const h = s.outer ? OUTER_H : INNER_H;
	const L = s.to - s.from;
	const mid = (s.from + s.to) / 2;
	const theta = Math.atan2(-s.n[0], -s.n[1]);
	const ux = new Vector3(Math.cos(theta), 0, -Math.sin(theta)); // local x in world
	const inward = new Vector3(-s.n[0], 0, -s.n[1]);
	const center = s.along === 'x' ? new Vector3(mid, 0, s.at) : new Vector3(s.at, 0, mid);
	const pivot = new Group();
	pivot.position.copy(center).addScaledVector(inward, s.outer ? -t : -t / 2);
	pivot.rotation.y = theta;
	// local u of world point along the wall: (p - center)·ux
	const u0 = -L / 2 - (s.outer ? t : 0);
	const u1 = L / 2 + (s.outer ? t : 0);
	const rects: [number, number, number, number][] = [];
	if (s.hole) {
		const [a, b, v0, v1] = s.hole.map((v, i) =>
			i < 2
				? new Vector3(...(s.along === 'x' ? [v, 0, s.at] : [s.at, 0, v])).sub(center).dot(ux)
				: v
		) as [number, number, number, number];
		const [lo, hi] = [Math.min(a, b), Math.max(a, b)];
		rects.push([u0, lo, 0, h], [hi, u1, 0, h], [lo, hi, 0, v0], [lo, hi, v1, h]);
	} else rects.push([u0, u1, 0, h]);

	const content = new Group();
	const shell = painted(s.outer ? '#e4d3b4' : '#efe4cc');
	const cap = wood('#4a2c1d');
	const rail = wood('#7a4a2a');
	const faces: [number, number][] = s.outer
		? [[1, t + 0.002]]
		: [
				[1, t + 0.002],
				[-1, -0.002]
			];
	for (const [a, b, v0, v1] of rects) {
		const w = b - a;
		content.add(mesh(rbox(w, v1 - v0, t, 0.006), shell, [(a + b) / 2, (v0 + v1) / 2, t / 2]));
		if (v1 === h)
			content.add(block([w + 0.02, 0.04, t + 0.05], cap, [(a + b) / 2, h - 0.01, t / 2], 0.015));
		for (const [side, z] of faces) {
			const p = center
				.clone()
				.addScaledVector(ux, (a + b) / 2)
				.addScaledVector(inward, side * 0.2);
			const room = roomAt(rs, p.x, p.z);
			if (!room) continue;
			const face = (y0: number, y1: number, m: Material): void => {
				if (y1 - y0 < 0.005) return;
				const pl = new Mesh(new PlaneGeometry(w, y1 - y0), m);
				pl.position.set((a + b) / 2, (y0 + y1) / 2, z);
				if (side < 0) pl.rotation.y = Math.PI;
				pl.receiveShadow = true;
				content.add(pl);
			};
			const paper = tiled(room.paper, w / 0.55, (h - WAINS) / 0.55);
			paper.offset.x = (side > 0 ? a : -b) / 0.55;
			face(Math.max(v0, WAINS), Math.min(v1, h - 0.03), painted('#ffffff', paper, 0.8));
			face(
				v0,
				Math.min(v1, WAINS),
				painted(
					room.name === 'KITCHEN' ? '#f4ece0' : room.name === 'LIBRARY' ? '#6e4428' : '#f1e6d6',
					undefined,
					0.5
				)
			);
			if (v0 < WAINS && v1 > WAINS)
				content.add(
					block([w, 0.025, 0.02], rail, [(a + b) / 2, WAINS - 0.012, z + side * 0.008], 0.008)
				);
			if (v0 === 0)
				content.add(block([w, 0.07, 0.02], rail, [(a + b) / 2, 0, z + side * 0.008], 0.008));
		}
	}
	for (const o of s.attach ?? []) content.add(o);
	pivot.add(content);
	// own materials per wall so fading one doesn't fade the others
	const mats: Material[] = [];
	pivot.traverse((o) => {
		if (!(o instanceof Mesh)) return;
		const own = (m: Material): Material => {
			const c = m.clone();
			mats.push(c);
			return c;
		};
		const cur = o.material as Material | Material[];
		o.material = Array.isArray(cur) ? cur.map(own) : own(cur);
	});
	return { pivot, content, mats, n: s.n, outer: s.outer, h };
};

/** Places a piece at floor point (x, z) with a y rotation. */
const at = (o: Object3D, x: number, z: number, rotY = 0, y = F): Object3D => {
	o.position.set(x, y, z);
	o.rotation.y = rotY;
	return o;
};

/** Builds the whole floor: base, floors, walls, furniture, pegs; returns lamp positions and wall rigs. */
export const buildHouse = (): {
	root: Group;
	walls: WallRig[];
	lamps: Lamp[];
	rooms: RoomDef[];
} => {
	const rs = rooms();
	const root = new Group();
	const { map: tableMap } = planks(41, 22, 22, 6);
	root.add(
		mesh(
			rbox(400, 0.2, 400, 0.01),
			// matte: a glossy table mirrors the bright studio light at low angles and turns grey
			painted('#ffffff', tiled(tableMap, 93, 67), 0.85),
			[0, -0.4, 0],
			0,
			false
		),
		mesh(rbox(6.2, 0.24, 6.2, 0.06), wood('#8a5a36'), [0, -0.12, 0]),
		mesh(rbox(6.32, 0.06, 6.32, 0.03), wood('#5a3620'), [0, -0.27, 0])
	);
	for (const r of rs) {
		const w = r.x[1] - r.x[0];
		const d = r.z[1] - r.z[0];
		root.add(
			mesh(
				rbox(w, F, d, 0.004),
				r.floor(),
				[(r.x[0] + r.x[1]) / 2, F / 2, (r.z[0] + r.z[1]) / 2],
				0,
				false
			)
		);
	}

	const walls: WallSpec[] = [
		{
			from: -2.5,
			to: 2.5,
			at: -2.5,
			along: 'x',
			n: [0, -1],
			outer: true,
			hole: [1.7, 2.3, 0.55, 1.2],
			attach: [
				at(windowSet(0.6, 0.65, '#e9b8b0', gingham('#d98a8a')), 2.0, 0.05, 0, 0.55),
				at(frame(0.42, 0.32, landscape()), 0.9, 0.115, 0, 0.72),
				at(frame(0.26, 0.34, portrait()), -0.9, 0.115, 0, 0.82)
			]
		},
		{
			from: -2.5,
			to: 2.5,
			at: -2.5,
			along: 'z',
			n: [-1, 0],
			outer: true,
			attach: [at(frame(0.32, 0.4, portrait(), false), 0.0, 0.115, 0, 0.8)]
		},
		{ from: -2.5, to: 2.5, at: 2.5, along: 'x', n: [0, 1], outer: true },
		{
			from: -2.5,
			to: 2.5,
			at: 2.5,
			along: 'z',
			n: [1, 0],
			outer: true,
			attach: [at(frame(0.5, 0.36, landscape()), -1.5, 0.115, 0, 0.95)]
		},
		// interior walls with door gaps
		{ from: -2.5, to: -0.3, at: 0.5, along: 'z', n: [1, 0], outer: false },
		{ from: 0.3, to: 0.5, at: 0.5, along: 'z', n: [1, 0], outer: false },
		{ from: -2.5, to: -1.3, at: 0.5, along: 'x', n: [0, 1], outer: false },
		{ from: -0.7, to: -0.3, at: 0.5, along: 'x', n: [0, 1], outer: false },
		{ from: 0.3, to: 0.7, at: 0.5, along: 'x', n: [0, 1], outer: false },
		{ from: 1.3, to: 2.5, at: 0.5, along: 'x', n: [0, 1], outer: false },
		{ from: 0.5, to: 0.7, at: -0.5, along: 'z', n: [1, 0], outer: false },
		{ from: 1.3, to: 2.5, at: -0.5, along: 'z', n: [1, 0], outer: false }
	];
	// attachments sit in the wall's local frame: x along the wall, z = 0.1 at the inner face
	const rigs = walls.map((s) => wall(s, rs));
	for (const r of rigs) root.add(r.pivot);

	const libRug = mesh(
		slab(2.0, 1.6, 0.018, 0.05, 0.006),
		fabric('#ffffff', rug('#8e3434', '#2f3e5c', '#e0b84a', '#efe2c4')),
		[0, 0, 0],
		0,
		false
	);
	const bedRug = mesh(
		lathe(
			'round-rug',
			[
				[0, 0],
				[0.55, 0],
				[0.56, 0.012],
				[0.55, 0.02],
				[0, 0.02]
			],
			48
		),
		fabric('#ffffff', braided(['#d98a8a', '#f2d7a6', '#9cbf8a', '#e8c06a'])),
		[0, 0, 0],
		0,
		false
	);
	const parlourRug = mesh(
		slab(1.6, 1.3, 0.018, 0.25, 0.006),
		fabric('#ffffff', rug('#3f6b8c', '#e8dcc4', '#c96b4a', '#f4ecdc')),
		[0, 0, 0],
		0,
		false
	);
	const tableTop = (o: Object3D, h: number): Object3D => ((o.position.y += h), o);
	const clothM = fabric('#ffffff', gingham('#c8473a'));

	root.add(
		// library
		at(libRug, -0.9, -1.2),
		at(bookshelf(1.5, 1.2, 0.34, 3), -2.31, -1.6, Math.PI / 2),
		at(floorLamp('#f6e1b8'), -2.22, -0.6),
		at(armchair('#4f7a8c', '#e0b84a'), -1.95, -0.02, Math.PI / 2),
		at(roundTable(0.36, 0.44, wood('#8a5a36')), -0.9, -1.35),
		at(chair(wood('#6e4428'), '#c96b4a'), -1.45, -1.35, Math.PI / 2),
		at(chair(wood('#6e4428'), '#c96b4a'), -0.35, -1.35, -Math.PI / 2),
		at(tableTop(teapot('#3c6e8f'), 0.44), -0.95, -1.42),
		at(tableTop(teacup('#e8c06a'), 0.44), -0.72, -1.22),
		at(tableTop(teacup('#9cbf8a'), 0.44), -1.12, -1.2),
		at(plant(4, 1.25), 0.2, -2.22),
		// bedroom
		at(bedRug, 1.3, -0.25),
		at(
			bed(
				0.86,
				1.6,
				'#a8744a',
				quilt(['#e8a0a0', '#f2d7a6', '#9cbf8a', '#a8c4e0', '#f7efe2', '#d98a8a']),
				'#f7efe2'
			),
			1.0,
			-1.66
		),
		at(drawers(0.4, 0.42, 0.34, '#efe4cc', 1), 1.78, -2.28),
		at(tableLamp('#3c6e8f'), 1.78, -2.28, 0, F + 0.45),
		at(drawers(0.9, 0.56, 0.38, '#b98b5e', 3), 2.28, -0.95, -Math.PI / 2),
		at(flowers(2, '#f2f2f2'), 2.3, -1.2, 0, F + 0.59),
		at(armchair('#e3aaa5', '#ffffff'), 2.0, 0.1, -0.8),
		// kitchen
		at(kitchen(1.8), -2.27, 1.5, Math.PI / 2),
		at(roundTable(0.28, 0.42, wood('#c9a17a')), -1.0, 1.9),
		at(
			mesh(
				lathe(
					'cloth',
					[
						[0, 0.425],
						[0.3, 0.425],
						[0.33, 0.39],
						[0.335, 0.33],
						[0.32, 0.33]
					],
					40
				),
				clothM
			),
			-1.0,
			1.9
		),
		at(tableTop(flowers(8, '#9cc0d6'), 0.43), -1.0, 1.9),
		at(chair(painted('#f4ece0'), '#e8c06a'), -1.0, 1.36),
		// parlour
		at(parlourRug, 1.45, 1.5),
		at(fireplace(), 2.0, 0.62),
		at(sofa(1.2, '#8c4a5e', '#e8c06a'), 0.65, 1.5, Math.PI / 2),
		at(block([0.5, 0.03, 0.4], wood('#6e4428'), [0, 0.28, 0], 0.012), 1.45, 1.5),
		...[-1, 1].flatMap((sx) =>
			[-1, 1].map((sz) =>
				at(
					mesh(rbox(0.04, 0.28, 0.04, 0.015), wood('#6e4428'), [0, 0.14, 0]),
					1.45 + sx * 0.2,
					1.5 + sz * 0.15
				)
			)
		),
		at(tableTop(teacup('#e3aaa5'), 0.31), 1.38, 1.45),
		at(floorLamp('#f6e1b8'), -0.22, 2.24),
		at(plant(9, 1.1, '#3c6e8f'), 2.22, 2.22),
		// peg dolls on cell centers, facing the default camera
		at(
			peg({
				body: '#2f5d8c',
				accent: '#e0b84a',
				hair: 'bowler',
				hairColor: '#2a1f19',
				mustache: true
			}),
			-1,
			0,
			Math.PI / 4
		),
		at(
			peg({ body: '#d6a531', accent: '#f7efe2', hair: 'bun', hairColor: '#b0562d' }),
			1,
			0,
			Math.PI / 4
		),
		at(
			peg({ body: '#7a3b6b', accent: '#f7efe2', hair: 'cap', hairColor: '#4a2c1d', apron: true }),
			-1.55,
			1.05,
			Math.PI / 4
		),
		at(
			peg({
				body: '#3d7a4a',
				accent: '#e8c06a',
				hair: 'curls',
				hairColor: '#e2b25a',
				skin: '#e9c29b'
			}),
			1.5,
			2.15,
			Math.PI / 4
		)
	);

	const lamps: Lamp[] = [
		{ at: [-2.22, F + 0.9, -0.6], scale: 1, distance: 3 },
		{ at: [1.78, F + 0.72, -2.28], scale: 0.5, distance: 2 },
		{ at: [-0.22, F + 0.9, 2.24], scale: 0.8, distance: 2.5 },
		{ at: [2.0, F + 0.25, 0.8], scale: 0.9, color: '#ff8a3a', distance: 2.2 }
	];
	return { root, walls: rigs, lamps, rooms: rs };
};

/** Disposes geometries, materials and textures under a root that the kit doesn't own (planes, clones). */
export const disposeTree = (root: Object3D): void =>
	root.traverse((o) => {
		if (!(o instanceof Mesh)) return;
		(o.geometry as BufferGeometry).dispose();
		for (const m of [o.material].flat() as (Material & { map?: Texture | null })[]) {
			m.map?.dispose();
			m.dispose();
		}
	});
