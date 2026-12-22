/**
 * SPIKE-002 animations round 2 (throwaway): the Christmas garden's wildlife in the ambient layer
 * (see `ambient.ts`), two theme hooks on seeded timetables with toy models lacquered like the dolls:
 * - **Robin**: hops along the snow on top of the left boundary (the grove's yew hedge and the pond's
 *   railings), turns about, flicks its tail, flutters down to the snow at the foot of the hedge to
 *   peck, and up onto the pond lantern's crook now and then.
 * - **Fox**: every 45–95 s at night (one visit in three by day) a fox slips in under the left
 *   hedge, trots out on one of a few routes (to the pond's open water to watch the duck, to the
 *   lawn to sniff at the snowman's hat and the scarf, or to the bird table), pauses to sniff and
 *   look about, and trots back out the way it came, leaving paw prints that fade. A route that
 *   would cross a doll on the board is skipped. The fox is cut off at the hedge's inner face, so it
 *   seems to push through the hedge from outside.
 * Both models stay in the top layer, hidden behind the house by its depth; their colours dim at
 * night (the top layer has its own light).
 */
import {
	BoxGeometry,
	CatmullRomCurve3,
	type Color,
	ConeGeometry,
	CylinderGeometry,
	Float32BufferAttribute,
	Group,
	InstancedBufferAttribute,
	InstancedBufferGeometry,
	type BufferAttribute,
	type BufferGeometry,
	Mesh,
	MeshBasicMaterial,
	MeshPhysicalMaterial,
	type Object3D,
	PlaneGeometry,
	SphereGeometry,
	Vector3
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
	AMBIENT,
	type AmbientHook,
	anchor,
	effectMaterial,
	registerModel,
	schedule,
	srgb
} from './ambient.ts';
import { hashString, hiddenUp, type AnchorInfo } from './ambient-core.ts';
import { F } from './house.ts';
import { rng } from './textures.ts';
import { occludeByHouse } from './toplayer.ts';

type V3 = [number, number, number];
const PI = Math.PI;
const TAU = PI * 2;

// ---------------------------------------------------------------------------------------------
// Models
// ---------------------------------------------------------------------------------------------

/** A colour carrier for a model part: `bake` turns it into vertex colours, so it never draws. */
const paint = (color: string): MeshBasicMaterial => new MeshBasicMaterial({ color });

/**
 * Bakes a toy model built from painted parts into one mesh per rigid piece (the body, and each
 * named pivot: head, tail, legs, wings), coloured per vertex, all sharing one lacquered material
 * (glossy like the dolls) hidden behind the house's depth: a fox is seven draw calls, a robin five.
 * With `clip`, fragments outside the garden (world x or z below -2.5) are dropped too.
 */
const bake = (root: Group, clip = false): Group => {
	const mat = new MeshPhysicalMaterial({
		color: '#ffffff',
		vertexColors: true,
		roughness: 0.36,
		clearcoat: 0.8,
		clearcoatRoughness: 0.15
	});
	if (clip) clipToGarden(mat);
	occludeByHouse(mat);
	const fuse = (g: Object3D): void => {
		const parts = g.children.filter((c): c is Mesh => (c as Mesh).isMesh);
		for (const c of g.children) if (!(c as Mesh).isMesh) fuse(c);
		if (!parts.length) return;
		const geos = parts.map((p) => {
			p.updateMatrix();
			const geo = p.geometry.clone().applyMatrix4(p.matrix);
			geo.deleteAttribute('uv');
			const { r, g: gg, b } = (p.material as MeshBasicMaterial).color;
			const n = geo.attributes.position.count;
			geo.setAttribute(
				'color',
				new Float32BufferAttribute(Array.from({ length: n }, () => [r, gg, b]).flat(), 3)
			);
			return geo;
		});
		const fused = new Mesh(mergeGeometries(geos), mat);
		fused.castShadow = false;
		for (const p of parts) {
			g.remove(p);
			p.geometry.dispose();
			(p.material as MeshBasicMaterial).dispose();
		}
		for (const geo of geos) geo.dispose();
		g.add(fused);
	};
	fuse(root);
	return root;
};

/** Drops fragments outside the garden's inner faces (x, z < -2.5): a fox pushing through the hedge. */
const clipToGarden = (m: MeshPhysicalMaterial): void => {
	m.onBeforeCompile = (shader) => {
		shader.vertexShader = shader.vertexShader
			.replace('void main() {', 'varying vec3 vClipW;\nvoid main() {')
			.replace(
				'#include <project_vertex>',
				'#include <project_vertex>\nvClipW = (modelMatrix * vec4(transformed, 1.0)).xyz;'
			);
		shader.fragmentShader = shader.fragmentShader.replace(
			'void main() {',
			'varying vec3 vClipW;\nvoid main() {\n\tif (vClipW.x < -2.5 || vClipW.z < -2.5) discard;'
		);
	};
	m.customProgramCacheKey = () => 'gardenclip';
};

