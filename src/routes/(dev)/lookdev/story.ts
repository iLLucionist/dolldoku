/**
 * SPIKE-002 round 4 (throwaway): story props, after the _Nutshell Studies_ (docs/lookdev/mood-board.md).
 * A few small things per room that say something happened here: a longcase clock stopped with its
 * door ajar, a desk chair knocked over, a book and papers on the floor, the late master's portrait
 * hanging crooked, spilt tea, a dented copper pan in a spill of flour, a broken string of pearls by
 * a smashed vase, a rug corner turned up. Plus seeded imperfection for loose furniture (a slight
 * turn, never `Math.random`). Same kit, materials and conventions as `victorian.ts`: origin at the
 * floor point under the piece, front toward +z.
 *
 * Prototype versus theme dressing (PBI-059): "a spill", "a fallen object", "a crooked frame" and
 * "an ajar door" are theme-free story prototypes; tea, flour, pearls and a Victorian portrait are
 * this theme's dressing.
 */
import {
	Box3,
	type Group,
	LatheGeometry,
	type Material,
	type Mesh,
	type Object3D,
	type Texture,
	Vector2,
	Vector3
} from 'three';
import { chair } from './furniture.ts';
import {
	ball,
	block,
	brass,
	ceramic,
	copper,
	fabric,
	group,
	iron,
	lathe,
	mesh,
	painted,
	plate,
	rbox
} from './kit.ts';
import { paint, rng } from './textures.ts';
import { bar, giltFrame, longcaseClock, WOOD } from './victorian.ts';

type V3 = [number, number, number];
type P = [number, number][];
const TAU = Math.PI * 2;

/**
 * A seeded turn in [-amp, amp] radians for a piece at (x, z): loose furniture never stands
 * perfectly square. Same position, same turn.
 */
export const jitter = (x: number, z: number, amp = 0.05): number => {
	const h =
		(Math.imul(Math.round(x * 100), 73856093) ^ Math.imul(Math.round(z * 100), 19349663)) >>> 0;
	return (rng(h)() * 2 - 1) * amp;
};

/** An irregular blob outline (spills, puddles) of radius about `r`, seeded. */
export const blob = (r: number, seed: number, n = 18): P => {
	const rand = rng(seed);
	const k = [rand(), rand(), rand()];
	return Array.from({ length: n }, (_, i): [number, number] => {
		const a = (i / n) * TAU;
		const w =
			1 +
			0.22 * Math.sin(a * 2 + k[0] * 6) +
			0.14 * Math.sin(a * 3 + k[1] * 6) +
			0.1 * (k[2] - 0.5);
		return [Math.cos(a) * r * w, Math.sin(a) * r * w * 0.8];
	});
};

/** A thin spill lying on the floor (or a rug) at `at`. */
export const spill = (r: number, seed: number, m: Material, at: V3 = [0, 0, 0]): Mesh => {
	const o = mesh(plate(`spill${r},${seed}`, blob(r, seed), 0.003), m, at, 0, false);
	o.rotation.x = -Math.PI / 2;
	return o;
};

/** Turns an object over by (rx, rz) and lifts it so it lies on y = 0 (a fallen thing). */
export const lay = (o: Object3D, rx: number, rz: number, rotY = 0): Group => {
	o.rotation.set(rx, 0, rz);
	o.updateMatrixWorld(true);
	const box = new Box3().setFromObject(o);
	o.position.y -= box.min.y;
	return group([o], [0, 0, 0], rotY);
};

// ---------------------------------------------------------------------------------------------
// Library: the stopped clock, the knocked-over chair, the dropped book and papers
// ---------------------------------------------------------------------------------------------

/** The longcase clock, stopped: trunk door swung open, the pendulum hanging still in the dark case. */
export const stoppedClock = (): Group => {
	const g = longcaseClock();
	// the trunk door is the thin block at the front of the trunk; hinge it on its left edge
	const door = g.children.find(
		(c) => Math.abs(c.position.z - 0.068) < 0.002 && Math.abs(c.position.y - 0.55) < 0.01
	);
	if (door) {
		g.remove(door);
		door.position.set(0.07, 0, 0);
		g.add(group([door], [-0.07, 0.55, 0.068], -1.15));
	}
	return group([
		g,
		block([0.13, 0.36, 0.005], painted('#0c0806', undefined, 0.9), [0, 0.37, 0.061], 0.002),
		bar(0.003, 0.26, brass(), [0, 0.6, 0.066], 'y', 6),
		mesh(
			lathe(
				'bob',
				[
					[0, -0.006],
					[0.03, -0.004],
					[0.03, 0.004],
					[0, 0.006]
				],
				16
			),
			brass(),
			[0, 0.46, 0.068]
		).rotateX(Math.PI / 2),
		// two weights on chains
		...[-0.035, 0.035].map((x, i) =>
			block([0.022, 0.07, 0.022], brass(), [x, 0.62 - i * 0.06, 0.04], 0.004)
		)
	]);
};

