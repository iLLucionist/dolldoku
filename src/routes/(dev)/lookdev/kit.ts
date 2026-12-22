/**
 * SPIKE-002 (throwaway): the toy-making kit: memoized materials (lacquered wood, fabric with sheen,
 * painted, ceramic, brass, glow, glass) and geometry helpers (rounded and puffy boxes, lathe
 * turnings, rods, balls, rounded slabs, leaves, curtains), plus `mesh` and `group` to assemble
 * pieces and `merge`, which bakes a static subtree into one mesh per material to keep draw calls low.
 */
import {
	BufferAttribute,
	BufferGeometry,
	CircleGeometry,
	Color,
	DoubleSide,
	FrontSide,
	ExtrudeGeometry,
	Group,
	LatheGeometry,
	Material,
	Matrix4,
	Mesh,
	MeshPhysicalMaterial,
	Object3D,
	PlaneGeometry,
	Shape,
	type Side,
	ShapeGeometry,
	Texture,
	Vector2
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { tagAmbient } from './merge.ts';

type V3 = [number, number, number];

const geos = new Map<string, BufferGeometry>();
const mats = new Map<string, Material>();

/** Memoizes a geometry under a key. */
const geo = <G extends BufferGeometry>(key: string, make: () => G): G =>
	(geos.get(key) as G) ?? (geos.set(key, make()).get(key) as G);

/** Memoizes a material under a key. */
const mat = (key: string, make: () => Material): Material =>
	mats.get(key) ?? mats.set(key, make()).get(key)!;

/** Disposes every memoized geometry and material (call when the route unmounts). */
export const disposeKit = (): void => {
	geos.forEach((g) => g.dispose());
	mats.forEach((m) => m.dispose());
	geos.clear();
	mats.clear();
};

/** Material knobs shared by every piece, set from the panel before the house is (re)built. */
export const look = { sheen: 1, clearcoat: 0.7, bevel: 1 };

const phys = (o: ConstructorParameters<typeof MeshPhysicalMaterial>[0]): MeshPhysicalMaterial =>
	new MeshPhysicalMaterial(o);

/** Lacquered wood: warm, a glossy clearcoat over a satin base; optional grain map. */
export const wood = (color: string, map?: Texture, gloss = 1): Material =>
	mat(`wood${color}${map?.uuid}${gloss}`, () =>
		phys({
			color,
			map: map ?? null,
			roughness: 0.55,
			clearcoat: look.clearcoat * gloss,
			clearcoatRoughness: 0.25
		})
	);

/** Soft fabric: matte with a light sheen at grazing angles, so cushions look plush. */
export const fabric = (color: string, map?: Texture, twoSided = false): Material =>
	mat(`fabric${color}${map?.uuid}${twoSided}`, () =>
		phys({
			color,
			map: map ?? null,
			roughness: 0.92,
			sheen: look.sheen,
			sheenRoughness: 0.55,
			sheenColor: new Color(color).lerp(new Color('#ffffff'), 0.55),
			side: twoSided ? DoubleSide : FrontSide
		})
	);

/** Leather: deep, low sheen, a soft satin highlight. */
export const leather = (color: string, map?: Texture): Material =>
	mat(`leather${color}${map?.uuid}`, () =>
		phys({
			color,
			map: map ?? null,
			roughness: 0.48,
			clearcoat: 0.35,
			clearcoatRoughness: 0.45
		})
	);

/** Painted wood or plaster: eggshell finish. */
export const painted = (color: string, map?: Texture, rough = 0.62): Material =>
	mat(`paint${color}${map?.uuid}${rough}`, () =>
		phys({ color, map: map ?? null, roughness: rough, clearcoat: 0.15, clearcoatRoughness: 0.5 })
	);

/** Glazed ceramic, porcelain or polished marble (with an optional veining map). */
export const ceramic = (color: string, map?: Texture): Material =>
	mat(`cer${color}${map?.uuid}`, () =>
		phys({ color, map: map ?? null, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.08 })
	);

/** Brass or gold fittings. */
export const brass = (): Material =>
	mat('brass', () => phys({ color: '#d4a74e', metalness: 1, roughness: 0.32 }));

/** Gilt: a warmer, slightly rougher gold for frames and mouldings. */
export const gilt = (): Material =>
	mat('gilt', () => phys({ color: '#c9973f', metalness: 1, roughness: 0.42 }));

/** Polished copper (pans, kettles). */
export const copper = (): Material =>
	mat('copper', () => phys({ color: '#c8734a', metalness: 1, roughness: 0.3 }));

/** Dark iron (stove, lamp stems). */
export const iron = (): Material =>
	mat('iron', () => phys({ color: '#2c2a2a', metalness: 0.6, roughness: 0.45 }));

/** A mirror or glazing: dark, glossy and faintly reflective of the environment. */
export const glass = (tint = '#9fb4bc'): Material =>
	mat(`glass${tint}`, () => phys({ color: tint, metalness: 0.9, roughness: 0.08 }));

/** A glowing surface (lamp shade inside, window, fire); intensity above 1 feeds the bloom. */
export const glow = (
	color: string,
	emissive: string,
	intensity: number,
	side: Side = DoubleSide
): Material =>
	mat(`glow${color}${emissive}${intensity}`, () =>
		phys({ color, emissive, emissiveIntensity: intensity, roughness: 0.8, side, sheen: 0.5 })
	);

/** A flat-ish material for leaves: two-sided, slightly glossy. */
export const leafMat = (color: string): Material =>
	mat(`leaf${color}`, () =>
		phys({ color, roughness: 0.5, clearcoat: 0.4, clearcoatRoughness: 0.3, side: DoubleSide })
	);

/** A rounded box, centered on its origin; corner segments scale with the bevel. */
export const rbox = (w: number, h: number, d: number, r = 0.03): BufferGeometry => {
	const rr = Math.max(0.0005, Math.min(r * look.bevel, Math.min(w, h, d) / 2 - 0.001));
	// a one-segment chamfer reads as round at dollhouse scale and costs a ninth of four segments
	const segs = rr < 0.013 ? 1 : rr < 0.045 ? 2 : 3;
	return geo(`rb${w},${h},${d},${rr}`, () => new RoundedBoxGeometry(w, h, d, segs, rr));
};

/** A puffy box (cushion, mattress, pillow): a rounded box whose top and bottom bulge in the middle. */
export const puffy = (w: number, h: number, d: number, r = 0.05, puff = 0.35): BufferGeometry =>
	geo(`pf${w},${h},${d},${r},${puff}`, () => {
		const g = new RoundedBoxGeometry(
			w,
			h,
			d,
			Math.max(w, d) > 0.5 ? 4 : 3,
			Math.min(r * look.bevel, Math.min(w, h, d) / 2 - 0.001)
		);
		const p = g.attributes.position;
		for (let i = 0; i < p.count; i++) {
			const u = (2 * p.getX(i)) / w;
			const v = (2 * p.getZ(i)) / d;
			const k = (1 - u * u) * (1 - v * v);
			p.setY(i, p.getY(i) * (1 + puff * Math.max(0, k)));
		}
		g.computeVertexNormals();
		return g;
	});

/** A turned profile (`[radius, y]` points from bottom to top), spun around y. */
export const lathe = (key: string, pts: [number, number][], segs = 16): BufferGeometry =>
	geo(
		`la${key}/${segs}`,
		() =>
			new LatheGeometry(
				pts.map(([x, y]) => new Vector2(x, y)),
				segs
			)
	);

/** A plain rod (closed cylinder) of radius `r` and length `h`, standing on y = 0. */
export const rod = (r: number, h: number, segs = 8): BufferGeometry =>
	lathe(
		`rod${r},${h}`,
		[
			[0, 0],
			[r, 0],
			[r, h],
			[0, h]
		],
		segs
	);

/** A ball of radius `r` centered on its origin (buttons, finials, fruit). */
export const ball = (r: number, segs = 8): BufferGeometry =>
	geo(`ball${r},${segs}`, () => {
		const n = Math.max(3, Math.round(segs / 2));
		const g = new LatheGeometry(
			Array.from(
				{ length: n + 1 },
				(_, i) => new Vector2(Math.sin((i / n) * Math.PI) * r, -Math.cos((i / n) * Math.PI) * r)
			),
			segs
		);
		return g;
	});

/** A flat disc of radius 1 facing +z with 0..1 UVs (scale the mesh for ovals: dials, portraits, mirrors). */
export const disc = (segs = 20): BufferGeometry =>
	geo(`disc${segs}`, () => new CircleGeometry(1, segs));

/** A turned leg: foot, bead, long taper, collar; height `h`, max radius `r`. */
export const turnedLeg = (h: number, r: number, segs = 10): BufferGeometry =>
	lathe(
		`leg${h},${r}`,
		[
			[0, 0],
			[r * 0.7, 0],
			[r * 0.8, h * 0.04],
			[r * 0.55, h * 0.1],
			[r, h * 0.2],
			[r * 0.6, h * 0.3],
			[r * 0.75, h * 0.62],
			[r * 0.55, h * 0.8],
			[r, h * 0.88],
			[r, h],
			[0, h]
		],
		segs
	);

/** A flat rounded-rectangle slab lying in xz with a soft bevel, top at y = h. */
export const slab = (w: number, d: number, h: number, r: number, bevel = 0.012): BufferGeometry =>
	geo(`sl${w},${d},${h},${r},${bevel}`, () => {
		const s = new Shape();
		const x = -w / 2 + bevel;
		const y = -d / 2 + bevel;
		const W = w - 2 * bevel;
		const D = d - 2 * bevel;
		const rr = Math.max(0.001, Math.min(r, W / 2, D / 2));
		s.moveTo(x + rr, y);
		s.lineTo(x + W - rr, y);
		s.quadraticCurveTo(x + W, y, x + W, y + rr);
		s.lineTo(x + W, y + D - rr);
		s.quadraticCurveTo(x + W, y + D, x + W - rr, y + D);
		s.lineTo(x + rr, y + D);
		s.quadraticCurveTo(x, y + D, x, y + D - rr);
		s.lineTo(x, y + rr);
		s.quadraticCurveTo(x, y, x + rr, y);
		const g = new ExtrudeGeometry(s, {
			depth: Math.max(0.001, h - 2 * bevel),
			bevelEnabled: true,
			bevelThickness: bevel,
			bevelSize: bevel,
			bevelSegments: 2,
			curveSegments: 6
		});
		// UVs of the cap span the slab 0..1
		const uv = g.attributes.uv;
		for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / w + 0.5, uv.getY(i) / d + 0.5);
		g.rotateX(-Math.PI / 2);
		g.translate(0, bevel, 0);
		return g;
	});

