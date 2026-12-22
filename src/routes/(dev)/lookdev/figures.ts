/**
 * SPIKE-002 round 4 (throwaway): the suspects as Erzgebirge-style turned wooden figures, after
 * Wendt & Kühn (docs/lookdev/mood-board.md). Big painted heads, chunky lathe-turned bodies, shiny
 * spirit lacquer over paint, a bare beech base with a band in the suspect's colour.
 *
 * The rule they are built to: each suspect is told apart **by silhouette alone, from every view**.
 * Hat, hair, body shape and one prop each are chosen so their outlines differ from above too:
 * Ashby's bicorne is a crescent across his shoulders, Wren's picture hat the widest disc, Pell bare
 * and tall with a tray held out, Hartley small with a feather duster raised, Finch's top hat the
 * tallest point with a bag at his side, Bramble the roundest with a rolling pin across her front.
 *
 * Prototype versus theme dressing (PBI-059): the prototype is base, turned body, big head, two
 * arms and one hand-held prop slot; the theme (Victorian here) dresses it with hats, hair, trims
 * and the props themselves.
 *
 * Every part is merged per material: at most five draw calls a figure (face, gloss paint, matte
 * paint, bare wood, metal). Origin at the bottom of the base, face toward +z.
 */
import {
	BufferAttribute,
	type BufferGeometry,
	CanvasTexture,
	CircleGeometry,
	Color,
	CylinderGeometry,
	DoubleSide,
	Group,
	type Material,
	Mesh,
	MeshPhysicalMaterial,
	MeshStandardMaterial,
	RepeatWrapping,
	SphereGeometry,
	SRGBColorSpace,
	type Texture,
	TorusGeometry
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
	canvas2d,
	lathe,
	limb,
	matrix,
	type Profile,
	rAt,
	rgba,
	rng,
	sphere,
	SUSPECTS,
	type Suspect,
	type V3,
	type Xf
} from './dolls.ts';

export type Slot = 'face' | 'gloss' | 'matte' | 'wood' | 'metal';
export type Fab = { slot: Slot; color: string };
/** An arm's joints in figure space: the shoulder it swings from and the wrist (for idle gestures). */
export type Rig = { shoulder: V3; wrist: V3 };
export type Part = { geo: BufferGeometry; slot: Slot; rig?: Rig };

const SLOTS: Slot[] = ['face', 'gloss', 'matte', 'wood', 'metal'];
const TAU = Math.PI * 2;
/** Height of the turned base. */
export const BASE_H = 0.03;

export const gloss = (color: string): Fab => ({ slot: 'gloss', color });
export const matte = (color: string): Fab => ({ slot: 'matte', color });
export const metal = (color: string): Fab => ({ slot: 'metal', color });
export const WOOD: Fab = { slot: 'wood', color: '#ffffff' };

export const BRASS = '#d4a64a';
export const SILVER = '#d9dde2';
export const WHITE = '#f3efe6';
export const BLACK = '#17141a';
export const SHOE = '#1a1310';

// ---------------------------------------------------------------------------------------------
// Geometry kit
// ---------------------------------------------------------------------------------------------

/** Places a geometry and readies it for merging: non-indexed, exactly position/normal/uv/color. */
export const piece = (src: BufferGeometry, f: Fab, xf: Xf = {}): Part => {
	const g = src.index ? src.toNonIndexed() : src;
	if (g !== src) src.dispose();
	g.applyMatrix4(matrix(xf));
	for (const name of Object.keys(g.attributes))
		if (!['position', 'normal', 'uv'].includes(name)) g.deleteAttribute(name);
	const n = g.attributes.position.count;
	if (!g.attributes.uv) g.setAttribute('uv', new BufferAttribute(new Float32Array(n * 2), 2));
	const c = new Color(f.color);
	const col = new Float32Array(n * 3);
	for (let i = 0; i < n; i++) col.set([c.r, c.g, c.b], i * 3);
	g.setAttribute('color', new BufferAttribute(col, 3));
	g.clearGroups();
	return { geo: g, slot: f.slot };
};

export const box = (w: number, h: number, d: number, r = 0.006): RoundedBoxGeometry =>
	new RoundedBoxGeometry(w, h, d, 2, Math.min(r, Math.min(w, h, d) / 2 - 0.0005));

/** A painted band round a turned body at height y (a torus laid flat, squashed to the body's depth). */
export const band = (pts: Profile, y: number, tube: number, f: Fab, depth = 1, out = 0): Part =>
	piece(new TorusGeometry(rAt(pts, y) + out, tube, 6, 32), f, {
		at: [0, y, 0],
		rot: [Math.PI / 2, 0, 0],
		scale: [1, depth, 1]
	});

/** The turned body: a lathe profile, squashed front to back by `depth`. */
export const turned = (pts: Profile, f: Fab, depth = 0.9, segs = 28): Part =>
	piece(lathe(pts, segs), f, { scale: [1, 1, depth] });

/** A panel hugging a profile (apron, shirt front, waistcoat): a sector `dr` further out, centred at the front. */
export const panel = (
	pts: Profile,
	ys: number[],
	half: number,
	f: Fab,
	depth = 0.9,
	dr = 0.003
): Part =>
	piece(
		lathe(
			ys.map((y) => [rAt(pts, y) + dr, y]),
			14,
			-half,
			half * 2
		),
		f,
		{ scale: [1, 1, depth] }
	);

/** A point on the front of a profile at height y, x to the side. */
export const front = (pts: Profile, depth: number, y: number, x = 0, out = 0.003): V3 => {
	const r = rAt(pts, y);
	return [x, y, Math.sqrt(Math.max(0, r * r - x * x)) * depth + out];
};

/** A painted button or bead on the front. */
export const dot = (at: V3, r: number, f: Fab): Part => piece(sphere(r, 8, 6), f, { at });