/** A mesh with a position and an optional scale and rotation. */
const part = (
	g: BufferGeometry,
	m: MeshBasicMaterial,
	at: V3,
	scale: V3 = [1, 1, 1],
	rot: V3 = [0, 0, 0]
): Mesh => {
	const o = new Mesh(g, m);
	o.position.set(...at);
	o.scale.set(...scale);
	o.rotation.set(...rot);
	o.castShadow = false;
	return o;
};

/** A named pivot group at `at` holding `children`. */
const pivot = (name: string, at: V3, children: Object3D[]): Group => {
	const g = new Group();
	g.name = name;
	g.position.set(...at);
	g.add(...children);
	return g;
};

const sphere = (r: number, w = 12, h = 8): SphereGeometry => new SphereGeometry(r, w, h);

/**
 * A toy robin about 0.065 long, facing +z with its feet at the origin: a round brown back, an
 * orange-red breast and face, a cream belly, a pin of a beak, thin dark legs. Named children for
 * the hook: `head` (neck pivot), `tail` (rump pivot: rotation.x > 0 cocks it up), `wingL` and
 * `wingR` (shoulder pivots: rotation.z flaps them).
 */
export const robinModel = (): Object3D => {
	const brown = paint('#6e4a2c');
	const dark = paint('#4e3420');
	const red = paint('#e0582a');
	const cream = paint('#ece2cc');
	const black = paint('#0c0a08');
	const legs = paint('#4a3428');
	const head = pivot(
		'head',
		[0, 0.036, 0.014],
		[
			part(sphere(0.0135), brown, [0, 0.006, 0.001]),
			part(sphere(0.011), red, [0, 0.002, 0.0065], [1.02, 1, 0.95]),
			part(
				new ConeGeometry(0.0026, 0.009, 6),
				black,
				[0, 0.004, 0.0175],
				[1, 1, 1],
				[PI / 2, 0, 0]
			),
			...[-1, 1].map((s) => part(sphere(0.0021, 6, 4), black, [s * 0.0098, 0.008, 0.0075]))
		]
	);
	const tail = pivot(
		'tail',
		[0, 0.026, -0.021],
		[part(new BoxGeometry(0.013, 0.003, 0.026), dark, [0, 0, -0.012])]
	);
	tail.rotation.x = 0.35;
	const wing = (s: number): Group =>
		pivot(
			s < 0 ? 'wingL' : 'wingR',
			[s * 0.013, 0.033, 0.004],
			[part(sphere(0.012, 8, 6), dark, [s * 0.004, -0.007, -0.009], [0.35, 0.75, 1.4])]
		);
	const g = new Group();
	g.name = 'robin';
	g.add(
		part(sphere(0.02), brown, [0, 0.025, -0.003], [0.9, 0.85, 1.25]),
		part(sphere(0.0155), red, [0, 0.023, 0.011], [1.02, 1.08, 0.82]),
		part(sphere(0.012), cream, [0, 0.014, 0.004], [1, 0.8, 1.1]),
		...[-1, 1].map((s) =>
			part(new CylinderGeometry(0.0013, 0.0013, 0.012, 4), legs, [s * 0.006, 0.006, 0.002])
		),
		head,
		tail,
		wing(-1),
		wing(1)
	);
	return bake(g);
};

/**
 * A toy red fox about 0.27 long (nose to tail tip) and 0.13 to the ear tips, facing +z, paws at
 * the origin: a russet body with a white chest and cheeks, black socks, black-tipped ears and a
 * bushy tail with a white tip. Named children: `head` (neck pivot: rotation.x > 0 dips it,
 * rotation.y turns it), `tail` (rump pivot), `leg0`..`leg3` (front left, front right, back left,
 * back right; hip pivots, rotation.x swings them). Cut off outside the garden (see `clipToGarden`).
 */