/** An arch-topped panel (headboard, chair back) in the xy plane, `t` thick, bottom at y = 0. */
export const arch = (w: number, h: number, t: number): BufferGeometry =>
	geo(`ar${w},${h},${t}`, () => {
		const s = new Shape();
		const rr = w / 2;
		s.moveTo(-w / 2, 0);
		s.lineTo(w / 2, 0);
		s.lineTo(w / 2, h - rr * 0.6);
		s.quadraticCurveTo(w / 2, h, 0, h);
		s.quadraticCurveTo(-w / 2, h, -w / 2, h - rr * 0.6);
		s.closePath();
		const b = Math.min(0.02, t / 3);
		const g = new ExtrudeGeometry(s, {
			depth: t - 2 * b,
			bevelEnabled: true,
			bevelThickness: b,
			bevelSize: b,
			bevelSegments: 2,
			curveSegments: 8
		});
		g.translate(0, 0, -t / 2 + b);
		return g;
	});

/** An extruded outline in the xy plane (pediment, mirror, scroll), `t` thick, centered on z = 0. */
export const plate = (key: string, outline: [number, number][], t: number): BufferGeometry =>
	geo(`pl${key},${t}`, () => {
		const s = new Shape(outline.map(([x, y]) => new Vector2(x, y)));
		const b = Math.min(0.006, t / 3);
		const g = new ExtrudeGeometry(s, {
			depth: Math.max(0.001, t - 2 * b),
			bevelEnabled: true,
			bevelThickness: b,
			bevelSize: b,
			bevelSegments: 1,
			curveSegments: 4
		});
		g.translate(0, 0, -t / 2 + b);
		return g;
	});

