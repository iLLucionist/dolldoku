/**
 * SPIKE-002 (throwaway): the player's hand, a realistic procedural right hand (the detective's) that
 * replaces the mouse cursor. The skin is one smooth mesh polygonized from an anatomical signed
 * distance field (palm with thenar and hypothenar mass, knuckles, tapered three-phalanx fingers with
 * pads, a two-phalanx thumb, a wrist) and skinned to a 16-bone skeleton, so joints bend like skin
 * instead of like a string of capsules. Nails, a shirt cuff with a cufflink and a tweed coat sleeve
 * finish it. Four draw calls, about 11k triangles.
 *
 * Frame: in the point pose the index finger points along -y, the palm faces +z, the wrist runs
 * toward +y; about 0.25 units from wrist to fingertip.
 */
import {
	Bone,
	BufferGeometry,
	Color,
	Float32BufferAttribute,
	Group,
	Object3D,
	Quaternion,
	Skeleton,
	SkinnedMesh,
	Uint16BufferAttribute,
	Vector3
} from 'three';
import { buildCloth } from './hand-cloth.ts';
import {
	capsule,
	ellipsoid,
	len2,
	len3,
	project,
	roundBox,
	smin,
	surfaceNets,
	type Sdf
} from './hand-sdf.ts';
import { nailMaterial, skinMaterial } from './hand-skin.ts';

export type Hand = {
	root: Group;
	/**
	 * Blends the poses: grip 0 points (1 pinches thumb and index together), tap 0..1 bends the index
	 * like a click, ready 0..1 opens thumb and index into a "C" over something that can be picked up.
	 */
	setPose: (grip: number, tap: number, ready: number) => void;
	/** The index fingertip, for placing the hand so the tip sits on the pointed-at spot. */
	tip: Object3D;
	/** The point between the thumb and index pads in the pinch pose (where a doll's head is held). */
	pinch: Object3D;
	dispose: () => void;
};

/** Millimetres to hand units: about 185 mm from wrist crease to index tip become 0.25 units. */
const MM = 0.25 / 185;
const deg = Math.PI / 180;
const Z = new Vector3(0, 0, 1);

const gauss = (x: number, w: number): number => Math.exp(-(x * x) / (w * w));
const clamp01 = (x: number): number => Math.min(1, Math.max(0, x));

/** A digit: base joint, rest direction, side (flex) axis, pad direction and its cross-section profile. */
type Digit = {
	base: Vector3;
	dir: Vector3;
	side: Vector3;
	pad: Vector3;
	/** Joint-to-joint lengths from the base (three for fingers, metacarpal + two for the thumb). */
	lens: number[];
	/** Half width along the digit (s in mm from the base). */
	a: (s: number) => number;
	/** Half thickness, palmar side. */
	bp: (s: number) => number;
	/** Half thickness, dorsal side. */
	bd: (s: number) => number;
	/** Where the rounded tip cap starts, and the proximal end of the tube. */
	s0: number;
	sMin: number;
	total: number;
};

/** A finger at `base`, splayed by `spread` (rest pose) with phalanx lengths and base/tip half widths. */
const finger = (
	base: readonly number[],
	spread: number,
	lens: number[],
	a0: number,
	aTip: number
): Digit => {
	const dir = new Vector3(Math.sin(spread * deg), -Math.cos(spread * deg), 0);
	const side = dir.clone().cross(Z).normalize();
	const [l1, l2] = lens;
	const total = lens[0] + lens[1] + lens[2];
	const cap = aTip * 1.15;
	const s0 = total - cap;
	const a = (s: number): number =>
		a0 +
		(aTip - a0) * clamp01(s / s0) +
		0.75 * gauss(s - l1, 4.5) +
		0.45 * gauss(s - l1 - l2, 3.5) -
		0.35 * gauss(s - l1 * 0.55, 8);
	const bp = (s: number): number =>
		0.93 * a(s) +
		0.9 * gauss(s - l1 * 0.5, 9) +
		0.7 * gauss(s - l1 - l2 * 0.5, 6) +
		1.5 * gauss(s - s0 + 2, 5);
	const bd = (s: number): number =>
		0.85 * a(s) +
		1.0 * gauss(s - l1, 4.5) +
		0.55 * gauss(s - l1 - l2, 3.5) -
		0.7 * clamp01((s - l1 - l2 - 4) / 6);
	return {
		base: new Vector3(...base),
		dir,
		side,
		pad: Z.clone(),
		lens,
		a,
		bp,
		bd,
		s0,
		sMin: -12,
		total
	};
};

