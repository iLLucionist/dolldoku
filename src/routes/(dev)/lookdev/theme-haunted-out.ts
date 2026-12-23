/**
 * SPIKE-008 (throwaway): the world round the haunted house: the model stands on an overgrown
 * graveyard board laid on a dark, scratched oak table. On the board (seeded, `rng`): leaning
 * headstones, crosses and an obelisk, two dead trees (bats roost there: `bats` anchors), a spiked
 * iron railing along the back and the right with a gate, an open grave with a spade in the mound,
 * jack-o'-lanterns grinning at the front, a lantern on a post, and low fog lying between the graves.
 * Tall things stand behind the house (−x, −z) or far to the side, so the rim's letters stay clear
 * from the main view; the left front of the table stays bare for the journal.
 */
import {
	CanvasTexture,
	DoubleSide,
	ExtrudeGeometry,
	Path,
	Shape,
	type Group,
	type Material,
	MeshPhysicalMaterial,
	MeshStandardMaterial,
	type Object3D,
	SRGBColorSpace
} from 'three';
import { limb, type V3 } from './dolls.ts';
import { anchor } from './ambient.ts';
import {
	arch,
	ball,
	block,
	glow,
	group,
	iron,
	lathe,
	mesh,
	painted,
	plate,
	puffy,
	rod,
	slab
} from './kit.ts';
import { rng, tiled } from './textures.ts';
import { at3, candle, greyOak } from './theme-haunted-kit.ts';
import { deadBark, graveGround, lichenStone, scratchedOak } from './theme-haunted-tex.ts';

const PI = Math.PI;
/** The table top's height (house.ts: the table's top face). */
const Y = -0.3;
/** The graveyard board's top. */
const G = Y + 0.03;

/** Headstone stone: lichened grey. */
const stoneM = (): Material => painted('#ffffff', tiled(lichenStone(), 1, 1), 0.85);

/** A headstone: rounded top (`arch`), square, or a cross; leaning `lean` rad, sunk a little. */
const headstone = (kind: 'arch' | 'cross' | 'square', h: number, lean: number): Group => {
	const m = stoneM();
	const parts: Object3D[] =
		kind === 'arch'
			? [mesh(arch(h * 0.62, h, 0.06), m)]
			: kind === 'square'
				? [block([h * 0.7, h, 0.07], m, [0, 0, 0], 0.012)]
				: [
						block([0.06, h, 0.05], m, [0, 0, 0], 0.01),
						block([h * 0.55, 0.06, 0.05], m, [0, h * 0.62, 0], 0.01)
					];
	const g = group(parts);
	g.rotation.x = lean;
	return group([g, block([h * 0.8, 0.03, 0.14], m, [0, -0.005, 0.03], 0.01)]);
};

/** A small stone obelisk on a stepped plinth. */
const obelisk = (h: number): Group => {
	const m = stoneM();
	return group([
		block([0.22, 0.06, 0.22], m, [0, 0, 0], 0.01),
		block([0.16, 0.08, 0.16], m, [0, 0.06, 0], 0.01),
		mesh(
			lathe(
				`hobel${h}`,
				[
					[0, 0],
					[0.07, 0],
					[0.045, h],
					[0, h + 0.05]
				],
				4
			),
			m,
			[0, 0.14, 0],
			PI / 4
		)
	]);
};

/**
 * A dead tree: a leaning trunk forking into bare, crooked branches (seeded), `h` tall. A `bats`
 * anchor above its crown: the hook flies a few bats round it.
 */
