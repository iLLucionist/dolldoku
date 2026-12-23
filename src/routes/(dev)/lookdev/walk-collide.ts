/**
 * SPIKE-003 (throwaway): collision for the first-person walk, as plain 2D geometry on the floor
 * plan. A walker is a circle; walls are segments (the house's fixed layout: every theme keeps the
 * same walls and door gaps), furniture is axis-aligned boxes (its footprint, or whole blocked cells
 * of the 5 × 5 board), other dolls are circles. Moving pushes the circle out of everything it
 * overlaps, a few times, so it slides along walls instead of sticking.
 */
import type { Box3 } from 'three';

type V2 = [number, number];
export type Seg = { a: V2; b: V2 };
export type Rect = { x0: number; z0: number; x1: number; z1: number };
export type Circle = { x: number; z: number; r: number };

/** The house's walls as floor segments (house.ts `buildHouse`; door gaps are where no segment is). */
export const WALLS: Seg[] = [
	// outer walls
	{ a: [-2.5, -2.5], b: [2.5, -2.5] },
	{ a: [-2.5, -2.5], b: [-2.5, 2.5] },
	{ a: [-2.5, 2.5], b: [2.5, 2.5] },
	{ a: [2.5, -2.5], b: [2.5, 2.5] },
	// x = 0.5 (library | bedroom), door at z -0.3..0.3
	{ a: [0.5, -2.5], b: [0.5, -0.3] },
	{ a: [0.5, 0.3], b: [0.5, 0.5] },
	// z = 0.5: doors at x -1.3..-0.7 (library | kitchen), -0.3..0.3 (library | parlour), 0.7..1.3 (bedroom | parlour)
	{ a: [-2.5, 0.5], b: [-1.3, 0.5] },
	{ a: [-0.7, 0.5], b: [-0.3, 0.5] },
	{ a: [0.3, 0.5], b: [0.7, 0.5] },
	{ a: [1.3, 0.5], b: [2.5, 0.5] },
	// x = -0.5 (kitchen | parlour), door at z 0.7..1.3
	{ a: [-0.5, 0.5], b: [-0.5, 0.7] },
	{ a: [-0.5, 1.3], b: [-0.5, 2.5] }
];

/** Half a wall's thickness. */
const WALL_HALF = 0.035;

/** A box's floor footprint, shrunk a little (rotated pieces have loose axis-aligned boxes). */
export const footprint = (b: Box3, shrink = 0.02): Rect => ({
	x0: b.min.x + shrink,
	z0: b.min.z + shrink,
	x1: b.max.x - shrink,
	z1: b.max.z - shrink
});

/** Pieces lower than this are stepped over (rugs, papers, spills, a dropped book). */
export const STEP = 0.1;

/**
 * Grid mode: a cell is blocked when a blocking piece covers its centre (the rules' notion: nobody
 * stands on a blocked cell). Returns each blocked cell as a full 1 × 1 rectangle.
 */
export const blockedCells = (rects: Rect[]): Rect[] => {
	const out: Rect[] = [];
	for (let c = 0; c < 5; c++)
		for (let r = 0; r < 5; r++) {
			const x = c - 2,
				z = r - 2;
			if (rects.some((q) => x > q.x0 && x < q.x1 && z > q.z0 && z < q.z1))
				out.push({ x0: c - 2.5, z0: r - 2.5, x1: c - 1.5, z1: r - 1.5 });
		}
	return out;
};

/** Pushes `p` out of a segment (thickened by `half`) if the circle of radius `r` overlaps it. */
const outOfSeg = (p: V2, r: number, s: Seg, half: number): boolean => {
	const [ax, az] = s.a;
	const dx = s.b[0] - ax,
		dz = s.b[1] - az;
	const t = Math.max(0, Math.min(1, ((p[0] - ax) * dx + (p[1] - az) * dz) / (dx * dx + dz * dz)));
	const qx = ax + dx * t,
		qz = az + dz * t;
	return push(p, qx, qz, r + half);
};

/** Pushes `p` out of a rectangle if the circle overlaps it. */
const outOfRect = (p: V2, r: number, q: Rect): boolean => {
	const qx = Math.max(q.x0, Math.min(q.x1, p[0]));
	const qz = Math.max(q.z0, Math.min(q.z1, p[1]));
	if (qx === p[0] && qz === p[1]) {
		// the centre is inside: leave by the nearest side
		const d = [p[0] - q.x0, q.x1 - p[0], p[1] - q.z0, q.z1 - p[1]];
		const i = d.indexOf(Math.min(...d));
		if (i === 0) p[0] = q.x0 - r;
		else if (i === 1) p[0] = q.x1 + r;
		else if (i === 2) p[1] = q.z0 - r;
		else p[1] = q.z1 + r;
		return true;
	}
	return push(p, qx, qz, r);
};

/** Moves `p` to distance `min` from (qx, qz) if it is closer. */
const push = (p: V2, qx: number, qz: number, min: number): boolean => {
	const dx = p[0] - qx,
		dz = p[1] - qz;
	const d = Math.hypot(dx, dz);
	if (d >= min) return false;
	const k = d < 1e-6 ? 0 : (min - d) / d;
	p[0] += dx * k;
	p[1] += dz * k;
	return true;
};

/**
 * Moves a walker of radius `r` from `p` by (dx, dz), sliding along whatever it hits. Big steps are
 * split so a fast walker can't pass through a thin wall.
 */
export const slide = (
	p: V2,
	dx: number,
	dz: number,
	r: number,
	rects: Rect[],
	circles: Circle[] = []
): V2 => {
	const out: V2 = [p[0], p[1]];
	const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / (r * 0.5)));
	for (let s = 0; s < n; s++) {
		out[0] += dx / n;
		out[1] += dz / n;
		for (let it = 0; it < 4; it++) {
			let hit = false;
			for (const w of WALLS) hit = outOfSeg(out, r, w, WALL_HALF) || hit;
			for (const q of rects) hit = outOfRect(out, r, q) || hit;
			for (const c of circles) hit = push(out, c.x, c.z, r + c.r) || hit;
			if (!hit) break;
		}
		// the board edge, whatever else happened
		out[0] = Math.max(-2.5 + r, Math.min(2.5 - r, out[0]));
		out[1] = Math.max(-2.5 + r, Math.min(2.5 - r, out[1]));
	}
	return out;
};