// Right hand, palm toward +z, fingers toward -y: the index on the -x side, the thumb further out.
const FINGERS: Digit[] = [
	finger([-25, -89, 0], -19, [41, 24, 21], 9.8, 8.0),
	finger([-6, -93, -1], -4, [46, 28, 22], 10.2, 8.3),
	finger([12, -89, 0], 11, [43, 27, 22], 9.6, 7.9),
	finger([28.5, -80, 2.5], 26, [34, 20, 20], 8.4, 7.0)
];

/** The thumb, laid out in the rest pose (spread hand): metacarpal from the carpus, two phalanges. */
const THUMB: Digit = (() => {
	const dir = new Vector3(-0.62, -0.77, 0.14).normalize();
	const padHint = new Vector3(0.62, -0.1, 0.78);
	const pad = padHint.addScaledVector(dir, -padHint.dot(dir)).normalize();
	const side = dir.clone().cross(pad).normalize();
	const lens = [46, 32, 28];
	const total = 106;
	const cap = 10.5;
	const s0 = total - cap;
	const a = (s: number): number =>
		s < 46
			? 12 - 0.6 * clamp01(s / 46)
			: 11.6 -
				1.8 * clamp01((s - 46) / (s0 - 46)) +
				0.6 * gauss(s - 46, 5) +
				0.5 * gauss(s - 78, 4);
	const bp = (s: number): number =>
		0.86 * a(s) + 0.9 * gauss(s - 62, 9) + 1.6 * gauss(s - s0 + 3, 6);
	const bd = (s: number): number =>
		0.74 * a(s) + 0.9 * gauss(s - 46, 5) + 0.6 * gauss(s - 78, 4) - 0.6 * clamp01((s - 82) / 6);
	return {
		base: new Vector3(-19, -14, 9),
		dir,
		side,
		pad,
		lens,
		a,
		bp,
		bd,
		s0,
		sMin: 6,
		total
	};
})();

/** The SDF of one digit: an elliptical tube with an ellipsoid cap at each end. */
const digitSdf = (g: Digit): Sdf => {
	// the profile, tabulated every 0.25 mm (the SDF runs a few hundred thousand times)
	const STEP = 0.25;
	const count = Math.ceil((g.s0 - g.sMin) / STEP) + 2;
	const lut = (fn: (s: number) => number): Float32Array =>
		Float32Array.from({ length: count }, (_, i) => fn(g.sMin + i * STEP));
	const [A, BP, BD] = [lut(g.a), lut(g.bp), lut(g.bd)];
	const look = (t: Float32Array, s: number): number => {
		const f = (s - g.sMin) / STEP;
		const i = Math.min(Math.floor(f), count - 2);
		return t[i] + (t[i + 1] - t[i]) * (f - i);
	};
	const [bx, by, bz] = g.base.toArray();
	const [dx, dy, dz] = g.dir.toArray();
	const [ux, uy, uz] = g.side.toArray();
	const [vx, vy, vz] = g.pad.toArray();
	const capLen = g.total - g.s0;
	return (x, y, z) => {
		const px = x - bx,
			py = y - by,
			pz = z - bz;
		const s = px * dx + py * dy + pz * dz;
		const u = px * ux + py * uy + pz * uz;
		const v = px * vx + py * vy + pz * vz;
		// far from the digit: a cheap lower bound is enough (it can't change the unions)
		const bound = len3(u, v, Math.max(g.sMin - s, s - g.total, 0)) - 15;
		if (bound > 12) return bound;
		if (s > g.s0) {
			const b = v > 0 ? look(BP, g.s0) : look(BD, g.s0);
			return ellipsoid(u, s - g.s0, v, look(A, g.s0), capLen, b);
		}
		if (s < g.sMin) {
			const b = v > 0 ? BP[0] : BD[0];
			return ellipsoid(u, s - g.sMin, v, A[0], 9, b);
		}
		const a = look(A, s),
			b = v > 0 ? look(BP, s) : look(BD, s);
		const k0 = len2(u / a, v / b);
		const k1 = len2(u / (a * a), v / (b * b));
		return k1 === 0 ? -Math.min(a, b) : (k0 * (k0 - 1)) / k1;
	};
};