export const foxModel = (): Object3D => {
	const russet = paint('#c4561e');
	const white = paint('#f1e8da');
	const sock = paint('#2a1c16');
	const black = paint('#0c0a08');
	const head = pivot(
		'head',
		[0, 0.086, 0.058],
		[
			part(sphere(0.022), russet, [0, 0.016, 0.016], [1, 0.9, 1.05]),
			part(sphere(0.015, 10, 6), white, [0, 0.008, 0.026], [1.15, 0.8, 1]),
			part(
				new ConeGeometry(0.011, 0.034, 8),
				russet,
				[0, 0.013, 0.048],
				[1, 1, 0.8],
				[PI / 2, 0, 0]
			),
			part(sphere(0.008, 8, 6), white, [0, 0.006, 0.046], [1, 0.6, 1.9]),
			part(sphere(0.0045, 6, 4), black, [0, 0.0135, 0.065]),
			...[-1, 1].flatMap((s) => [
				part(
					new ConeGeometry(0.009, 0.022, 6),
					russet,
					[s * 0.012, 0.039, 0.012],
					[1, 1, 0.55],
					[0, 0, -s * 0.25]
				),
				part(
					new ConeGeometry(0.004, 0.008, 6),
					black,
					[s * 0.0148, 0.051, 0.012],
					[1, 1, 0.6],
					[0, 0, -s * 0.25]
				),
				part(sphere(0.003, 6, 4), black, [s * 0.0115, 0.022, 0.035])
			])
		]
	);
	const leg = (i: number): Group => {
		const sx = i % 2 ? -1 : 1;
		const sz = i < 2 ? 1 : -1;
		return pivot(
			`leg${i}`,
			[sx * 0.017, 0.06, sz * 0.043],
			[
				part(new CylinderGeometry(0.0068, 0.0058, 0.038, 6), russet, [0, -0.019, 0]),
				part(new CylinderGeometry(0.0056, 0.005, 0.022, 6), sock, [0, -0.047, 0]),
				part(sphere(0.0062, 6, 4), sock, [0, -0.056, 0.003], [1, 0.7, 1.3])
			]
		);
	};
	const tail = pivot(
		'tail',
		[0, 0.08, -0.058],
		[
			part(sphere(0.022), russet, [0, -0.012, -0.052], [0.85, 0.85, 2.6]),
			part(sphere(0.016, 10, 6), white, [0, -0.024, -0.103], [0.9, 0.9, 1.25])
		]
	);
	tail.rotation.x = -0.2;
	const g = new Group();
	g.name = 'fox';
	g.add(
		part(sphere(0.03), russet, [0, 0.072, -0.002], [0.78, 0.76, 2.1]),
		part(sphere(0.021), white, [0, 0.067, 0.043], [0.85, 1, 0.9]),
		head,
		tail,
		leg(0),
		leg(1),
		leg(2),
		leg(3)
	);
	return bake(g, true);
};

registerModel('robin', robinModel);
registerModel('fox', foxModel);

/** A model's materials with their day colours (dimmed at night, as the mover does). */
const nightDimmer = (o: Object3D, k = 0.55) => {
	const mats: { m: MeshPhysicalMaterial; day: Color }[] = [];
	o.traverse((c) => {
		const m = (c as Mesh).material as MeshPhysicalMaterial | undefined;
		if (m?.color && !mats.some((e) => e.m === m)) mats.push({ m, day: m.color.clone() });
	});
	let was: boolean | null = null;
	return (night: boolean): void => {
		if (night === was) return;
		was = night;
		for (const { m, day } of mats) m.color.copy(day).multiplyScalar(night ? k : 1);
	};
};

/** Frees a model's own geometries and materials. */
const disposeModel = (o: Object3D): void =>
	o.traverse((c) => {
		const m = c as Mesh;
		if (!m.isMesh) return;
		m.geometry.dispose();
		(m.material as MeshPhysicalMaterial).dispose();
	});

/** A deterministic 0..1 hash of a number. */
const hash = (x: number): number => {
	const s = Math.sin(x * 12.9898) * 43758.5453;
	return s - Math.floor(s);
};

/** The shortest signed turn from angle a to b. */
const turn = (a: number, b: number): number => ((((b - a) % TAU) + TAU + PI) % TAU) - PI;

const smooth = (f: number): number => f * f * (3 - 2 * f);

// ---------------------------------------------------------------------------------------------
// Anchors the theme places
// ---------------------------------------------------------------------------------------------

/**
 * The wildlife's origin: an anchor both hooks follow, placed at the world origin with y 0 (their
 * paths are in world units).
 */
export const wildlifeOrigin = (): Object3D => anchor('wildlife');
/** Hung on the left boundary (wall 1): the robin hides while it is lowered or folded. */
export const robinWall = (): Object3D => anchor('robinwall');

// ---------------------------------------------------------------------------------------------
// The robin
// ---------------------------------------------------------------------------------------------

/** The robin model's scale on the board (a toy robin, a little larger than life beside the dolls). */
const ROBIN_SCALE = 1.8;

/** The left boundary's centre line and the snow mound on top of it (see `house.ts`: `puffy`). */
const RAIL_X = -2.55;
const RAIL_LEN = 5.23;
const railY = (z: number): number => {
	const u = (2 * z) / RAIL_LEN;
	return 0.42 + 0.012 + 0.025 * (1 + 0.8 * Math.max(0, 1 - u * u));
};
const railPt = (z: number): Vector3 => new Vector3(RAIL_X, railY(z), z);
/** The stretch of hedge top the robin keeps to (clear of the big tree). */
const RAIL_Z: [number, number] = [-1.2, 2.3];
/**
 * Spots on the snow at the foot of the boundary where it pecks [x, z]: just off the cell rows, so a
 * doll standing in the first column (x -2) doesn't hide it from the main view.
 */
