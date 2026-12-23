/**
 * SPIKE-010 (throwaway): the ryokan's garden, round the house on the moss-covered table: red maples
 * (each with a `maple` anchor the falling leaves start from), stone lanterns (kasuga dōrō, lit at
 * night, a flame in the firebox), the koi pond ringed with stones (koi circle in it: `mover`
 * anchors), the shishi-odoshi by its stone basin (the bamboo arm is a stand-in, the ambient layer
 * tips it), stepping stones, a bed of raked gravel with a rock, moss mounds and a low bamboo fence.
 * Origins on the table; sizes in world units (the house is 5 × 5).
 */
import type { Group, Object3D } from 'three';
import { anchor } from './ambient.ts';
import {
	ball,
	ellipse,
	glow,
	group,
	lathe,
	mesh,
	painted,
	plate,
	rbox,
	slab,
	block
} from './kit.ts';
import { rng, tiled } from './textures.ts';
import { cedar, darkWood, MAPLE, pole, standIn, stone } from './theme-ryokan-kit.ts';
import { gravel } from './theme-ryokan-tex.ts';

type V3 = [number, number, number];
const pi = Math.PI;
const TAU = pi * 2;

/**
 * A Japanese maple `h` tall: a dark, slightly crooked trunk forking into branches, and a wide,
 * layered crown of red-to-amber leaf clouds. Carries a `maple` anchor for the falling leaves.
 */
export const mapleTree = (h: number, seed: number): Group => {
	const r = rng(seed);
	const bark = painted('#3a2a22', undefined, 0.85);
	const parts: Object3D[] = [];
	const trunkTop: V3 = [(r() - 0.5) * 0.1, h * 0.45, (r() - 0.5) * 0.1];
	parts.push(pole(0.045 * h, [0, 0, 0], trunkTop, bark, 8));
	const tips: V3[] = [];
	for (let i = 0; i < 4; i++) {
		const a = (i / 4) * TAU + r() * 0.8;
		const tip: V3 = [Math.cos(a) * h * 0.32, h * (0.62 + r() * 0.15), Math.sin(a) * h * 0.32];
		parts.push(pole(0.022 * h, trunkTop, tip, bark, 6));
		tips.push(tip);
	}
	tips.push([0, h * 0.8, 0]);
	const mats = MAPLE.map((c) => painted(c, undefined, 0.7));
	for (const t of tips)
		for (let k = 0; k < 4; k++) {
			const s = h * (0.14 + r() * 0.08);
			const c = mesh(ball(s, 10), mats[Math.floor(r() * mats.length)], [
				t[0] + (r() - 0.5) * h * 0.22,
				t[1] + (r() - 0.3) * h * 0.1,
				t[2] + (r() - 0.5) * h * 0.22
			]);
			c.scale.set(1.25, 0.55, 1.15);
			c.rotation.y = r() * TAU;
			parts.push(c);
		}
	parts.push(
		anchor('maple', { label: 'Falling maple leaves', r: h * 0.42, h: h * 0.7 }, [0, 0, 0])
	);
	return group(parts);
};

/** A kasuga stone lantern `h` tall: base, shaft, platform, a firebox lit from within, a curled roof, a jewel. */
export const stoneLantern = (h: number, lit = true): Group => {
	const s = stone('#9a968c');
	const box = h * 0.18;
	return group([
		mesh(
			lathe(
				`rk-toro-base${h}`,
				[
					[0, 0],
					[h * 0.2, 0],
					[h * 0.2, h * 0.06],
					[h * 0.08, h * 0.1],
					[h * 0.06, h * 0.45],
					[h * 0.16, h * 0.48],
					[h * 0.18, h * 0.53],
					[0, h * 0.53]
				],
				6
			),
			s
		),
		block([box, box * 0.9, box], s, [0, h * 0.53, 0], 0.006),
		mesh(
			rbox(box * 0.55, box * 0.5, box + 0.004, 0.002),
			lit ? glow('#f6d8a0', '#ffb050', 1.6) : painted('#2a2622'),
			[0, h * 0.53 + box * 0.45, 0]
		),
		mesh(
			rbox(box + 0.004, box * 0.5, box * 0.55, 0.002),
			lit ? glow('#f6d8a0', '#ffb050', 1.6) : painted('#2a2622'),
			[0, h * 0.53 + box * 0.45, 0]
		),
		mesh(
			lathe(
				`rk-toro-kasa${h}`,
				[
					[0, 0],
					[h * 0.24, 0],
					[h * 0.26, h * 0.03],
					[h * 0.14, h * 0.09],
					[h * 0.04, h * 0.13],
					[0, h * 0.13]
				],
				6
			),
			s,
			[0, h * 0.53 + box * 0.9, 0]
		),
		mesh(ball(h * 0.045, 8), s, [0, h * 0.53 + box * 0.9 + h * 0.16, 0]),
		...(lit
			? [
					anchor(
						'flame',
						{
							label: 'Stone lanterns',
							width: 0.014,
							height: 0.03,
							speed: 0.6,
							nudge: 0.05,
							opacity: 0.8
						},
						[0, h * 0.53 + box * 0.3, 0]
					),
					anchor(
						'glow',
						{
							label: 'Stone lanterns',
							radius: 0.5,
							color: '#ffb35a',
							strength: 0.3,
							mode: 'flicker',
							speed: 0.5,
							day: 0
						},
						[0, 0.01, 0]
					)
				]
			: [])
	]);
};

