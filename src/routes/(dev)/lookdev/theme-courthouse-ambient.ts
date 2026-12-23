/**
 * SPIKE-009 (throwaway): the courthouse's own ambient animations (see `ambient.ts` for the rules),
 * each glued to an anchor a prop placed, each with its own label in the ✦ Ambient menu:
 * - **Gavel**: every 9–22 s (seeded) the judge's gavel rises and comes down two or three times on
 *   its block, a puff of dust at each strike.
 * - **Punkah**: the cloth fan over the bench swings back and forth on its cords, as if a punkah-wallah
 *   outside pulled the rope, a little uneven.
 * - **Quill**: the clerk's quill writes a line across the ledger in small loops, lifts, starts the
 *   next line; after a few lines it rests a while.
 * - **Keys**: the gaoler's key ring sways on its hook, now and then set swinging (a door slammed) and
 *   settling.
 * - **Pigeons**: two London pigeons on the back wall's cornice, hopping along it and looking about
 *   (a `mover`, model 'pigeon').
 * The lifted pieces are top-layer copies (the baked stand-ins step aside while they run), hidden
 * behind the house by its depth. CPU work is one or two transforms a piece a frame. Gas flames,
 * lanterns and lamp glows are plain anchors in the props (`theme-courthouse-kit.ts`).
 */
import {
	type Color,
	ConeGeometry,
	Group,
	type Material,
	Mesh,
	MeshStandardMaterial,
	type Object3D,
	SphereGeometry,
	Vector3
} from 'three';
import {
	type AmbientEffect,
	type AmbientHook,
	type AmbientSpec,
	type AnchorInfo,
	registerModel,
	schedule
} from './ambient.ts';
import { rng } from './textures.ts';
import { gavelModel, keyRingModel, punkahModel, quillModel } from './theme-courthouse-kit.ts';
import { occludeByHouse } from './toplayer.ts';

type Tinted = Material & { color: Color };
type V3 = [number, number, number];

/** Gives every mesh under `o` its own clone of its material, hidden behind the house by its depth. */
const ownMaterials = (o: Object3D): { m: Tinted; day: Color }[] => {
	const memo = new Map<Material, Tinted>();
	o.traverse((c) => {
		const mesh = c as Mesh;
		if (!mesh.isMesh) return;
		const m = mesh.material as Material;
		if (!memo.has(m)) {
			const own = m.clone() as Tinted;
			occludeByHouse(own);
			memo.set(m, own);
		}
		mesh.material = memo.get(m)!;
	});
	return [...memo.values()].filter((m) => m.color).map((m) => ({ m, day: m.color.clone() }));
};

/**
 * One lifted piece: a copy following the anchor, its pivot posed each frame by `pose(time, pivot)`.
 * The top layer has its own, brighter light: `day` and `night` scale the copy's colours to match the house.
 */
const lifted = (
	a: AnchorInfo,
	label: string,
	model: Object3D,
	pose: (time: number, pivot: Object3D) => void,
	night = 0.6,
	day = 0.8
): AmbientEffect => {
	const object = new Group();
	const pivot = new Group();
	pivot.add(model);
	object.add(pivot);
	const mats = ownMaterials(model);
	let wasNight: boolean | null = null;
	return {
		object,
		kind: 'mover',
		label,
		follow: a.object,
		update: (t) => {
			if (t.night !== wasNight) {
				wasNight = t.night;
				for (const { m, day: base } of mats)
					m.color.copy(base).multiplyScalar(t.night ? night : day);
			}
			pose(t.time, pivot);
		},
		dispose: () => {
			mats.forEach(({ m }) => m.dispose());
			model.traverse((c) => (c as Mesh).isMesh && (c as Mesh).geometry.dispose());
		}
	};
};

/** Smoothstep. */
const ease = (x: number): number => {
	const t = Math.min(1, Math.max(0, x));
	return t * t * (3 - 2 * t);
};

/**
 * The gavel: now and then two or three strikes, about 0.45 s apart: a quick lift (the head lifting
 * off the block, a turn about the handle's butt) and a fast drop, a puff of dust on the block.
 */
const gavel: AmbientHook = (ctx) =>
	ctx.anchors('gavel').map((a) => {
		const beat = schedule(a.seed, 9, 22, 3);
		const r = rng(a.seed);
		const counts = Array.from({ length: 64 }, () => 2 + Math.floor(r() * 2));
		let lastHit = -1;
		const head = new Vector3();
		return lifted(a, 'Gavel', gavelModel(), (time, pivot) => {
			const { index, age } = beat(time);
			const n = index >= 0 ? counts[index % counts.length] : 0;
			const k = Math.floor(age / 0.45);
			const f = age / 0.45 - k;
			// up over 70% of the beat, down in the last 30%, resting after the last strike
			const lift = k < n ? (f < 0.7 ? ease(f / 0.7) : 1 - ease((f - 0.7) / 0.3)) : 0;
			pivot.rotation.z = lift * 0.75;
			const hit = k < n ? index * 8 + k : -1;
			if (k < n && f > 0.97 && hit !== lastHit) {
				lastHit = hit;
				pivot.updateWorldMatrix(true, false);
				ctx.burst(pivot.localToWorld(head.set(0.085, 0.0, 0)), {
					count: 6,
					color: '#d8c8a8',
					opacity: 0.5,
					size: [0.006, 0.016],
					life: 0.6,
					velocity: [0, 0.05, 0],
					spread: 0.06
				});
			}
		});
	});