/** The desk chair, knocked over backwards. */
export const toppledChair = (m: Material, cushion: string): Group =>
	lay(chair(m, cushion), -Math.PI / 2 + 0.12, 0.08);

/** A book dropped open, face down-ish, and loose papers fanned across the floor (seeded). */
export const droppedPapers = (seed: number, cover: string): Group => {
	const rand = rng(seed);
	const paper = painted('#efe6d0', undefined, 0.85);
	const pages = painted('#f4ecd8', undefined, 0.8);
	return group([
		// the open book: a cover with two page blocks tented a little
		group(
			[
				block([0.2, 0.006, 0.13], painted(cover, undefined, 0.55), [0, 0, 0], 0.003),
				...[-1, 1].map((s) => {
					const p = block([0.088, 0.012, 0.118], pages, [0, 0, 0], 0.003);
					p.position.set(s * 0.048, 0.007, 0);
					p.rotation.z = s * 0.09;
					return p;
				})
			],
			[0, 0, 0],
			0.4
		),
		...Array.from({ length: 5 }, (_, i) => {
			const a = rand() * TAU;
			const d = 0.14 + rand() * 0.16;
			return mesh(
				rbox(0.075, 0.002, 0.1, 0.001),
				paper,
				[Math.cos(a) * d, 0.001 + i * 0.0015, Math.sin(a) * d],
				rand() * TAU,
				false
			);
		})
	]);
};

// ---------------------------------------------------------------------------------------------
// Parlour: the late master's portrait, hung crooked; spilt tea
// ---------------------------------------------------------------------------------------------

/**
 * The late master: a stern old man in black with grey mutton chops and a white stock, on a dark
 * ground under yellowed varnish with fine craquelure (seeded).
 */
export const masterPortrait = (): Texture =>
	paint(192, 240, (g, w, h) => {
		const bg = g.createRadialGradient(w * 0.45, h * 0.35, 8, w / 2, h / 2, h * 0.7);
		bg.addColorStop(0, '#5a4a30');
		bg.addColorStop(1, '#1a140c');
		g.fillStyle = bg;
		g.fillRect(0, 0, w, h);
		// black coat and shoulders, white stock
		g.fillStyle = '#121012';
		g.beginPath();
		g.ellipse(w / 2, h * 1.02, w * 0.48, h * 0.36, 0, 0, TAU);
		g.fill();
		g.fillStyle = '#e8e0cc';
		g.beginPath();
		g.moveTo(w * 0.42, h * 0.62);
		g.lineTo(w * 0.58, h * 0.62);
		g.lineTo(w * 0.5, h * 0.78);
		g.fill();
		// face, receding grey hair, mutton chops, a hard mouth
		g.fillStyle = '#d8b08c';
		g.beginPath();
		g.ellipse(w / 2, h * 0.44, 34, 44, 0, 0, TAU);
		g.fill();
		g.fillStyle = '#9a948a';
		for (const s of [-1, 1]) {
			g.beginPath();
			g.ellipse(w / 2 + s * 30, h * 0.5, 12, 26, s * 0.2, 0, TAU);
			g.fill();
		}
		g.beginPath();
		g.ellipse(w / 2, h * 0.3, 32, 12, 0, Math.PI, TAU);
		g.fill();
		g.strokeStyle = '#2a1a12';
		g.lineWidth = 3;
		for (const s of [-1, 1]) {
			g.beginPath();
			g.moveTo(w / 2 + s * 6, h * 0.4);
			g.lineTo(w / 2 + s * 20, h * 0.385);
			g.stroke();
			g.fillStyle = '#1a120c';
			g.beginPath();
			g.arc(w / 2 + s * 13, h * 0.42, 3, 0, TAU);
			g.fill();
		}
		g.beginPath();
		g.moveTo(w / 2 - 10, h * 0.53);
		g.lineTo(w / 2 + 10, h * 0.535);
		g.stroke();
		// yellowed varnish and craquelure
		g.fillStyle = 'rgba(190,150,60,0.16)';
		g.fillRect(0, 0, w, h);
		const rand = rng(1871);
		g.strokeStyle = 'rgba(10,6,2,0.35)';
		g.lineWidth = 0.7;
		for (let i = 0; i < 90; i++) {
			let x = rand() * w;
			let y = rand() * h;
			g.beginPath();
			g.moveTo(x, y);
			for (let k = 0; k < 3; k++) {
				x += (rand() - 0.5) * 16;
				y += (rand() - 0.5) * 16;
				g.lineTo(x, y);
			}
			g.stroke();
		}
	});

/** The portrait in a gilt frame, hung crooked (bottom centre at the origin, back on z = 0). */
export const crookedPortrait = (w: number, h: number, tilt = -0.11): Group => {
	const f = giltFrame(w, h, masterPortrait());
	f.rotation.z = tilt;
	return group([f]);
};