/**
 * The koi pond: dark water `rx` × `rz` ringed by stones, a flat stone to kneel on, and `koi`
 * fish circling (mover anchors, each on its own loop and pace).
 */
export const koiPond = (rx: number, rz: number, koi: number, seed: number): Group => {
	const r = rng(seed);
	const water = mesh(
		plate(`rk-pond${rx},${rz}`, ellipse(rx, rz, 0, 32), 0.004),
		painted('#1e3a36', undefined, 0.05),
		[0, 0.004, 0],
		0,
		false
	);
	water.rotation.x = -pi / 2;
	const stones: Object3D[] = [];
	const n = 26;
	for (let i = 0; i < n; i++) {
		const a = (i / n) * TAU;
		const sz = 0.07 + r() * 0.07;
		const st = mesh(ball(sz, 9), stone(['#7a766c', '#8e8a7e', '#66625a'][i % 3]), [
			Math.cos(a) * (rx + 0.04),
			sz * 0.3,
			Math.sin(a) * (rz + 0.04)
		]);
		st.scale.set(1.3, 0.55, 1.1);
		st.rotation.y = r() * TAU;
		stones.push(st);
	}
	const movers = Array.from({ length: koi }, (_, k) => {
		const loop = Array.from({ length: 7 }, (_, i): V3 => {
			const a = (i / 7) * TAU + k * 1.3;
			const kk = 0.55 + r() * 0.3 - k * 0.08;
			return [Math.cos(a) * rx * kk, 0, Math.sin(a) * rz * kk];
		});
		if (k % 2) loop.reverse();
		return anchor(
			'mover',
			{
				label: 'Koi',
				model: k === 1 ? 'koi-white' : 'koi',
				mode: 'loop',
				points: loop,
				speed: 0.06 + k * 0.012,
				scale: 1.2,
				wake: k === 0,
				dip: [7, 14]
			},
			[0, 0.009, 0]
		);
	});
	return group([
		mesh(
			slab(rx * 2 + 0.1, rz * 2 + 0.1, 0.004, Math.min(rx, rz)),
			painted('#16241e', undefined, 0.9),
			[0, 0, 0],
			0,
			false
		),
		water,
		...stones,
		...movers
	]);
};

/**
 * The shishi-odoshi by its stone basin: a bamboo spout fills a pivoting bamboo arm, which tips,
 * empties into the basin and knocks back on a stone. The baked arm is a stand-in; the ambient
 * layer (`shishi` anchor, at the pivot, arm along +z) draws the moving one.
 */
export const shishiOdoshi = (): Group => {
	const bamboo = painted('#9da452', undefined, 0.5);
	const basin = mesh(
		lathe(
			'rk-tsukubai',
			[
				[0, 0],
				[0.13, 0],
				[0.15, 0.06],
				[0.14, 0.12],
				[0.08, 0.12],
				[0.07, 0.1],
				[0, 0.1]
			],
			14
		),
		stone('#7e7a70'),
		[0, 0, 0.32]
	);
	const water = mesh(
		plate('rk-tsukubai-w', ellipse(0.07, 0.07, 0, 16), 0.004),
		painted('#2a4a48', undefined, 0.05),
		[0, 0.108, 0.32],
		0,
		false
	);
	water.rotation.x = -pi / 2;
	const pivotY = 0.13;
	const knocker = mesh(ball(0.04, 8), stone('#6a665c'), [0, 0.03, -0.11]);
	knocker.scale.set(1.2, 0.6, 1);
	return group([
		basin,
		water,
		// two posts and the axle
		...[-1, 1].map((s) => pole(0.01, [s * 0.04, 0, 0], [s * 0.04, pivotY + 0.03, 0], bamboo, 6)),
		pole(0.004, [-0.045, pivotY, 0], [0.045, pivotY, 0], darkWood(), 4),
		// the spout from behind, pouring into the arm's open end
		pole(0.012, [0, pivotY + 0.28, -0.2], [0, pivotY + 0.17, 0.15], bamboo, 8),
		pole(0.016, [0, 0, -0.2], [0, pivotY + 0.3, -0.2], bamboo, 8),
		// the knocking stone under the arm's back end
		knocker,
		group([standIn(shishiArm(), 'Shishi-odoshi')], [0, pivotY, 0]),
		anchor('shishi', { label: 'Shishi-odoshi' }, [0, pivotY, 0])
	]);
};