/** Point at distance s along a digit (rest pose), offset sideways and toward the pad. */
const along = (g: Digit, s: number, u = 0, v = 0): Vector3 =>
	g.base.clone().addScaledVector(g.dir, s).addScaledVector(g.side, u).addScaledVector(g.pad, v);

/** Distance along a digit's axis of a point (rest pose). */
const sOf = (g: Digit, p: Vector3): number =>
	(p.x - g.base.x) * g.dir.x + (p.y - g.base.y) * g.dir.y + (p.z - g.base.z) * g.dir.z;

/** The whole hand's SDF in mm: palm, wrist, thenar and hypothenar, knuckles, fingers and thumb. */
const handSdf = (): Sdf => {
	const fingers = FINGERS.map(digitSdf);
	const thumb = digitSdf(THUMB);
	const metas = FINGERS.map((f) => ({
		a: [f.base.x * 0.55, -16, 0.5],
		b: [f.base.x, f.base.y + 2, f.base.z]
	}));
	const knuckles = FINGERS.map((f) => [f.base.x, f.base.y + 3, f.base.z - 2]);
	const pads = FINGERS.map((f) => [f.base.x, f.base.y + 7, f.base.z + 7]);
	const tc = THUMB.base
		.clone()
		.addScaledVector(THUMB.dir, 19)
		.add(new Vector3(-1, 0, 8));
	return (x, y, z) => {
		let digits = fingers[0](x, y, z);
		for (let i = 1; i < 4; i++) digits = Math.min(digits, fingers[i](x, y, z));
		const th = thumb(x, y, z);
		// the palm's parts all sit in this box; far from it, its distance is a safe stand-in
		const box = roundBox(x + 8.5, y + 20, z - 6.5, [48.5, 80, 25.5], 0);
		if (box > 12) return smin(smin(box, digits, 6), th, 9);
		// palm: a flat rounded core, metacarpal ridges, the thick thenar and the hypothenar
		let palm = roundBox(x - 2, y + 47, z - 1.5, [26, 33, 2.5], 8.5);
		for (const m of metas) palm = smin(palm, capsule(x, y, z, m.a, m.b, 8.6), 9);
		for (const k of knuckles)
			palm = smin(palm, ellipsoid(x - k[0], y - k[1], z - k[2], 8.5, 8, 8.2), 5);
		for (const p of pads) palm = smin(palm, ellipsoid(x - p[0], y - p[1], z - p[2], 9, 7, 6), 6);
		const t = [x - tc.x, y - tc.y, z - tc.z];
		const tu = t[0] * THUMB.side.x + t[1] * THUMB.side.y + t[2] * THUMB.side.z;
		const ts = t[0] * THUMB.dir.x + t[1] * THUMB.dir.y + t[2] * THUMB.dir.z;
		const tv = t[0] * THUMB.pad.x + t[1] * THUMB.pad.y + t[2] * THUMB.pad.z;
		palm = smin(palm, ellipsoid(tu, ts, tv, 15, 25, 12), 12);
		palm = smin(palm, ellipsoid(x - 26, y + 50, z - 5, 12, 29, 10.5), 10);
		// wrist: an elliptical column running up into the cuff
		const wrist = ellipsoid(x - 0.5, 0, z - 0.5, 29, 1, 19);
		const wristD = Math.max(wrist, Math.abs(y - 10) - 13);
		palm = smin(palm, ellipsoid(x, y + 8, z - 3, 26, 14, 12), 10);
		palm = smin(palm, wristD, 16);
		return smin(smin(palm, digits, 6), th, 9);
	};
};

/** A bone's influence region in the rest pose: segments from a to b. */
type Seg = { bone: number; a: Vector3; b: Vector3 };

const segAb = new Vector3();
const segAp = new Vector3();
/** Distance from p to the segment a–b (no allocations: it runs per vertex and segment). */
const segDist = (p: Vector3, a: Vector3, b: Vector3): number => {
	segAb.subVectors(b, a);
	const h = clamp01(segAp.subVectors(p, a).dot(segAb) / segAb.lengthSq());
	return segAp.addScaledVector(segAb, -h).length();
};

/** Pose angles (degrees) for a finger: abduction (absolute splay) and MCP, PIP, DIP flexion. */
type FingerPose = { abd: number; flex: [number, number, number] };