/** A teacup on its side by its saucer, tea run out across the floor. */
export const spiltTea = (seed: number): Group => {
	const china = ceramic('#f4efe4');
	const cup: P = [
		[0, 0],
		[0.014, 0],
		[0.016, 0.004],
		[0.026, 0.016],
		[0.03, 0.03],
		[0.028, 0.031],
		[0.024, 0.018],
		[0, 0.006]
	];
	return group([
		mesh(
			lathe(
				'saucer',
				[
					[0, 0],
					[0.03, 0],
					[0.045, 0.006],
					[0.046, 0.008],
					[0.03, 0.004],
					[0, 0.004]
				],
				18
			),
			china,
			[0.05, 0, -0.03]
		),
		lay(
			group([
				mesh(lathe('teacup', cup, 16), china),
				mesh(
					lathe(
						'cuphandle',
						[
							[0.03, 0.008],
							[0.042, 0.015],
							[0.03, 0.024]
						],
						6
					),
					china
				)
			]),
			0,
			Math.PI / 2 - 0.15,
			0.6
		),
		spill(0.075, seed, painted('#4a2410', undefined, 0.05), [-0.07, 0.001, 0.03])
	]);
};

// ---------------------------------------------------------------------------------------------
// Kitchen: a dented copper pan in a spill of flour
// ---------------------------------------------------------------------------------------------

/** A copper saucepan fallen on its side, dented, iron handle up, flour spilt from it. */
export const fallenPan = (seed: number): Group => {
	const pot: P = [
		[0, 0],
		[0.07, 0],
		[0.075, 0.008],
		[0.075, 0.075],
		[0.079, 0.08],
		[0.07, 0.078],
		[0.068, 0.01],
		[0, 0.006]
	];
	const pan = group([
		mesh(lathe('pan', pot, 22), copper()),
		bar(0.007, 0.15, iron(), [0.15, 0.065, 0], 'x', 6)
	]);
	// the dent: squashed on one side
	pan.scale.set(1, 1, 0.86);
	const rand = rng(seed);
	const flour = painted('#f2eee4', undefined, 0.95);
	return group([
		lay(pan, 0, Math.PI / 2 - 0.06, -0.4),
		spill(0.11, seed, flour, [0.1, 0.0015, 0.02]),
		...Array.from({ length: 5 }, () =>
			mesh(
				ball(0.008 + rand() * 0.008, 6),
				flour,
				[0.03 + rand() * 0.18, 0.003, -0.05 + rand() * 0.12],
				0,
				false
			)
		)
	]);
};

// ---------------------------------------------------------------------------------------------
// Bedroom: a broken string of pearls by a smashed vase
// ---------------------------------------------------------------------------------------------

/** Pearls scattered from a broken string, and a vase in two halves (seeded). */
export const brokenPearls = (seed: number): Group => {
	const rand = rng(seed);
	const pearl = ceramic('#f6f0e6');
	const vase = ceramic('#2e6e6a');
	const profile = [
		[0.012, 0],
		[0.03, 0.01],
		[0.04, 0.05],
		[0.025, 0.1],
		[0.016, 0.13],
		[0.022, 0.15]
	].map(([x, y]) => new Vector2(x, y));
	const half = (start: number, len: number): Mesh =>
		mesh(new LatheGeometry(profile, 12, start, len), vase);
	return group([
		...Array.from({ length: 16 }, (_, i) => {
			const t = i / 15;
			const x = -0.12 + t * 0.26 + (rand() - 0.5) * 0.03;
			const z = Math.sin(t * 3.2) * 0.06 + (rand() - 0.5) * 0.04;
			return mesh(ball(0.0075, 8), pearl, [x, 0.0075, z], 0, false);
		}),
		lay(half(0, Math.PI * 1.1), 0.1, Math.PI / 2, 0.5),
		group([lay(half(Math.PI * 1.15, Math.PI * 0.8), Math.PI / 2, 0.2, 2.1)], [0.1, 0, -0.08]),
		...Array.from({ length: 4 }, () =>
			mesh(
				rbox(0.014, 0.003, 0.01, 0.001),
				vase,
				[0.02 + rand() * 0.1, 0.0015, -0.04 + rand() * 0.08],
				rand() * TAU,
				false
			)
		)
	]);
};

// ---------------------------------------------------------------------------------------------
// A rug corner turned up
// ---------------------------------------------------------------------------------------------

/**
 * A dog-ear: the rug's corner turned up along a diagonal fold, showing the hessian backing. Place
 * at the rug's corner, on top of the rug; the corner points toward +x +z, `size` is the leg length.
 */
export const dogEar = (size: number, backing = '#8b7556', lift = 2.3): Group => {
	const tri = mesh(
		plate(
			`dogear${size}`,
			[
				[0, 0],
				[-size, 0],
				[0, size]
			],
			0.005
		),
		fabric(backing),
		[size, 0.0025, 0],
		0,
		false
	);
	tri.rotation.x = -Math.PI / 2;
	// hinge on the diagonal from (-size, 0) to (0, -size), turned up and back over the rug
	const pivot = group([tri], [-size, 0, 0]);
	pivot.quaternion.setFromAxisAngle(new Vector3(1, 0, -1).normalize(), -lift);
	return group([pivot]);
};
/** A woodwork material for the toppled chair, matching the library's fumed oak. */
export const LIBRARY_OAK = WOOD.oak;