const SPOTS: [number, number][] = [
	[-2.36, -0.88],
	[-2.36, 1.12],
	[-2.37, 2.1]
];
/** The pond lantern pole's crook (see `lanternPole`: the knop on top of a 0.62 pole at (-2.25, 0.75)). */
const POLE = new Vector3(-2.25, F + 0.632, 0.75);

type RobinSeg = {
	t0: number;
	dur: number;
	kind: 'hop' | 'fly' | 'rest' | 'peck';
	from: Vector3;
	to: Vector3;
	yaw0: number;
	yaw1: number;
	arc: number;
};

/**
 * The robin's endless seeded timetable: one segment at a time (a hop, a flight, a rest or a bout
 * of pecking), each from where the last ended. The same seed gives the same robin.
 */
const robinPlan = (seed: number) => {
	const r = rng(seed);
	let where: 'rail' | 'ground' | 'pole' = 'rail';
	let z = 0.9;
	let dir = 1;
	let run = 0;
	let spot = 0;
	let groundActs = 0;
	const yawOf = (from: Vector3, to: Vector3, keep: number): number => {
		const dx = to.x - from.x;
		const dz = to.z - from.z;
		return dx * dx + dz * dz > 1e-6 ? Math.atan2(dx, dz) : keep;
	};
	const seg = (
		prev: RobinSeg,
		kind: RobinSeg['kind'],
		to: Vector3,
		dur: number,
		arc = 0,
		yaw?: number
	): RobinSeg => ({
		t0: prev.t0 + prev.dur,
		dur,
		kind,
		from: prev.to,
		to,
		yaw0: prev.yaw1,
		yaw1: yaw ?? (kind === 'rest' || kind === 'peck' ? prev.yaw1 : yawOf(prev.to, to, prev.yaw1)),
		arc
	});
	const fly = (prev: RobinSeg, to: Vector3): RobinSeg => {
		const d = prev.to.distanceTo(to);
		return seg(prev, 'fly', to, 0.35 + d * 0.55, 0.05 + d * 0.1);
	};
	const railHop = (prev: RobinSeg): RobinSeg => {
		let nz = z + dir * (0.04 + r() * 0.05);
		if (nz < RAIL_Z[0] || nz > RAIL_Z[1]) {
			dir = -dir;
			nz = z + dir * 0.05;
		}
		z = nz;
		return seg(prev, 'hop', railPt(z), 0.18, 0.022, dir > 0 ? 0 : PI);
	};
	const toRail = (prev: RobinSeg, nz: number): RobinSeg => {
		z = Math.min(RAIL_Z[1], Math.max(RAIL_Z[0], nz));
		where = 'rail';
		dir = r() < 0.5 ? 1 : -1;
		run = 0;
		return fly(prev, railPt(z));
	};
	const first: RobinSeg = {
		t0: 0,
		dur: 1.5,
		kind: 'rest',
		from: railPt(z),
		to: railPt(z),
		yaw0: 0,
		yaw1: 0,
		arc: 0
	};
	return {
		first,
		next: (prev: RobinSeg): RobinSeg => {
			// after every move, a rest: short within a run of hops, longer otherwise
			if (prev.kind !== 'rest')
				return seg(
					prev,
					'rest',
					prev.to,
					run > 0 ? 0.1 + r() * 0.18 : where === 'ground' ? 0.35 + r() * 1.0 : 0.8 + r() * 2.2
				);
			const x = r();
			if (where === 'rail') {
				if (run > 0) {
					run--;
					return railHop(prev);
				}
				if (x < 0.48) {
					run = Math.floor(r() * 4);
					if (r() < 0.3) dir = -dir;
					return railHop(prev);
				}
				if (x < 0.66) {
					// a hop-turn on the spot
					dir = -dir;
					return seg(prev, 'hop', prev.to, 0.16, 0.012, dir > 0 ? 0 : PI);
				}
				if (x < 0.9) {
					const near = SPOTS.map((s, i) => ({ i, d: Math.abs(s[1] - z) })).sort(
						(a, b) => a.d - b.d
					)[0];
					if (near.d < 0.8) {
						where = 'ground';
						spot = near.i;
						groundActs = 0;
						const [sx, sz] = SPOTS[spot];
						return fly(prev, new Vector3(sx, F, sz + (r() - 0.5) * 0.08));
					}
				}
				if (Math.abs(z - POLE.z) < 1.0) {
					where = 'pole';
					return fly(prev, POLE.clone());
				}
				run = 1 + Math.floor(r() * 2);
				return railHop(prev);
			}
			if (where === 'ground') {
				groundActs++;
				// a few pecks and hops about the spot, then back up (after six at the most)
				const up = groundActs > 6 || (groundActs > 2 && x > 0.7);
				if (!up && x < 0.42) return seg(prev, 'peck', prev.to, 0.8 + r() * 1.2);
				if (!up) {
					const [sx, sz] = SPOTS[spot];
					const a = r() * TAU;
					const d = r() * 0.09;
					const to = new Vector3(
						Math.min(-2.24, Math.max(-2.42, sx + Math.cos(a) * d)),
						F,
						sz + Math.sin(a) * d * 0.5
					);
					return seg(prev, 'hop', to, 0.17, 0.018);
				}
				return toRail(prev, SPOTS[spot][1] + (r() - 0.5) * 0.3);
			}
			// on the lantern pole: look about, then back to the hedge or down to the pond's bank
			if (x < 0.35) return seg(prev, 'hop', prev.to, 0.16, 0.01, prev.yaw1 + PI);
			if (x < 0.7) {
				where = 'ground';
				spot = 1;
				groundActs = 0;
				return fly(prev, new Vector3(SPOTS[1][0], F, SPOTS[1][1] + 0.04));
			}
			return toRail(prev, POLE.z + (r() - 0.5) * 0.6);
		}
	};
};