/** An ellipse outline (for `plate`): `n` points, radii `rx`, `ry`, centered at (0, cy). */
export const ellipse = (rx: number, ry: number, cy = 0, n = 20): [number, number][] =>
	Array.from({ length: n }, (_, i) => [
		Math.cos((i / n) * Math.PI * 2) * rx,
		cy + Math.sin((i / n) * Math.PI * 2) * ry
	]);

/** A pointed leaf in the xz plane along +x (length `l`), bent down toward its tip. */
export const leaf = (l: number, w: number, bend = 0.25): BufferGeometry =>
	geo(`lf${l},${w},${bend}`, () => {
		const s = new Shape();
		s.moveTo(0, 0);
		s.quadraticCurveTo(l * 0.45, w, l, 0);
		s.quadraticCurveTo(l * 0.45, -w, 0, 0);
		const g = new ShapeGeometry(s, 5);
		g.rotateX(-Math.PI / 2);
		const p = g.attributes.position;
		for (let i = 0; i < p.count; i++) {
			const x = p.getX(i) / l;
			p.setY(i, -bend * l * x * x + Math.abs(p.getZ(i)) * 0.4);
		}
		g.computeVertexNormals();
		return g;
	});

/** A gathered curtain in the xy plane (bottom at y = 0), folds deepening toward the hem; `pinch` gathers the waist toward x = `toward`. */
export const curtain = (w: number, h: number, folds = 5, pinch = 0, toward = 0): BufferGeometry =>
	geo(`cu${w},${h},${folds},${pinch},${toward}`, () => {
		const g = new PlaneGeometry(w, h, folds * 4, 8);
		const p = g.attributes.position;
		for (let i = 0; i < p.count; i++) {
			const x = p.getX(i);
			const u = x / w + 0.5;
			const yN = p.getY(i) / h + 0.5;
			const v = 1 - yN;
			p.setZ(i, Math.sin(u * folds * Math.PI * 2) * (0.012 + 0.02 * v));
			// tie-back: squeeze toward one edge around 40% height, flaring again at the hem
			const squeeze = pinch * Math.exp(-((yN - 0.4) ** 2) / 0.04);
			p.setX(i, x + (toward - x) * squeeze);
		}
		g.translate(0, h / 2, 0);
		g.computeVertexNormals();
		return g;
	});