/** A turned arm: shoulder ball, upper arm, elbow, forearm, a mitten hand. */
export const arm = (
	sh: V3,
	el: V3,
	wr: V3,
	r: number,
	sleeve: Fab,
	hand: Fab,
	forearm: Fab = sleeve
): Part[] => {
	const rig: Rig = { shoulder: sh, wrist: wr };
	return [
		piece(sphere(r * 1.05, 12, 8), sleeve, { at: sh }),
		piece(limb(sh, el, r, r * 0.92, 12), sleeve),
		piece(sphere(r * 0.92, 12, 8), forearm, { at: el }),
		piece(limb(el, wr, r * 0.92, r * 0.8, 12), forearm),
		piece(sphere(r * 0.95, 12, 8), hand, { at: wr, scale: [0.9, 1.1, 1] })
	].map((p) => ({ ...p, rig }));
};

/** A trousered leg with a shoe. */
export const leg = (x: number, top: number, r: number, f: Fab): Part[] => [
	piece(limb([x, BASE_H + 0.03, 0], [x, top, 0], r, r * 1.05, 12), f),
	piece(limb([x, BASE_H, 0.004], [x, BASE_H + 0.04, 0.004], r * 1.12, r * 1.08, 12), gloss(SHOE)),
	piece(sphere(r * 1.1, 12, 8), gloss(SHOE), {
		at: [x, BASE_H + 0.012, r * 0.9],
		scale: [1, 0.6, 1.5]
	})
];

/** The turned beech base with a painted band in the suspect's colour. */
export const base = (color: string, r: number): Part[] => {
	const pts: Profile = [
		[0, 0],
		[r - 0.006, 0],
		[r, 0.006],
		[r, 0.02],
		[r - 0.008, BASE_H],
		[0, BASE_H]
	];
	return [piece(lathe(pts, 36), WOOD), band(pts, 0.013, 0.0045, gloss(color), 1, 0.001)];
};

/** The head: a sphere with the painted face, a little nose. */
export const head = (hy: number, hr: number, skin: string, scale: V3 = [1, 1.04, 0.97]): Part[] => [
	piece(
		new SphereGeometry(hr, 28, 18),
		{ slot: 'face', color: '#ffffff' },
		{ at: [0, hy, 0], scale }
	),
	piece(sphere(hr * 0.13, 8, 6), gloss(skin), {
		at: [0, hy - hr * 0.12, hr * scale[2] * 0.97],
		scale: [1, 0.9, 0.8]
	})
];

/** A cap over the crown (hair, bonnets): a sphere cap tilted back by `tilt`, `grow` times the head. */
export const cap = (
	hy: number,
	hr: number,
	f: Fab,
	tilt: number,
	cover: number,
	grow: number,
	scale: V3 = [1, 1.04, 0.97],
	lift = 0
): Part =>
	piece(new SphereGeometry(hr * grow, 22, 10, 0, TAU, 0, Math.PI * cover).rotateX(-tilt), f, {
		at: [0, hy + lift, 0],
		scale
	});

// ---------------------------------------------------------------------------------------------
// Painted faces and the lacquer
// ---------------------------------------------------------------------------------------------

export type Face = {
	skin: string;
	cheek: string;
	/** Cheek strength 0..1. */
	rosy: number;
	brow: string;
	/** Brow slant: positive frowns (inner ends low), negative lifts them (surprise, haughtiness). */
	slant: number;
	mouth: 'smile' | 'grin' | 'small' | 'flat' | 'none';
	lips: string;
	lashes?: boolean;
	freckles?: boolean;
	/** Eyes a little narrowed (lids). */
	lids?: boolean;
};

/**
 * A Wendt & Kühn face on an equirectangular map for the head (front at u = 0.25): two dark oval
 * eyes with a glint, a few brush strokes for brows and mouth, round rosy cheeks.
 */