/**
 * The robin hook: a toy robin on its endless seeded timetable (`robinPlan`), posed every frame.
 * Gone with its switch (or the ambient layer) off; hides while the left boundary is lowered or folded.
 */
export const robinLife: AmbientHook = (ctx) => {
	const origin = ctx.anchors('wildlife')[0] as AnchorInfo | undefined;
	if (!origin) return [];
	const wall = ctx.anchors('robinwall')[0]?.object;
	const model = robinModel();
	model.scale.setScalar(ROBIN_SCALE);
	model.rotation.order = 'YXZ';
	const head = model.getObjectByName('head')!;
	const tail = model.getObjectByName('tail')!;
	const wings = [model.getObjectByName('wingL')!, model.getObjectByName('wingR')!];
	const root = new Group();
	root.add(model);
	const dim = nightDimmer(model);
	const plan = robinPlan((ctx.seed ^ origin.seed) >>> 0);
	let seg = plan.first;
	const at = new Vector3();

	const pose = (time: number): void => {
		while (time >= seg.t0 + seg.dur) seg = plan.next(seg);
		const age = time - seg.t0;
		const f = Math.min(1, age / seg.dur);
		let pitch = 0;
		let headX = 0;
		let headY = 0;
		let tailX: number;
		let flap = 0;
		if (seg.kind === 'hop' || seg.kind === 'fly') {
			const e = seg.kind === 'fly' ? smooth(f) : f;
			at.lerpVectors(seg.from, seg.to, e);
			at.y += Math.sin(f * PI) * seg.arc;
			model.rotation.y = seg.yaw0 + turn(seg.yaw0, seg.yaw1) * Math.min(1, f * 3);
			if (seg.kind === 'fly') {
				flap = 0.5 + Math.sin(age * 55) * 0.7;
				pitch = -0.15;
				tailX = 0.1;
			} else tailX = 0.35 + Math.sin(f * PI) * 0.4;
		} else {
			at.copy(seg.to);
			model.rotation.y = seg.yaw1;
			if (seg.kind === 'peck') {
				// a peck every 0.38 s: the head and body tip forward and back
				const k = (age % 0.38) / 0.38;
				const dip = k < 0.45 ? Math.sin((k / 0.45) * PI) : 0;
				headX = 0.2 + dip * 0.9;
				pitch = 0.25 + dip * 0.3;
				tailX = 0.5 + dip * 0.2;
			} else {
				// resting: a new glance every 0.6 s, and now and then a flick of the tail and a bob
				const k = Math.floor(age / 0.6);
				const s = seg.t0 * 7.13 + k * 1.7;
				headY = (hash(s) - 0.5) * 1.8;
				headX = (hash(s + 3.1) - 0.6) * 0.5;
				const flick = hash(s + 5.3) > 0.55 ? Math.max(0, 1 - ((age % 0.6) / 0.6) * 3) : 0;
				tailX = 0.35 + flick * 0.75;
				pitch = flick * 0.15;
			}
		}
		model.position.copy(at);
		model.rotation.x = pitch;
		head.rotation.set(headX, headY, 0);
		tail.rotation.x = tailX;
		wings[0].rotation.z = -flap;
		wings[1].rotation.z = flap;
	};
	pose(0);
	let wallUp = true;
	return {
		object: root,
		kind: 'mover',
		label: 'Robin',
		follow: origin.object,
		update: (t, running) => {
			dim(t.night);
			if (wall) {
				wall.updateWorldMatrix(true, false);
				wallUp = !hiddenUp(wall) && wall.matrixWorld.elements[5] > 0.995;
			}
			root.visible = wallUp;
			if (running && wallUp) pose(t.time);
		},
		dispose: () => disposeModel(model)
	};
};

// ---------------------------------------------------------------------------------------------
// The fox
// ---------------------------------------------------------------------------------------------

