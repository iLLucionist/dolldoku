/**
 * SPIKE-002 (throwaway): the suspects as antique 1:12 dollhouse dolls. Realistic proportions
 * (about seven heads tall), bisque heads with painted faces (a canvas texture wrapped on the
 * front of the head), sculpted glazed hair and period costumes, each led by the suspect's
 * signature colour, on a slim dark-wood stand with a coloured ring. Every part is built as its
 * own geometry and then merged per material, so a doll costs at most five draw calls: bisque,
 * cloth, printed cloth, glaze (hair, leather, wood, hats) and metal. Colours ride on vertex
 * colours. Origin at the bottom of the stand, face toward +z.
 */
import {
	BufferAttribute,
	type BufferGeometry,
	BackSide,
	CanvasTexture,
	CircleGeometry,
	Color,
	CylinderGeometry,
	DoubleSide,
	Euler,
	Group,
	LatheGeometry,
	type Material,
	Matrix4,
	Mesh,
	MeshPhysicalMaterial,
	MeshStandardMaterial,
	Quaternion,
	RepeatWrapping,
	SphereGeometry,
	SRGBColorSpace,
	TorusGeometry,
	Vector2,
	Vector3
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export type Suspect = {
	id: string;
	name: string;
	role: string;
	/** Signature colour: the stand ring, the shelf plate tint and the tooltip accent. */
	color: string;
	build: () => Group;
};

export type V3 = [number, number, number];
type Slot = 'skin' | 'cloth' | 'print' | 'glaze' | 'metal';
/** Where a part goes: its material slot and its (vertex) colour. */
type Fabric = { slot: Slot; color: string };
type Part = { geo: BufferGeometry; slot: Slot };
export type Xf = { at?: V3; rot?: V3; scale?: V3 };
export type Profile = [number, number][];

const SLOTS: Slot[] = ['skin', 'cloth', 'print', 'glaze', 'metal'];
const TAU = Math.PI * 2;
const SKIN: Fabric = { slot: 'skin', color: '#ffffff' };

// ---------------------------------------------------------------------------------------------
// Geometry kit
// ---------------------------------------------------------------------------------------------

export const matrix = ({ at = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1] }: Xf): Matrix4 =>
	new Matrix4().compose(
		new Vector3(...at),
		new Quaternion().setFromEuler(new Euler(...rot)),
		new Vector3(...scale)
	);

/**
 * Places a geometry and readies it for merging: non-indexed, exactly position/normal/uv/color.
 * Skin parts other than the head get a uv on a plain patch of the face texture.
 */
const piece = (src: BufferGeometry, f: Fabric, xf: Xf = {}, face = false): Part => {
	const g = src.index ? src.toNonIndexed() : src;
	if (g !== src) src.dispose();
	g.applyMatrix4(matrix(xf));
	for (const name of Object.keys(g.attributes))
		if (!['position', 'normal', 'uv'].includes(name)) g.deleteAttribute(name);
	const n = g.attributes.position.count;
	if (!g.attributes.uv) g.setAttribute('uv', new BufferAttribute(new Float32Array(n * 2), 2));
	if (f.slot === 'skin' && !face) {
		const uv = g.attributes.uv;
		for (let i = 0; i < n; i++) uv.setXY(i, 0.75, 0.55);
	}
	const c = new Color(f.color);
	const col = new Float32Array(n * 3);
	for (let i = 0; i < n; i++) col.set([c.r, c.g, c.b], i * 3);
	g.setAttribute('color', new BufferAttribute(col, 3));
	g.clearGroups();
	return { geo: g, slot: f.slot };
};

export const sphere = (r: number, w = 12, h = 8): SphereGeometry => new SphereGeometry(r, w, h);
export const lathe = (pts: Profile, segs = 16, phiStart = 0, phiLen = TAU): LatheGeometry =>
	new LatheGeometry(
		pts.map(([x, y]) => new Vector2(x, y)),
		segs,
		phiStart,
		phiLen
	);
const box = (w: number, h: number, d: number, r = 0.004): RoundedBoxGeometry =>
	new RoundedBoxGeometry(w, h, d, 1, Math.min(r, Math.min(w, h, d) / 2 - 0.0005));
/** A flat ring around the y axis (torus laid down), optionally squashed in depth. */
const ring = (R: number, tube: number, f: Fabric, y: number, depth = 1, segs = 28): Part =>
	piece(new TorusGeometry(R, tube, 5, segs), f, {
		at: [0, y, 0],
		rot: [Math.PI / 2, 0, 0],
		scale: [1, depth, 1]
	});

/** A tapered cylinder from a (radius r1) to b (radius r2). */
export const limb = (a: V3, b: V3, r1: number, r2: number, segs = 8): BufferGeometry => {
	const va = new Vector3(...a);
	const vb = new Vector3(...b);
	const g = new CylinderGeometry(r2, r1, va.distanceTo(vb), segs, 1);
	const q = new Quaternion().setFromUnitVectors(
		new Vector3(0, 1, 0),
		vb.clone().sub(va).normalize()
	);
	g.applyMatrix4(new Matrix4().compose(va.add(vb).multiplyScalar(0.5), q, new Vector3(1, 1, 1)));
	return g;
};

/** Radius of a lathe profile (ordered bottom to top) at height y. */
export const rAt = (pts: Profile, y: number): number => {
	for (let i = 1; i < pts.length; i++) {
		const [r0, y0] = pts[i - 1];
		const [r1, y1] = pts[i];
		if (y1 > y0 && y >= y0 && y <= y1) return r0 + ((r1 - r0) * (y - y0)) / (y1 - y0);
	}
	return 0;
};

/** A panel hugging a lathe profile (apron, waistcoat, coat tails): a sector `dr` further out. */
const shell = (
	pts: Profile,
	dr: number,
	ys: number[],
	centre: number,
	half: number,
	f: Fabric,
	depth: number
): Part =>
	piece(
		lathe(
			ys.map((y) => [rAt(pts, y) + dr, y]),
			12,
			centre - half,
			half * 2
		),
		f,
		{ scale: [1, 1, depth] }
	);

/** A point on the front surface of a profile at height y and sideways offset x. */
const front = (pts: Profile, depth: number, y: number, x = 0, out = 0.002): V3 => {
	const r = rAt(pts, y);
	return [x, y, Math.sqrt(Math.max(0, r * r - x * x)) * depth + out];
};