export const faceTexture = (f: Face, seed: number): CanvasTexture => {
	const W = 512;
	const H = 256;
	const [c, g] = canvas2d(W, H);
	const k = W / TAU;
	const cx = W * 0.25;
	const cy = H / 2;
	g.fillStyle = f.skin;
	g.fillRect(0, 0, W, H);
	for (const s of [-1, 1]) {
		const x = cx + s * 0.5 * k;
		const y = cy + 0.24 * k;
		const grad = g.createRadialGradient(x, y, 0, x, y, 0.22 * k);
		grad.addColorStop(0, rgba(f.cheek, 0.75 * f.rosy));
		grad.addColorStop(0.55, rgba(f.cheek, 0.45 * f.rosy));
		grad.addColorStop(1, rgba(f.cheek, 0));
		g.fillStyle = grad;
		g.fillRect(x - 0.25 * k, y - 0.25 * k, 0.5 * k, 0.5 * k);
	}
	if (f.freckles) {
		const rand = rng(seed);
		g.fillStyle = rgba('#9a5a3a', 0.55);
		for (let i = 0; i < 26; i++) {
			const s = rand() < 0.5 ? -1 : 1;
			g.beginPath();
			g.arc(cx + s * (0.25 + rand() * 0.38) * k, cy + (0.1 + rand() * 0.22) * k, 1.3, 0, TAU);
			g.fill();
		}
	}
	g.lineCap = 'round';
	for (const s of [-1, 1]) {
		const ex = cx + s * 0.3 * k;
		const ey = cy + 0.02 * k;
		g.fillStyle = '#1a1210';
		g.beginPath();
		g.ellipse(ex, ey, 0.055 * k, 0.075 * k, 0, 0, TAU);
		g.fill();
		g.fillStyle = '#ffffff';
		g.beginPath();
		g.arc(ex - s * 0.012 * k - 1, ey - 0.03 * k, 0.019 * k, 0, TAU);
		g.fill();
		if (f.lids) {
			g.fillStyle = f.skin;
			g.fillRect(ex - 0.07 * k, ey - 0.09 * k, 0.14 * k, 0.065 * k);
			g.strokeStyle = '#2a1810';
			g.lineWidth = 2.2;
			g.beginPath();
			g.moveTo(ex - 0.065 * k, ey - 0.025 * k);
			g.lineTo(ex + 0.065 * k, ey - 0.025 * k);
			g.stroke();
		}
		if (f.lashes) {
			g.strokeStyle = '#1a1210';
			g.lineWidth = 2;
			for (const t of [0.15, 0.45, 0.75]) {
				const a = Math.PI * (1.05 + t * 0.4);
				const px = ex + Math.cos(a) * 0.06 * k * -s;
				const py = ey + Math.sin(a) * 0.08 * k;
				g.beginPath();
				g.moveTo(px, py);
				g.lineTo(px + s * 0.035 * k, py - 0.03 * k);
				g.stroke();
			}
		}
		// brow: one stroke, slanted
		g.strokeStyle = f.brow;
		g.lineWidth = 4;
		const by = ey - 0.17 * k;
		g.beginPath();
		g.moveTo(ex - s * 0.07 * k, by + f.slant * 0.05 * k);
		g.quadraticCurveTo(ex, by - 0.03 * k, ex + s * 0.08 * k, by - f.slant * 0.03 * k);
		g.stroke();
	}
	const my = cy + 0.36 * k;
	g.strokeStyle = f.lips;
	g.fillStyle = f.lips;
	if (f.mouth === 'smile' || f.mouth === 'grin') {
		const w = f.mouth === 'grin' ? 0.13 : 0.09;
		g.lineWidth = 3.5;
		g.beginPath();
		g.moveTo(cx - w * k, my - 0.025 * k);
		g.quadraticCurveTo(cx, my + 0.07 * k, cx + w * k, my - 0.025 * k);
		if (f.mouth === 'grin') {
			g.closePath();
			g.fill();
		}
		g.stroke();
	} else if (f.mouth === 'small') {
		g.beginPath();
		g.ellipse(cx, my, 0.04 * k, 0.026 * k, 0, 0, TAU);
		g.fill();
	} else if (f.mouth === 'flat') {
		g.lineWidth = 3;
		g.beginPath();
		g.moveTo(cx - 0.06 * k, my);
		g.lineTo(cx + 0.06 * k, my + 0.004 * k);
		g.stroke();
	}
	const t = new CanvasTexture(c);
	t.colorSpace = SRGBColorSpace;
	t.anisotropy = 4;
	return t;
};

let brushTex: Texture | null = null;
/**
 * Brush marks and tiny unevenness in the lacquer, as a shared greyscale bump and roughness map
 * (seeded): what makes the paint read as hand-applied rather than plastic.
 */
const brush = (): Texture => {
	if (brushTex) return brushTex;
	const S = 128;
	const [c, g] = canvas2d(S, S);
	const rand = rng(0xb2054);
	g.fillStyle = '#808080';
	g.fillRect(0, 0, S, S);
	for (let i = 0; i < 220; i++) {
		const y = rand() * S;
		const x = rand() * S;
		const v = 110 + Math.floor(rand() * 40);
		g.strokeStyle = `rgba(${v},${v},${v},0.5)`;
		g.lineWidth = 1 + rand() * 2;
		g.beginPath();
		g.moveTo(x, y);
		g.lineTo(x + 10 + rand() * 24, y + (rand() - 0.5) * 3);
		g.stroke();
	}
	const t = new CanvasTexture(c);
	t.wrapS = t.wrapT = RepeatWrapping;
	t.repeat.set(3, 3);
	brushTex = t;
	return t;
};

let beechTex: Texture | null = null;
/** Bare beech, as turned: fine rings with a little colour drift (seeded). */
const beech = (): Texture => {
	if (beechTex) return beechTex;
	const [c, g] = canvas2d(32, 256);
	const rand = rng(0xbeec);
	g.fillStyle = '#d9b48a';
	g.fillRect(0, 0, 32, 256);
	for (let y = 0; y < 256; y += 2 + rand() * 4) {
		g.fillStyle = rgba(rand() < 0.5 ? '#a8794e' : '#e8c9a0', 0.25 + rand() * 0.3);
		g.fillRect(0, y, 32, 1 + rand() * 1.5);
	}
	const t = new CanvasTexture(c);
	t.colorSpace = SRGBColorSpace;
	t.wrapS = t.wrapT = RepeatWrapping;
	beechTex = t;
	return t;
};

/** Spirit lacquer over paint: glossy, with brush marks in the coat. */
const lacquer = (extra: Partial<MeshPhysicalMaterial> = {}): MeshPhysicalMaterial =>
	Object.assign(
		new MeshPhysicalMaterial({
			vertexColors: true,
			roughness: 0.42,
			roughnessMap: brush(),
			bumpMap: brush(),
			bumpScale: 0.35,
			clearcoat: 0.85,
			clearcoatRoughness: 0.14,
			side: DoubleSide
		}),
		extra
	);

const materials = (face: Face, seed: number): Record<Slot, Material> => ({
	face: lacquer({ vertexColors: false, map: faceTexture(face, seed), side: 0 }),
	gloss: lacquer(),
	matte: new MeshPhysicalMaterial({
		vertexColors: true,
		roughness: 0.8,
		sheen: 0.3,
		sheenRoughness: 0.5,
		sheenColor: new Color('#ffffff'),
		side: DoubleSide
	}),
	wood: new MeshPhysicalMaterial({
		map: beech(),
		roughness: 0.55,
		clearcoat: 0.3,
		clearcoatRoughness: 0.4
	}),
	metal: new MeshStandardMaterial({ vertexColors: true, metalness: 1, roughness: 0.3 })
});

/** Frees a material, leaving the shared brush and beech textures alone. */
const disposeMaterial = (m: Material): void => {
	const map = (m as MeshStandardMaterial).map;
	if (map && map !== beechTex) map.dispose();
	m.dispose();
};