const deadTree = (h: number, seed: number): Group => {
	const r = rng(seed);
	const bark = painted('#ffffff', tiled(deadBark(), 1, 2), 0.9);
	const parts: Object3D[] = [];
	const grow = (a: V3, dir: V3, len: number, rad: number, depth: number): void => {
		const b: V3 = [a[0] + dir[0] * len, a[1] + dir[1] * len, a[2] + dir[2] * len];
		parts.push(mesh(limb(a, b, rad, rad * 0.65, 6), bark));
		if (depth <= 0) return;
		const kids = depth > 2 ? 2 : 2 + Math.floor(r() * 2);
		for (let i = 0; i < kids; i++) {
			const yaw = r() * PI * 2;
			const tilt = 0.5 + r() * 0.6;
			const nd: V3 = [
				dir[0] * 0.5 + Math.cos(yaw) * Math.sin(tilt),
				dir[1] * 0.6 + Math.cos(tilt) * 0.6,
				dir[2] * 0.5 + Math.sin(yaw) * Math.sin(tilt)
			];
			const n = Math.hypot(...nd);
			grow(b, [nd[0] / n, nd[1] / n, nd[2] / n], len * (0.6 + r() * 0.15), rad * 0.62, depth - 1);
		}
	};
	grow([0, -0.02, 0], [0.12, 1, 0.05], h * 0.42, 0.07, 4);
	parts.push(
		mesh(
			puffy(0.3, 0.05, 0.26, 0.04, 0.6),
			painted('#3a3a28', undefined, 0.95),
			[0, 0, 0],
			0,
			false
		),
		anchor('bats', { label: 'Bats', radius: h * 0.6 }, [0.1, h * 0.95, 0])
	);
	return group(parts);
};

/** A spiked iron railing `len` long along +x from the origin, posts every 0.12, a ball-topped pillar each end. */
const railing = (len: number): Group => {
	const m = iron();
	const n = Math.round(len / 0.12);
	return group([
		block([len, 0.02, 0.02], m, [len / 2, 0.06, 0], 0.004),
		block([len, 0.02, 0.02], m, [len / 2, 0.34, 0], 0.004),
		...Array.from({ length: n + 1 }, (_, i) => [
			mesh(rod(0.007, 0.42, 4), m, [i * (len / n), 0, 0]),
			mesh(
				lathe(
					'hspear',
					[
						[0, 0],
						[0.016, 0],
						[0, 0.04]
					],
					4
				),
				m,
				[i * (len / n), 0.42, 0]
			)
		]).flat(),
		...[0, len].flatMap((x) => [
			block([0.08, 0.5, 0.08], stoneM(), [x, 0, 0], 0.01),
			mesh(ball(0.04, 8), stoneM(), [x, 0.54, 0])
		])
	]);
};

/** An open grave: a dark pit, the earth heaped beside it, a spade stuck in the heap. */
const openGrave = (): Group => {
	const earth = painted('#3a2c20', undefined, 0.95);
	const spade = group(
		[
			mesh(rod(0.01, 0.4, 6), greyOak(), [0, 0, 0]),
			block([0.08, 0.1, 0.01], iron(), [0, -0.1, 0], 0.004),
			block([0.08, 0.012, 0.012], greyOak(), [0, 0.4, 0], 0.004)
		],
		[0.32, 0.1, 0.0]
	);
	spade.rotation.z = 0.25;
	return group([
		mesh(
			slab(0.32, 0.6, 0.004, 0.02, 0.001),
			painted('#0a0806', undefined, 1),
			[0, 0.001, 0],
			0,
			false
		),
		mesh(puffy(0.26, 0.14, 0.55, 0.08, 1.0), earth, [0.34, 0.0, 0]),
		spade,
		headstone('arch', 0.3, -0.05).translateZ(-0.38)
	]);
};