const POINT: FingerPose[] = [
	{ abd: -5, flex: [4, 6, 4] },
	{ abd: -2, flex: [58, 84, 38] },
	{ abd: 6, flex: [68, 88, 40] },
	{ abd: 14, flex: [76, 86, 40] }
];
const READY: FingerPose[] = [
	{ abd: -7, flex: [30, 40, 18] },
	{ abd: -1, flex: [66, 92, 46] },
	{ abd: 6, flex: [76, 94, 46] },
	{ abd: 13, flex: [84, 92, 46] }
];
const PINCH: FingerPose[] = [
	{ abd: -3, flex: [40, 48, 22] },
	{ abd: 0, flex: [56, 76, 40] },
	{ abd: 6, flex: [66, 86, 42] },
	{ abd: 12, flex: [74, 86, 42] }
];
const TAP = [26, 22, 10];

const qAxis = (axis: Vector3, rad: number): Quaternion =>
	new Quaternion().setFromAxisAngle(axis, rad);

/** Builds the hand: geometry, skeleton, materials, the cuff and the pose blender. */
export const buildHand = (): Hand => {
	const sdf = handSdf();
	const lo = [-98, -196, -24];
	const hi = [72, 26, 36];
	const surf = surfaceNets(sdf, lo, hi, 3.6);

	// --- skeleton: palm (root), thumb CMC/MCP/IP, then MCP/PIP/DIP per finger
	const bones: Bone[] = [];
	const restPos: Vector3[] = [];
	const addBone = (pos: Vector3, parent: number): number => {
		const b = new Bone();
		const pp = parent < 0 ? new Vector3() : restPos[parent];
		b.position.copy(pos).sub(pp);
		if (parent >= 0) bones[parent].add(b);
		bones.push(b);
		restPos.push(pos.clone());
		return bones.length - 1;
	};
	const palm = addBone(new Vector3(), -1);
	const segs: Seg[] = [];
	segs.push({ bone: palm, a: new Vector3(0, -6, 0), b: new Vector3(0, 70, 0) });
	segs.push({ bone: palm, a: new Vector3(26, -28, 5), b: new Vector3(26, -72, 5) });
	/** Adds a digit's chain of bones (one per length) and their segments; returns the bone ids. */
	const chain = (g: Digit, parent: number): number[] => {
		const ids: number[] = [];
		let s = 0;
		let prev = parent;
		g.lens.forEach((len, i) => {
			const id = addBone(along(g, s), prev);
			const end = i === g.lens.length - 1 ? g.total - 4 : s + len;
			segs.push({ bone: id, a: along(g, s), b: along(g, end) });
			ids.push(id);
			prev = id;
			s += len;
		});
		return ids;
	};
	const thumbIds = chain(THUMB, palm);
	const fingerIds = FINGERS.map((f) => {
		segs.push({ bone: palm, a: new Vector3(f.base.x * 0.55, -16, 0.5), b: f.base.clone() });
		return chain(f, palm);
	});
	const digitOfBone = new Map<number, Digit>();
	thumbIds.forEach((id) => digitOfBone.set(id, THUMB));
	fingerIds.forEach((ids, i) => ids.forEach((id) => digitOfBone.set(id, FINGERS[i])));

	// --- skin attributes: weights, colours and crease coordinates per vertex
	const nv = surf.positions.length / 3;
	const skinIndex: number[] = [];
	const skinWeight: number[] = [];
	const colors: number[] = [];
	const crease: number[] = [];
	const C = {
		base: new Color('#e2b39b'),
		palm: new Color('#ebb5a3'),
		back: new Color('#dcaa90'),
		knuckle: new Color('#cd8f80'),
		tip: new Color('#e39c8d'),
		vein: new Color('#9aa0b8')
	};
	const knucklePts = [
		...FINGERS.flatMap((f) => [
			along(f, 0, 0, -f.bd(0) - 2),
			along(f, f.lens[0], 0, -f.bd(f.lens[0])),
			along(f, f.lens[0] + f.lens[1], 0, -f.bd(f.lens[0] + f.lens[1]))
		]),
		along(THUMB, 46, 0, -THUMB.bd(46)),
		along(THUMB, 78, 0, -THUMB.bd(78))
	];
	const tipPts = [...FINGERS, THUMB].map((g) => along(g, g.total - 5));
	const veins: [Vector3, Vector3][] = [
		[new Vector3(-6, 45, -17), new Vector3(-14, -30, -12)],
		[new Vector3(-14, -30, -12), new Vector3(-18, -78, -11)],
		[new Vector3(10, 40, -17), new Vector3(6, -40, -11)],
		[new Vector3(6, -40, -11), new Vector3(2, -82, -11)],
		[new Vector3(6, -40, -11), new Vector3(20, -70, -9)]
	];
	const p = new Vector3();
	const n = new Vector3();
	const col = new Color();
	const byBone = new Float64Array(bones.length);
	const top = [0, 0, 0, 0];
	for (let i = 0; i < nv; i++) {
		p.fromArray(surf.positions, i * 3);
		n.fromArray(surf.normals, i * 3);
		// inverse-distance weights to each bone's segments (steep, so joints blend over a few mm)
		byBone.fill(0);
		for (const sg of segs) byBone[sg.bone] += 1 / Math.max(segDist(p, sg.a, sg.b), 1) ** 8;
		// keep the four strongest
		let sum = 0;
		for (let k = 0; k < 4; k++) {
			let best = 0;
			for (let b = 1; b < byBone.length; b++) if (byBone[b] > byBone[best]) best = b;
			top[k] = best;
			sum += byBone[best];
			skinIndex.push(best);
			skinWeight.push(byBone[best]);
			byBone[best] = -1;
		}
		for (let k = 0; k < 4; k++) skinWeight[i * 4 + k] = Math.max(skinWeight[i * 4 + k], 0) / sum;
		const g = digitOfBone.get(top[0]);
		const side = n.dot(g ? g.pad : Z);
		const palmar = clamp01((side + 0.2) / 0.8);
		col
			.copy(C.base)
			.lerp(C.back, clamp01(-side))
			.lerp(C.palm, palmar * 0.8);
		const kn = Math.max(...knucklePts.map((k) => gauss(p.distanceTo(k), 7)));
		col.lerp(C.knuckle, kn * 0.55 * clamp01(-side + 0.3));
		const tp = Math.max(...tipPts.map((k) => gauss(p.distanceTo(k), 11)));
		col.lerp(C.tip, tp * 0.6);
		const vn = Math.max(...veins.map(([a, b]) => gauss(segDist(p, a, b), 3.2)));
		col.lerp(C.vein, vn * 0.16 * clamp01(-side));
		colors.push(col.r, col.g, col.b);
		if (!g) crease.push(-99, -99, -99, n.z);
		else if (g === THUMB) {
			const s = sOf(g, p);
			crease.push(s - 78, -99, s - 50, side);
		} else {
			const s = sOf(g, p);
			crease.push(s - g.lens[0], s - g.lens[0] - g.lens[1], s - 17, side);
		}
	}

	// --- nails: small curved patches projected onto the distal pads' backs, bound to the last bone
	const pos = [...surf.positions];
	const nrm = [...surf.normals];
	const nailIdx: number[] = [];
	const nail = (g: Digit, bone: number, len: number, hw: number): void => {
		const NU = 6,
			NV = 7;
		const start = pos.length / 3;
		const sEnd = g.total - 2.2;
		const nailC = {
			body: new Color('#e2a99f'),
			lunula: new Color('#f0d8d0'),
			edge: new Color('#f3ebe0')
		};
		for (let j = 0; j <= NV; j++) {
			const t = j / NV;
			const s = sEnd - len + t * len;
			const shape =
				t < 0.35
					? 0.55 + 0.45 * Math.sqrt(1 - ((0.35 - t) / 0.35) ** 2)
					: t > 0.85
						? 1 - 0.12 * ((t - 0.85) / 0.15) ** 2
						: 1;
			for (let i = 0; i <= NU; i++) {
				const uu = (i / NU) * 2 - 1;
				const start3 = along(g, s, uu * hw * shape, -(g.bd(Math.min(s, g.s0)) + 3));
				const q = project(sdf, start3.toArray(), 5);
				const gr = [
					sdf(q[0] + 0.25, q[1], q[2]) - sdf(q[0] - 0.25, q[1], q[2]),
					sdf(q[0], q[1] + 0.25, q[2]) - sdf(q[0], q[1] - 0.25, q[2]),
					sdf(q[0], q[1], q[2] + 0.25) - sdf(q[0], q[1], q[2] - 0.25)
				];
				const gl = len3(gr[0], gr[1], gr[2]) || 1;
				const rim = 1 - Math.abs(uu) ** 6;
				const lift = 0.15 + 0.5 * rim * Math.min(1, t / 0.15) + (t > 0.9 ? 0.15 : 0);
				pos.push(
					q[0] + (gr[0] / gl) * lift,
					q[1] + (gr[1] / gl) * lift,
					q[2] + (gr[2] / gl) * lift
				);
				nrm.push(gr[0] / gl, gr[1] / gl, gr[2] / gl);
				skinIndex.push(bone, 0, 0, 0);
				skinWeight.push(1, 0, 0, 0);
				col.copy(nailC.body);
				if (t < 0.28) col.lerp(nailC.lunula, (1 - t / 0.28) * (1 - Math.abs(uu)) * 0.9);
				if (t > 0.86) col.lerp(nailC.edge, 0.85);
				colors.push(col.r, col.g, col.b);
				crease.push(-99, -99, -99, -1);
			}
		}
		for (let j = 0; j < NV; j++)
			for (let i = 0; i < NU; i++) {
				const a = start + j * (NU + 1) + i;
				const b = a + NU + 1;
				// nails face -pad (dorsal); wind so the front face is outward
				nailIdx.push(a, a + 1, b, a + 1, b + 1, b);
			}
	};
	nail(THUMB, thumbIds[2], 13.5, 7.2);
	FINGERS.forEach((f, i) => nail(f, fingerIds[i][2], [11.5, 12, 11.5, 9.5][i], f.a(f.s0) * 0.74));

	const geo = new BufferGeometry();
	geo.setAttribute('position', new Float32BufferAttribute(pos, 3));
	geo.setAttribute('normal', new Float32BufferAttribute(nrm, 3));
	geo.setAttribute('color', new Float32BufferAttribute(colors, 3));
	geo.setAttribute('aRest', new Float32BufferAttribute(pos, 3));
	geo.setAttribute('aCrease', new Float32BufferAttribute(crease, 4));
	geo.setAttribute('skinIndex', new Uint16BufferAttribute(skinIndex, 4));
	geo.setAttribute('skinWeight', new Float32BufferAttribute(skinWeight, 4));
	geo.setIndex([...surf.indices, ...nailIdx]);
	geo.addGroup(0, surf.indices.length, 0);
	geo.addGroup(surf.indices.length, nailIdx.length, 1);

	const skin = skinMaterial();
	const nails = nailMaterial();
	const mesh = new SkinnedMesh(geo, [skin, nails]);
	mesh.frustumCulled = false;
	mesh.castShadow = true;
	const root = new Group();
	const body = new Group(); // millimetres inside
	body.scale.setScalar(MM);
	root.add(body);
	body.add(bones[palm], mesh);
	body.updateMatrixWorld(true);
	mesh.bind(new Skeleton(bones));

	const cloth = buildCloth();
	body.add(cloth.cloth, cloth.link);

	// --- poses: a quaternion per bone for point, ready and pinch, blended in setPose
	const fingerQs = (poses: FingerPose[]): Quaternion[][] =>
		FINGERS.map((f, i) => {
			const { abd, flex } = poses[i];
			const spread = Math.atan2(f.dir.x, -f.dir.y) / deg;
			return [
				qAxis(Z, (abd - spread) * deg).multiply(qAxis(f.side, flex[0] * deg)),
				qAxis(f.side, flex[1] * deg),
				qAxis(f.side, flex[2] * deg)
			];
		});
	const apply = (fq: Quaternion[][], tq: Quaternion[]): void => {
		fingerIds.forEach((ids, i) => ids.forEach((id, j) => bones[id].quaternion.copy(fq[i][j])));
		thumbIds.forEach((id, j) => bones[id].quaternion.copy(tq[j]));
		body.updateMatrixWorld(true);
	};
	/** A point in a bone's frame, in body (mm) coordinates for the current pose. */
	const inBody = (bone: number, local: Vector3): Vector3 =>
		body.worldToLocal(bones[bone].localToWorld(local.clone()));
	const dirInBody = (bone: number, local: Vector3): Vector3 =>
		local.clone().applyQuaternion(bones[bone].getWorldQuaternion(new Quaternion())).normalize();
	const thumbPadLocal = THUMB.dir
		.clone()
		.multiplyScalar(THUMB.lens[2] - 9)
		.addScaledVector(THUMB.pad, THUMB.bp(96) - 0.5);
	const thumbStraight = (roll: number, curl: number): Quaternion[] => [
		qAxis(THUMB.dir, roll * deg),
		qAxis(THUMB.side, curl * 0.6 * deg),
		qAxis(THUMB.side, curl * deg)
	];
	/**
	 * Aims the thumb pad at `target`: curls the MCP and IP until the pad's reach from the CMC matches
	 * the target's distance (bisection), then swings the metacarpal onto it.
	 */
	const aimThumb = (fq: Quaternion[][], target: Vector3, roll: number): Quaternion[] => {
		const cmc = restPos[thumbIds[0]];
		const want = target.distanceTo(cmc);
		let lo = -10,
			hi = 80;
		for (let k = 0; k < 24; k++) {
			const mid = (lo + hi) / 2;
			apply(fq, thumbStraight(roll, mid));
			const reach = inBody(thumbIds[2], thumbPadLocal).distanceTo(cmc);
			if (reach > want) lo = mid;
			else hi = mid;
		}
		const tq = thumbStraight(roll, (lo + hi) / 2);
		apply(fq, tq);
		const from = inBody(thumbIds[2], thumbPadLocal).sub(cmc).normalize();
		const to = target.clone().sub(cmc).normalize();
		tq[0].premultiply(new Quaternion().setFromUnitVectors(from, to));
		apply(fq, tq);
		return tq;
	};
	const idxPadLocal = (f: Digit): Vector3 =>
		f.dir
			.clone()
			.multiplyScalar(f.lens[2] - 7.5)
			.addScaledVector(f.pad, f.bp(f.s0 - 2) - 0.3);

	// pinch: the thumb pad meets the index pad (a small gap for the doll's head)
	const pinchF = fingerQs(PINCH);
	apply(pinchF, thumbStraight(0, 0));
	const iPad = inBody(fingerIds[0][2], idxPadLocal(FINGERS[0]));
	const iNorm = dirInBody(fingerIds[0][2], FINGERS[0].pad);
	const pinchT = aimThumb(pinchF, iPad.clone().addScaledVector(iNorm, 3), 55);
	const pinch = new Object3D();
	pinch.position.copy(iPad).addScaledVector(iNorm, 1.5);
	bones[palm].add(pinch);

	// ready: index and thumb open into a "C" about 40 mm wide
	const readyF = fingerQs(READY);
	apply(readyF, thumbStraight(0, 0));
	const rPad = inBody(fingerIds[0][2], idxPadLocal(FINGERS[0]));
	const rNorm = dirInBody(fingerIds[0][2], FINGERS[0].pad);
	const readyT = aimThumb(readyF, rPad.addScaledVector(rNorm, 40), 45);

	// point: the thumb rests on the curled middle finger's middle phalanx
	const pointF = fingerQs(POINT);
	apply(pointF, thumbStraight(0, 0));
	const mid = FINGERS[1];
	const rest = inBody(
		fingerIds[1][1],
		mid.dir
			.clone()
			.multiplyScalar(mid.lens[1] * 0.45)
			.addScaledVector(mid.pad, -mid.bd(mid.lens[0] + 10) - 1)
	);
	const pointT = aimThumb(pointF, rest, 30);

	const tapQ = FINGERS[0];
	const tip = new Object3D();
	tip.position
		.copy(tapQ.dir)
		.multiplyScalar(tapQ.lens[2] - 1)
		.addScaledVector(tapQ.pad, 1.5);
	bones[fingerIds[0][2]].add(tip);

	const q = new Quaternion();
	const tq = new Quaternion();
	/** Blends point → ready → pinch per bone, then adds the tap to the index. */
	const setPose = (grip: number, tap: number, ready: number): void => {
		const blend = (a: Quaternion, b: Quaternion, c: Quaternion): Quaternion =>
			q.copy(a).slerp(b, ready).slerp(c, grip);
		fingerIds.forEach((ids, i) =>
			ids.forEach((id, j) => {
				bones[id].quaternion.copy(blend(pointF[i][j], readyF[i][j], pinchF[i][j]));
				if (i === 0)
					bones[id].quaternion.multiply(
						tq.setFromAxisAngle(tapQ.side, TAP[j] * deg * tap * (1 - grip))
					);
			})
		);
		thumbIds.forEach((id, j) => bones[id].quaternion.copy(blend(pointT[j], readyT[j], pinchT[j])));
	};
	setPose(0, 0, 0);
	root.updateMatrixWorld(true);

	const dispose = (): void => {
		geo.dispose();
		skin.dispose();
		nails.dispose();
		cloth.dispose();
	};
	return { root, setPose, tip, pinch, dispose };
};