/** Merges parts into one mesh per used material under `parent`; returns the slots it used. */
const mergeInto = (
	parts: Part[],
	mats: Record<Slot, Material>,
	parent: Group,
	shift?: V3
): Set<Slot> => {
	const used = new Set<Slot>();
	for (const slot of SLOTS) {
		const ps = parts.filter((p) => p.slot === slot);
		if (!ps.length) continue;
		used.add(slot);
		const merged = mergeGeometries(
			ps.map((p) => p.geo),
			false
		);
		for (const p of ps) p.geo.dispose();
		if (!merged) throw new Error(`figures: could not merge ${slot}`);
		if (shift) merged.translate(-shift[0], -shift[1], -shift[2]);
		const mesh = new Mesh(merged, mats[slot]);
		mesh.castShadow = true;
		mesh.receiveShadow = true;
		parent.add(mesh);
	}
	return used;
};

/**
 * True when the arm holds something: its hand is raised or held out in front (a tray, a duster, a
 * rolling pin), or a small part (a bag's handle) touches the hand. Only a hand hanging free at the
 * side may gesture; a prop would float off if its arm moved.
 */
const holds = (rig: Rig, parts: Part[]): boolean => {
	const [, sy, sz] = rig.shoulder;
	const [wx, wy, wz] = rig.wrist;
	if (wz - sz > 0.05 || wy > sy - 0.06) return true;
	return parts.some((p) => {
		if (p.rig) return false;
		p.geo.computeBoundingBox();
		const b = p.geo.boundingBox!;
		if (Math.max(b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z) > 0.12) return false;
		const pos = p.geo.attributes.position;
		for (let i = 0; i < pos.count; i++)
			if (Math.hypot(pos.getX(i) - wx, pos.getY(i) - wy, pos.getZ(i) - wz) < 0.012) return true;
		return false;
	});
};

/**
 * Builds a figure: base plus body parts, merged into one mesh per used material. An arm whose hand
 * is free becomes its own pivot (`armL` / `armR`, at the shoulder, `userData.wrist` relative
 * to it) so a doll can raise it or scratch its nose; an arm holding a prop stays in the body.
 */
export const figure = (color: string, body: Part[], face: Face, baseR = 0.095): Group => {
	const parts = [...base(color, baseR), ...body];
	const mats = materials(face, parseInt(color.slice(1), 16));
	const g = new Group();
	const free = [...new Set(parts.flatMap((p) => (p.rig ? [p.rig] : [])))].filter(
		(r) => !holds(r, parts)
	);
	const used = mergeInto(
		parts.filter((p) => !p.rig || !free.includes(p.rig)),
		mats,
		g
	);
	for (const rig of free) {
		const [sx, sy, sz] = rig.shoulder;
		const pivot = new Group();
		pivot.name = sx > 0 ? 'armL' : 'armR'; // the figure faces +z: its left is +x
		pivot.position.set(sx, sy, sz);
		pivot.userData.wrist = [rig.wrist[0] - sx, rig.wrist[1] - sy, rig.wrist[2] - sz];
		for (const s of mergeInto(
			parts.filter((p) => p.rig === rig),
			mats,
			pivot,
			rig.shoulder
		))
			used.add(s);
		g.add(pivot);
	}
	for (const slot of SLOTS) if (!used.has(slot)) disposeMaterial(mats[slot]);
	return g;
};

// ---------------------------------------------------------------------------------------------
// The six suspects
// ---------------------------------------------------------------------------------------------

export const SKIN = '#f1c7a5';

/** Colonel Ashby: stocky, red coat with gold, epaulettes, white walrus moustache, bicorne worn athwart, sabre. */
const ashby = (): Group => {
	const RED = '#c4352a';
	const NAVY = '#1d2440';
	const D = 0.85;
	const coat: Profile = [
		[0, 0.17],
		[0.088, 0.17],
		[0.094, 0.2],
		[0.09, 0.25],
		[0.098, 0.31],
		[0.094, 0.36],
		[0.076, 0.395],
		[0.038, 0.412],
		[0, 0.412]
	];
	const HY = 0.48;
	const HR = 0.075;
	return figure(
		RED,
		[
			...[-1, 1].flatMap((s) => leg(s * 0.038, 0.2, 0.032, gloss(NAVY))),
			turned(coat, gloss(RED), D),
			band(coat, 0.178, 0.008, gloss(BRASS), D),
			band(coat, 0.245, 0.009, gloss(WHITE), D),
			piece(box(0.026, 0.022, 0.008, 0.003), metal(BRASS), { at: front(coat, D, 0.245, 0, 0.01) }),
			...[0.28, 0.31, 0.34, 0.37].flatMap((y) => [
				dot(front(coat, D, y, 0, 0.004), 0.007, metal(BRASS)),
				piece(box(0.07, 0.007, 0.006, 0.003), gloss(BRASS), { at: front(coat, D, y, 0, 0.001) })
			]),
			piece(limb([0, 0.39, 0], [0, 0.43, 0.002], 0.04, 0.036, 16), gloss(NAVY)),
			...[-1, 1].map((s) =>
				piece(sphere(0.034, 14, 8), gloss(BRASS), {
					at: [s * 0.088, 0.392, 0],
					scale: [1.25, 0.38, 1]
				})
			),
			...arm(
				[-0.1, 0.37, 0],
				[-0.112, 0.29, 0.012],
				[-0.104, 0.22, 0.03],
				0.027,
				gloss(RED),
				gloss(SKIN)
			),
			// right hand on the sabre's hilt; the scabbard runs back and down past the hip
			...arm(
				[0.1, 0.37, 0],
				[0.122, 0.29, 0.0],
				[0.11, 0.235, 0.04],
				0.027,
				gloss(RED),
				gloss(SKIN)
			),
			piece(limb([0.115, 0.225, 0.05], [0.118, 0.26, 0.06], 0.007, 0.007, 8), metal(BRASS)),
			piece(new TorusGeometry(0.018, 0.003, 5, 12, Math.PI), metal(BRASS), {
				at: [0.12, 0.235, 0.045],
				rot: [0, Math.PI / 2, 0]
			}),
			piece(limb([0.12, 0.215, 0.035], [0.19, 0.06, -0.15], 0.009, 0.008, 8), gloss('#141014')),
			dot([0.19, 0.06, -0.15], 0.011, metal(BRASS)),
			...head(HY, HR, SKIN),
			cap(HY, HR, gloss('#e9e5dc'), 0.55, 0.42, 1.04),
			// white sideburns and walrus moustache
			...[-1, 1].flatMap((s) => [
				piece(sphere(0.02, 10, 8), gloss('#eeebe4'), {
					at: [s * 0.066, HY - 0.012, 0.006],
					scale: [0.5, 1.4, 0.9]
				}),
				piece(sphere(0.022, 10, 8), gloss('#f3f0ea'), {
					at: [s * 0.02, HY - 0.032, HR * 0.9],
					rot: [0, 0, s * -0.45],
					scale: [1.6, 0.6, 0.7]
				})
			]),
			// the bicorne, worn side to side: a crescent from above, the widest thing about him
			piece(new SphereGeometry(0.08, 28, 10, 0, TAU, 0, Math.PI / 2), gloss(BLACK), {
				at: [0, HY + 0.035, -0.004],
				scale: [1.95, 1.25, 0.95]
			}),
			piece(new TorusGeometry(0.08, 0.004, 5, 40, Math.PI), gloss(BRASS), {
				at: [0, HY + 0.035, -0.004],
				scale: [1.95, 1.25, 1]
			}),
			dot([0, HY + 0.085, 0.07], 0.016, metal(BRASS)),
			piece(sphere(0.026, 10, 8), matte(WHITE), {
				at: [0, HY + 0.15, 0.0],
				scale: [0.55, 1.4, 0.55]
			})
		],
		{
			skin: SKIN,
			cheek: '#d94a3a',
			rosy: 1,
			brow: '#e8e3da',
			slant: 1,
			mouth: 'none',
			lips: '#9a3a32'
		}
	);
};