/** A jack-o'-lantern: a ribbed pumpkin with a glowing carved face and a flickering glow on the ground. */
const jackOLantern = (s: number): Group => {
	const orange = painted('#c8641e', undefined, 0.55);
	const face = glow('#ffcf6a', '#ff9a2a', 2.4);
	const tri = (x: number, y: number, k: number): Object3D =>
		mesh(
			plate(
				`hjack${k}`,
				k
					? [
							[-0.012, 0],
							[0.012, 0],
							[0, 0.016]
						]
					: [
							[-0.025, 0.006],
							[0.025, 0.006],
							[0.018, -0.006],
							[-0.018, -0.006]
						],
				0.004
			),
			face,
			[x, y, 0.072 * s],
			0,
			false
		);
	return group([
		...[0, 1, 2, 3].map((i) => {
			const o = mesh(ball(0.06 * s, 12), orange, [
				Math.cos((i * PI) / 2) * 0.02 * s,
				0.05 * s,
				Math.sin((i * PI) / 2) * 0.02 * s
			]);
			o.scale.set(1, 0.8, 1);
			return o;
		}),
		mesh(rod(0.008, 0.03, 5), painted('#3a4a22'), [0, 0.095 * s, 0]),
		tri(-0.022 * s, 0.065 * s, 1),
		tri(0.022 * s, 0.065 * s, 1),
		tri(0, 0.035 * s, 0),
		anchor(
			'glow',
			{
				label: 'Candles',
				radius: 0.22 * s,
				color: '#ff8a2a',
				strength: 0.3,
				mode: 'flicker',
				speed: 1.3
			},
			[0, 0.003, 0.08 * s]
		)
	]);
};

/** A lantern on an iron post, a candle inside it. */
const lanternPost = (): Group => {
	const m = iron();
	return group([
		mesh(rod(0.016, 0.7, 6), m),
		block([0.12, 0.02, 0.12], m, [0, 0.7, 0], 0.004),
		...[-1, 1].flatMap((sx) =>
			[-1, 1].map((sz) => mesh(rod(0.004, 0.13, 4), m, [sx * 0.05, 0.72, sz * 0.05]))
		),
		mesh(
			lathe(
				'hlanroof',
				[
					[0, 0],
					[0.08, 0],
					[0, 0.07]
				],
				4
			),
			m,
			[0, 0.85, 0],
			PI / 4
		),
		at3(candle(0.05, 0.012), [0, 0.72, 0]),
		anchor(
			'glow',
			{ label: 'Candles', radius: 0.5, color: '#ffb060', strength: 0.25, mode: 'flicker' },
			[0, -0.0, 0]
		)
	]);
};

/** A soft round fog texture (white, fading to nothing). */
const fogTex = (): CanvasTexture => {
	const c = document.createElement('canvas');
	c.width = c.height = 64;
	const g = c.getContext('2d')!;
	const grad = g.createRadialGradient(32, 32, 2, 32, 32, 32);
	grad.addColorStop(0, 'rgba(210,220,230,0.9)');
	grad.addColorStop(1, 'rgba(210,220,230,0)');
	g.fillStyle = grad;
	g.fillRect(0, 0, 64, 64);
	const t = new CanvasTexture(c);
	t.colorSpace = SRGBColorSpace;
	return t;
};

/** Low fog lying between the graves: soft flat discs just above the board (shadowless, no depth writes). */
const fog = (spots: [number, number, number][]): Object3D[] => {
	// lit (a basic material glowed white at night), faint, never writing depth
	const m = new MeshStandardMaterial({
		map: fogTex(),
		color: '#9aa6b4',
		roughness: 1,
		transparent: true,
		opacity: 0.16,
		depthWrite: false,
		side: DoubleSide
	});
	return spots.map(([x, z, s]) => {
		const o = mesh(slab(s, s * 0.7, 0.001, s / 2, 0.0002), m, [x, G + 0.02, z], (x * 7) % 3, false);
		o.receiveShadow = false;
		return o;
	});
};

/** The table top: dark, scratched old oak (matte; it fills most of the screen). */
export const hauntedTable = (): Material =>
	new MeshPhysicalMaterial({
		color: '#ffffff',
		map: tiled(scratchedOak(), 40, 40),
		roughness: 0.8
	});

/** The house's base slab: the overgrown ground (moss, soil, dead leaves). */
export const hauntedBase = (): Material => painted('#ffffff', tiled(graveGround(), 1.2, 1.2), 0.95);

