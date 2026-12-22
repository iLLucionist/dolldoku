/**
 * SPIKE-002 round 4 (throwaway): the Christmas lodge's outside: snow lying on the base around the
 * walls, deep drifts against the walls and the base, icicles under the eaves, a snowman with a
 * scarf and top hat, a Victorian lamp post with a warm lantern and a wreath, snowy firs strung with
 * fairy lights, a sled loaded with presents, and footprints trodden through the snow to the house.
 * Seeded (`rng`); origins at the ground under each piece.
 */
import type { Group, Material, Mesh, Object3D } from 'three';
import { limb, type V3 } from './dolls.ts';
import {
	ball,
	block,
	ceramic,
	fabric,
	glow,
	group,
	iron,
	lathe,
	mesh,
	painted,
	plate,
	puffy,
	rod
} from './kit.ts';
import { blob } from './story.ts';
import { rng } from './textures.ts';
import { barkMat, present, sled, snowMat, snowyFir } from './theme-snow-kit.ts';
import { anchor } from './ambient.ts';
import {
	beads,
	bigWreath,
	bow,
	type Bulb,
	breathingLights,
	XCREAM,
	XGREEN,
	XRED
} from './theme-snow-xmas.ts';
import { ring } from './victorian.ts';

const TAU = Math.PI * 2;

/** A ball of radius `r` at `at`. */
const knop = (r: number, m: Material, at: V3, segs = 8): Mesh => mesh(ball(r, segs), m, at);

/** Clear ice, glossy and faintly blue. */
const ice = (): Material => ceramic('#dcecff');

/** Icicles hanging from y = 0 down along x, `len` long (back on z = 0), lengths seeded. */
export const icicles = (len: number, seed: number, step = 0.07): Group => {
	const r = rng(seed);
	const n = Math.floor(len / step);
	return group(
		Array.from({ length: n }, (_, i) => {
			const l = [0.04, 0.07, 0.1, 0.14][Math.floor(r() * r() * 4)];
			return mesh(
				lathe(
					`xicicle${l}`,
					[
						[0, -l],
						[0.006, -l * 0.6],
						[0.013, -0.004],
						[0, 0]
					],
					6
				),
				ice(),
				[-len / 2 + (i + 0.5) * step + (r() - 0.5) * 0.02, 0, 0.012],
				0,
				false
			);
		})
	);
};

/** A bank of snow `len` long along x and about `h` high: overlapping soft mounds (seeded). */
export const bank = (len: number, h: number, seed: number, depth = 0.3): Group => {
	const r = rng(seed);
	const n = Math.max(2, Math.round(len / 0.35));
	return group(
		Array.from({ length: n }, (_, i) =>
			mesh(
				puffy(0.42 + r() * 0.16, h * (0.7 + r() * 0.3), depth * (0.8 + r() * 0.4), 0.05, 0.9),
				snowMat(),
				[-len / 2 + ((i + 0.5) * len) / n, h * 0.35, (r() - 0.5) * depth * 0.2],
				(r() - 0.5) * 0.3
			)
		)
	);
};

/**
 * Snow lying on the base all round the house, swept off the lettered rim band (±2.66 to ±3.05) so the
 * A–E / 1–5 stay readable: a strip against the walls (±2.5) and a lip along the base edge (±3.1).
 */
export const snowRim = (): Group => {
	const s = snowMat();
	/** Four soft slabs `depth` wide and `h` high, centred `at` from the middle on each side. */
	const strip = (len: number, depth: number, h: number, at: number): Mesh[] => [
		...[-1, 1].map((k) => mesh(puffy(len, h, depth, 0.02, 0.6), s, [0, h / 2, k * at], 0, false)),
		...[-1, 1].map((k) => mesh(puffy(depth, h, len, 0.02, 0.6), s, [k * at, h / 2, 0], 0, false))
	];
	return group([...strip(5.3, 0.13, 0.04, 2.6), ...strip(6.22, 0.06, 0.03, 3.07)]);
};

/** A snowman about 0.7 tall: three balls, coal eyes, smile and buttons, a carrot nose, a striped scarf, stick arms and a top hat with a holly band. Front +z. */
export const snowman = (): Group => {
	const snow = snowMat();
	const coal = painted('#161414', undefined, 0.5);
	const bark = barkMat();
	const red = fabric(XRED);
	const hat = painted('#161418', undefined, 0.45);
	const balls: [number, number][] = [
		[0.16, 0.13],
		[0.115, 0.34],
		[0.085, 0.5]
	];
	return group([
		...balls.map(([rr, y], i) => {
			const b = knop(rr, snow, [0, y, 0], 14);
			b.scale.set(1, i === 0 ? 0.88 : 0.94, 1);
			return b;
		}),
		...[-1, 1].map((s) => knop(0.011, coal, [s * 0.03, 0.525, 0.075], 6)),
		...Array.from({ length: 5 }, (_, i) => {
			const a = -0.6 + (i / 4) * 1.2;
			return knop(0.007, coal, [Math.sin(a) * 0.04, 0.47 - Math.cos(a) * 0.012, 0.078], 6);
		}),
		...[0.3, 0.35, 0.4].map((y) => knop(0.012, coal, [0, y, 0.112 - (y - 0.34) ** 2 * 3], 6)),
		mesh(
			lathe('xcarrot', [
				[0, 0],
				[0.016, 0],
				[0, 0.1]
			]),
			painted('#ec7a1a', undefined, 0.5),
			[0, 0.5, 0.075]
		).rotateX(Math.PI / 2),
		ring(0.088, 0.022, red, [0, 0.43, 0], 16),
		...[0, 1, 2, 3].map((i) =>
			block(
				[0.04, 0.045, 0.014],
				fabric(i % 2 ? XGREEN : XRED),
				[0.05, 0.38 - i * 0.045, 0.1],
				0.006
			)
		),
		...[-1, 1].flatMap((s) => [
			mesh(limb([s * 0.1, 0.36, 0], [s * 0.28, 0.46, 0.03], 0.008, 0.005, 5), bark),
			mesh(limb([s * 0.22, 0.43, 0.02], [s * 0.26, 0.5, 0.03], 0.005, 0.003, 4), bark)
		]),
		mesh(rod(0.085, 0.012, 16), hat, [0, 0.57, 0]),
		mesh(rod(0.058, 0.1, 16), hat, [0, 0.575, 0]),
		mesh(rod(0.06, 0.022, 16), red, [0, 0.585, 0]),
		group([bow([0, 0, 0], 0.8, XGREEN)], [0.03, 0.6, 0.055])
	]);
};