// ---------------------------------------------------------------------------------------------
// Anatomy (body units: feet on y = 0, about 0.83 to the crown; lifted onto the stand later)
// ---------------------------------------------------------------------------------------------

const HEAD_R = 0.053;
const HEAD_S: V3 = [0.82, 1.08, 0.93];
const HEAD_C = 0.762;
const STAND_H = 0.024;

/** The bisque head (face-textured), nose, ears and neck. */
const head = (): Part[] => [
	piece(new SphereGeometry(HEAD_R, 22, 14), SKIN, { at: [0, HEAD_C, 0], scale: HEAD_S }, true),
	piece(sphere(0.0058, 8, 6), SKIN, {
		at: [0, HEAD_C - 0.006, HEAD_R * HEAD_S[2] - 0.0015],
		scale: [0.8, 1.15, 0.85]
	}),
	...[-1, 1].map((s) =>
		piece(sphere(0.011, 8, 6), SKIN, {
			at: [s * HEAD_R * HEAD_S[0] * 0.97, HEAD_C - 0.002, -0.004],
			scale: [0.45, 1, 0.75]
		})
	),
	piece(limb([0, 0.64, 0], [0, HEAD_C - 0.03, 0.004], 0.021, 0.019), SKIN)
];

/**
 * A cap over the crown, tilted back by `tilt` before taking the head's proportions, so it
 * follows the skull exactly `grow` times larger. Used for hair and bonnets.
 */
const crown = (f: Fabric, tilt: number, cover: number, grow: number, lift = 0): Part =>
	piece(new SphereGeometry(HEAD_R * grow, 18, 8, 0, TAU, 0, Math.PI * cover).rotateX(-tilt), f, {
		at: [0, HEAD_C + lift, 0],
		scale: HEAD_S
	});

/** Sculpted, glazed hair. */
const hair = (color: string, tilt = 0.45, cover = 0.5, grow = 1.07): Part =>
	crown({ slot: 'glaze', color }, tilt, cover, grow);

const maleTorso = (w: number, bottom = 0.4): Profile => [
	[0, bottom],
	[0.074 * w, bottom],
	[0.075 * w, 0.45],
	[0.069 * w, 0.505],
	[0.076 * w, 0.565],
	[0.084 * w, 0.615],
	[0.083 * w, 0.645],
	[0.062 * w, 0.664],
	[0.022, 0.674],
	[0, 0.674]
];

const femaleTorso = (w: number): Profile => [
	[0, 0.48],
	[0.053 * w, 0.48],
	[0.051 * w, 0.51],
	[0.062 * w, 0.56],
	[0.07 * w, 0.598],
	[0.067 * w, 0.625],
	[0.074 * w, 0.645],
	[0.058 * w, 0.664],
	[0.02, 0.674],
	[0, 0.674]
];

/** An arm: shoulder ball, upper arm, elbow, forearm, optional cuff and a hand along the forearm. */
const arm = (
	shoulder: V3,
	elbow: V3,
	wrist: V3,
	sleeve: Fabric,
	opts: { hand?: Fabric; cuff?: Fabric; forearm?: Fabric; r?: number } = {}
): Part[] => {
	const r = opts.r ?? 0.021;
	const dir = new Vector3(...wrist).sub(new Vector3(...elbow)).normalize();
	const handAt = new Vector3(...wrist).addScaledVector(dir, 0.016);
	const cuffFrom = new Vector3(...wrist).addScaledVector(dir, -0.014);
	const parts: Part[] = [
		piece(sphere(r * 1.18), sleeve, { at: shoulder }),
		piece(limb(shoulder, elbow, r * 1.1, r * 0.92), sleeve),
		piece(sphere(r * 0.93), sleeve, { at: elbow }),
		piece(limb(elbow, wrist, r * 0.92, r * 0.78), opts.forearm ?? sleeve),
		piece(new SphereGeometry(0.0135, 10, 8), opts.hand ?? SKIN, {
			at: [handAt.x, handAt.y, handAt.z],
			rot: new Euler()
				.setFromQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), dir))
				.toArray()
				.slice(0, 3) as V3,
			scale: [0.85, 1.4, 0.55]
		})
	];
	if (opts.cuff)
		parts.push(
			piece(limb([cuffFrom.x, cuffFrom.y, cuffFrom.z], wrist, r * 0.88, r * 0.86), opts.cuff)
		);
	return parts;
};

/** Shoulder joint for a torso of width w. */
const shoulderAt = (s: number, w: number): V3 => [s * (0.08 * w + 0.008), 0.635, 0];
/** Arm hanging relaxed at the side. */
const hang = (s: number, w: number, sleeve: Fabric, opts: Parameters<typeof arm>[4] = {}) => {
	const sh = shoulderAt(s, w);
	return arm(
		sh,
		[sh[0] + s * 0.012, 0.495, -0.012],
		[sh[0] + s * 0.008, 0.385, 0.012],
		sleeve,
		opts
	);
};

/** Trousered legs with shoes. */
const legs = (cloth: Fabric, shoe = '#17110e', hip = 0.43, knee = 0.235): Part[] =>
	[-1, 1].flatMap((s) => [
		piece(limb([s * 0.037, hip, 0], [s * 0.038, knee, 0.006], 0.034, 0.027), cloth),
		piece(sphere(0.026), cloth, { at: [s * 0.038, knee, 0.006] }),
		piece(limb([s * 0.038, knee, 0.006], [s * 0.037, 0.04, 0], 0.026, 0.019), cloth),
		piece(
			box(0.034, 0.026, 0.074, 0.01),
			{ slot: 'glaze', color: shoe },
			{ at: [s * 0.037, 0.013, 0.014] }
		)
	]);

/** Toes peeking out under a long skirt. */
const toes = (x: number, z: number): Part[] =>
	[-1, 1].map((s) =>
		piece(
			box(0.03, 0.022, 0.05, 0.009),
			{ slot: 'glaze', color: '#17110e' },
			{ at: [s * x, 0.011, z] }
		)
	);

/** The display stand: a low dark-wood disc with a thin ring in the signature colour. */
const stand = (color: string): Part[] => [
	piece(
		lathe(
			[
				[0, 0],
				[0.145, 0],
				[0.15, 0.007],
				[0.147, 0.017],
				[0.138, STAND_H],
				[0, STAND_H]
			],
			24
		),
		{ slot: 'glaze', color: '#3a2316' }
	),
	ring(0.128, 0.0045, { slot: 'glaze', color }, STAND_H + 0.0005, 1, 28)
];