/** A pause on a route: at waypoint `at`, `dur` seconds, sniffing the ground or looking toward `look`. */
type Stop = { at: number; dur: number; mode: 'sniff' | 'look'; look?: [number, number] };
type Route = { pts: [number, number][]; stops: Stop[] };

/**
 * An out-and-back route: in along `out` (from outside the left hedge), round `turn`, and back out
 * the same way a little to one side; stops on the way out by index into `out`, plus a last look
 * back from just inside the hedge.
 */
const outAndBack = (out: [number, number][], turnPts: [number, number][], stops: Stop[]): Route => {
	const back = out
		.slice(0, -1)
		.reverse()
		.map(([x, z], i, a): [number, number] => (i === a.length - 1 ? [x, z] : [x, z - 0.04]));
	const pts = [...out, ...turnPts, ...back];
	return {
		pts,
		stops: [...stops, { at: pts.length - 2, dur: 1.4, mode: 'look', look: [0.5, 1.5] }]
	};
};

/** Where the duck paddles, the fallen hat, the scarf at the end of the footprints, the bird table. */
const DUCK: [number, number] = [-1.55, 1.3];
const HAT: [number, number] = [0.2, 1.52];
const SCARF: [number, number] = [1.0, 1.42];
const TABLE: [number, number] = [-0.15, -1.0];
const LANTERN: [number, number] = [-0.4, -0.25];

/** The fox's routes, in world x, z (the hedge's inner face is x = -2.5; they start outside it). */
const ROUTES: Route[] = [
	// to the pond's open water to watch the duck, through the gate onto the lawn to the scarf
	outAndBack(
		[
			[-2.78, 1.5],
			[-2.3, 1.5],
			[-1.75, 1.57],
			[-1.0, 1.5],
			[-0.5, 1.0],
			[-0.22, 1.72],
			[0.5, 1.75],
			[1.0, 1.64]
		],
		[
			[1.5, 1.5],
			[1.62, 1.36],
			[1.45, 1.28]
		],
		[
			{ at: 2, dur: 3.2, mode: 'look', look: DUCK },
			{ at: 5, dur: 2.2, mode: 'sniff', look: HAT },
			{ at: 7, dur: 2.6, mode: 'sniff', look: SCARF }
		]
	),
	// to the pond and the lawn gate, a sniff at the fallen hat, and home
	outAndBack(
		[
			[-2.78, 1.5],
			[-2.3, 1.5],
			[-1.75, 1.57],
			[-1.0, 1.5],
			[-0.5, 1.0]
		],
		[
			[-0.12, 1.4],
			[-0.3, 1.62]
		],
		[
			{ at: 2, dur: 4, mode: 'look', look: DUCK },
			{ at: 4, dur: 1.6, mode: 'look', look: HAT }
		]
	),
	// in under the fir in the grove, to the bird table for crumbs, a sniff at the spilt lamp oil
	outAndBack(
		[
			[-2.78, -0.52],
			[-2.15, -0.5],
			[-1.5, -0.5],
			[-0.62, -0.48],
			[-0.32, -0.75]
		],
		[
			[-0.12, -0.9],
			[-0.35, -1.05]
		],
		[
			{ at: 2, dur: 1.8, mode: 'look', look: [-1.85, -1.85] },
			{ at: 3, dur: 2.4, mode: 'sniff', look: LANTERN },
			{ at: 4, dur: 3, mode: 'look', look: TABLE }
		]
	)
];

/** A route laid out for walking: dense samples with their distances, and the stops' distances. */
const layRoute = (route: Route) => {
	const curve = new CatmullRomCurve3(
		route.pts.map(([x, z]) => new Vector3(x, F, z)),
		false,
		'centripetal'
	);
	// samples at even curve parameter, so waypoint i is sample i × PER and its distance is exact
	const PER = 24;
	const div = (route.pts.length - 1) * PER;
	const dist = curve.getLengths(div);
	const pts = Array.from({ length: div + 1 }, (_, j) => curve.getPoint(j / div));
	const at = route.pts.map((_, i) => dist[i * PER]);
	const stops = route.stops.map((s) => ({ ...s, d: at[s.at] })).sort((a, b) => a.d - b.d);
	const length = dist[dist.length - 1];
	/** The point and heading at distance d along the route. */
	const sample = (d: number, out: Vector3): number => {
		let lo = 0;
		let hi = dist.length - 1;
		while (hi - lo > 1) {
			const mid = (lo + hi) >> 1;
			if (dist[mid] <= d) lo = mid;
			else hi = mid;
		}
		const f = Math.min(1, Math.max(0, (d - dist[lo]) / Math.max(1e-6, dist[hi] - dist[lo])));
		out.lerpVectors(pts[lo], pts[hi], f);
		return Math.atan2(pts[hi].x - pts[lo].x, pts[hi].z - pts[lo].z);
	};
	return { pts, length, stops, sample };
};