/** The punkah: a steady pull and release, about every 2.8 s, a little uneven, swinging about its rod. */
const punkah: AmbientHook = (ctx) =>
	ctx.anchors('punkah').map((a) => {
		const r = rng(a.seed);
		const period = 2.6 + r() * 0.5;
		const ph = r() * Math.PI * 2;
		return lifted(
			a,
			'Punkah',
			punkahModel((a.params.w as number) ?? 1.2),
			(time, pivot) => {
				const w = (time / period) * Math.PI * 2 + ph;
				// a pulled swing: quick forward, slower fall back
				pivot.rotation.x = -0.28 * (Math.sin(w) + 0.25 * Math.sin(2 * w)) - 0.04;
			},
			0.6,
			0.75
		);
	});

/**
 * The quill: writes four lines across the ledger page (small loops along each line, lifting between
 * words), then rests 4–9 s; seeded. The nib travels in the anchor's frame, about 8 cm a line.
 */
const quill: AmbientHook = (ctx) =>
	ctx.anchors('quill').map((a) => {
		const r = rng(a.seed);
		const rests = Array.from({ length: 32 }, () => 4 + r() * 5);
		const LINE = 2.2;
		const LINES = 4;
		const cycle = (i: number): number => LINES * LINE + rests[i % rests.length];
		// the current write-then-rest cycle and when it started (time only moves forward)
		let i = 0;
		let start = 0;
		return lifted(a, 'Quill', quillModel(), (time, pivot) => {
			while (time - start > cycle(i)) start += cycle(i++);
			const t = time - start;
			const writing = t < LINES * LINE;
			const line = writing ? Math.floor(t / LINE) : LINES - 1;
			const u = writing ? (t - line * LINE) / LINE : 1;
			const word = Math.floor(u * 5);
			const gap = u * 5 - word > 0.85;
			const loop = Math.sin(u * 60) * 0.004;
			pivot.position.set(
				-0.04 + u * 0.085 + loop * 0.4,
				(gap || !writing ? 0.008 : 0) + Math.abs(Math.cos(u * 60)) * 0.0025,
				-0.03 + line * 0.016 + loop
			);
			pivot.rotation.z = Math.sin(u * 60) * 0.06;
		});
	});

/** The key ring: a gentle sway, and every 8–20 s a swing (a door slammed somewhere) that settles. */
const keys: AmbientHook = (ctx) =>
	ctx.anchors('keys').map((a) => {
		const beat = schedule(a.seed, 8, 20, 2);
		const r = rng(a.seed);
		const ph = r() * Math.PI * 2;
		return lifted(
			a,
			'Keys',
			keyRingModel(),
			(time, pivot) => {
				const { age } = beat(time);
				const kick = age < 7 ? 0.45 * Math.exp(-age / 1.6) * Math.sin(age * 5.2) : 0;
				pivot.rotation.z = kick + 0.04 * Math.sin(time * 1.3 + ph);
				pivot.rotation.x = 0.03 * Math.sin(time * 0.9 + ph);
			},
			0.7
		);
	});

/**
 * A London pigeon for the `mover` (faces +z, feet at the origin, a 'head' child at the neck): a
 * blue-grey body, a darker tail, an iridescent green-and-purple neck, two wing bars, pink feet.
 */
const pigeon = (): Object3D => {
	const m = (c: string, rough = 0.6): MeshStandardMaterial =>
		new MeshStandardMaterial({ color: c, roughness: rough });
	const grey = m('#8a92a0');
	const dark = m('#4a5060');
	const neck = m('#4a7a6a', 0.35);
	const ball = (r: number, mat: MeshStandardMaterial, at: V3, s: V3 = [1, 1, 1]): Mesh => {
		const o = new Mesh(new SphereGeometry(r, 12, 8), mat);
		o.position.set(...at);
		o.scale.set(...s);
		return o;
	};
	const g = new Group();
	const head = new Group();
	head.name = 'head';
	head.position.set(0, 0.05, 0.022);
	const beak = new Mesh(new ConeGeometry(0.004, 0.012, 6), m('#2a2a2a'));
	beak.rotation.x = Math.PI / 2;
	beak.position.set(0, 0.004, 0.02);
	head.add(
		ball(0.013, grey, [0, 0.008, 0.006]),
		beak,
		ball(0.0024, m('#c8501a', 0.3), [0.009, 0.011, 0.013]),
		ball(0.0024, m('#c8501a', 0.3), [-0.009, 0.011, 0.013])
	);
	const tail = new Mesh(new ConeGeometry(0.012, 0.04, 6), dark);
	tail.rotation.x = -Math.PI / 2 - 0.25;
	tail.position.set(0, 0.026, -0.038);
	g.add(
		ball(0.026, grey, [0, 0.028, 0], [0.9, 0.95, 1.3]),
		ball(0.017, neck, [0, 0.046, 0.016], [1, 1.1, 1]),
		ball(0.018, dark, [0.014, 0.032, -0.006], [0.45, 0.7, 1.3]),
		ball(0.018, dark, [-0.014, 0.032, -0.006], [0.45, 0.7, 1.3]),
		ball(0.004, m('#d87a8a'), [0.008, 0.002, 0.004], [1, 0.5, 1.6]),
		ball(0.004, m('#d87a8a'), [-0.008, 0.002, 0.004], [1, 0.5, 1.6]),
		tail,
		head
	);
	return g;
};
registerModel('pigeon', pigeon);

/** The courthouse's ambient spec: its five hooks; the gas, lanterns and lamps are anchors in the props. */
export const COURT_AMBIENT: AmbientSpec = {
	defaults: { glow: { day: 0.3 } },
	hooks: [gavel, punkah, quill, keys]
};
