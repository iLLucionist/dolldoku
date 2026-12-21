/**
 * SPIKE-002 (throwaway): merges the static meshes of a subtree into one mesh per material, so a
 * room full of small pieces costs a few dozen draw calls instead of a thousand (Firefox and
 * integrated GPUs pay a lot per draw call). Animated or special subtrees are skipped.
 */
import {
	BufferAttribute,
	type BufferGeometry,
	DataTexture,
	type Material,
	Mesh,
	type Object3D,
	SRGBColorSpace,
	type Texture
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

/**
 * Merges every plain mesh under `root` (single material, not instanced, not inside `skip`) by
 * material and shadow flags. Returns the draw calls saved.
 */
export const mergeStatic = (root: Object3D, skip: Object3D[]): number => {
	root.updateMatrixWorld(true);
	const rootInverse = root.matrixWorld.clone().invert();
	const buckets = new Map<string, { material: Material; cast: boolean; meshes: Mesh[] }>();
	const visit = (o: Object3D): void => {
		if (skip.includes(o)) return;
		const m = o as Mesh & { isInstancedMesh?: boolean };
		if (m.isMesh && !m.isInstancedMesh && !Array.isArray(m.material) && m.visible) {
			const key = `${m.material.uuid}|${m.castShadow}|${m.receiveShadow}`;
			const b = buckets.get(key) ?? { material: m.material, cast: m.castShadow, meshes: [] };
			b.meshes.push(m);
			buckets.set(key, b);
		}
		for (const c of o.children) visit(c);
	};
	visit(root);
	let saved = 0;
	for (const { material, cast, meshes } of buckets.values()) {
		if (meshes.length < 2) continue;
		const merged = mergeGeometries(
			meshes.map((m) => prepared(m, rootInverse)),
			false
		);
		if (!merged) continue;
		const mesh = new Mesh(merged, material);
		mesh.castShadow = cast;
		mesh.receiveShadow = meshes[0].receiveShadow;
		for (const m of meshes) m.removeFromParent();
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