type Laid = ReturnType<typeof layRoute>;

/** The fox model's scale on the board (the dolls are about 0.9 tall: a fox comes to their knees). */
const FOX_SCALE = 1.4;
/** Trotting speed (units/s) and stride (units a full cycle of the legs). */
const SPEED = 0.44;
const STRIDE = 0.1 * FOX_SCALE;
/** How near (units) a route may pass a doll's centre: its base is about 0.12 across the radius. */
const CLEAR = 0.18;

/**
 * Where the fox is `age` seconds into a route: distance along it, and whether it is walking
 * (with how long it has walked since its last stop) or stopped (which stop, for how long).
 */
const walkAt = (
	route: Laid,
	age: number
): {
	d: number;
	moving: boolean;
	since: number;
	stop: Laid['stops'][number] | null;
	done: boolean;
} => {
	let t = 0;
	let d = 0;
	for (const s of route.stops) {
		const walk = (s.d - d) / SPEED;
		if (age < t + walk)
			return { d: d + (age - t) * SPEED, moving: true, since: age - t, stop: null, done: false };
		t += walk;
		if (age < t + s.dur) return { d: s.d, moving: false, since: age - t, stop: s, done: false };
		t += s.dur;
		d = s.d;
	}
	const walk = (route.length - d) / SPEED;
	if (age < t + walk)
		return { d: d + (age - t) * SPEED, moving: true, since: age - t, stop: null, done: false };
	return { d: route.length, moving: false, since: 0, stop: null, done: true };
};

const printVertex = /* glsl */ `
attribute vec4 iPrint;
uniform float uTime;
uniform float uLife;
varying vec2 vUv;
varying float vA;
void main() {
	float age = uTime - iPrint.z;
	vA = (age < 0.0 || age > uLife) ? 0.0 : 1.0 - age / uLife;
	vUv = position.xy * 2.0;
	float c = cos(iPrint.w), s = sin(iPrint.w);
	vec2 q = vec2(position.x * 0.022, position.y * 0.028);
	vec3 p = vec3(iPrint.x + q.x * c + q.y * s, ${(F + 0.001).toFixed(4)}, iPrint.y - q.x * s + q.y * c);
	vec4 mv = modelViewMatrix * vec4(p, 1.0);
	// lies on the snow: 4 mm toward the camera wins the depth test against it
	gl_Position = projectionMatrix * vec4(mv.xyz + (projectionMatrix[2][3] == -1.0 ? normalize(-mv.xyz) : vec3(0.0, 0.0, 1.0)) * 0.004, 1.0);
}`;

const printFragment = /* glsl */ `
uniform vec3 uColor;
uniform float uOpacity;
varying vec2 vUv;
varying float vA;
void main() {
	// a pad and four toes, soft-edged
	float pad = smoothstep(0.42, 0.3, length((vUv - vec2(0.0, -0.25)) * vec2(1.0, 1.25)));
	float toes = 0.0;
	for (int i = 0; i < 4; i++) {
		float a = -0.95 + float(i) * 0.63;
		vec2 c = vec2(sin(a) * 0.5, 0.3 + cos(a) * 0.32);
		toes = max(toes, smoothstep(0.2, 0.12, length(vUv - c)));
	}
	float a = max(pad, toes) * vA * uOpacity;
	if (a < 0.004) discard;
	gl_FragColor = vec4(uColor, a);
}`;

/** Paw prints in the snow that fade over `life` seconds: `emit(x, z, yaw, time)` lays one. */
const pawPrints = (n: number, life: number) => {
	const base = new PlaneGeometry(1, 1);
	const g = new InstancedBufferGeometry();
	g.index = base.index;
	g.setAttribute('position', base.attributes.position as BufferAttribute);
	const data = new Float32Array(n * 4).fill(-1e6);
	const attr = new InstancedBufferAttribute(data, 4);
	g.setAttribute('iPrint', attr);
	g.instanceCount = n;
	const m = effectMaterial({
		uniforms: {
			uTime: AMBIENT.uTime,
			uLife: { value: life },
			uColor: { value: srgb('#56688a') },
			uOpacity: { value: 0.3 }
		},
		vertexShader: printVertex,
		fragmentShader: printFragment
	});
	const mesh = new Mesh(g, m);
	mesh.frustumCulled = false;
	mesh.renderOrder = 3;
	let next = 0;
	return {
		mesh,
		emit: (x: number, z: number, yaw: number, time: number): void => {
			// only inside the garden (not under the hedge)
			if (x < -2.46 || z < -2.46) return;
			data.set([x, z, time, yaw], next * 4);
			next = (next + 1) % n;
			attr.needsUpdate = true;
		},
		dispose: () => {
			g.dispose();
			base.dispose();
			m.dispose();
		}
	};
};

/**
 * The fox hook: every 45–95 s (seeded; at night, or one visit in three by day) a fox trots out on
 * a route no doll stands on, pauses to look and sniff, and trots back out, printing the snow.
 */