/** Lady Wren: slender widow, purple bustle gown with black flounces, a wide picture hat with plumes, an open fan. */
const wren = (): Group => {
	const PURPLE = '#6f3a9a';
	const D = 0.95;
	const skirt: Profile = [
		[0, BASE_H],
		[0.118, BASE_H],
		[0.122, 0.045],
		[0.108, 0.1],
		[0.088, 0.17],
		[0.064, 0.23],
		[0.048, 0.265],
		[0, 0.265]
	];
	const bodice: Profile = [
		[0, 0.258],
		[0.048, 0.258],
		[0.052, 0.3],
		[0.062, 0.35],
		[0.058, 0.378],
		[0.038, 0.396],
		[0, 0.396]
	];
	const HY = 0.455;
	const HR = 0.068;
	const hat = HY + 0.05;
	return figure(
		PURPLE,
		[
			turned(skirt, gloss(PURPLE), D),
			...[0.05, 0.11, 0.17].map((y) => band(skirt, y, 0.008, gloss(BLACK), D, 0.002)),
			piece(sphere(0.07, 16, 10), gloss(PURPLE), { at: [0, 0.2, -0.055], scale: [1, 0.85, 1] }),
			piece(sphere(0.02, 10, 8), gloss(BLACK), { at: [0, 0.255, -0.115], scale: [2, 0.8, 0.8] }),
			turned(bodice, gloss(PURPLE), D),
			...[0.3, 0.32, 0.34, 0.36].map((y) => dot(front(bodice, D, y), 0.0055, gloss(BLACK))),
			piece(limb([0, 0.382, 0], [0, 0.42, 0.002], 0.032, 0.028, 16), matte(BLACK)),
			dot([0, 0.398, 0.031], 0.009, gloss('#f3e7d4')),
			// left hand holds the fan up by her face
			...arm(
				[-0.066, 0.368, 0],
				[-0.092, 0.3, 0.05],
				[-0.07, 0.385, 0.085],
				0.021,
				gloss(PURPLE),
				gloss(BLACK)
			),
			piece(new CircleGeometry(0.08, 16, 0, Math.PI), gloss('#2a1830'), {
				at: [-0.07, 0.392, 0.09],
				rot: [0, 0.25, 0.35]
			}),
			piece(new TorusGeometry(0.08, 0.002, 4, 20, Math.PI), metal(BRASS), {
				at: [-0.07, 0.392, 0.09],
				rot: [0, 0.25, 0.35]
			}),
			...arm(
				[0.066, 0.368, 0],
				[0.084, 0.29, 0.0],
				[0.078, 0.22, 0.03],
				0.021,
				gloss(PURPLE),
				gloss(BLACK)
			),
			...head(HY, HR, '#f3d3bd'),
			cap(HY, HR, gloss('#3a2416'), 0.3, 0.55, 1.05),
			dot([0, HY + 0.015, -0.065], 0.032, gloss('#3a2416')),
			// the picture hat: the widest disc on the board
			piece(new CylinderGeometry(0.175, 0.171, 0.008, 44), gloss(BLACK), {
				at: [0, hat + 0.004, -0.03],
				rot: [-0.6, 0, 0.08]
			}),
			piece(new SphereGeometry(0.055, 20, 8, 0, TAU, 0, Math.PI / 2), gloss(BLACK), {
				at: [0, hat + 0.006, -0.032],
				rot: [-0.6, 0, 0.08],
				scale: [1, 0.8, 1]
			}),
			piece(new TorusGeometry(0.054, 0.008, 6, 28), gloss(PURPLE), {
				at: [0, hat + 0.01, -0.032],
				rot: [Math.PI / 2 - 0.6, 0, 0.08]
			}),
			piece(sphere(0.03, 12, 8), matte('#ece6f2'), {
				at: [0.06, hat + 0.04, -0.06],
				rot: [0.5, 0.7, 0],
				scale: [0.65, 0.5, 2.6]
			}),
			piece(sphere(0.026, 12, 8), matte('#4a2a62'), {
				at: [0.025, hat + 0.03, -0.085],
				rot: [0.3, 0.3, 0],
				scale: [0.6, 0.5, 2.4]
			})
		],
		{
			skin: '#f3d3bd',
			cheek: '#c85a78',
			rosy: 0.55,
			brow: '#3a2416',
			slant: -0.8,
			mouth: 'small',
			lips: '#9a1f3a',
			lashes: true,
			lids: true
		},
		0.13
	);
};

