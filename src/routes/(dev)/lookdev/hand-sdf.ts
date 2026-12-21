/**
 * SPIKE-002 (throwaway): signed-distance helpers for the procedural hand. A few primitives, a
 * smooth union and a surface-nets polygonizer that turns an SDF into one smooth, watertight mesh
 * (vertices projected onto the surface, normals from the SDF gradient), so the hand has blended
 * joints instead of a string of capsules.
 */

/** A signed distance field: negative inside, positive outside. */
export type Sdf = (x: number, y: number, z: number) => number;

/** Length of a 2D vector (Math.hypot is several times slower in the hot loops). */
export const len2 = (x: number, y: number): number => Math.sqrt(x * x + y * y);

/** Length of a 3D vector. */
export const len3 = (x: number, y: number, z: number): number => Math.sqrt(x * x + y * y + z * z);

/** Polynomial smooth minimum: unions two distances with a fillet of size `k`. */
export const smin = (a: number, b: number, k: number): number => {
	const h = Math.max(k - Math.abs(a - b), 0) / k;
	return Math.min(a, b) - h * h * k * 0.25;
};

/** Approximate distance to an ellipsoid with semi-axes (rx, ry, rz) centred on the origin. */
export const ellipsoid = (x: number, y: number, z: number, rx: number, ry: number, rz: number) => {
	const k0 = len3(x / rx, y / ry, z / rz);
	const k1 = len3(x / (rx * rx), y / (ry * ry), z / (rz * rz));
	return k1 === 0 ? -Math.min(rx, ry, rz) : (k0 * (k0 - 1)) / k1;
};

/** Distance to a capsule from a to b with radius r. */
export const capsule = (
	x: number,
	y: number,
	z: number,
	a: readonly number[],
	b: readonly number[],
	r: number
): number => {
	const px = x - a[0],
		py = y - a[1],
		pz = z - a[2];
	const bx = b[0] - a[0],
		by = b[1] - a[1],
		bz = b[2] - a[2];
	const h = Math.min(1, Math.max(0, (px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz)));
	return len3(px - bx * h, py - by * h, pz - bz * h) - r;
};

/** Distance to an axis-aligned rounded box (half sizes h, corner radius r) centred on the origin. */
export const roundBox = (x: number, y: number, z: number, h: readonly number[], r: number) => {
	const qx = Math.abs(x) - h[0],
		qy = Math.abs(y) - h[1],
		qz = Math.abs(z) - h[2];
	const outside = len3(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0));
	return outside + Math.min(Math.max(qx, qy, qz), 0) - r;
};

/** The SDF gradient from four tetrahedral samples (exact scale for e = 0.25). */
export const gradient = (f: Sdf, x: number, y: number, z: number, e = 0.25): number[] => {
	const a = f(x + e, y - e, z - e),
		b = f(x - e, y - e, z + e),
		c = f(x - e, y + e, z - e),
		d = f(x + e, y + e, z + e);
	return [a - b - c + d, -a - b + c + d, -a + b - c + d];
};

/** Newton steps that move a point onto the zero set of `f`. */
export const project = (f: Sdf, p: number[], steps = 3): number[] => {
	let [x, y, z] = p;
	for (let i = 0; i < steps; i++) {
		const d = f(x, y, z);
		const g = gradient(f, x, y, z);
		const gg = g[0] * g[0] + g[1] * g[1] + g[2] * g[2] || 1;
		x -= (d * g[0]) / gg;
		y -= (d * g[1]) / gg;
		z -= (d * g[2]) / gg;
	}
	return [x, y, z];
};

/** A polygonized surface: positions, unit normals and triangle indices. */
export type Surface = { positions: number[]; normals: number[]; indices: number[] };

/**
 * Surface nets: one vertex per grid cell the surface crosses (at the mean of its edge crossings,
 * then projected onto the surface), one quad per crossed grid edge, split along the shorter diagonal.
 */