export const foxLife: AmbientHook = (ctx) => {
	const origin = ctx.anchors('wildlife')[0] as AnchorInfo | undefined;
	if (!origin) return [];
	const seed = (ctx.seed ^ hashString('fox') ^ origin.seed) >>> 0;
	const visits = schedule(seed, 45, 95, 10);
	const routes = ROUTES.map(layRoute);
	const model = foxModel();
	model.scale.setScalar(FOX_SCALE);
	model.rotation.order = 'YXZ';
	model.visible = false;
	const head = model.getObjectByName('head')!;
	const tail = model.getObjectByName('tail')!;
	const legs = [0, 1, 2, 3].map((i) => model.getObjectByName(`leg${i}`)!);
	const prints = pawPrints(64, 9);
	const root = new Group();
	root.add(model, prints.mesh);
	const dim = nightDimmer(model);
	let visit = -1;
	let route: Laid | null = null;
	let lastPrint = 0;
	let side = 1;
	let yaw = 0;
	const at = new Vector3();
	const look = new Vector3();

	/** A route no doll stands on (in a seeded order per visit), or null. */
	const pick = (index: number): Laid | null => {
		const r = rng((seed ^ hashString(`visit${index}`)) >>> 0);
		const dolls = ctx.dolls();
		const order = routes
			.map((l, i) => ({ l, k: r() + (i === 0 ? 0.25 : 0) }))
			.sort((a, b) => b.k - a.k);
		for (const { l } of order) {
			const clear = l.pts.every((p) =>
				dolls.every((dl) => (dl.at.x - p.x) ** 2 + (dl.at.z - p.z) ** 2 > CLEAR * CLEAR)
			);
			if (clear) return l;
		}
		return null;
	};

	const pose = (time: number, night: boolean): void => {
		const v = visits(time);
		if (v.index !== visit) {
			visit = v.index;
			// by day only one visit in three
			route = v.index >= 0 && (night || v.index % 3 === 0) ? pick(v.index) : null;
			lastPrint = 0;
		}
		if (!route) {
			model.visible = false;
			return;
		}
		const w = walkAt(route, v.age);
		if (w.done) {
			model.visible = false;
			return;
		}
		model.visible = true;
		const heading = route.sample(w.d, at);
		yaw = Math.abs(turn(yaw, heading)) > 1.2 ? heading : yaw + turn(yaw, heading) * 0.35;
		// legs: a diagonal trot driven by distance (no sliding); they settle when it stops
		const amp = w.moving ? Math.min(1, w.since * 5) : Math.max(0, 1 - w.since * 5);
		const phase = (w.d / STRIDE) * TAU;
		legs.forEach((l, i) => {
			const diag = i === 0 || i === 3 ? 0 : PI;
			l.rotation.x = Math.sin(phase + diag) * 0.55 * amp;
		});
		at.y += (1 - Math.cos(phase * 2)) * 0.0022 * amp;
		model.position.copy(at);
		model.rotation.y = yaw;
		model.rotation.x = Math.sin(phase * 2) * 0.02 * amp;
		tail.rotation.set(-0.2 + 0.08 * amp, Math.sin(time * 2.2) * (0.18 + 0.15 * (1 - amp)), 0);
		// head: level while trotting; at a stop it turns to what it watches, sniffing or looking about
		let hx = -0.05 + Math.sin(phase * 2) * 0.03 * amp;
		let hy = 0;
		if (w.stop) {
			const s = w.stop;
			const k = Math.min(1, w.since * 2.5, (s.dur - w.since) * 2.5);
			if (s.look) {
				look.set(s.look[0], 0, s.look[1]);
				const want = Math.atan2(look.x - at.x, look.z - at.z);
				hy = Math.max(-1.1, Math.min(1.1, turn(yaw, want)));
			}
			hy += Math.sin(w.since * 1.3 + s.d) * 0.25;
			hx =
				s.mode === 'sniff'
					? 0.6 + Math.sin(w.since * 24) * 0.06
					: -0.2 + Math.sin(w.since * 0.9) * 0.1;
			hx *= k;
			hy *= k;
		}
		head.rotation.set(hx, hy, 0);
		// a print a half stride, alternating sides
		if (w.moving && w.d - lastPrint > STRIDE * 0.5) {
			lastPrint = w.d;
			side = -side;
			prints.emit(
				at.x + Math.cos(yaw) * 0.017 * side,
				at.z - Math.sin(yaw) * 0.017 * side,
				yaw,
				time
			);
		}
	};
	return {
		object: root,
		kind: 'mover',
		label: 'Fox',
		follow: origin.object,
		update: (t, running) => {
			dim(t.night);
			if (running) pose(t.time, t.night);
		},
		dispose: () => {
			prints.dispose();
			disposeModel(model);
		}
	};
};
