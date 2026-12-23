/**
 * SPIKE-002 (throwaway): the 5×5 dollhouse floor dressed as a Victorian house: four tile-aligned
 * rooms (library, bedroom, kitchen, parlour), each with its own floor, wallpaper, wainscot and
 * lighting accent; walls with raised panels, dado and picture rails, crown moulding, door
 * architraves and sash windows, which fold or lower as the camera orbits; and the furniture (the
 * dolls live in dolls.ts). Static pieces are merged per material to keep draw calls low.
 * `buildHouse` returns the scene graph plus the rigs to animate.
 */
import {
	Box3,
	type BufferGeometry,
	type Camera,
	Group,
	type Material,
	Mesh,
	MeshStandardMaterial,
	type Object3D,
	PlaneGeometry,
	type Texture,
	Vector3
} from 'three';
import {
	brokenPearls,
	crookedPortrait,
	dogEar,
	droppedPapers,
	fallenPan,
	jitter,
	spiltTea,
	stoppedClock,
	toppledChair
} from './story.ts';
import {
	block,
	ceramic,
	fabric,
	gilt,
	group,
	merge,
	mesh,
	puffy,
	painted,
	plate,
	rbox,
	slab,
	wood
} from './kit.ts';
import {
	bricks,
	checker,
	damask,
	diaper,
	encaustic,
	gingham,
	floralStripe,
	herringbone,
	landscape,
	marble,
	metro,
	morris,
	persian,
	planks,
	portrait,
	quilted,
	ragRunner,
	tiled
} from './textures.ts';
import {
	aspidistra,
	birdcage,
	chesterfield,
	clothTable,
	dresser,
	dressingTable,
	fourPoster,
	fringedTableLamp,
	giltFrame,
	globe,
	glazedBookcase,
	herbRack,
	kitchenChair,
	marbleFireplace,
	nightstand,
	oilLamp,
	ovalFrame,
	pedestalDesk,
	piano,
	pineTable,
	range,
	resetVictorian,
	sashWindow,
	settee,
	sink,
	standardLamp,
	stool,
	washstand,
	wingback,
	WOOD
} from './victorian.ts';

type V2 = [number, number];
type V3 = [number, number, number];

/** Floor top: floors sit on the base slab at y = 0. */
export const F = 0.04;
const OUTER_H = 1.5;
const INNER_H = 0.95;
/** World size of one wallpaper repeat. */
const PAPER = 0.5;
/** Door head height in the interior walls. */
const DOOR_H = 0.7;
/** Picture rail height on the outer walls. */
const PICTURE = 1.24;

/** A room's wall treatment: dado height, the wainscot field (paint, wood or tiles), raised panels, trim and an optional pediment over its doors. */
export type RoomStyle = {
	dado: number;
	wains: Material;
	panel?: Material;
	trim: Material;
	pediment: boolean;
};

export type RoomDef = {
	name: string;
	x: V2;
	z: V2;
	paper: Texture;
	floor: () => Material[] | Material;
	style: RoomStyle;
};

/** A wall's animation rig: its fold pivot, the content to squash, its materials for fading, and its normal. */
export type WallRig = {
	pivot: Group;
	content: Group;
	/** What hangs on the wall; hidden while the wall is lowered. */
	hung?: Group;
	mats: Material[];
	n: V2;
	outer: boolean;
	h: number;
};
export type Lamp = { at: V3; scale: number; color?: string; distance: number };

/** A box-floor's materials: the top carries the map (and bump), the sides a plain stain. */
export const boxFloor = (top: Material, side: Material): Material[] => [
	side,
	side,
	top,
	side,
	side,
	side
];

/** Wood boards along one axis; `count` boards per texture repeat (fewer = wider boards). */
export const plankFloor = (
	seed: number,
	hue: number,
	light: number,
	w: number,
	d: number,
	count = 12
): Material[] => {
	const { map, bump } = planks(seed, hue, light, count);
	const [m, b] = [tiled(map, w / 2.64, d / 2.5), tiled(bump, w / 2.64, d / 2.5)];
	const top = wood('#ffffff', m, 0.5) as Material & { bumpMap: Texture; bumpScale: number };
	top.bumpMap = b;
	top.bumpScale = 1.2;
	return boxFloor(top, wood('#5a3620'));
};

/** Herringbone parquet; one texture repeat spans `tile` world units. */
export const parquet = (
	seed: number,
	hue: number,
	light: number,
	w: number,
	d: number,
	tile: number
): Material[] => {
	const { map, bump } = herringbone(hue, light, seed);
	const [m, b] = [tiled(map, w / tile, d / tile), tiled(bump, w / tile, d / tile)];
	const top = wood('#ffffff', m, 0.6) as Material & { bumpMap: Texture; bumpScale: number };
	top.bumpMap = b;
	top.bumpScale = 1.5;
	return boxFloor(top, wood('#3a2014'));
};