export const surfaceNets = (
	f: Sdf,
	min: readonly number[],
	max: readonly number[],
	cell: number
): Surface => {
	const n = [0, 1, 2].map((a) => Math.ceil((max[a] - min[a]) / cell) + 1);
	const [nx, ny, nz] = n;
	const at = (i: number, j: number, k: number): number => i + nx * (j + ny * k);
	// narrow band: sample a coarse lattice (every third point) first and only evaluate the fine
	// samples near the surface; far ones copy the nearest coarse value (its sign is right)
	const C = 3;
	const m = n.map((v) => Math.ceil((v - 1) / C) + 1);
	const coarse = new Float32Array(m[0] * m[1] * m[2]);
	for (let k = 0; k < m[2]; k++)
		for (let j = 0; j < m[1]; j++)
			for (let i = 0; i < m[0]; i++)
				coarse[i + m[0] * (j + m[1] * k)] = f(
					min[0] + i * C * cell,
					min[1] + j * C * cell,
					min[2] + k * C * cell
				);
	const vals = new Float32Array(nx * ny * nz);
	const far = cell * 2.3;
	for (let k = 0; k < nz; k++)
		for (let j = 0; j < ny; j++)
			for (let i = 0; i < nx; i++) {
				const cv =
					coarse[Math.round(i / C) + m[0] * (Math.round(j / C) + m[1] * Math.round(k / C))];
				vals[at(i, j, k)] =
					Math.abs(cv) > far ? cv : f(min[0] + i * cell, min[1] + j * cell, min[2] + k * cell);
			}

	const cx = nx - 1,
		cy = ny - 1;
	const cellAt = (i: number, j: number, k: number): number => i + cx * (j + cy * k);
	const vert = new Int32Array(cx * cy * (nz - 1)).fill(-1);
	const positions: number[] = [];
	const normals: number[] = [];
	// the 12 cube edges as corner pairs; corner c has offsets (c&1, c>>1&1, c>>2&1)
	const edges = [
		[0, 1],
		[2, 3],
		[4, 5],
		[6, 7],
		[0, 2],
		[1, 3],
		[4, 6],
		[5, 7],
		[0, 4],
		[1, 5],
		[2, 6],
		[3, 7]
	];
	const corner = new Float32Array(8);
	for (let k = 0; k < nz - 1; k++)
		for (let j = 0; j < cy; j++)
			for (let i = 0; i < cx; i++) {
				let mask = 0;
				for (let c = 0; c < 8; c++) {
					corner[c] = vals[at(i + (c & 1), j + ((c >> 1) & 1), k + ((c >> 2) & 1))];
					if (corner[c] < 0) mask |= 1 << c;
				}
				if (mask === 0 || mask === 255) continue;
				let sx = 0,
					sy = 0,
					sz = 0,
					cnt = 0;
				for (const [a, b] of edges) {
					const va = corner[a],
						vb = corner[b];
					if (va < 0 === vb < 0) continue;
					const t = va / (va - vb);
					sx += (a & 1) + ((b & 1) - (a & 1)) * t;
					sy += ((a >> 1) & 1) + (((b >> 1) & 1) - ((a >> 1) & 1)) * t;
					sz += ((a >> 2) & 1) + (((b >> 2) & 1) - ((a >> 2) & 1)) * t;
					cnt++;
				}
				const p = project(
					f,
					[
						min[0] + (i + sx / cnt) * cell,
						min[1] + (j + sy / cnt) * cell,
						min[2] + (k + sz / cnt) * cell
					],
					1
				);
				const g = gradient(f, p[0], p[1], p[2]);
				const gl = len3(g[0], g[1], g[2]) || 1;
				vert[cellAt(i, j, k)] = positions.length / 3;
				positions.push(p[0], p[1], p[2]);
				normals.push(g[0] / gl, g[1] / gl, g[2] / gl);
			}

	const indices: number[] = [];
	const dist2 = (a: number, b: number): number =>
		(positions[a * 3] - positions[b * 3]) ** 2 +
		(positions[a * 3 + 1] - positions[b * 3 + 1]) ** 2 +
		(positions[a * 3 + 2] - positions[b * 3 + 2]) ** 2;
	/** Emits a quad (counter-clockwise seen from where its normal points), split on the short diagonal. */
	const quad = (a: number, b: number, c: number, d: number, flip: boolean): void => {
		if (a < 0 || b < 0 || c < 0 || d < 0) return;
		const [p, q, r, s] = flip ? [a, d, c, b] : [a, b, c, d];
		if (dist2(p, r) <= dist2(q, s)) indices.push(p, q, r, p, r, s);
		else indices.push(p, q, s, q, r, s);
	};
	for (let k = 1; k < nz - 1; k++)
		for (let j = 1; j < ny - 1; j++)
			for (let i = 1; i < nx - 1; i++) {
				const v0 = vals[at(i, j, k)];
				const in0 = v0 < 0;
				// +x edge: cells around it in the (y, z) plane
				if (i < nx - 1 && in0 !== vals[at(i + 1, j, k)] < 0 && i < cx)
					quad(
						vert[cellAt(i, j - 1, k - 1)],
						vert[cellAt(i, j, k - 1)],
						vert[cellAt(i, j, k)],
						vert[cellAt(i, j - 1, k)],
						!in0
					);
				// +y edge: cells in the (z, x) plane
				if (in0 !== vals[at(i, j + 1, k)] < 0 && j < cy)
					quad(
						vert[cellAt(i - 1, j, k - 1)],
						vert[cellAt(i - 1, j, k)],
						vert[cellAt(i, j, k)],
						vert[cellAt(i, j, k - 1)],
						!in0
					);
				// +z edge: cells in the (x, y) plane
				if (in0 !== vals[at(i, j, k + 1)] < 0 && k < nz - 1)
					quad(
						vert[cellAt(i - 1, j - 1, k)],
						vert[cellAt(i, j - 1, k)],
						vert[cellAt(i, j, k)],
						vert[cellAt(i - 1, j, k)],
						!in0
					);
			}
	return { positions, normals, indices };
};