/**
 * The graveyard round the house, on its board. The board leaves the table's left front bare
 * (x < −3.2), where the journal lies.
 */
export const graveyard = (): Object3D[] => {
	const r = rng(8008);
	// a frame round the house's base, not a slab under it: the search drops its papers on whatever
	// furniture lies under them, and a board under the floor would swallow the ones on the bare floor
	const outline = new Shape();
	outline.moveTo(-3.2, -4.5);
	outline.lineTo(4.6, -4.5);
	outline.lineTo(4.6, 4.1);
	outline.lineTo(-3.2, 4.1);
	outline.closePath();
	const hole = new Path();
	hole.moveTo(-3.14, -3.14);
	hole.lineTo(-3.14, 3.14);
	hole.lineTo(3.14, 3.14);
	hole.lineTo(3.14, -3.14);
	hole.closePath();
	outline.holes.push(hole);
	const ground = new ExtrudeGeometry(outline, { depth: 0.03, bevelEnabled: false });
	ground.rotateX(Math.PI / 2);
	ground.translate(0, G, 0);
	const board = mesh(
		ground,
		painted('#ffffff', tiled(graveGround(), 0.4, 0.4), 0.95),
		[0, 0, 0],
		0,
		false
	);
	/** A headstone at (x, z), facing the house's side it stands on, with a seeded lean and turn. */
	const stone = (
		x: number,
		z: number,
		face: number,
		kind: 'arch' | 'cross' | 'square',
		h: number
	): Object3D => at3(headstone(kind, h, (r() - 0.5) * 0.35), [x, G, z], face + (r() - 0.5) * 0.4);
	return [
		board,
		// behind the house (−z): a row of graves, a big dead tree, the railing
		...[-2.6, -1.8, -0.9, 0.2, 1.1, 2.0, 2.9].map((x, i) =>
			stone(
				x + (r() - 0.5) * 0.2,
				-3.75 - (i % 2) * 0.25,
				PI,
				(['arch', 'cross', 'square'] as const)[i % 3],
				0.32 + r() * 0.18
			)
		),
		at3(obelisk(0.55), [3.7, G, -3.7]),
		at3(deadTree(2.0, 31), [-2.9, G, -4.0]),
		at3(railing(7.6), [-3.1, G, -4.45]),
		// the right (+x): graves facing the house, a second tree, the open grave, the railing with a gate gap
		...[-2.4, -1.4, -0.4, 1.6].map((z, i) =>
			stone(
				3.75 + (i % 2) * 0.25,
				z + (r() - 0.5) * 0.2,
				-PI / 2,
				(['cross', 'arch', 'square', 'arch'] as const)[i],
				0.28 + r() * 0.16
			)
		),
		at3(deadTree(1.5, 47), [4.2, G, -2.0]),
		at3(openGrave(), [3.85, G, 0.6], -PI / 2),
		at3(railing(2.6), [4.5, G, -4.45], -PI / 2),
		at3(railing(1.4), [4.5, G, -0.6], -PI / 2),
		// the front (+z): only low things, so the near rim letters stay clear: pumpkins, a lantern, low graves
		at3(jackOLantern(1.3), [1.1, G, 3.45], 0.2),
		at3(jackOLantern(1), [1.45, G, 3.6], -0.3),
		at3(jackOLantern(0.8), [-1.6, G, 3.5], 0.1),
		at3(lanternPost(), [3.6, G, 3.4]),
		stone(-0.4, 3.7, 0, 'arch', 0.2),
		stone(2.5, 3.75, 0, 'square', 0.18),
		// fog between the graves
		...fog([
			[-1.5, -3.7, 1.2],
			[1.0, -3.95, 1.3],
			[3.9, -1.2, 1.1],
			[3.95, 2.2, 0.9],
			[0.4, 3.75, 1.0],
			[-2.4, 3.7, 0.8]
		])
	];
};