/**
 * The four rooms, tile-aligned: columns A–E along +x, rows 1–5 along +z. Each has its own period
 * scheme, and the dark rooms (library, parlour) sit diagonally opposite the light ones (bedroom,
 * kitchen), so neighbours differ in value as well as hue, even in grayscale or by gaslight:
 * - LIBRARY, Gothic Revival: bottle-green Pugin diaper paper with gilt fleurs-de-lis, tall dark
 *   fumed-oak panelling, wide oak boards, a Turkey-red carpet, oxblood leather, brass.
 * - BEDROOM, Aesthetic Movement: duck-egg striped paper with coral sprigs, a peacock-teal painted
 *   dado with ivory trim, a fitted floral Brussels carpet, satinwood, ivory chintz hangings, rose marble.
 * - KITCHEN, Arts and Crafts scullery: buttermilk paper with Prussian-blue sprigs, a Delft-tiled
 *   dado, a black-and-terracotta quarry-tile floor, scrubbed pine, a blue dresser, blue gingham, copper.
 * - PARLOUR, High Victorian drawing room: crimson-and-gold damask, a gilded Lincrusta dado, walnut
 *   herringbone with a sapphire Persian carpet, rosewood, velvet with fringes, white marble, gilt.
 */
export const rooms = (): RoomDef[] => [
	{
		name: 'LIBRARY',
		x: [-2.5, 0.5],
		z: [-2.5, 0.5],
		paper: diaper('#1d3f2e', '#6e5a2c', '#c39a45'),
		// ebonised oak boards: darker than the parlour's honey herringbone, so the two read apart
		floor: () => plankFloor(3, 18, 17, 3, 3, 8),
		style: {
			dado: 0.5,
			wains: wood(WOOD.oak, undefined, 0.8),
			panel: wood(WOOD.oak2, undefined, 1.2),
			trim: wood('#24170d'),
			pediment: true
		}
	},
	{
		name: 'BEDROOM',
		x: [0.5, 2.5],
		z: [-2.5, 0.5],
		paper: floralStripe('#bfe0d8', '#9fcbc1', '#d9664e', '#3f7a64'),
		floor: () =>
			boxFloor(
				fabric(
					'#ffffff',
					tiled(
						morris(
							'#9ccac2',
							'#3f7a6a',
							['#2f6f62', '#3f8270', '#24584f'],
							['#e0705a', '#f2a07a', '#f6e2c8'],
							33
						),
						4,
						6
					)
				),
				wood(WOOD.satin)
			),
		style: {
			dado: 0.3,
			wains: painted('#2e6e6a', undefined, 0.5),
			panel: painted('#3a807a', undefined, 0.45),
			trim: painted('#f1e8d6', undefined, 0.45),
			pediment: false
		}
	},
	{
		name: 'KITCHEN',
		x: [-2.5, -0.5],
		z: [0.5, 2.5],
		paper: floralStripe('#f1dc98', '#e8cf82', '#2b4a86', '#7a8a4a'),
		floor: () =>
			boxFloor(
				painted('#ffffff', tiled(checker(8, '#a4442c', '#1f1a18'), 2, 2), 0.7),
				painted('#5a2a1c')
			),
		style: {
			dado: 0.42,
			wains: painted('#ffffff', metro('#f6f2e6', '#cfc6b2', '#24488a'), 0.2),
			trim: painted(WOOD.prussian, undefined, 0.3),
			pediment: false
		}
	},
	{
		name: 'PARLOUR',
		x: [-0.5, 2.5],
		z: [0.5, 2.5],
		paper: damask('#6a1222', '#8c1c2e', '#d2a84a'),
		floor: () => parquet(9, 34, 46, 3, 2, 0.75),
		style: {
			dado: 0.36,
			// Lincrusta: an embossed anaglypta dado, painted bronze and picked out in gold
			wains: painted('#ffffff', damask('#3e2a14', '#6a4c22', '#c9a04a'), 0.4),
			trim: gilt(),
			pediment: true
		}
	}
];

/** The room containing a floor point, if any. */
export const roomAt = (rs: RoomDef[], x: number, z: number): RoomDef | undefined =>
	rs.find((r) => x >= r.x[0] && x <= r.x[1] && z >= r.z[0] && z <= r.z[1]);

/** Something hung on a wall: `along` is the world coordinate along the wall, `side` the face (1 = the face toward -n), `out` its offset from that face. */
export type Hang = { o: Object3D; along: number; y: number; side?: 1 | -1; out?: number };

type WallSpec = {
	from: number;
	to: number;
	at: number;
	along: 'x' | 'z';
	n: V2;
	outer: boolean;
	/** Window openings: [from, to] along the wall (world), sill and head heights. */
	holes?: [number, number, number, number][];
	/** Door gaps this wall dresses (architraves and the lintel over the gap): [from, to] along the wall (world). */
	doors?: V2[];
	hang?: Hang[];
};

/** A plane `w` × `h` whose UVs tile a texture every `tile` world units, starting at (u0, v0). */
const papered = (w: number, h: number, u0: number, v0: number, tile: number): BufferGeometry => {
	const g = new PlaneGeometry(w, h);
	const uv = g.attributes.uv;
	for (let i = 0; i < uv.count; i++)
		uv.setXY(i, (u0 + uv.getX(i) * w) / tile, (v0 + uv.getY(i) * h) / tile);
	return g;
};