/** The shishi-odoshi's arm: a bamboo tube pivoting at its origin, its cut mouth along +z, resting tipped back. */
export const shishiArm = (): Group => {
	const bamboo = painted('#9da452', undefined, 0.5);
	const tube = group([
		pole(0.017, [0, 0, -0.12], [0, 0, 0.2], bamboo, 10),
		mesh(ball(0.018, 8), painted('#c8c080', undefined, 0.6), [0, 0, 0.2]),
		...[-0.06, 0.08].map((z) =>
			mesh(rbox(0.038, 0.038, 0.008, 0.004), painted('#8a9040', undefined, 0.5), [0, 0, z])
		)
	]);
	tube.rotation.x = -0.5;
	return group([tube]);
};

/** Flat stepping stones along a path of points (on the table). */
export const steppingStones = (path: [number, number][], seed: number): Group => {
	const r = rng(seed);
	return group(
		path.map(([x, z], i) => {
			const w = 0.18 + r() * 0.08;
			const st = mesh(
				slab(w, w * (0.75 + r() * 0.2), 0.03, w * 0.4),
				stone(i % 2 ? '#9a968a' : '#8a8678'),
				[x, 0, z]
			);
			st.rotation.y = r() * TAU;
			return st;
		})
	);
};

/** A bed of raked gravel `w` × `d` with a dark rock or two, edged in a low stone curb. */
export const gravelBed = (w: number, d: number, seed: number): Group => {
	const r = rng(seed);
	const rocks = [0, 1].map((i) => {
		const s = 0.12 + r() * 0.08;
		const rock = mesh(ball(s, 10), stone('#4e4c48'), [
			(r() - 0.5) * w * 0.5,
			s * 0.35,
			(r() - 0.5) * d * 0.4 + i * 0.1
		]);
		rock.scale.set(1.3, 0.9, 1);
		return rock;
	});
	return group([
		mesh(
			slab(w, d, 0.015, 0.05),
			painted('#ffffff', tiled(gravel(seed), w / 0.6, d / 0.6), 0.95),
			[0, 0, 0],
			0,
			false
		),
		...[-1, 1].flatMap((s) => [
			block([w + 0.04, 0.03, 0.03], stone('#6e6a62'), [0, 0, (s * d) / 2], 0.008),
			block([0.03, 0.03, d], stone('#6e6a62'), [(s * w) / 2, 0, 0], 0.008)
		]),
		...rocks
	]);
};

/** A soft mound of moss, `r` across, with a rock half sunk in it. */
export const mossMound = (rad: number, seed: number): Group => {
	const r = rng(seed);
	const m = mesh(ball(rad, 12), painted('#466a2c', undefined, 0.95), [0, 0, 0]);
	m.scale.set(1, 0.28, 0.85);
	const rock = mesh(ball(rad * 0.4, 8), stone('#6a665e'), [
		rad * (r() - 0.5) * 0.6,
		rad * 0.15,
		rad * 0.1
	]);
	rock.scale.set(1.2, 0.8, 1);
	return group([m, rock]);
};

/** A low bamboo fence (yotsume-gaki) `len` long along x: posts, three rails, black twine knots. */
export const bambooFence = (len: number): Group => {
	const bamboo = painted('#b8b070', undefined, 0.5);
	const posts = Math.round(len / 0.35) + 1;
	return group([
		...Array.from({ length: posts }, (_, i) =>
			pole(
				0.012,
				[-len / 2 + (i * len) / (posts - 1), 0, 0],
				[-len / 2 + (i * len) / (posts - 1), 0.32, 0],
				cedar(),
				6
			)
		),
		...[0.1, 0.2, 0.29].map((y) =>
			pole(0.008, [-len / 2, y, 0.012], [len / 2, y, 0.012], bamboo, 6)
		),
		...Array.from({ length: Math.round(len / 0.12) }, (_, i) =>
			pole(
				0.006,
				[-len / 2 + 0.06 + i * 0.12, 0, -0.01],
				[-len / 2 + 0.06 + i * 0.12, 0.3, -0.01],
				bamboo,
				5
			)
		)
	]);
};

/** A small arched wooden bridge `len` long along x, for over the pond's neck. */
export const archBridge = (len: number): Group => {
	const deck = Array.from({ length: 9 }, (_, i) => {
		const t = i / 8 - 0.5;
		const y = 0.08 * (1 - (2 * t) ** 2);
		const b = block([len / 9 + 0.004, 0.02, 0.22], darkWood(), [t * len, y, 0], 0.004);
		b.rotation.z = -t * 0.6;
		return b;
	});
	const rail = (z: number) =>
		Array.from({ length: 5 }, (_, i) => {
			const t = i / 4 - 0.5;
			return pole(
				0.008,
				[t * len, 0.08 * (1 - (2 * t) ** 2), z],
				[t * len, 0.08 * (1 - (2 * t) ** 2) + 0.12, z],
				painted('#9a2a1c', undefined, 0.5),
				6
			);
		});
	return group([...deck, ...rail(0.1), ...rail(-0.1)]);
};