/** Mr Pell: tall and thin, black tailcoat, blue waistcoat, slicked hair, white gloves, a silver tray held out. */
const pell = (): Group => {
	const COAT = '#18181f';
	const BLUE = '#2b58b0';
	const D = 0.8;
	const coat: Profile = [
		[0, 0.22],
		[0.064, 0.22],
		[0.068, 0.27],
		[0.066, 0.33],
		[0.073, 0.41],
		[0.066, 0.45],
		[0.038, 0.47],
		[0, 0.47]
	];
	const HY = 0.535;
	const HR = 0.066;
	const HS: V3 = [0.95, 1.14, 0.97];
	const tray: V3 = [-0.02, 0.405, 0.13];
	return figure(
		BLUE,
		[
			...[-1, 1].flatMap((s) => leg(s * 0.03, 0.25, 0.027, gloss(COAT))),
			turned(coat, gloss(COAT), D),
			piece(box(0.11, 0.15, 0.012, 0.005), gloss(COAT), {
				at: [0, 0.2, -0.048],
				rot: [0.14, 0, 0]
			}),
			panel(coat, [0.3, 0.34, 0.38, 0.41], 0.55, gloss(BLUE), D),
			panel(coat, [0.405, 0.43, 0.45, 0.465], 0.32, gloss(WHITE), D, 0.004),
			...[0.32, 0.35, 0.38].map((y) => dot(front(coat, D, y, 0, 0.005), 0.005, metal(BRASS))),
			piece(box(0.04, 0.014, 0.01, 0.004), gloss(BLACK), { at: front(coat, D, 0.455, 0, 0.008) }),
			piece(limb([0, 0.46, 0], [0, 0.49, 0.002], 0.03, 0.028, 16), gloss(SKIN)),
			// left hand holds the tray out in front, a ruby decanter on it
			...arm(
				[-0.076, 0.445, 0],
				[-0.096, 0.37, 0.04],
				[-0.045, 0.39, 0.1],
				0.022,
				gloss(COAT),
				gloss(WHITE)
			),
			piece(new CylinderGeometry(0.078, 0.074, 0.006, 32), metal(SILVER), { at: tray }),
			piece(new TorusGeometry(0.078, 0.004, 5, 32), metal(SILVER), {
				at: [tray[0], tray[1] + 0.004, tray[2]],
				rot: [Math.PI / 2, 0, 0]
			}),
			piece(
				lathe(
					[
						[0, 0],
						[0.022, 0],
						[0.026, 0.02],
						[0.02, 0.04],
						[0.008, 0.052],
						[0.008, 0.07],
						[0.012, 0.076],
						[0, 0.08]
					],
					16
				),
				gloss('#8a1a2a'),
				{ at: [tray[0] - 0.02, tray[1] + 0.003, tray[2] + 0.01] }
			),
			...[0, 1].map((i) =>
				piece(
					lathe(
						[
							[0, 0],
							[0.01, 0],
							[0.003, 0.004],
							[0.003, 0.02],
							[0.012, 0.026],
							[0.011, 0.04],
							[0, 0.034]
						],
						12
					),
					gloss('#e6eef0'),
					{ at: [tray[0] + 0.03, tray[1] + 0.003, tray[2] - 0.01 + i * 0.035] }
				)
			),
			...arm(
				[0.076, 0.445, 0],
				[0.086, 0.35, 0.0],
				[0.08, 0.265, 0.012],
				0.022,
				gloss(COAT),
				gloss(WHITE)
			),
			...head(HY, HR, SKIN, HS),
			cap(HY, HR, gloss('#2a2a30'), 0.12, 0.42, 1.035, HS),
			...[-1, 1].map((s) =>
				piece(sphere(0.016, 10, 8), gloss('#5a5a60'), {
					at: [s * 0.06, HY - 0.006, -0.002],
					scale: [0.45, 1.6, 0.9]
				})
			)
		],
		{
			skin: SKIN,
			cheek: '#d98a7a',
			rosy: 0.35,
			brow: '#2a2a30',
			slant: 0.25,
			mouth: 'flat',
			lips: '#7a3a34',
			lids: true
		}
	);
};