/** Room boundaries along each axis: walls are split there so each room dresses its own stretch. */
const SPLITS = { x: [-0.5, 0.5], z: [0.5] };

/**
 * Builds a wall as a pivot (at the bottom of its outer face, for folding) holding its shell, each
 * room's finishes (paper, wainscot with raised panels or tiles, dado and picture rails, skirting,
 * crown), door architraves and lintels, and hung pieces; then merges it per material and gives it
 * its own material copies so fading one wall doesn't fade the others.
 */
/** The outside of the house: outer wall cladding and plinth, plus optional wall shell (edges and backs), interior shell and the cap on top of every wall. */
export type Exterior = {
	brick: Material;
	plinth: Material;
	shell?: Material;
	inner?: Material;
	cap?: Material;
	/** Wall heights (outer 1.5, interior 0.95 by default); a garden uses low hedges or fences. */
	heights?: { outer: number; inner: number };
	/** Snow lying on top of the outer walls, as a soft mound in this material (interior walls too with `snowCapInner`, e.g. a garden). */
	snowCap?: Material;
	snowCapInner?: boolean;
};

const wall = (s: WallSpec, rs: RoomDef[], ext?: Exterior): WallRig => {
	const t = s.outer ? 0.1 : 0.08;
	const h = s.outer ? (ext?.heights?.outer ?? OUTER_H) : (ext?.heights?.inner ?? INNER_H);
	const L = s.to - s.from;
	const mid = (s.from + s.to) / 2;
	const theta = Math.atan2(-s.n[0], -s.n[1]);
	const ux = new Vector3(Math.cos(theta), 0, -Math.sin(theta)); // local x in world
	const inward = new Vector3(-s.n[0], 0, -s.n[1]);
	const center = s.along === 'x' ? new Vector3(mid, 0, s.at) : new Vector3(s.at, 0, mid);
	const world = (v: number): Vector3 =>
		s.along === 'x' ? new Vector3(v, 0, s.at) : new Vector3(s.at, 0, v);
	/** Local u of a world coordinate along the wall. */
	const u = (v: number): number => world(v).sub(center).dot(ux);
	const pivot = new Group();
	pivot.position.copy(center).addScaledVector(inward, s.outer ? -t : -t / 2);
	pivot.rotation.y = theta;
	const u0 = -L / 2 - (s.outer ? t : 0);
	const u1 = L / 2 + (s.outer ? t : 0);

	// solid rectangles [u from, u to, v from, v to]: around each window, plus lintels over the doors
	const rects: [number, number, number, number][] = [];
	const holes = (s.holes ?? [])
		.map(([a, b, v0, v1]): [number, number, number, number] => [
			Math.min(u(a), u(b)),
			Math.max(u(a), u(b)),
			v0,
			v1
		])
		.sort((p, q) => p[0] - q[0]);
	let cur = u0;
	for (const [lo, hi, v0, v1] of holes) {
		rects.push([cur, lo, 0, h], [lo, hi, 0, v0], [lo, hi, v1, h]);
		cur = hi;
	}
	rects.push([cur, u1, 0, h]);
	const doors = (s.doors ?? []).map(([a, b]): V2 => [Math.min(u(a), u(b)), Math.max(u(a), u(b))]);
	// (walls lower than a door, such as garden hedges, leave the whole gap open)
	if (h > DOOR_H) for (const [lo, hi] of doors) rects.push([lo, hi, DOOR_H, h]);
	const cuts = SPLITS[s.along].map(u).sort((p, q) => p - q);

	const content = new Group();
	const shell = (s.outer ? ext?.shell : ext?.inner) ?? painted(s.outer ? '#d9c6a2' : '#e9dcc2');
	const cap = ext?.cap ?? wood('#2e1a10');
	const sides: (1 | -1)[] = s.outer ? [1] : [1, -1];
	const faceZ = (side: number): number => (side > 0 ? t + 0.001 : -0.001);
	/** The room on one face of the wall at local u. */
	const roomOn = (uu: number, side: number): RoomDef | undefined => {
		const p = center
			.clone()
			.addScaledVector(ux, uu)
			.addScaledVector(inward, side * 0.2);
		return roomAt(rs, p.x, p.z);
	};
	/** A rail or board along a face from a to b: depth `d` proud of the face, bottom at y. */
	const rail = (
		a: number,
		b: number,
		y: number,
		hh: number,
		d: number,
		m: Material,
		side: number
	): Mesh =>
		block(
			[b - a, hh, d],
			m,
			[(a + b) / 2, y, faceZ(side) + (side * d) / 2],
			Math.min(0.006, d / 3)
		);

	for (const [a, b, v0, v1] of rects) {
		content.add(mesh(rbox(b - a, v1 - v0, t, 0.006), shell, [(a + b) / 2, (v0 + v1) / 2, t / 2]));
		if (s.outer && ext) {
			// the outside: brick above a stone plinth
			const y0 = Math.max(v0, 0.12);
			if (v1 - y0 > 0.004) {
				const pl = new Mesh(papered(b - a, v1 - y0, -b, y0, 0.6), ext.brick);
				pl.position.set((a + b) / 2, (v1 + y0) / 2, -0.001);
				pl.rotation.y = Math.PI;
				content.add(pl);
			}
			if (v0 === 0)
				content.add(block([b - a, 0.12, 0.016], ext.plinth, [(a + b) / 2, 0, -0.008], 0.004));
		}
		if (v1 === h)
			content.add(
				block([b - a + 0.02, 0.03, t + 0.04], cap, [(a + b) / 2, h - 0.012, t / 2], 0.01)
			);
		if (v1 === h && ext?.snowCap && (s.outer || ext.snowCapInner))
			content.add(
				mesh(
					puffy(b - a + 0.03, 0.05, t + 0.07, 0.02, 0.8),
					ext.snowCap,
					[(a + b) / 2, h + 0.012, t / 2],
					0,
					false
				)
			);
		// split at room boundaries so each room dresses its own stretch
		const edges = [a, ...cuts.filter((c) => c > a + 1e-6 && c < b - 1e-6), b];
		for (let k = 0; k < edges.length - 1; k++) {
			const [ea, eb] = [edges[k], edges[k + 1]];
			const w = eb - ea;
			for (const side of sides) {
				const room = roomOn((ea + eb) / 2, side);
				if (!room) continue;
				const st = room.style;
				const z = faceZ(side);
				const top = s.outer ? h - 0.075 : h - 0.025;
				const face = (y0: number, y1: number, m: Material, tile: number): void => {
					if (y1 - y0 < 0.004) return;
					const pl = new Mesh(papered(w, y1 - y0, side > 0 ? ea : -eb, y0, tile), m);
					pl.position.set((ea + eb) / 2, (y0 + y1) / 2, z);
					if (side < 0) pl.rotation.y = Math.PI;
					pl.receiveShadow = true;
					content.add(pl);
				};
				face(Math.max(v0, st.dado), Math.min(v1, top), painted('#ffffff', room.paper, 0.85), PAPER);
				face(v0, Math.min(v1, st.dado), st.wains, 0.3);
				if (v0 < st.dado && v1 > st.dado) {
					content.add(rail(ea, eb, st.dado - 0.012, 0.026, 0.018, st.trim, side));
					content.add(rail(ea, eb, st.dado + 0.012, 0.008, 0.01, st.trim, side));
				}
				if (v0 === 0) {
					content.add(rail(ea, eb, 0, 0.07, 0.016, st.trim, side));
					content.add(rail(ea, eb, 0.07, 0.012, 0.022, st.trim, side));
				}
				// raised-and-fielded panels in the wainscot
				if (st.panel && v0 === 0 && v1 >= st.dado) {
					const n = Math.max(1, Math.round(w / 0.3));
					const pw = w / n;
					const ph = st.dado - 0.13;
					for (let i = 0; i < n; i++) {
						const x = ea + (i + 0.5) * pw;
						content.add(
							block([pw - 0.05, ph, 0.008], st.panel, [x, 0.1, z + side * 0.004], 0.003),
							block([pw - 0.1, ph - 0.05, 0.014], st.panel, [x, 0.125, z + side * 0.007], 0.006)
						);
					}
				}
				if (s.outer && v0 < PICTURE && v1 > PICTURE)
					content.add(rail(ea, eb, PICTURE, 0.018, 0.014, st.trim, side));
				if (s.outer && v1 === h) {
					// crown moulding: a stepped cornice under the cap
					content.add(rail(ea, eb, h - 0.075, 0.03, 0.018, st.trim, side));
					content.add(rail(ea, eb, h - 0.05, 0.03, 0.034, st.trim, side));
					content.add(rail(ea, eb, h - 0.025, 0.014, 0.05, st.trim, side));
				}
			}
		}
	}

	// door architraves: casings, a head with a cornice (and a pediment in the grand rooms), linings
	for (const [lo, hi] of h > DOOR_H ? doors : []) {
		const cw = 0.05;
		const midU = (lo + hi) / 2;
		for (const side of sides) {
			const room = roomOn(midU, side);
			if (!room) continue;
			const st = room.style;
			const z = faceZ(side);
			content.add(
				rail(lo - cw, lo, 0, DOOR_H + 0.05, 0.014, st.trim, side),
				rail(hi, hi + cw, 0, DOOR_H + 0.05, 0.014, st.trim, side),
				rail(lo - cw, hi + cw, DOOR_H, 0.05, 0.018, st.trim, side),
				rail(lo - cw - 0.025, hi + cw + 0.025, DOOR_H + 0.05, 0.025, 0.034, st.trim, side)
			);
			if (st.pediment) {
				const pw = hi - lo + 2 * cw + 0.03;
				content.add(
					mesh(
						plate(
							`ped${pw.toFixed(3)}`,
							[
								[-pw / 2, 0],
								[pw / 2, 0],
								[0, 0.075]
							],
							0.02
						),
						st.trim,
						[midU, DOOR_H + 0.075, z + side * 0.012]
					)
				);
			}
		}
		const lining = roomOn(midU, 1)?.style.trim ?? cap;
		content.add(
			block([0.01, DOOR_H, t], lining, [lo + 0.005, 0, t / 2], 0.003),
			block([0.01, DOOR_H, t], lining, [hi - 0.005, 0, t / 2], 0.003),
			block([hi - lo, 0.01, t], lining, [midU, DOOR_H - 0.01, t / 2], 0.003)
		);
	}

	// Hangings (pictures, windows, wreaths) go in their own group: when the wall lowers in the
	// cutaway they hide instead of being squashed flat with it.
	const hung = new Group();
	for (const { o, along, y, side = 1, out = 0 } of s.hang ?? []) {
		o.position.set(u(along), y, side > 0 ? t + out : -out);
		o.rotation.y = side > 0 ? 0 : Math.PI;
		hung.add(o);
	}
	const baked = merge(content);
	pivot.add(baked);
	const hungBaked = hung.children.length ? merge(hung) : undefined;
	if (hungBaked) pivot.add(hungBaked);
	// own materials per wall so fading one doesn't fade the others
	const mats: Material[] = [];
	pivot.traverse((o) => {
		if (!(o instanceof Mesh)) return;
		const own = (m: Material): Material => {
			const c = m.clone();
			mats.push(c);
			return c;
		};
		const m = o.material as Material | Material[];
		o.material = Array.isArray(m) ? m.map(own) : own(m);
	});
	return { pivot, content: baked, hung: hungBaked, mats, n: s.n, outer: s.outer, h };
};