/** A Victorian lamp post `h` tall: a stepped iron foot, a slim post with a ladder bar, a lantern of warm glowing panes, a snow-capped roof, a wreath with a red bow on the post. Light at about y = h - 0.16. */
export const lampPost = (h = 1.0): Group => {
	const im = iron();
	const pane = glow('#fff0c8', '#ffb850', 2.6);
	const ly = h - 0.2;
	return group([
		mesh(
			lathe(
				'xlampfoot',
				[
					[0, 0],
					[0.07, 0],
					[0.07, 0.03],
					[0.045, 0.06],
					[0.03, 0.14],
					[0, 0.14]
				],
				12
			),
			im
		),
		mesh(rod(0.018, ly - 0.14, 8), im, [0, 0.14, 0]),
		block([0.16, 0.012, 0.012], im, [0, ly - 0.08, 0], 0.003),
		block([0.09, 0.14, 0.09], pane, [0, ly, 0], 0.006),
		...[-1, 1].flatMap((sx) =>
			[-1, 1].map((sz) => mesh(rod(0.006, 0.15, 4), im, [sx * 0.047, ly - 0.005, sz * 0.047]))
		),
		mesh(
			lathe(
				'xlamproof',
				[
					[0, 0],
					[0.085, 0],
					[0, 0.07]
				],
				4
			),
			im,
			[0, ly + 0.14, 0],
			Math.PI / 4
		),
		mesh(
			lathe(
				'xlampsnow',
				[
					[0, 0],
					[0.07, 0.008],
					[0, 0.06]
				],
				8
			),
			snowMat(),
			[0, ly + 0.165, 0]
		),
		knop(0.016, im, [0, ly + 0.225, 0], 6),
		group([bigWreath(0.06, 31, false)], [0, 0.4, 0.018]),
		// the lantern's flame and its light wavering on the snow (ambient layer)
		anchor('flame', { label: 'Lanterns', width: 0.022, height: 0.055, speed: 0.7, nudge: 0.06 }, [
			0,
			ly + 0.03,
			0
		]),
		anchor(
			'glow',
			{ label: 'Lanterns', radius: 0.38, color: '#ffb050', strength: 0.18, lift: 0.006 },
			[0, 0, 0]
		)
	]);
};

/** A snowy fir `h` tall strung with a spiral of warm fairy-light beads. */
export const litFir = (h: number, seed: number): Group => {
	const n = Math.round(30 * h);
	const r = rng(seed);
	const ph = r() * TAU;
	const pts = Array.from({ length: n }, (_, i): V3 => {
		const s = i / (n - 1);
		const y = 0.12 + s * h * 0.85;
		const rr = h * 0.3 * (1 - s) + 0.02;
		const a = ph + s * 4 * TAU;
		return [Math.cos(a) * rr, y, Math.sin(a) * rr];
	});
	const kinds: Bulb[] = ['warm', 'warm', 'red', 'warm', 'amber'];
	return group([snowyFir(h), ...beads(pts, kinds, 0.014), breathingLights(pts, kinds, 0.05)]);
};

/** The toboggan loaded with presents. */
export const giftSled = (): Group =>
	group([
		sled(),
		group([present(0.16, 0.12, 0.14, XRED, XCREAM)], [0, 0.06, 0.08], 0.2),
		group([present(0.12, 0.16, 0.12, XGREEN, '#e0c060')], [0.01, 0.06, -0.12], -0.3),
		group([present(0.1, 0.08, 0.1, '#e0c060', XRED)], [0.02, 0.18, 0.08], 0.6)
	]);

/** Footprints trodden into the snow along a path of [x, z] points (relative to the origin), alternating left and right. */
export const footprints = (path: [number, number][], seed: number, step = 0.11): Group => {
	const print = painted('#9fb2d2', undefined, 0.95);
	const shapes = [
		plate('xprintA', blob(0.022, seed), 0.003),
		plate('xprintB', blob(0.022, seed + 1), 0.003)
	];
	const out: Object3D[] = [];
	let k = 0;
	for (let i = 0; i < path.length - 1; i++) {
		const [x0, z0] = path[i];
		const [x1, z1] = path[i + 1];
		const L = Math.hypot(x1 - x0, z1 - z0);
		const dx = (x1 - x0) / L;
		const dz = (z1 - z0) / L;
		for (let t = 0; t < L; t += step, k++) {
			const side = k % 2 ? 1 : -1;
			const p = mesh(shapes[k % 2], print, [0, 0, 0], 0, false);
			p.rotation.x = -Math.PI / 2;
			p.scale.set(1, 1.7, 1);
			out.push(
				group(
					[p],
					[x0 + dx * t - dz * side * 0.035, 0.001, z0 + dz * t + dx * side * 0.035],
					Math.atan2(dx, dz)
				)
			);
		}
	}
	return group(out);
};