/** Miss Hartley: small and young, teal dress, white pinafore, frilled cap, auburn bun, freckles, a feather duster raised. */
const hartley = (): Group => {
	const TEAL = '#1f8f86';
	const D = 0.92;
	const skirt: Profile = [
		[0, BASE_H],
		[0.1, BASE_H],
		[0.103, 0.045],
		[0.092, 0.12],
		[0.072, 0.2],
		[0.052, 0.245],
		[0, 0.245]
	];
	const bodice: Profile = [
		[0, 0.238],
		[0.05, 0.238],
		[0.055, 0.28],
		[0.058, 0.318],
		[0.042, 0.345],
		[0, 0.345]
	];
	const HY = 0.405;
	const HR = 0.07;
	const tip: V3 = [0.17, 0.64, 0.07];
	const FEATHERS = ['#6b4a32', '#a0522d', '#8a8378', '#3b2e28', '#b87a3a', '#5a5048', '#94603a'];
	return figure(
		TEAL,
		[
			turned(skirt, gloss(TEAL), D),
			panel(skirt, [0.045, 0.1, 0.16, 0.22, 0.245], 0.95, gloss(WHITE), D),
			band(skirt, 0.24, 0.007, gloss(WHITE), D, 0.003),
			turned(bodice, gloss(TEAL), D),
			panel(bodice, [0.245, 0.28, 0.31], 0.6, gloss(WHITE), D),
			piece(limb([0, 0.335, 0], [0, 0.36, 0.002], 0.036, 0.03, 16), gloss(WHITE)),
			...[-1, 1].map((s) =>
				piece(sphere(0.022, 10, 8), gloss(SHOE), {
					at: [s * 0.032, BASE_H + 0.006, 0.09],
					scale: [1, 0.5, 1.4]
				})
			),
			...arm(
				[-0.068, 0.322, 0],
				[-0.08, 0.262, 0.012],
				[-0.074, 0.205, 0.034],
				0.021,
				gloss(TEAL),
				gloss(SKIN)
			),
			// right arm raised with the feather duster
			...arm(
				[0.068, 0.322, 0],
				[0.112, 0.37, 0.03],
				[0.122, 0.45, 0.05],
				0.021,
				gloss(TEAL),
				gloss(SKIN)
			),
			piece(limb([0.115, 0.41, 0.048], tip, 0.0065, 0.0055, 8), gloss('#3a2014')),
			...FEATHERS.map((c, i) => {
				const a = (i / FEATHERS.length) * TAU;
				return piece(sphere(0.022, 10, 8), matte(c), {
					at: [tip[0] + Math.cos(a) * 0.018, tip[1] + 0.03, tip[2] + Math.sin(a) * 0.018],
					rot: [Math.sin(a) * 0.6, 0, -Math.cos(a) * 0.6],
					scale: [0.55, 1.9, 0.55]
				});
			}),
			...head(HY, HR, SKIN),
			cap(HY, HR, gloss('#9a3f1c'), 0.35, 0.55, 1.06),
			dot([0, HY + 0.005, -0.068], 0.033, gloss('#9a3f1c')),
			// the frilled cap, worn back on the head, with ribbon tails
			piece(new TorusGeometry(0.052, 0.014, 8, 28), matte(WHITE), {
				at: [0, HY + 0.05, -0.014],
				rot: [Math.PI / 2 - 0.55, 0, 0]
			}),
			cap(HY, HR, matte(WHITE), 0.55, 0.22, 1.12, [1, 1.04, 0.97], 0.004),
			...[-1, 1].map((s) =>
				piece(box(0.014, 0.07, 0.004, 0.002), matte(WHITE), {
					at: [s * 0.016, HY - 0.015, -0.078],
					rot: [0.25, 0, s * 0.15]
				})
			)
		],
		{
			skin: SKIN,
			cheek: '#e0705a',
			rosy: 0.8,
			brow: '#8a3a1a',
			slant: -0.3,
			mouth: 'smile',
			lips: '#b83a3a',
			lashes: true,
			freckles: true
		},
		0.11
	);
};

/** Dr Finch: mustard frock coat, dark waistcoat with a watch chain, grey mutton chops, spectacles, top hat, doctor's bag. */
const finch = (): Group => {
	const MUSTARD = '#c48a1c';
	const D = 0.86;
	const coat: Profile = [
		[0, 0.11],
		[0.094, 0.11],
		[0.09, 0.16],
		[0.08, 0.22],
		[0.082, 0.3],
		[0.088, 0.38],
		[0.07, 0.43],
		[0.038, 0.448],
		[0, 0.448]
	];
	const HY = 0.51;
	const HR = 0.07;
	const hat = HY + 0.064;
	return figure(
		MUSTARD,
		[
			...[-1, 1].flatMap((s) => leg(s * 0.032, 0.14, 0.028, gloss('#4a4650'))),
			turned(coat, gloss(MUSTARD), D),
			band(coat, 0.118, 0.006, gloss('#7a5210'), D),
			panel(coat, [0.25, 0.3, 0.36, 0.41], 0.42, gloss('#3a2a22'), D),
			panel(coat, [0.405, 0.43, 0.445], 0.3, gloss(WHITE), D, 0.004),
			piece(box(0.03, 0.018, 0.01, 0.004), gloss(BLACK), { at: front(coat, D, 0.432, 0, 0.008) }),
			...[0.28, 0.31, 0.34].map((y) => dot(front(coat, D, y, 0, 0.005), 0.0045, metal(BRASS))),
			piece(new TorusGeometry(0.028, 0.0022, 4, 16, Math.PI), metal(BRASS), {
				at: front(coat, D, 0.3, 0.012, 0.006),
				rot: [0, 0, Math.PI]
			}),
			piece(limb([0, 0.44, 0], [0, 0.47, 0.002], 0.032, 0.03, 16), gloss(SKIN)),
			// left hand carries the bag at his side
			...arm(
				[-0.092, 0.415, 0],
				[-0.114, 0.335, 0.0],
				[-0.128, 0.258, 0.02],
				0.025,
				gloss(MUSTARD),
				gloss(SKIN)
			),
			piece(box(0.06, 0.075, 0.135, 0.012), gloss('#24160f'), { at: [-0.135, 0.198, 0.02] }),
			piece(new TorusGeometry(0.02, 0.004, 5, 14, Math.PI), gloss('#24160f'), {
				at: [-0.135, 0.236, 0.02],
				rot: [0, Math.PI / 2, 0]
			}),
			piece(box(0.064, 0.008, 0.02, 0.003), metal(BRASS), { at: [-0.135, 0.228, 0.02] }),
			...arm(
				[0.092, 0.415, 0],
				[0.11, 0.335, 0.03],
				[0.05, 0.33, 0.078],
				0.025,
				gloss(MUSTARD),
				gloss(SKIN)
			),
			...head(HY, HR, SKIN),
			cap(HY, HR, gloss('#a8a29a'), 0.5, 0.45, 1.04),
			...[-1, 1].map((s) =>
				piece(sphere(0.022, 10, 8), gloss('#a8a29a'), {
					at: [s * 0.06, HY - 0.022, 0.012],
					scale: [0.55, 1.3, 1]
				})
			),
			// spectacles
			...[-1, 1].map((s) =>
				piece(new TorusGeometry(0.019, 0.0028, 5, 18), metal(BRASS), {
					at: [s * 0.022, HY + 0.002, HR * 0.95]
				})
			),
			piece(box(0.008, 0.003, 0.003, 0.001), metal(BRASS), { at: [0, HY + 0.008, HR * 0.99] }),
			// the top hat: the tallest point on the board
			piece(new CylinderGeometry(0.092, 0.092, 0.007, 36), gloss(BLACK), {
				at: [0, hat, 0],
				rot: [-0.08, 0, 0]
			}),
			piece(
				lathe(
					[
						[0, 0],
						[0.056, 0],
						[0.054, 0.06],
						[0.06, 0.125],
						[0.058, 0.13],
						[0, 0.13]
					],
					32
				),
				gloss(BLACK),
				{ at: [0, hat, 0], rot: [-0.08, 0, 0] }
			),
			piece(new CylinderGeometry(0.056, 0.0565, 0.02, 32, 1, true), gloss('#5a3a18'), {
				at: [0, hat + 0.014, 0.001],
				rot: [-0.08, 0, 0]
			})
		],
		{
			skin: SKIN,
			cheek: '#d9705a',
			rosy: 0.6,
			brow: '#8a847c',
			slant: -0.5,
			mouth: 'smile',
			lips: '#8a3a32'
		}
	);
};

