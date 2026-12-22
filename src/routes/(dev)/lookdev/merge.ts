/**
 * SPIKE-002 (throwaway): merges the static meshes of a subtree into one mesh per material, so a
 * room full of small pieces costs a few dozen draw calls instead of a thousand (Firefox and
 * integrated GPUs pay a lot per draw call). Animated or special subtrees are skipped.
 */
import {
	BufferAttribute,
	type BufferGeometry,
	Color,
	DataTexture,
	type Material,
	Mesh,
	type Object3D,
	SRGBColorSpace,
	Texture,
	Vector2
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/** Clones a mesh's geometry into the root's space with exactly position, normal and uv, non-indexed. */
const prepared = (m: Mesh, rootInverse: Object3D['matrixWorld']): BufferGeometry => {
	let g = m.geometry.clone();
	g.applyMatrix4(m.matrixWorld.clone().premultiply(rootInverse));
	if (g.index) g = g.toNonIndexed();
	for (const name of Object.keys(g.attributes))
		if (!['position', 'normal', 'uv'].includes(name)) g.deleteAttribute(name);
	if (!g.attributes.normal) g.computeVertexNormals();
	if (!g.attributes.uv)
		g.setAttribute('uv', new BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
	g.clearGroups();
	return g;
};

type Standard = Material & {
	isMeshStandardMaterial?: boolean;
	vertexColors: boolean;
	color: Color;
};

/**
 * A material's look without its base colour: materials that differ only in colour can share one
 * merged mesh, with the colour moved into the vertices. Materials with custom shaders or their own
 * vertex colours keep their identity, and so do ambient-animation anchors (`userData.ambient`).
 */
const lookOf = (m: Standard): string => {
	if (
		!m.isMeshStandardMaterial ||
		m.vertexColors ||
		Object.hasOwn(m, 'onBeforeCompile') ||
		m.userData.ambient !== undefined
	)
		return m.uuid;
	const parts = [m.type];
	for (const [k, v] of Object.entries(m)) {
		if (['uuid', 'name', 'id', 'version', 'color', 'userData', '_listeners'].includes(k)) continue;
		if (v instanceof Color) parts.push(`${k}:${v.getHexString()}`);
		else if (v instanceof Texture) parts.push(`${k}:${v.uuid}`);
		else if (v instanceof Vector2) parts.push(`${k}:${v.x},${v.y}`);
		else if (v === null || ['number', 'string', 'boolean'].includes(typeof v))
			parts.push(`${k}:${v}`);
		else if (v && Object.getPrototypeOf(v) === Object.prototype)
			parts.push(`${k}:${JSON.stringify(v)}`);
	}
	return parts.join('|');
};

/**
 * Copies a material's ambient-animation anchor onto the (merged) mesh that draws it: the
 * material's `name` becomes the mesh's and `userData.ambient` ('blink', 'stars', ...) is copied.
 * Ambient animations find their meshes by `mesh.userData.ambient`, in every theme.
 */
export const tagAmbient = (mesh: Mesh, material: Material): Mesh => {
	const a: unknown = material.userData.ambient;
	if (a === undefined) return mesh;
	mesh.name = material.name;
	mesh.userData.ambient = a;
	return mesh;
};

/** Adds the material's base colour as a vertex colour (linear, like three's colours). */
const withColor = (g: BufferGeometry, c: Color): BufferGeometry => {
	const n = g.attributes.position.count;
	const rgb = new Float32Array(n * 3);
	for (let i = 0; i < n; i++) rgb.set([c.r, c.g, c.b], i * 3);
	g.setAttribute('color', new BufferAttribute(rgb, 3));
	return g;
};

/**
 * Merges every plain mesh under `root` (single material, not instanced, not inside `skip`) by
 * material look (colour baked into the vertices) and shadow flags. Returns the draw calls saved.
 */
export const mergeStatic = (root: Object3D, skip: Object3D[], byLook = true): number => {
	root.updateMatrixWorld(true);
	const rootInverse = root.matrixWorld.clone().invert();
	const buckets = new Map<string, { material: Standard; cast: boolean; meshes: Mesh[] }>();
	const visit = (o: Object3D): void => {
		if (skip.includes(o)) return;
		const m = o as Mesh & { isInstancedMesh?: boolean };
		if (m.isMesh && !m.isInstancedMesh && !Array.isArray(m.material) && m.visible) {
			const mat = m.material as Standard;
			const key = `${byLook ? lookOf(mat) : mat.uuid}|${m.castShadow}|${m.receiveShadow}`;
			const b = buckets.get(key) ?? { material: mat, cast: m.castShadow, meshes: [] };
			b.meshes.push(m);
			buckets.set(key, b);
		}
		for (const c of o.children) visit(c);
	};
	visit(root);
	let saved = 0;
	for (const { material, cast, meshes } of buckets.values()) {
		if (meshes.length < 2) {
			tagAmbient(meshes[0], material);
			continue;
		}
		const byColor = byLook && lookOf(material) !== material.uuid;
		const merged = mergeGeometries(
			meshes.map((m) => {
				const g = prepared(m, rootInverse);
				return byColor ? withColor(g, (m.material as Standard).color) : g;
			}),
			false
		);
		if (!merged) continue;
		let shared: Material = material;
		if (byColor) {
			const c = material.clone();
			c.color.set(0xffffff);
			c.vertexColors = true;
			shared = c;
		}
		const mesh = new Mesh(merged, shared);
		mesh.castShadow = cast;
		mesh.receiveShadow = meshes[0].receiveShadow;
		tagAmbient(mesh, material);
		for (const m of meshes) {
			// keep what hangs under a merged mesh (ambient anchors, lights, unmerged meshes) in place
			for (const c of [...m.children]) root.attach(c);
			m.removeFromParent();
		}
		root.add(mesh);
		saved += meshes.length - 1;
	}
	return saved;
};

const white = new DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
white.colorSpace = SRGBColorSpace;
white.needsUpdate = true;

/**
 * Gives every untextured standard/physical material a shared 1×1 white map, so textured and
 * untextured materials share shader programs (fewer programs to compile at startup; a white map
 * changes nothing visually).
 */
export const unifyMaterials = (root: Object3D): number => {
	let n = 0;
	root.traverse((o) => {
		const m = (o as Mesh).material as
			| (Material & { isMeshStandardMaterial?: boolean; map?: Texture | null })
			| (Material & { isMeshStandardMaterial?: boolean; map?: Texture | null })[]
			| undefined;
		for (const mat of [m ?? []].flat()) {
			if (!mat.isMeshStandardMaterial || mat.map) continue;
			mat.map = white;
			mat.needsUpdate = true;
			n++;
		}
	});
	return n;
};