/** A mesh that casts and receives shadows, placed at `at` with optional y rotation. */
export const mesh = (
	g: BufferGeometry,
	m: Material | Material[],
	at: V3 = [0, 0, 0],
	rotY = 0,
	cast = true
): Mesh => {
	const o = new Mesh(g, m);
	o.position.set(...at);
	o.rotation.y = rotY;
	o.castShadow = cast;
	o.receiveShadow = true;
	return o;
};

/** A group of children at `at`, rotated about y. */
export const group = (children: Object3D[], at: V3 = [0, 0, 0], rotY = 0): Group => {
	const g = new Group();
	g.add(...children);
	g.position.set(...at);
	g.rotation.y = rotY;
	return g;
};

/** A rounded box standing on `at` (its bottom center), the most common building block. */
export const block = (size: V3, m: Material, at: V3 = [0, 0, 0], r = 0.03, rotY = 0): Mesh =>
	mesh(rbox(size[0], size[1], size[2], r), m, [at[0], at[1] + size[1] / 2, at[2]], rotY);

/** A transformed copy of a geometry with exactly position, normal and uv, always indexed. */
const normalized = (g: BufferGeometry, m: Matrix4): BufferGeometry => {
	const out = new BufferGeometry();
	const pos = g.getAttribute('position');
	out.setAttribute('position', pos.clone());
	if (!g.getAttribute('normal')) g.computeVertexNormals();
	out.setAttribute('normal', g.getAttribute('normal').clone());
	const uv = g.getAttribute('uv');
	out.setAttribute('uv', uv ? uv.clone() : new BufferAttribute(new Float32Array(pos.count * 2), 2));
	out.setIndex(g.index ? g.index.clone() : Array.from({ length: pos.count }, (_, i) => i));
	out.applyMatrix4(m);
	// a mirrored transform flips the winding: swap two corners of every triangle back
	if (m.determinant() < 0) {
		const idx = out.index!;
		for (let i = 0; i < idx.count; i += 3) {
			const a = idx.getX(i + 1);
			idx.setX(i + 1, idx.getX(i + 2));
			idx.setX(i + 2, a);
		}
	}
	return out;
};

/**
 * Bakes every mesh under `root` into one mesh per (material, casts-shadow) pair, in `root`'s own
 * frame. Meshes with a material array are kept whole. Returns a new group; `root` is left as is.
 */
export const merge = (root: Object3D): Group => {
	root.updateMatrixWorld(true);
	const inv = new Matrix4().copy(root.matrixWorld).invert();
	const buckets = new Map<string, { m: Material; cast: boolean; parts: BufferGeometry[] }>();
	const out = new Group();
	root.traverse((o) => {
		// an ambient-animation anchor (ambient.ts): keep it as an empty at the same place
		if (o.userData.ambient !== undefined && !(o instanceof Mesh)) {
			const a = new Object3D();
			a.applyMatrix4(new Matrix4().multiplyMatrices(inv, o.matrixWorld));
			a.name = o.name;
			a.userData = { ...o.userData };
			out.add(a);
			return;
		}
		if (!(o instanceof Mesh) || !o.visible) return;
		const rel = new Matrix4().multiplyMatrices(inv, o.matrixWorld);
		if (Array.isArray(o.material)) {
			const keep = new Mesh(o.geometry, o.material);
			keep.applyMatrix4(rel);
			keep.castShadow = o.castShadow;
			keep.receiveShadow = true;
			out.add(keep);
			return;
		}
		const m = o.material as Material;
		const key = `${m.uuid}${o.castShadow}`;
		const b = buckets.get(key) ?? buckets.set(key, { m, cast: o.castShadow, parts: [] }).get(key)!;
		b.parts.push(normalized(o.geometry as BufferGeometry, rel));
	});
	for (const { m, cast, parts } of buckets.values()) {
		const g = parts.length === 1 ? parts[0] : mergeGeometries(parts, false);
		if (parts.length > 1) for (const p of parts) p.dispose();
		const merged = new Mesh(g, m);
		merged.castShadow = cast;
		merged.receiveShadow = true;
		tagAmbient(merged, m);
		out.add(merged);
	}
	return out;
};