/** Mrs Bramble: short and round, green dress, big apron, rolled sleeves, a puffy mob cap, a rolling pin held across. */
const bramble = (): Group => {
	const GREEN = '#367c3c';
	const D = 0.95;
	const skirt: Profile = [
		[0, BASE_H],
		[0.115, BASE_H],
		[0.126, 0.06],
		[0.136, 0.12],
		[0.128, 0.2],
		[0.11, 0.26],
		[0.09, 0.292],
		[0, 0.292]
	];
	const bodice: Profile = [
		[0, 0.286],
		[0.092, 0.286],
		[0.09, 0.31],
		[0.08, 0.342],
		[0.052, 0.366],
		[0, 0.366]
	];
	const HY = 0.428;
	const HR = 0.076;
	const HS: V3 = [1.06, 1, 0.98];
	const pin = 0.27;
	return figure(
		GREEN,
		[
			turned(skirt, gloss(GREEN), D),
			panel(skirt, [0.05, 0.12, 0.2, 0.26, 0.29], 0.95, gloss(WHITE), D),
			band(skirt, 0.287, 0.008, gloss(WHITE), D, 0.002),
			turned(bodice, gloss(GREEN), D),
			panel(bodice, [0.29, 0.315, 0.34], 0.55, gloss(WHITE), D),
			// rolled sleeves, bare forearms, both hands on the rolling pin
			...[-1, 1].flatMap((s) => [
				...arm(
					[s * 0.1, 0.345, 0],
					[s * 0.125, 0.28, 0.05],
					[s * 0.078, pin, 0.12],
					0.03,
					gloss(GREEN),
					gloss(SKIN),
					gloss(SKIN)
				),
				piece(new TorusGeometry(0.03, 0.009, 6, 16), gloss(WHITE), {
					at: [s * 0.113, 0.31, 0.025],
					rot: [Math.PI / 2 - 0.4, s * 0.3, 0]
				})
			]),
			piece(limb([-0.11, pin, 0.125], [0.11, pin, 0.125], 0.019, 0.019, 16), WOOD),
			...[-1, 1].flatMap((s) => [
				piece(limb([s * 0.11, pin, 0.125], [s * 0.165, pin, 0.125], 0.008, 0.008, 10), WOOD),
				dot([s * 0.168, pin, 0.125], 0.011, WOOD)
			]),
			...head(HY, HR, SKIN, HS),
			cap(HY, HR, gloss('#6a5040'), 0.3, 0.5, 1.04, HS),
			// the mob cap: puffed well over the head, with a frill
			cap(HY, HR, matte(WHITE), 0.28, 0.5, 1.28, HS, 0.012),
			piece(new TorusGeometry(0.088, 0.013, 8, 32), matte(WHITE), {
				at: [0, HY + 0.026, -0.006],
				rot: [Math.PI / 2 - 0.28, 0, 0]
			}),
			piece(box(0.05, 0.016, 0.01, 0.004), gloss(GREEN), {
				at: [0, HY + 0.05, 0.088],
				rot: [-0.3, 0, 0]
			})
		],
		{
			skin: SKIN,
			cheek: '#e0503f',
			rosy: 1,
			brow: '#6a5040',
			slant: -0.4,
			mouth: 'grin',
			lips: '#b83a32'
		},
		0.145
	);
};

const BUILDS: Record<string, () => Group> = { ashby, wren, pell, hartley, finch, bramble };

/** The six suspects as turned figures (same names, roles and colours as round 3's dolls). */
export const FIGURES: Suspect[] = SUSPECTS.map((s) => ({ ...s, build: BUILDS[s.id] }));

/** `?bisque` in the URL: round 3's realistic bisque dolls, for comparison. */
export const bisque = typeof location !== 'undefined' && location.search.includes('bisque');

/** The cast in use, and the scale it stands at on the board (a cell is 1 wide). */
export const ROSTER: Suspect[] = bisque ? SUSPECTS : FIGURES;
export const ROSTER_SCALE = bisque ? 1.3 : 1.7;

/** Frees a figure's merged geometries and materials (the shared brush and beech textures stay). */
export const disposeFigure = (g: Group): void =>
	g.traverse((o) => {
		if (!(o instanceof Mesh)) return;
		(o.geometry as BufferGeometry).dispose();
		disposeMaterial(o.material as Material);
	});