/** Places a piece at floor point (x, z) with a y rotation. */
export const at = (o: Object3D, x: number, z: number, rotY = 0, y = F): Object3D => {
	o.position.set(x, y, z);
	o.rotation.y = rotY;
	return o;
};

/** A rug of `w` × `d` lying on the floor at (x, z). */
export const rugAt = (
	w: number,
	d: number,
	map: Texture,
	x: number,
	z: number,
	rotY = 0
): Object3D =>
	at(
		mesh(slab(w, d, 0.012, 0.015, 0.004), fabric('#ffffff', map), [0, 0, 0], 0, false),
		x,
		z,
		rotY
	);

/**
 * A theme's dressing of the house (round 4's theme test: does one global aesthetic hold across
 * themes?). The board, the four room footprints, the wall heights, positions and door gaps stay
 * fixed; a theme supplies everything else. Walls are addressed by index (`hang`, `holes`):
 * - 0: back, z = -2.5 (library x < 0.5, bedroom x > 0.5); 1: left, x = -2.5 (library z < 0.5, kitchen z > 0.5);
 *   2: front, z = 2.5 (kitchen, parlour; lowered in the main view); 3: right, x = 2.5 (bedroom, parlour; lowered).
 *   Outer walls are 1.5 high; `side` 1 (the default) is the inside face.
 * - Interior walls, 0.95 high; `side` 1 is the face toward -x (along z) or -z (along x):
 *   4: x = 0.5, z -2.5..-0.3 (library | bedroom); 6: z = 0.5, x -2.5..-1.3 (library | kitchen);
 *   9: z = 0.5, x 1.3..2.5 (bedroom | parlour); 11: x = -0.5, z 1.3..2.5 (kitchen | parlour);
 *   5, 7, 8, 10 are short stubs beside door gaps.
 * - `holes` are window openings [from, to, sill, head] along an outer wall (world units); hang a window in each.
 * Rooms: index 0 is the room at x -2.5..0.5, z -2.5..0.5 (Victorian: library), 1 x 0.5..2.5, z -2.5..0.5
 * (bedroom), 2 x -2.5..-0.5, z 0.5..2.5 (kitchen), 3 x -0.5..2.5, z 0.5..2.5 (parlour). Floors sit at y = F.
 */