// ---------------------------------------------------------------------------------------------
// Textures: painted faces and fabric prints
// ---------------------------------------------------------------------------------------------

/** A seeded PRNG (mulberry32). */
export const rng = (seed: number): (() => number) => {
	let a = seed >>> 0;
	return () => {
		a = (a + 0x6d2b79f5) >>> 0;
		let t = a;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
};

export const canvas2d = (w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] => {
	const c = document.createElement('canvas');
	c.width = w;
	c.height = h;
	const g = c.getContext('2d');
	if (!g) throw new Error('dolls: no 2D canvas');
	return [c, g];
};

export const rgba = (hex: string, a: number): string =>
	`rgba(${parseInt(hex.slice(1, 3), 16)},${parseInt(hex.slice(3, 5), 16)},${parseInt(hex.slice(5, 7), 16)},${a})`;

type Face = {
	skin: string;
	cheek: string;
	cheekA: number;
	eye: string;
	brow: string;
	lips: string;
	/** Age lines at the eyes and mouth. */
	lined?: boolean;
	/** Mouth corners up. */
	smile?: number;
};

/**
 * The painted bisque face on an equirectangular map for the head sphere (front at u = 0.25):
 * rosy cheeks, small eyes with a lash line, fine brows, nostrils and a rosebud mouth.
 */
const faceTexture = (f: Face): CanvasTexture => {
	const W = 512;
	const H = 256;
	const [c, g] = canvas2d(W, H);
	const k = W / TAU;
	const cx = W * 0.25;
	const cy = H / 2;
	g.fillStyle = f.skin;
	g.fillRect(0, 0, W, H);
	for (const s of [-1, 1]) {
		const x = cx + s * 0.47 * k;
		const y = cy + 0.2 * k;
		const grad = g.createRadialGradient(x, y, 0, x, y, 0.26 * k);
		grad.addColorStop(0, rgba(f.cheek, f.cheekA));
		grad.addColorStop(1, rgba(f.cheek, 0));
		g.fillStyle = grad;
		g.fillRect(x - 0.3 * k, y - 0.3 * k, 0.6 * k, 0.6 * k);
	}
	g.lineCap = 'round';
	for (const s of [-1, 1]) {
		const ex = cx + s * 0.37 * k;
		const ey = cy - 0.01 * k;
		// features painted a little larger around their centre
		const E = 1.25;
		g.setTransform(E, 0, 0, E, ex * (1 - E), ey * (1 - E));
		// eye white, iris clipped to it, pupil and a glint
		g.save();
		g.beginPath();
		g.ellipse(ex, ey, 7.5, 3.8, 0, 0, TAU);
		g.fillStyle = '#f4eee8';
		g.fill();
		g.clip();
		g.beginPath();
		g.arc(ex, ey + 0.4, 3.6, 0, TAU);
		g.fillStyle = f.eye;
		g.fill();
		g.beginPath();
		g.arc(ex, ey + 0.4, 1.6, 0, TAU);
		g.fillStyle = '#120a07';
		g.fill();
		g.beginPath();
		g.arc(ex - 1.1, ey - 0.9, 0.9, 0, TAU);
		g.fillStyle = '#ffffff';
		g.fill();
		g.restore();
		// lash line with a little flick, faint lower lid
		g.strokeStyle = '#2a1810';
		g.lineWidth = 1.8;
		g.beginPath();
		g.ellipse(ex, ey + 1, 8.2, 4.8, 0, Math.PI * 1.06, Math.PI * 1.94);
		g.stroke();
		g.beginPath();
		g.moveTo(ex + s * 7.6, ey - 1.2);
		g.lineTo(ex + s * 10, ey - 3);
		g.stroke();
		g.strokeStyle = rgba('#7a4a3a', 0.35);
		g.lineWidth = 1;
		g.beginPath();
		g.ellipse(ex, ey - 0.6, 7.4, 4.4, 0, Math.PI * 0.15, Math.PI * 0.85);
		g.stroke();
		// brow
		g.strokeStyle = f.brow;
		g.lineWidth = 1.7;
		g.beginPath();
		g.ellipse(ex + s * 0.8, ey + 2, 10, 10.5, 0, Math.PI * 1.22, Math.PI * 1.78);
		g.stroke();
		if (f.lined) {
			g.strokeStyle = rgba('#8a5a48', 0.35);
			g.lineWidth = 0.9;
			for (const d of [-2, 1.5]) {
				g.beginPath();
				g.moveTo(ex + s * 10, ey + d);
				g.lineTo(ex + s * 14, ey + d * 1.6);
				g.stroke();
			}
		}
		g.setTransform(1, 0, 0, 1, 0, 0);
	}
	// nostrils and a soft shadow under the nose
	g.fillStyle = rgba('#8a4a3a', 0.45);
	for (const s of [-1, 1]) {
		g.beginPath();
		g.ellipse(cx + s * 2.6, cy + 0.15 * k, 1.4, 0.9, 0, 0, TAU);
		g.fill();
	}
	// rosebud mouth
	const my = cy + 0.31 * k;
	g.setTransform(1.3, 0, 0, 1.3, cx * -0.3, my * -0.3);
	const sm = f.smile ?? 0;
	g.fillStyle = f.lips;
	for (const s of [-1, 1]) {
		g.beginPath();
		g.ellipse(cx + s * 2.5, my - 1.2, 3.1, 1.8, s * 0.2, 0, TAU);
		g.fill();
	}
	g.beginPath();
	g.ellipse(cx, my + 1.4, 4.2, 2.1, 0, 0, TAU);
	g.fill();
	g.strokeStyle = rgba('#5a1a1a', 0.7);
	g.lineWidth = 0.9;
	g.beginPath();
	g.moveTo(cx - 5.5, my - sm);
	g.quadraticCurveTo(cx, my + 0.8 + sm, cx + 5.5, my - sm);
	g.stroke();
	if (f.lined) {
		g.strokeStyle = rgba('#8a5a48', 0.3);
		for (const s of [-1, 1]) {
			g.beginPath();
			g.moveTo(cx + s * 6, cy + 0.17 * k);
			g.quadraticCurveTo(cx + s * 10, my - 2, cx + s * 8, my + 4);
			g.stroke();
		}
	}
	g.setTransform(1, 0, 0, 1, 0, 0);
	const t = new CanvasTexture(c);
	t.colorSpace = SRGBColorSpace;
	t.anisotropy = 4;
	return t;
};

type Print = 'stripe' | 'tweed' | 'sprig';

/** A greyscale fabric print, tinted by the vertex colour: pinstripe, tweed or a sprigged cotton. */
const printTexture = (kind: Print, seed: number): CanvasTexture => {
	const S = kind === 'stripe' ? 64 : 128;
	const [c, g] = canvas2d(S, S);
	const rand = rng(seed);
	g.fillStyle = kind === 'sprig' ? '#d4d4d4' : '#ffffff';
	g.fillRect(0, 0, S, S);
	if (kind === 'stripe') {
		g.fillStyle = '#3a3a42';
		for (const x of [0, 32]) g.fillRect(x, 0, 5, S);
		g.fillStyle = '#9a9aa2';
		for (const x of [16, 48]) g.fillRect(x, 0, 1, S);
	} else if (kind === 'tweed') {
		g.lineWidth = 1.2;
		for (let x = 0; x < S; x += 8)
			for (let y = 0; y < S; y += 4) {
				const d = (x / 8) % 2 ? 1 : -1;
				g.strokeStyle = rgba('#5a4a3a', 0.35 + rand() * 0.2);
				g.beginPath();
				g.moveTo(x, y);
				g.lineTo(x + 8, y + d * 4);
				g.stroke();
			}
		for (let i = 0; i < 700; i++) {
			g.fillStyle = rand() < 0.5 ? rgba('#3a2a1a', 0.5) : rgba('#ffffff', 0.6);
			g.fillRect(rand() * S, rand() * S, 1 + rand(), 1 + rand());
		}
	} else {
		for (let i = 0; i < 16; i++) {
			const x = rand() * S;
			const y = rand() * S;
			g.fillStyle = '#6e6e6e';
			for (const [dx, dy] of [
				[-4, 3],
				[4, 4]
			]) {
				g.beginPath();
				g.ellipse(x + dx, y + dy, 2.6, 1.3, dx * 0.2, 0, TAU);
				g.fill();
			}
			g.fillStyle = '#ffffff';
			for (let p = 0; p < 5; p++) {
				const a = (p / 5) * TAU;
				g.beginPath();
				g.arc(x + Math.cos(a) * 2.4, y + Math.sin(a) * 2.4, 1.8, 0, TAU);
				g.fill();
			}
		}
	}
	const t = new CanvasTexture(c);
	t.colorSpace = SRGBColorSpace;
	t.wrapS = RepeatWrapping;
	t.wrapT = RepeatWrapping;
	if (kind === 'stripe') t.repeat.set(4, 1);
	else if (kind === 'tweed') t.repeat.set(5, 5);
	else t.repeat.set(6, 4);
	t.anisotropy = 4;
	return t;
};

// ---------------------------------------------------------------------------------------------
// Assembly
// ---------------------------------------------------------------------------------------------

const materials = (face: Face, print?: Print, seed = 1): Record<Slot, Material> => ({
	skin: new MeshPhysicalMaterial({
		map: faceTexture(face),
		roughness: 0.42,
		clearcoat: 0.25,
		clearcoatRoughness: 0.35
	}),
	cloth: new MeshPhysicalMaterial({
		vertexColors: true,
		roughness: 0.85,
		sheen: 0.12,
		sheenRoughness: 0.6,
		sheenColor: '#ffffff',
		side: DoubleSide,
		shadowSide: BackSide
	}),
	print: new MeshPhysicalMaterial({
		vertexColors: true,
		map: printTexture(print ?? 'stripe', seed),
		roughness: 0.88,
		sheen: 0.1,
		sheenRoughness: 0.6,
		sheenColor: '#ffffff',
		side: DoubleSide,
		shadowSide: BackSide
	}),
	glaze: new MeshPhysicalMaterial({
		vertexColors: true,
		roughness: 0.38,
		clearcoat: 0.45,
		clearcoatRoughness: 0.25,
		side: DoubleSide,
		shadowSide: BackSide
	}),
	metal: new MeshStandardMaterial({ vertexColors: true, metalness: 1, roughness: 0.28 })
});

const disposeMaterial = (m: Material): void => {
	(m as MeshStandardMaterial).map?.dispose();
	m.dispose();
};

/**
 * Builds a doll: the stand, plus the body parts scaled by k and lifted onto it, merged into one
 * mesh per used material slot.
 */
const doll = (color: string, k: number, body: Part[], face: Face, print?: Print): Group => {
	const lift = new Matrix4().makeScale(k, k, k).setPosition(0, STAND_H, 0);
	for (const p of body) p.geo.applyMatrix4(lift);
	const parts = [...stand(color), ...body];
	const mats = materials(face, print, parseInt(color.slice(1), 16));
	const g = new Group();
	for (const slot of SLOTS) {
		const ps = parts.filter((p) => p.slot === slot);
		if (!ps.length) {
			disposeMaterial(mats[slot]);
			continue;
		}
		const merged = mergeGeometries(
			ps.map((p) => p.geo),
			false
		);
		for (const p of ps) p.geo.dispose();
		if (!merged) throw new Error(`dolls: could not merge ${slot}`);
		const mesh = new Mesh(merged, mats[slot]);
		mesh.castShadow = true;
		mesh.receiveShadow = true;
		g.add(mesh);
	}
	return g;
};

const cloth = (color: string): Fabric => ({ slot: 'cloth', color });
const glaze = (color: string): Fabric => ({ slot: 'glaze', color });
const metal = (color: string): Fabric => ({ slot: 'metal', color });
const print = (color: string): Fabric => ({ slot: 'print', color });

const BRASS = '#d4a64a';
const SILVER = '#dfe2e6';
const LINEN = '#f4f0e8';
const BOOT = '#17110e';

// ---------------------------------------------------------------------------------------------
// The six suspects
// ---------------------------------------------------------------------------------------------

/** Colonel Ashby: stocky, red tunic with gold frogging, white belt, navy trousers, boots, cane. */
const ashby = (): Group => {
	const RED = '#d8402f';
	const NAVY = '#1e2436';
	const w = 1.14;
	const torso = maleTorso(w, 0.37);
	torso[1] = [0.088 * w, 0.37];
	const D = 0.72;
	const right = shoulderAt(1, w);
	const parts: Part[] = [
		...legs(cloth(NAVY)),
		...[-1, 1].flatMap((s) => [
			piece(limb([s * 0.038, 0.03, 0.002], [s * 0.039, 0.215, 0.007], 0.025, 0.03), glaze(BOOT)),
			piece(limb([s * 0.07, 0.36, 0], [s * 0.065, 0.24, 0.004], 0.004, 0.004, 5), cloth(RED))
		]),
		piece(lathe(torso), cloth(RED), { scale: [1, 1, D] }),
		// high navy collar with gold edge, white belt with brass buckle
		piece(limb([0, 0.645, 0], [0, 0.69, 0.002], 0.027, 0.025), cloth(NAVY)),
		ring(0.025, 0.0025, metal(BRASS), 0.69, 1, 20),
		piece(
			new CylinderGeometry(0.075 * w + 0.003, 0.077 * w + 0.003, 0.026, 28, 1, true),
			cloth(LINEN),
			{
				at: [0, 0.465, 0],
				scale: [1, 1, D]
			}
		),
		piece(box(0.024, 0.02, 0.006), metal(BRASS), { at: front(torso, D, 0.465, 0, 0.006) }),
		// gold frogging and brass buttons
		...[0.52, 0.55, 0.58, 0.61].map((y) =>
			piece(box(0.07 - (0.61 - y) * 0.2, 0.0055, 0.005, 0.002), metal(BRASS), {
				at: front(torso, D, y, 0, 0.001)
			})
		),
		...[0.505, 0.535, 0.565, 0.595, 0.625].map((y) =>
			piece(sphere(0.0045, 6, 5), metal(BRASS), { at: front(torso, D, y, 0, 0.004) })
		),
		// epaulettes
		...[-1, 1].map((s) =>
			piece(sphere(0.026, 12, 6), metal(BRASS), {
				at: [s * 0.075 * w, 0.652, 0],
				scale: [1.05, 0.32, 0.85]
			})
		),
		...hang(-1, w, cloth(RED), { cuff: cloth(NAVY), r: 0.023 }),
		// right hand on a cane
		...arm(right, [right[0] + 0.02, 0.5, 0.03], [right[0] + 0.03, 0.42, 0.09], cloth(RED), {
			cuff: cloth(NAVY),
			r: 0.023
		}),
		piece(
			limb([right[0] + 0.036, 0.42, 0.11], [right[0] + 0.05, 0.0, 0.13], 0.0045, 0.004, 6),
			glaze('#2a1a10')
		),
		piece(sphere(0.009, 8, 6), metal(BRASS), { at: [right[0] + 0.035, 0.425, 0.108] }),
		...head(),
		hair('#bdb8b0', 0.5, 0.46),
		// white sideburns and a big moustache
		...[-1, 1].flatMap((s) => [
			piece(sphere(0.016, 8, 6), glaze('#eeebe4'), {
				at: [s * 0.043, HEAD_C - 0.012, 0.006],
				scale: [0.4, 1.3, 0.85]
			}),
			piece(sphere(0.012, 8, 6), glaze('#f3f0ea'), {
				at: [s * 0.012, HEAD_C - 0.017, 0.05],
				rot: [0, 0, s * -0.4],
				scale: [1.5, 0.55, 0.6]
			})
		])
	];
	return doll(RED, 1.0, parts, {
		skin: '#ecbc9e',
		cheek: '#d9604f',
		cheekA: 0.55,
		eye: '#4a78b0',
		brow: '#d8d2c8',
		lips: '#b24a44',
		lined: true
	});
};

/** Lady Wren: slender, purple bustle gown with black flounces, lace collar, jet beads, small hat with veil, fan. */
const wren = (): Group => {
	const PURPLE = '#8e4fc2';
	const BLACK = '#1b1420';
	const LACE = '#f1e9f4';
	const w = 0.98;
	const torso = femaleTorso(w);
	const skirt: Profile = [
		[0, 0],
		[0.13, 0],
		[0.134, 0.02],
		[0.124, 0.1],
		[0.106, 0.22],
		[0.085, 0.34],
		[0.066, 0.44],
		[0.054, 0.5],
		[0, 0.505]
	];
	const left = shoulderAt(-1, w);
	const parts: Part[] = [
		piece(lathe(skirt, 22), cloth(PURPLE), { scale: [1, 1, 0.9] }),
		ring(0.13, 0.011, cloth(BLACK), 0.03, 0.9, 24),
		ring(0.114, 0.009, cloth(BLACK), 0.17, 0.9, 24),
		// the bustle and its drape
		piece(sphere(0.07, 14, 10), cloth(PURPLE), { at: [0, 0.43, -0.055], scale: [1.05, 0.75, 1] }),
		piece(sphere(0.06, 14, 10), cloth(BLACK), { at: [0, 0.35, -0.075], scale: [1.15, 1.1, 0.75] }),
		piece(lathe(torso), cloth(PURPLE), { scale: [1, 1, 0.78] }),
		ring(0.055 * w, 0.006, cloth(BLACK), 0.49, 0.78, 24),
		// high lace collar, cameo, jet beads
		piece(limb([0, 0.645, 0], [0, 0.695, 0.002], 0.024, 0.021), cloth(LACE)),
		ring(0.03, 0.009, cloth(LACE), 0.655, 0.85, 20),
		piece(sphere(0.007, 8, 6), metal(BRASS), { at: [0, 0.665, 0.033], scale: [1, 1.2, 0.5] }),
		...Array.from({ length: 11 }, (_, i) => {
			const t = i / 5 - 1;
			const y = 0.615 - 0.035 * (1 - t * t);
			return piece(sphere(0.0042, 6, 5), glaze('#0d0a0f'), {
				at: front(torso, 0.78, y, t * 0.045, 0.003)
			});
		}),
		...hang(1, w, cloth(PURPLE), { hand: cloth(BLACK), cuff: cloth(LACE), r: 0.018 }),
		// left hand holds an open fan
		...arm(left, [left[0] - 0.008, 0.505, 0.015], [left[0] + 0.01, 0.485, 0.085], cloth(PURPLE), {
			hand: cloth(BLACK),
			cuff: cloth(LACE),
			r: 0.018
		}),
		piece(new CircleGeometry(0.055, 12, 0, Math.PI), cloth(BLACK), {
			at: [left[0] + 0.015, 0.495, 0.1],
			rot: [-0.3, 0.3, 0.35]
		}),
		...head(),
		hair('#3a2418', 0.45, 0.5),
		// small hat tipped forward, a feather and a veil down the back
		piece(
			lathe([
				[0, 0],
				[0.052, 0],
				[0.054, 0.004],
				[0.036, 0.009],
				[0.034, 0.03],
				[0, 0.032]
			]),
			glaze(BLACK),
			{ at: [0, HEAD_C + 0.05, 0.002], rot: [0.25, 0, 0.1] }
		),
		piece(sphere(0.02, 8, 6), cloth('#b886e6'), {
			at: [0.03, HEAD_C + 0.085, -0.005],
			rot: [0, 0, -0.7],
			scale: [0.35, 1.9, 0.4]
		}),
		piece(
			lathe(
				[
					[0.062, -0.085],
					[0.06, -0.04],
					[0.052, 0]
				],
				12,
				Math.PI - 1.1,
				2.2
			),
			cloth(BLACK),
			{ at: [0, HEAD_C + 0.05, 0] }
		),
		...toes(0.025, 0.115)
	];
	return doll(PURPLE, 0.97, parts, {
		skin: '#f2d0bd',
		cheek: '#d98a92',
		cheekA: 0.35,
		eye: '#5b7a6a',
		brow: '#3a2418',
		lips: '#a3344a'
	});
};

/** Mr Pell: tall and thin, black tailcoat, blue waistcoat, white gloves, pinstripe trousers, silver tray. */
const pell = (): Group => {
	const BLUE = '#2f6fd6';
	const BLACK = '#17171c';
	const w = 0.92;
	const D = 0.72;
	const torso = maleTorso(w, 0.42);
	const left = shoulderAt(-1, w);
	const tray: V3 = [left[0] + 0.005, 0.49, 0.115];
	const parts: Part[] = [
		...legs(print('#a9abb2')),
		piece(lathe(torso), cloth(BLACK), { scale: [1, 1, D] }),
		// blue waistcoat, white shirt front, collar and black bow tie
		shell(torso, 0.003, [0.42, 0.45, 0.5, 0.55, 0.59], 0, 0.75, cloth(BLUE), D),
		shell(torso, 0.003, [0.59, 0.62, 0.645, 0.66], 0, 0.4, cloth(LINEN), D),
		...[0.46, 0.5, 0.54].map((y) =>
			piece(sphere(0.004, 6, 5), metal(SILVER), { at: front(torso, D, y, 0, 0.005) })
		),
		piece(limb([0, 0.645, 0], [0, 0.69, 0.002], 0.022, 0.02), cloth(LINEN)),
		...[-1, 1].map((s) =>
			piece(sphere(0.008, 8, 6), cloth(BLACK), {
				at: [s * 0.008, 0.678, 0.024],
				scale: [1.3, 0.75, 0.5]
			})
		),
		// coat tails down the back to the knee
		piece(
			lathe(
				[
					[0.083, 0.24],
					[0.08, 0.32],
					[0.077, 0.4],
					[0.074 * w + 0.004, 0.47]
				],
				14,
				Math.PI - 1.15,
				2.3
			),
			cloth(BLACK),
			{ scale: [1, 1, 0.8] }
		),
		...hang(1, w, cloth(BLACK), { hand: cloth(LINEN), cuff: cloth(LINEN), r: 0.02 }),
		...arm(left, [left[0] - 0.012, 0.5, 0.0], [left[0] - 0.004, 0.475, 0.09], cloth(BLACK), {
			hand: cloth(LINEN),
			cuff: cloth(LINEN),
			r: 0.02
		}),
		// the silver tray with a small teapot
		piece(new CylinderGeometry(0.058, 0.055, 0.006, 24), metal(SILVER), { at: tray }),
		ring(0.057, 0.0025, metal(SILVER), tray[1] + 0.003, 1, 24),
		piece(
			lathe(
				[
					[0, 0],
					[0.014, 0.002],
					[0.02, 0.014],
					[0.016, 0.026],
					[0.006, 0.03],
					[0.008, 0.036],
					[0, 0.037]
				],
				14
			),
			metal(SILVER),
			{ at: [tray[0], tray[1] + 0.003, tray[2]] }
		),
		...head(),
		hair('#aba79f', 0.75, 0.46),
		...[-1, 1].map((s) =>
			piece(sphere(0.016, 8, 6), glaze('#aba79f'), {
				at: [s * 0.04, HEAD_C + 0.006, -0.018],
				scale: [0.6, 1, 1.1]
			})
		)
	];
	return doll(
		BLUE,
		1.06,
		parts,
		{
			skin: '#eac2a8',
			cheek: '#c98a80',
			cheekA: 0.2,
			eye: '#5a6a7a',
			brow: '#9a958c',
			lips: '#a0564e',
			lined: true,
			smile: -0.6
		},
		'stripe'
	);
};

/** Miss Hartley: small, teal morning dress, white pinafore apron, frilled cap, hair in a bun, feather duster. */
const hartley = (): Group => {
	const TEAL = '#22a39a';
	const w = 0.9;
	const torso = femaleTorso(w);
	const skirt: Profile = [
		[0, 0],
		[0.104, 0],
		[0.107, 0.015],
		[0.098, 0.12],
		[0.081, 0.3],
		[0.064, 0.44],
		[0.05, 0.5],
		[0, 0.505]
	];
	const right = shoulderAt(1, w);
	const wrist: V3 = [right[0] + 0.012, 0.52, 0.1];
	const parts: Part[] = [
		piece(lathe(skirt, 20), cloth(TEAL), { scale: [1, 1, 0.9] }),
		piece(lathe(torso), cloth(TEAL), { scale: [1, 1, 0.78] }),
		// pinafore: skirt panel, bib, straps over the shoulders, bow at the back
		shell(skirt, 0.004, [0.05, 0.12, 0.2, 0.3, 0.4, 0.49], 0, 0.85, cloth(LINEN), 0.9),
		ring(0.051 * w + 0.003, 0.005, cloth(LINEN), 0.49, 0.78, 24),
		shell(torso, 0.003, [0.49, 0.53, 0.57, 0.6], 0, 0.55, cloth(LINEN), 0.78),
		...[-1, 1].flatMap((s) => [
			piece(limb([s * 0.03, 0.6, 0.047], [s * 0.045, 0.66, 0.0], 0.004, 0.004, 5), cloth(LINEN)),
			piece(limb([s * 0.045, 0.66, 0.0], [s * 0.03, 0.55, -0.043], 0.004, 0.004, 5), cloth(LINEN)),
			piece(sphere(0.013, 8, 6), cloth(LINEN), {
				at: [s * 0.014, 0.495, -0.045],
				scale: [1.3, 0.8, 0.6]
			}),
			piece(
				limb([s * 0.006, 0.49, -0.046], [s * 0.016, 0.42, -0.06], 0.005, 0.004, 5),
				cloth(LINEN)
			)
		]),
		piece(limb([0, 0.645, 0], [0, 0.683, 0.002], 0.02, 0.019), cloth(LINEN)),
		...hang(-1, w, cloth(TEAL), { cuff: cloth(LINEN), r: 0.018 }),
		// right hand raises a feather duster
		...arm(right, [right[0] + 0.022, 0.5, 0.03], wrist, cloth(TEAL), {
			cuff: cloth(LINEN),
			r: 0.018
		}),
		piece(
			limb([wrist[0] + 0.002, 0.49, 0.11], [wrist[0] + 0.02, 0.68, 0.12], 0.0035, 0.004, 6),
			glaze('#6a4328')
		),
		...Array.from({ length: 7 }, (_, i) => {
			const a = (i / 7) * TAU;
			return piece(sphere(0.012, 8, 6), cloth('#2e2a30'), {
				at: [
					wrist[0] + 0.022 + Math.cos(a) * 0.011,
					0.715 + (i % 2) * 0.012,
					0.12 + Math.sin(a) * 0.011
				],
				rot: [Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5],
				scale: [0.8, 2.4, 0.8]
			});
		}),
		...head(),
		hair('#5a3a24', 0.4, 0.52),
		piece(sphere(0.024, 10, 8), glaze('#5a3a24'), { at: [0, HEAD_C + 0.03, -0.045] }),
		// frilled cap with two streamers
		piece(new TorusGeometry(0.032, 0.008, 6, 20), cloth(LINEN), {
			at: [0, HEAD_C + 0.05, -0.008],
			rot: [Math.PI / 2 - 0.5, 0, 0],
			scale: [1, 1, 0.6]
		}),
		piece(sphere(0.03, 10, 6), cloth(LINEN), {
			at: [0, HEAD_C + 0.052, -0.012],
			rot: [-0.5, 0, 0],
			scale: [1, 0.35, 1]
		}),
		...[-1, 1].map((s) =>
			piece(box(0.012, 0.07, 0.003, 0.0012), cloth(LINEN), {
				at: [s * 0.012, HEAD_C - 0.01, -0.06],
				rot: [0.25, 0, s * 0.1]
			})
		),
		...toes(0.022, 0.095)
	];
	return doll(TEAL, 0.92, parts, {
		skin: '#f2c8ac',
		cheek: '#e07a7a',
		cheekA: 0.45,
		eye: '#6a4a2e',
		brow: '#5a3a24',
		lips: '#c0505a',
		smile: 0.5
	});
};

/** Dr Finch: mustard tweed frock coat, dark waistcoat with watch chain, top hat, spectacles, doctor's bag. */
const finch = (): Group => {
	const GOLD = '#e0a21c';
	const TWEED = '#d79f2e';
	const w = 1.0;
	const D = 0.74;
	const torso = maleTorso(w, 0.42);
	const right = shoulderAt(1, w);
	const hatY = HEAD_C + 0.036;
	const parts: Part[] = [
		...legs(cloth('#3a3530')),
		piece(lathe(torso), print(TWEED), { scale: [1, 1, D] }),
		// frock coat skirts, open at the front
		piece(
			lathe(
				[
					[0.098, 0.25],
					[0.09, 0.33],
					[0.08, 0.42],
					[0.076, 0.47]
				],
				20,
				0.45,
				TAU - 0.9
			),
			print(TWEED),
			{ scale: [1, 1, D] }
		),
		shell(torso, 0.003, [0.44, 0.48, 0.52, 0.56, 0.6], 0, 0.5, cloth('#4a3022'), D),
		shell(torso, 0.003, [0.6, 0.625, 0.65, 0.665], 0, 0.32, cloth(LINEN), D),
		piece(limb([0, 0.645, 0], [0, 0.69, 0.002], 0.022, 0.02), cloth(LINEN)),
		piece(sphere(0.009, 8, 6), cloth('#7a1f22'), { at: [0, 0.668, 0.026], scale: [1.2, 1, 0.6] }),
		// lapels in a darker brown
		...[-1, 1].map((s) =>
			piece(box(0.014, 0.085, 0.004, 0.0015), cloth('#6a4424'), {
				at: front(torso, D, 0.6, s * 0.032, 0.003),
				rot: [0, s * 0.5, s * 0.25]
			})
		),
		// watch chain
		...Array.from({ length: 7 }, (_, i) => {
			const t = i / 3 - 1;
			return piece(sphere(0.0032, 6, 4), metal(GOLD), {
				at: front(torso, D, 0.52 - 0.015 * (1 - t * t), t * 0.03, 0.006)
			});
		}),
		...hang(-1, w, print(TWEED), { cuff: cloth(LINEN) }),
		...arm(
			right,
			[right[0] + 0.014, 0.495, -0.005],
			[right[0] + 0.012, 0.39, 0.012],
			print(TWEED),
			{
				cuff: cloth(LINEN)
			}
		),
		// doctor's bag
		piece(box(0.075, 0.055, 0.042, 0.012), glaze('#3a2216'), { at: [right[0] + 0.02, 0.31, 0.02] }),
		piece(box(0.078, 0.008, 0.044, 0.003), glaze('#2a160e'), {
			at: [right[0] + 0.02, 0.338, 0.02]
		}),
		piece(box(0.012, 0.012, 0.005, 0.002), metal(BRASS), { at: [right[0] + 0.02, 0.33, 0.043] }),
		piece(new TorusGeometry(0.014, 0.003, 4, 12, Math.PI), glaze('#2a160e'), {
			at: [right[0] + 0.02, 0.342, 0.02]
		}),
		...head(),
		hair('#7a6656', 0.35, 0.5),
		...[-1, 1].map((s) =>
			piece(sphere(0.013, 8, 6), glaze('#8a7666'), {
				at: [s * 0.043, HEAD_C - 0.008, 0.008],
				scale: [0.4, 1.2, 0.8]
			})
		),
		// spectacles
		...[-1, 1].flatMap((s) => [
			piece(new TorusGeometry(0.0095, 0.0013, 4, 14), metal(GOLD), {
				at: [s * 0.0165, HEAD_C - 0.0005, 0.0525],
				rot: [0, s * 0.3, 0]
			}),
			piece(
				limb([s * 0.026, HEAD_C, 0.048], [s * 0.045, HEAD_C + 0.002, 0.0], 0.0011, 0.0011, 4),
				metal(GOLD)
			)
		]),
		piece(
			limb([-0.007, HEAD_C + 0.001, 0.054], [0.007, HEAD_C + 0.001, 0.054], 0.0011, 0.0011, 4),
			metal(GOLD)
		),
		// top hat with a gold band
		piece(
			lathe(
				[
					[0, 0],
					[0.068, 0],
					[0.07, 0.004],
					[0.05, 0.008],
					[0.046, 0.012],
					[0.05, 0.085],
					[0.052, 0.09],
					[0, 0.09]
				],
				24
			),
			glaze('#1a1718'),
			{ at: [0, hatY, -0.004], rot: [-0.08, 0, 0], scale: [0.95, 1, 1] }
		),
		piece(new CylinderGeometry(0.0485, 0.0475, 0.014, 24, 1, true), cloth(GOLD), {
			at: [0, hatY + 0.02, -0.0025],
			rot: [-0.08, 0, 0],
			scale: [0.95, 1, 1]
		})
	];
	return doll(
		GOLD,
		0.98,
		parts,
		{
			skin: '#ebbfa2',
			cheek: '#d07a6a',
			cheekA: 0.3,
			eye: '#6a5a30',
			brow: '#6a5646',
			lips: '#a85a50',
			lined: true
		},
		'tweed'
	);
};

/** Mrs Bramble: short and round, green sprigged dress, rolled sleeves, apron, mob cap, wooden spoon. */
const bramble = (): Group => {
	const GREEN = '#4caf50';
	const w = 1.3;
	const torso = femaleTorso(w);
	const skirt: Profile = [
		[0, 0],
		[0.122, 0],
		[0.126, 0.015],
		[0.127, 0.12],
		[0.121, 0.26],
		[0.106, 0.4],
		[0.086, 0.47],
		[0.068, 0.5],
		[0, 0.505]
	];
	const right = shoulderAt(1, w);
	const left = shoulderAt(-1, w);
	const wrist: V3 = [right[0] + 0.008, 0.52, 0.1];
	const r = 0.025;
	const rolled = (elbow: V3, wr: V3): Part[] => {
		const sh = elbow[0] > 0 ? right : left;
		const mid = new Vector3(...sh).lerp(new Vector3(...elbow), 0.75);
		return [
			...arm(sh, elbow, wr, print(GREEN), { forearm: SKIN, r }),
			piece(limb([mid.x, mid.y, mid.z], elbow, r * 1.12, r * 1.05), cloth(LINEN))
		];
	};
	const parts: Part[] = [
		piece(lathe(skirt, 22), print(GREEN), { scale: [1, 1, 0.92] }),
		piece(lathe(torso), print(GREEN), { scale: [1, 1, 0.8] }),
		// apron, bib, straps and a bow at the back
		shell(skirt, 0.004, [0.04, 0.12, 0.22, 0.32, 0.42, 0.49], 0, 0.8, cloth(LINEN), 0.92),
		ring(0.052 * w + 0.004, 0.006, cloth(LINEN), 0.49, 0.8, 28),
		shell(torso, 0.003, [0.49, 0.53, 0.57, 0.6], 0, 0.6, cloth(LINEN), 0.8),
		...[-1, 1].flatMap((s) => [
			piece(limb([s * 0.04, 0.6, 0.064], [s * 0.055, 0.665, 0.0], 0.0045, 0.0045, 5), cloth(LINEN)),
			piece(
				limb([s * 0.055, 0.665, 0.0], [s * 0.04, 0.55, -0.06], 0.0045, 0.0045, 5),
				cloth(LINEN)
			),
			piece(sphere(0.015, 8, 6), cloth(LINEN), {
				at: [s * 0.016, 0.495, -0.058],
				scale: [1.3, 0.8, 0.6]
			})
		]),
		piece(limb([0, 0.645, 0], [0, 0.675, 0.002], 0.021, 0.02), cloth(LINEN)),
		// left hand on the hip, right hand brandishing a wooden spoon
		...rolled([left[0] - 0.04, 0.53, -0.01], [left[0] - 0.005, 0.47, 0.035]),
		...rolled([right[0] + 0.02, 0.5, 0.03], wrist),
		piece(
			limb([wrist[0] + 0.002, 0.49, 0.112], [wrist[0] + 0.012, 0.65, 0.13], 0.0035, 0.004, 6),
			glaze('#c08a55')
		),
		piece(sphere(0.014, 10, 6), glaze('#c08a55'), {
			at: [wrist[0] + 0.013, 0.665, 0.131],
			scale: [1, 1.4, 0.45]
		}),
		...head(),
		hair('#9a6a44', 0.45, 0.5, 1.05),
		// puffy mob cap with a frill
		crown(cloth(LINEN), 0.55, 0.55, 1.2, 0.01),
		piece(new TorusGeometry(0.054, 0.007, 5, 24), cloth(LINEN), {
			at: [0, HEAD_C + 0.017, -0.012],
			rot: [Math.PI / 2 - 0.55, 0, 0],
			scale: [0.86, 1, 1]
		}),
		...toes(0.03, 0.105)
	];
	return doll(
		GREEN,
		0.92,
		parts,
		{
			skin: '#efb898',
			cheek: '#e8505a',
			cheekA: 0.7,
			eye: '#5a3a22',
			brow: '#8a5a3a',
			lips: '#c4404c',
			smile: 1.2
		},
		'sprig'
	);
};

/** The six suspects. Names and looks are original. */
export const SUSPECTS: Suspect[] = [
	{ id: 'ashby', name: 'Colonel Ashby', role: 'retired soldier', color: '#d8402f', build: ashby },
	{ id: 'wren', name: 'Lady Wren', role: 'the widow', color: '#8e4fc2', build: wren },
	{ id: 'pell', name: 'Mr Pell', role: 'the butler', color: '#2f6fd6', build: pell },
	{ id: 'hartley', name: 'Miss Hartley', role: 'the maid', color: '#22a39a', build: hartley },
	{ id: 'finch', name: 'Dr Finch', role: 'the family doctor', color: '#e0a21c', build: finch },
	{ id: 'bramble', name: 'Mrs Bramble', role: 'the cook', color: '#4caf50', build: bramble }
];

/** Frees a doll's merged geometries, its materials and their textures (face and print). */
export const disposeDoll = (g: Group): void =>
	g.traverse((o) => {
		if (!(o instanceof Mesh)) return;
		(o.geometry as BufferGeometry).dispose();
		disposeMaterial(o.material as Material);
	});
