/**
 * SPIKE-002 (throwaway): the toy-making kit: memoized materials (lacquered wood, fabric with sheen,
 * painted, ceramic, brass, glow) and geometry helpers (rounded and puffy boxes, lathe turnings,
 * rounded slabs, leaves, curtains), plus `mesh` and `group` to assemble pieces.
 */
import {
	BufferGeometry,
	Color,
	DoubleSide,
	ExtrudeGeometry,
	Group,
	LatheGeometry,
	Material,
	Mesh,
	MeshPhysicalMaterial,
	Object3D,
	PlaneGeometry,
	Shape,
	ShapeGeometry,
	Texture,
	Vector2
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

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
export const fabric = (color: string, map?: Texture): Material =>
	mat(`fabric${color}${map?.uuid}`, () =>
		phys({
			color,
			map: map ?? null,
			roughness: 0.92,
			sheen: look.sheen,
			sheenRoughness: 0.55,
			sheenColor: new Color(color).lerp(new Color('#ffffff'), 0.55)
		})
	);

/** Painted wood or plaster: eggshell finish. */
export const painted = (color: string, map?: Texture, rough = 0.62): Material =>
	mat(`paint${color}${map?.uuid}${rough}`, () =>
		phys({ color, map: map ?? null, roughness: rough, clearcoat: 0.15, clearcoatRoughness: 0.5 })
	);

/** Glazed ceramic or porcelain. */
export const ceramic = (color: string): Material =>
	mat(`cer${color}`, () => phys({ color, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.08 }));

/** Brass or gold fittings. */
export const brass = (): Material =>
	mat('brass', () => phys({ color: '#d4a74e', metalness: 1, roughness: 0.32 }));

/** Dark iron (stove, lamp stems). */
export const iron = (): Material =>
	mat('iron', () => phys({ color: '#2c2a2a', metalness: 0.6, roughness: 0.45 }));

/** A glowing surface (lamp shade inside, window, fire); intensity above 1 feeds the bloom. */
export const glow = (
	color: string,
	emissive: string,
	intensity: number,
	side = DoubleSide
): Material =>
	mat(`glow${color}${emissive}${intensity}`, () =>
		phys({ color, emissive, emissiveIntensity: intensity, roughness: 0.8, side, sheen: 0.5 })
	);

/** A flat-ish material for leaves: two-sided, slightly glossy. */
export const leafMat = (color: string): Material =>
	mat(`leaf${color}`, () =>
		phys({ color, roughness: 0.5, clearcoat: 0.4, clearcoatRoughness: 0.3, side: DoubleSide })
	);

/** A rounded box, centered on its origin. */
export const rbox = (w: number, h: number, d: number, r = 0.03): BufferGeometry => {
	const rr = Math.min(r * look.bevel, Math.min(w, h, d) / 2 - 0.001);
	return geo(`rb${w},${h},${d},${rr}`, () => new RoundedBoxGeometry(w, h, d, 4, rr));
};

/** A puffy box (cushion, mattress, pillow): a rounded box whose top and bottom bulge in the middle. */
export const puffy = (w: number, h: number, d: number, r = 0.05, puff = 0.35): BufferGeometry =>
	geo(`pf${w},${h},${d},${r},${puff}`, () => {
		const g = new RoundedBoxGeometry(
			w,
			h,
			d,
			6,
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
export const lathe = (key: string, pts: [number, number][], segs = 32): BufferGeometry =>
	geo(
		`la${key}`,
		() =>
			new LatheGeometry(
				pts.map(([x, y]) => new Vector2(x, y)),
				segs
			)
	);

/** A turned leg: foot, bead, long taper, collar; height `h`, max radius `r`. */
export const turnedLeg = (h: number, r: number): BufferGeometry =>
	lathe(`leg${h},${r}`, [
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
	]);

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
			bevelSegments: 3,
			curveSegments: 12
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
			bevelSegments: 3,
			curveSegments: 16
		});
		g.translate(0, 0, -t / 2 + b);
		return g;
	});

/** A pointed leaf in the xz plane along +x (length `l`), bent down toward its tip. */
export const leaf = (l: number, w: number, bend = 0.25): BufferGeometry =>
	geo(`lf${l},${w},${bend}`, () => {
		const s = new Shape();
		s.moveTo(0, 0);
		s.quadraticCurveTo(l * 0.45, w, l, 0);
		s.quadraticCurveTo(l * 0.45, -w, 0, 0);
		const g = new ShapeGeometry(s, 10);
		g.rotateX(-Math.PI / 2);
		const p = g.attributes.position;
		for (let i = 0; i < p.count; i++) {
			const x = p.getX(i) / l;
			p.setY(i, -bend * l * x * x + Math.abs(p.getZ(i)) * 0.4);
		}
		g.computeVertexNormals();
		return g;
	});

/** A gathered curtain in the xy plane (bottom at y = 0), folds deepening toward the hem. */
export const curtain = (w: number, h: number, folds = 5): BufferGeometry =>
	geo(`cu${w},${h},${folds}`, () => {
		const g = new PlaneGeometry(w, h, folds * 8, 10);
		const p = g.attributes.position;
		for (let i = 0; i < p.count; i++) {
			const u = p.getX(i) / w + 0.5;
			const v = 1 - (p.getY(i) / h + 0.5);
			p.setZ(i, Math.sin(u * folds * Math.PI * 2) * (0.012 + 0.02 * v));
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