export type HouseDressing = {
	rooms: RoomDef[];
	hang?: Partial<Record<number, Hang[]>>;
	holes?: Partial<Record<number, [number, number, number, number][]>>;
	/** The outside of the outer walls and their plinth. */
	exterior?: Exterior;
	/** The tabletop the house stands on, and the house's base slab. */
	table?: Material;
	base?: Material;
	/** The thin trim under the base slab. */
	baseTrim?: Material;
	/** Furniture, props and story props, already placed (use `at` and `rugAt`). */
	furniture: Object3D[];
	/** Point lights for lamps, fires and screens. */
	lamps: Lamp[];
};

/** SPIKE-003: the last built house's furniture pieces, unmerged and in world space (walk mode picks them). */
export const houseItems: Object3D[] = [];

/** SPIKE-003: the last built house's wall heights and rooms (walk mode fits ceilings to them). */
export const houseShape = { outer: OUTER_H, inner: INNER_H, rooms: [] as RoomDef[] };

/** Builds the whole floor: base, floors, walls, furniture; returns lamp positions and wall rigs. Without a theme: the Victorian house. */
export const buildHouse = (
	theme?: () => HouseDressing
): {
	root: Group;
	walls: WallRig[];
	lamps: Lamp[];
	rooms: RoomDef[];
} => {
	resetVictorian();
	const dress = theme?.();
	const rs = dress?.rooms ?? rooms();
	const [library, bedroom, kitchen] = rs;
	const root = new Group();
	const { map: tableMap } = planks(41, 22, 22, 16);
	const table = mesh(
		rbox(400, 0.2, 400, 0.01),
		// matte: a glossy table mirrors the bright studio light at low angles and turns grey. Round 5:
		// a plain standard material (no clearcoat), since the table fills most of the screen
		dress?.table ??
			new MeshStandardMaterial({ color: '#ffffff', map: tiled(tableMap, 36, 18), roughness: 0.85 }),
		[0, -0.4, 0],
		0,
		false
	);
	// (named: the table fills most of the screen, so it is the most expensive surface to shade)
	table.name = 'table';
	root.add(
		table,
		mesh(rbox(6.2, 0.24, 6.2, 0.06), dress?.base ?? wood('#4a2a18'), [0, -0.12, 0]),
		mesh(rbox(6.32, 0.06, 6.32, 0.03), dress?.baseTrim ?? wood('#2e1a10'), [0, -0.27, 0])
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

	// library: oxblood velvet; bedroom: ivory chintz with coral roses; kitchen: Prussian-blue gingham
	const libDrape = fabric('#5e1616', undefined, true);
	const bedDrape = fabric(
		'#ffffff',
		morris(
			'#f3e9d6',
			'#8aa47a',
			['#6f9a7a', '#86ad8a', '#4f8a72'],
			['#d9664e', '#ea9a7a', '#c4485a'],
			34
		),
		true
	);
	const blueGingham = fabric('#ffffff', gingham('#24488a'), true);
	const marbleWhite = ceramic('#ffffff', marble('#f2eee6', '#8a8078', 5));
	const marbleRose = ceramic('#ffffff', marble('#e9d6cc', '#9a6a62', 8));
	const walls: WallSpec[] = [
		// back (z = -2.5): library and bedroom; the bedroom window
		{
			from: -2.5,
			to: 2.5,
			at: -2.5,
			along: 'x',
			n: [0, -1],
			outer: true,
			holes: [[1.7, 2.3, 0.55, 1.2]],
			hang: [
				{
					o: sashWindow(0.6, 0.65, {
						drape: bedDrape,
						pelmet: bedDrape,
						trim: bedroom.style.trim,
						sill: 0.55
					}),
					along: 2.0,
					y: 0.55,
					out: -0.05
				},
				{ o: ovalFrame(0.09, 0.11, portrait()), along: 1.05, y: 1.2 }
			]
		},
		// left (x = -2.5): library window above the Chesterfield, kitchen window above the sink
		{
			from: -2.5,
			to: 2.5,
			at: -2.5,
			along: 'z',
			n: [-1, 0],
			outer: true,
			holes: [
				[-1.45, -0.85, 0.55, 1.15],
				[1.75, 2.25, 0.62, 1.15]
			],
			hang: [
				{
					o: sashWindow(0.6, 0.6, {
						drape: libDrape,
						pelmet: libDrape,
						trim: library.style.trim,
						sill: 0.55
					}),
					along: -1.15,
					y: 0.55,
					out: -0.05
				},
				{
					o: sashWindow(0.5, 0.53, {
						drape: blueGingham,
						pelmet: blueGingham,
						trim: kitchen.style.trim,
						cafe: blueGingham,
						draught: true,
						sill: 0.62
					}),
					along: 2.0,
					y: 0.62,
					out: -0.05
				},
				{ o: giltFrame(0.36, 0.28, landscape()), along: 0.12, y: 0.76 },
				{ o: herbRack(0.6), along: 1.2, y: 1.28 }
			]
		},
		// front (z = 2.5): parlour and kitchen
		{
			from: -2.5,
			to: 2.5,
			at: 2.5,
			along: 'x',
			n: [0, 1],
			outer: true,
			hang: [{ o: giltFrame(0.5, 0.36, landscape()), along: 1.2, y: 0.82 }]
		},
		// right (x = 2.5): bedroom and parlour
		{
			from: -2.5,
			to: 2.5,
			at: 2.5,
			along: 'z',
			n: [1, 0],
			outer: true,
			hang: [
				{ o: ovalFrame(0.1, 0.13, portrait()), along: -0.3, y: 0.74 },
				{ o: giltFrame(0.3, 0.38, portrait()), along: 1.3, y: 0.8 }
			]
		},
		// interior walls; door gaps are the room connections
		{
			from: -2.5,
			to: -0.3,
			at: 0.5,
			along: 'z',
			n: [1, 0],
			outer: false,
			doors: [[-0.3, 0.3]],
			hang: [{ o: giltFrame(0.3, 0.24, portrait()), along: -0.95, y: 0.62 }]
		},
		{ from: 0.3, to: 0.5, at: 0.5, along: 'z', n: [1, 0], outer: false },
		{ from: -2.5, to: -1.3, at: 0.5, along: 'x', n: [0, 1], outer: false, doors: [[-1.3, -0.7]] },
		{ from: -0.7, to: -0.3, at: 0.5, along: 'x', n: [0, 1], outer: false, doors: [[-0.3, 0.3]] },
		{ from: 0.3, to: 0.7, at: 0.5, along: 'x', n: [0, 1], outer: false },
		{ from: 1.3, to: 2.5, at: 0.5, along: 'x', n: [0, 1], outer: false, doors: [[0.7, 1.3]] },
		{ from: 0.5, to: 0.7, at: -0.5, along: 'z', n: [1, 0], outer: false },
		{
			from: 1.3,
			to: 2.5,
			at: -0.5,
			along: 'z',
			n: [1, 0],
			outer: false,
			doors: [[0.7, 1.3]],
			hang: [{ o: giltFrame(0.3, 0.2, landscape()), along: 1.95, y: 0.68, side: -1 }]
		}
	];
	if (dress)
		for (const [i, w] of walls.entries()) {
			w.hang = dress.hang?.[i] ?? [];
			w.holes = dress.holes?.[i] ?? [];
		}
	const ext = dress?.exterior ?? {
		brick: painted('#ffffff', bricks(), 0.85),
		plinth: painted('#b8ad98', undefined, 0.8)
	};
	const rigs = walls.map((s) => wall(s, rs, ext));
	Object.assign(houseShape, {
		outer: ext.heights?.outer ?? OUTER_H,
		inner: ext.heights?.inner ?? INNER_H,
		rooms: rs
	});
	for (const r of rigs) root.add(r.pivot);

	const pi = Math.PI;
	const furniture = dress
		? group(dress.furniture)
		: group([
				// library: Gothic Revival; bottle green, dark oak, oxblood leather, a Turkey-red carpet, brass
				rugAt(
					1.7,
					1.3,
					persian('#5a141a', '#1d3f2e', '#c39a45', '#8a6a3a', '#1a0a08', 11),
					-1.1,
					-1.0
				),
				at(glazedBookcase(1.6, 1.3, 0.34, 3), -1.35, -2.33),
				at(stoppedClock(), 0.02, -2.39),
				at(chesterfield(0.82, '#5c1712'), -2.21, -1.15, pi / 2),
				at(standardLamp('#e8d2a4', '#5e1616'), -2.22, -0.42),
				at(globe(), -2.12, 0.15, jitter(-2.12, 0.15)),
				at(pedestalDesk(), 0.22, -0.95, -pi / 2),
				// story: the desk chair knocked over, a book and papers dropped, a rug corner kicked up
				at(toppledChair(wood(WOOD.oak), '#5c1712'), -0.42, -0.95, pi / 2),
				at(droppedPapers(7, '#5a1a14'), -0.55, -0.3),
				at(dogEar(0.2), -0.25, -0.35, 0, F + 0.012),
				at(chesterfield(0.62, '#4a1410', 0.52), -1.45, -0.3, pi * 0.8 + jitter(-1.45, -0.3)),
				// bedroom: Aesthetic Movement; duck-egg and peacock teal, coral, satinwood, chintz, rose marble
				at(
					fourPoster(
						0.86,
						1.5,
						bedDrape,
						fabric('#ffffff', quilted('#f6eee2', '#7fb0a8', '#d9664e')),
						fabric('#fbf7ef')
					),
					1.05,
					-1.7
				),
				at(nightstand(), 1.65, -2.3),
				at(fringedTableLamp('#2e6e6a', '#f6e6d2', '#d9664e'), 1.65, -2.3, 0, F + 0.36),
				at(washstand(marbleRose), 2.12, -2.33),
				at(dressingTable(), 2.33, -1.2, -pi / 2),
				at(stool(fabric('#d9785e')), 2.0, -1.2, -pi / 2 + jitter(2.0, -1.2, 0.12)),
				// story: a broken string of pearls by a smashed vase
				at(brokenPearls(5), 1.75, -0.75),
				at(
					group([
						block([0.5, 0.5, 0.3], wood(WOOD.satin), [0, 0.03, 0], 0.01),
						...[0, 1, 2].map((i) =>
							block(
								[0.44, 0.13, 0.012],
								wood(WOOD.satin2, undefined, 1.3),
								[0, 0.065 + i * 0.155, 0.15],
								0.004
							)
						),
						mesh(slab(0.54, 0.33, 0.025, 0.01), wood(WOOD.satin), [0, 0.55, 0]),
						mesh(rbox(0.2, 0.003, 0.14, 0.001), fabric('#fbf7ee'), [0, 0.577, 0], 0, false),
						oilLamp('#2e6e6a').translateY(0.577).translateX(0.17)
					]),
					2.33,
					-0.3,
					-pi / 2
				),
				// kitchen: Arts and Crafts scullery; buttermilk, Prussian blue, scrubbed pine, quarry tiles, copper
				rugAt(
					0.7,
					0.42,
					ragRunner(['#24488a', '#f1dc98', '#a4442c', '#3a5d94', '#e9ddc0']),
					-1.95,
					2.0,
					pi / 2
				),
				at(dresser(0.78), -1.9, 0.7),
				at(range(), -2.27, 1.2, pi / 2),
				at(sink(blueGingham), -2.33, 2.08, pi / 2),
				at(pineTable(0.62, 0.38), -1.25, 1.72),
				at(kitchenChair(), -1.25, 1.36, jitter(-1.25, 1.36, 0.1)),
				// story: a dented copper pan fallen in a spill of flour
				at(fallenPan(3), -1.6, 1.15),
				at(kitchenChair(), -1.25, 2.1, pi + jitter(-1.25, 2.1, 0.1)),
				// parlour: High Victorian; crimson damask, gilt, rosewood, velvet, white marble, a sapphire carpet
				rugAt(
					1.8,
					1.3,
					persian('#1a3296', '#b01830', '#f0c860', '#d0a850', '#0c1438', 14),
					1.3,
					1.55
				),
				at(
					marbleFireplace(
						marbleWhite,
						ceramic(
							'#ffffff',
							tiled(encaustic(2, '#2a2228', '#7a2a3a', '#c9a24a', '#e8dcc4'), 3, 1)
						),
						// story: the late master's portrait over the mantel, hanging crooked
						crookedPortrait(0.3, 0.3)
					),
					1.9,
					0.65
				),
				at(settee(0.95, fabric('#c08a2e'), wood(WOOD.rosewood)), 0.58, 1.25, pi / 2),
				at(
					wingback(fabric('#22387a'), wood(WOOD.rosewood)),
					2.1,
					1.35,
					-pi / 2 - 0.5 + jitter(2.1, 1.35)
				),
				// story: spilt tea by the wingback
				at(spiltTea(9), 1.62, 1.12, 0, F + 0.012),
				at(clothTable(0.24, 0.4, fabric('#1f4a36'), fabric('#c9a24a')), 1.58, 2.15),
				at(oilLamp('#c9a24a'), 1.58, 2.15, 0, F + 0.406),
				at(piano(), -0.32, 1.95, pi / 2),
				at(aspidistra(4, '#3f6e5a'), 2.25, 2.25),
				at(birdcage(), 0.25, 2.28)
			]);
	root.add(merge(furniture));
	// SPIKE-003: the pieces before merging (merge leaves them as they are), for walk-mode picking
	houseItems.length = 0;
	houseItems.push(...furniture.children);

	const lamps: Lamp[] = dress
		? dress.lamps
		: [
				{ at: [-2.22, F + 0.88, -0.42], scale: 1, distance: 2.8 },
				{ at: [1.65, F + 0.62, -2.3], scale: 0.55, color: '#ffb08a', distance: 2.2 },
				{ at: [-2.0, F + 0.2, 1.2], scale: 0.55, color: '#ff8a3a', distance: 1.6 },
				{ at: [1.9, F + 0.2, 0.78], scale: 0.9, color: '#ff8a3a', distance: 2.2 },
				{ at: [1.58, F + 0.62, 2.15], scale: 0.7, distance: 2.2 }
			];
	return { root, walls: rigs, lamps, rooms: rs };
};

/**
 * Round 5: front-to-back drawing for the house's opaque meshes, for the depth test. The frame is
 * limited by shaded pixels, and three sorts opaque meshes by their origin, which merged meshes all
 * share (the root's), so the order was arbitrary and hidden pixels got shaded. The returned function
 * orders them by the depth of their bounds' centre seen from `camera` (nearest first), the table
 * last: pixels hidden under the house fail the depth test before they are shaded. Call it before
 * each house render. The picture doesn't change (opaque and depth-tested; only exactly coplanar
 * contact lines may pick the other surface). Walls (in `skip`) keep three's order: they fade and
 * turn transparent, where the order must stay back to front; they, the dolls and anything unsorted
 * (render order 0) draw first.
 */
export const depthOrder = (root: Object3D, skip: Object3D[]): ((camera: Camera) => void) => {
	const sorted: { mesh: Mesh; centre: Vector3 }[] = [];
	const box = new Box3();
	const visit = (o: Object3D): void => {
		if (skip.includes(o)) return;
		const m = o as Mesh;
		if (m.isMesh && ![m.material].flat().some((x) => x.transparent)) {
			if (m.name === 'table') m.renderOrder = 1e7;
			else sorted.push({ mesh: m, centre: box.setFromObject(m).getCenter(new Vector3()) });
		}
		for (const c of o.children) visit(c);
	};
	root.updateMatrixWorld(true);
	visit(root);
	const v = new Vector3();
	return (camera) => {
		camera.updateMatrixWorld();
		// (view space looks down -z: the nearer, the smaller -z; 1 + so none falls on the unsorted 0).
		// Depth in coarse bins (a quarter unit) with a fixed tie-break, so pieces at about the same depth
		// keep their order while the camera moves: a contact line between two meshes doesn't flip.
		sorted.forEach(({ mesh, centre }, i) => {
			const z = -v.copy(centre).applyMatrix4(camera.matrixWorldInverse).z;
			mesh.renderOrder = 1 + Math.max(0, Math.round(z * 4)) * 1024 + (i % 1024);
		});
	};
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
